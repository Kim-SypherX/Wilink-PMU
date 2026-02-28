package com.wilink.pmu.service;

import com.wilink.pmu.dto.PlacerPariRequest;
import com.wilink.pmu.entity.Course;
import com.wilink.pmu.entity.GroupeParie;
import com.wilink.pmu.entity.Pari;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.enums.*;
import com.wilink.pmu.exception.BusinessException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.CourseRepository;
import com.wilink.pmu.repository.GroupeParieRepository;
import com.wilink.pmu.repository.PariRepository;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PariService {

    private final PariRepository pariRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final GroupeParieRepository groupeRepository;
    private final WalletService walletService;

    // ─── Multiplicateurs LONAB (approximatifs, à ajuster selon les vrais barèmes)
    // ───
    // Quinte: ordre ~800x, désordre ~15x
    // Quarté+: ordre ~300x, désordre ~8x
    // Tiercé: ordre ~50x, désordre ~4x
    private static final Map<TypePari, BigDecimal> MULTIPLICATEUR_ORDRE = Map.of(
            TypePari.TIERCE, BigDecimal.valueOf(50),
            TypePari.QUARTE, BigDecimal.valueOf(300),
            TypePari.QUINTE, BigDecimal.valueOf(800));
    private static final Map<TypePari, BigDecimal> MULTIPLICATEUR_DESORDRE = Map.of(
            TypePari.TIERCE, BigDecimal.valueOf(4),
            TypePari.QUARTE, BigDecimal.valueOf(8),
            TypePari.QUINTE, BigDecimal.valueOf(15));

    @Transactional
    public Pari placerPari(Long joueurId, PlacerPariRequest request) {
        // 1. Vérifier l'état de la course
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        if (course.getStatut() != StatutCourse.EN_ATTENTE) {
            throw new BusinessException("Les paris ne sont plus acceptés pour cette course");
        }

        // 2. Valider les combinaisons
        validerCombinaisons(request.getCombinaisons(), request.getTypePari(), course.getNombreChevaux());

        // 3. Calculer la mise totale
        BigDecimal miseTotal = request.getMiseParCombinaison()
                .multiply(BigDecimal.valueOf(request.getCombinaisons().size()));

        // 4. Débiter le joueur
        willetDebit(joueurId, miseTotal, request.getSource());

        // 5. Créer le pari
        User joueur = userRepository.findById(joueurId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", joueurId));

        Pari.PariBuilder builder = Pari.builder()
                .joueur(joueur)
                .course(course)
                .typePari(request.getTypePari())
                .source(request.getSource())
                .miseParCombinaison(request.getMiseParCombinaison())
                .miseTotal(miseTotal)
                .combinaisons(request.getCombinaisons());

        // 6. Associer au groupe si précisé
        if (request.getGroupeId() != null) {
            GroupeParie groupe = groupeRepository.findById(request.getGroupeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Groupe", request.getGroupeId()));
            builder.groupe(groupe);
        }

        return pariRepository.save(builder.build());
    }

    public List<Pari> getMesParis(Long joueurId) {
        return pariRepository.findByJoueurIdOrderByCreatedAtDesc(joueurId);
    }

    public Pari getPariById(Long pariId, Long joueurId) {
        Pari pari = pariRepository.findById(pariId)
                .orElseThrow(() -> new ResourceNotFoundException("Pari", pariId));
        if (!pari.getJoueur().getId().equals(joueurId)) {
            throw new BusinessException("Accès refusé à ce pari");
        }
        return pari;
    }

    /**
     * Traite les résultats d'une course :
     * - Détecte ordre ET désordre
     * - Applique les vrais multiplicateurs LONAB
     * - Distribue les gains : partage équitable dans les groupes, direct sinon
     */
    @Transactional
    public void traiterResultats(Long courseId, String resultatOfficiel) {
        List<Pari> paris = pariRepository.findByCourseIdAndStatut(courseId, StatutPari.EN_ATTENTE);

        // Groupes ayant au moins un gagnant → gains à cumuler avant partage
        Map<Long, BigDecimal> gainsParGroupe = new HashMap<>();

        for (Pari pari : paris) {
            BigDecimal gain = calculerGain(pari, resultatOfficiel);

            if (gain.compareTo(BigDecimal.ZERO) > 0) {
                pari.setStatut(StatutPari.GAGNANT);
                pari.setGainObtenu(gain);

                if (pari.getGroupe() != null) {
                    // Cumule les gains pour distribution groupée plus bas
                    Long groupeId = pari.getGroupe().getId();
                    gainsParGroupe.merge(groupeId, gain, BigDecimal::add);
                } else {
                    // Pari solo : créditer directement
                    walletService.crediter(
                            pari.getJoueur().getId(),
                            gain,
                            TypeTransaction.GAIN,
                            "Gain course #" + courseId + " — " + descriptionGain(pari, resultatOfficiel));
                }
            } else {
                pari.setStatut(StatutPari.PERDANT);
                pari.setGainObtenu(BigDecimal.ZERO);
            }

            pariRepository.save(pari);
        }

        // Distribuer les gains cumulés de chaque groupe équitablement
        for (Map.Entry<Long, BigDecimal> entry : gainsParGroupe.entrySet()) {
            distribuerGainsGroupe(entry.getKey(), entry.getValue(), courseId);
        }
    }

    // ─── Privé ────────────────────────────────────────────────────────────────

    /**
     * Calcule le gain d'un pari en testant ordre puis désordre.
     * Retourne 0 si aucun match.
     */
    private BigDecimal calculerGain(Pari pari, String resultatOfficiel) {
        for (String combo : pari.getCombinaisons()) {
            // Test ordre exact
            if (combo.equalsIgnoreCase(resultatOfficiel)) {
                return pari.getMiseParCombinaison()
                        .multiply(MULTIPLICATEUR_ORDRE.get(pari.getTypePari()));
            }
            // Test désordre (mêmes numéros, ordre différent)
            if (memeNumerosDifferentOrdre(combo, resultatOfficiel)) {
                return pari.getMiseParCombinaison()
                        .multiply(MULTIPLICATEUR_DESORDRE.get(pari.getTypePari()));
            }
        }
        return BigDecimal.ZERO;
    }

    /**
     * Vérifie si deux combinaisons ont exactement les mêmes numéros mais dans
     * un ordre différent (désordre LONAB).
     */
    private boolean memeNumerosDifferentOrdre(String combo, String resultat) {
        Set<String> numsCombo = Arrays.stream(combo.split("-"))
                .map(String::trim).collect(Collectors.toSet());
        Set<String> numsResultat = Arrays.stream(resultat.split("-"))
                .map(String::trim).collect(Collectors.toSet());
        return numsCombo.equals(numsResultat) && !combo.equalsIgnoreCase(resultat);
    }

    /**
     * Distribue le total des gains d'un groupe équitablement entre tous ses
     * membres.
     */
    private void distribuerGainsGroupe(Long groupeId, BigDecimal gainTotal, Long courseId) {
        GroupeParie groupe = groupeRepository.findById(groupeId)
                .orElseThrow(() -> new ResourceNotFoundException("Groupe", groupeId));

        Set<User> membres = groupe.getMembres();
        if (membres.isEmpty())
            return;

        BigDecimal gainParMembre = gainTotal
                .divide(BigDecimal.valueOf(membres.size()), 2, RoundingMode.FLOOR);

        for (User membre : membres) {
            walletService.crediter(
                    membre.getId(),
                    gainParMembre,
                    TypeTransaction.GAIN,
                    "Gain groupe \"" + groupe.getNom() + "\" (course #" + courseId + ") — part : "
                            + gainParMembre + " F CFA sur " + gainTotal + " F total");
        }

        // Mettre à jour totalGains du groupe
        groupe.setTotalGains(groupe.getTotalGains().add(gainTotal));
        groupeRepository.save(groupe);
    }

    private String descriptionGain(Pari pari, String resultatOfficiel) {
        for (String combo : pari.getCombinaisons()) {
            if (combo.equalsIgnoreCase(resultatOfficiel))
                return "ORDRE (" + combo + ")";
            if (memeNumerosDifferentOrdre(combo, resultatOfficiel))
                return "DÉSORDRE (" + combo + ")";
        }
        return "";
    }

    private void validerCombinaisons(List<String> combinaisons, TypePari typePari, int nombreChevaux) {
        int nombreChevauxRequis = switch (typePari) {
            case TIERCE -> 3;
            case QUARTE -> 4;
            case QUINTE -> 5;
        };

        for (String combo : combinaisons) {
            String[] chevaux = combo.split("-");
            if (chevaux.length != nombreChevauxRequis) {
                throw new BusinessException(
                        "La combinaison '" + combo + "' doit contenir exactement " + nombreChevauxRequis + " chevaux");
            }
            for (String cheval : chevaux) {
                try {
                    int num = Integer.parseInt(cheval.trim());
                    if (num < 1 || num > nombreChevaux) {
                        throw new BusinessException(
                                "Numéro de cheval invalide : " + num + ". Doit être entre 1 et " + nombreChevaux);
                    }
                } catch (NumberFormatException e) {
                    throw new BusinessException("Numéro de cheval invalide : " + cheval);
                }
            }
        }
    }

    private void willetDebit(Long joueurId, BigDecimal montant, SourceFinancement source) {
        if (source == SourceFinancement.SOLDE) {
            walletService.debiter(joueurId, montant, TypeTransaction.PARI, "Mise pour pari");
        }
    }
}
