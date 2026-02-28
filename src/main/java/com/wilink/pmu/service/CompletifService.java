package com.wilink.pmu.service;

import com.wilink.pmu.entity.Course;
import com.wilink.pmu.entity.PariCompletif;
import com.wilink.pmu.entity.ParticipationCompletif;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.enums.StatutCompletif;
import com.wilink.pmu.enums.StatutCourse;
import com.wilink.pmu.enums.TypeTransaction;
import com.wilink.pmu.exception.BusinessException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.CourseRepository;
import com.wilink.pmu.repository.PariCompletifRepository;
import com.wilink.pmu.repository.ParticipationCompletifRepository;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CompletifService {

        private final PariCompletifRepository pariCompletifRepository;
        private final ParticipationCompletifRepository participationRepository;
        private final CourseRepository courseRepository;
        private final UserRepository userRepository;
        private final WalletService walletService;

        @Transactional
        public PariCompletif creerCompletif(Long joueurId, Long courseId, String combinaison,
                        BigDecimal miseCible, BigDecimal contributionInitiale) {
                Course course = courseRepository.findById(courseId)
                                .orElseThrow(() -> new ResourceNotFoundException("Course", courseId));

                if (course.getStatut() != StatutCourse.EN_ATTENTE) {
                        throw new BusinessException("Impossible de créer un completif pour une course terminée");
                }

                if (contributionInitiale.compareTo(miseCible) >= 0) {
                        throw new BusinessException(
                                        "La contribution initiale ne peut pas être supérieure ou égale à la mise cible. Placez un pari classique.");
                }

                User joueur = userRepository.findById(joueurId)
                                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", joueurId));

                // Débiter le joueur pour sa contribution initiale
                walletService.debiter(joueurId, contributionInitiale, TypeTransaction.COMPLETIF,
                                "Contribution initiale completif - combinaison : " + combinaison);

                PariCompletif completif = PariCompletif.builder()
                                .course(course)
                                .combinaison(combinaison)
                                .miseCible(miseCible)
                                .miseCumulee(contributionInitiale)
                                .build();

                completif = pariCompletifRepository.save(completif);

                // Créer la participation du créateur
                ParticipationCompletif participation = ParticipationCompletif.builder()
                                .pariCompletif(completif)
                                .joueur(joueur)
                                .montantContribue(contributionInitiale)
                                .build();

                participationRepository.save(participation);

                return completif;
        }

        @Transactional
        public PariCompletif contribuer(Long joueurId, Long completifId, BigDecimal montant) {
                PariCompletif completif = pariCompletifRepository.findById(completifId)
                                .orElseThrow(() -> new ResourceNotFoundException("PariCompletif", completifId));

                if (completif.getStatut() != StatutCompletif.EN_ATTENTE) {
                        throw new BusinessException("Ce completif n'accepte plus de contributions");
                }

                // Calcul du montant restant
                BigDecimal restant = completif.getMiseCible().subtract(completif.getMiseCumulee());
                BigDecimal contributionEffective = montant.min(restant); // Plafonne si trop

                if (contributionEffective.compareTo(BigDecimal.ZERO) <= 0) {
                        throw new BusinessException("Ce completif est déjà complètement financé");
                }

                User joueur = userRepository.findById(joueurId)
                                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", joueurId));

                // Débiter le joueur
                walletService.debiter(joueurId, contributionEffective, TypeTransaction.COMPLETIF,
                                "Contribution completif #" + completifId);

                // Enregistrer la participation
                ParticipationCompletif participation = ParticipationCompletif.builder()
                                .pariCompletif(completif)
                                .joueur(joueur)
                                .montantContribue(contributionEffective)
                                .build();
                participationRepository.save(participation);

                // Mettre à jour la mise cumulée
                completif.setMiseCumulee(completif.getMiseCumulee().add(contributionEffective));

                // Marquer comme COMPLET si la cible est atteinte
                if (completif.getMiseCumulee().compareTo(completif.getMiseCible()) >= 0) {
                        completif.setStatut(StatutCompletif.COMPLET);
                }

                return pariCompletifRepository.save(completif);
        }

        /**
         * Distribue les gains proportionnellement aux contributions de chaque
         * participant.
         */
        @Transactional
        public void distribuerGains(Long completifId, BigDecimal gainTotal) {
                PariCompletif completif = pariCompletifRepository.findById(completifId)
                                .orElseThrow(() -> new ResourceNotFoundException("PariCompletif", completifId));

                List<ParticipationCompletif> participations = participationRepository
                                .findByPariCompletifId(completifId);

                for (ParticipationCompletif participation : participations) {
                        // gain_partiel = gainTotal * (contribution / miseCible)
                        BigDecimal ratio = participation.getMontantContribue()
                                        .divide(completif.getMiseCible(), 10, RoundingMode.HALF_UP);
                        BigDecimal gainPartiel = gainTotal.multiply(ratio).setScale(2, RoundingMode.HALF_UP);

                        participation.setGainPartiel(gainPartiel);
                        participationRepository.save(participation);

                        // Créditer chaque participant proportionnellement
                        walletService.crediter(
                                        participation.getJoueur().getId(),
                                        gainPartiel,
                                        TypeTransaction.GAIN,
                                        "Gain completif #" + completifId + " (proportion : "
                                                        + ratio.multiply(BigDecimal.valueOf(100)).setScale(1,
                                                                        RoundingMode.HALF_UP)
                                                        + "%)");
                }

                completif.setStatut(StatutCompletif.JOUE);
                pariCompletifRepository.save(completif);
        }

        public List<PariCompletif> getCompletifsOuverts() {
                return pariCompletifRepository.findByStatut(StatutCompletif.EN_ATTENTE);
        }

        /**
         * Rembourse tous les participants d'un completif qui n'a jamais été validé
         * (course terminée sans que la mise cible soit atteinte).
         */
        @Transactional
        public void rembourserCompletif(Long completifId) {
                PariCompletif completif = pariCompletifRepository.findById(completifId)
                                .orElseThrow(() -> new ResourceNotFoundException("PariCompletif", completifId));

                List<ParticipationCompletif> participations = participationRepository
                                .findByPariCompletifId(completifId);
                for (ParticipationCompletif participation : participations) {
                        walletService.crediter(
                                        participation.getJoueur().getId(),
                                        participation.getMontantContribue(),
                                        TypeTransaction.REMBOURSEMENT,
                                        "Remboursement completif #" + completifId
                                                        + " (course terminée sans complétion)");
                }

                completif.setStatut(StatutCompletif.ANNULE);
                pariCompletifRepository.save(completif);
        }
}
