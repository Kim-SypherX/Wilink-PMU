package com.wilink.pmu.service;

import com.wilink.pmu.dto.DemanderCreditRequest;
import com.wilink.pmu.entity.Credit;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.enums.RoleType;
import com.wilink.pmu.enums.StatutCredit;
import com.wilink.pmu.enums.TypeRemboursement;
import com.wilink.pmu.enums.TypeTransaction;
import com.wilink.pmu.exception.BusinessException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.CreditRepository;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CreditService {

    private static final BigDecimal OPTION1_GAIN_JOUEUR_RATIO = new BigDecimal("0.75"); // 75%
    private static final BigDecimal OPTION1_PERTE_REMBOURSEMENT = new BigDecimal("210"); // 210 F CFA fixe
    private static final BigDecimal OPTION2_MARGE_PERTE = new BigDecimal("0.10"); // 10%

    private final CreditRepository creditRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;

    /**
     * Accorder un crédit à un joueur (admin uniquement).
     */
    @Transactional
    public Credit accorderCredit(Long adminId, DemanderCreditRequest request) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin", adminId));

        // Double vérification du rôle admin (en plus de @PreAuthorize côté controller)
        if (admin.getRole() != RoleType.ADMIN) {
            throw new BusinessException("Seuls les administrateurs peuvent accorder des crédits");
        }

        User joueur = userRepository.findById(request.getJoueurId())
                .orElseThrow(() -> new ResourceNotFoundException("Joueur", request.getJoueurId()));

        // Vérifier qu'il n'y a pas de crédit actif en cours
        List<Credit> creditsActifs = creditRepository.findByJoueurIdAndStatut(joueur.getId(), StatutCredit.ACTIF);
        if (!creditsActifs.isEmpty()) {
            throw new BusinessException("Le joueur a déjà un crédit actif. Il doit le rembourser d'abord.");
        }

        // Calculer le montant de remboursement attendu selon le type
        BigDecimal montantRestant = calculerMontantRemboursement(
                request.getMontant(), request.getTypeRemboursement(), false);

        Credit credit = Credit.builder()
                .joueur(joueur)
                .adminAccordeur(admin)
                .montantAccorde(request.getMontant())
                .montantRestant(montantRestant)
                .typeRemboursement(request.getTypeRemboursement())
                .dateEcheance(LocalDate.now().plusDays(7)) // Échéance à 7 jours
                .build();

        creditRepository.save(credit);

        // Créditer le solde du joueur
        walletService.crediter(joueur.getId(), request.getMontant(), TypeTransaction.CREDIT_ACCORDE,
                "Crédit accordé par admin #" + adminId + " - Type : " + request.getTypeRemboursement());

        return credit;
    }

    /**
     * Rembourser un crédit.
     * Le montant à rembourser dépend du type de remboursement et du résultat du
     * pari.
     */
    @Transactional
    public Credit rembourserCredit(Long creditId, Long joueurId) {
        Credit credit = creditRepository.findById(creditId)
                .orElseThrow(() -> new ResourceNotFoundException("Crédit", creditId));

        // Security: vérifier que c'est bien le bon joueur
        if (!credit.getJoueur().getId().equals(joueurId)) {
            throw new BusinessException("Vous ne pouvez rembourser que vos propres crédits");
        }

        if (credit.getStatut() != StatutCredit.ACTIF) {
            throw new BusinessException("Ce crédit a déjà été remboursé ou est en défaut");
        }

        BigDecimal montantARembourser = credit.getMontantRestant();

        // Débiter le joueur du montant de remboursement
        walletService.debiter(joueurId, montantARembourser, TypeTransaction.CREDIT_REMBOURSE,
                "Remboursement crédit #" + creditId);

        credit.setMontantRembourse(montantARembourser);
        credit.setMontantRestant(BigDecimal.ZERO);
        credit.setStatut(StatutCredit.REMBOURSE);

        return creditRepository.save(credit);
    }

    public List<Credit> getMesCredits(Long joueurId) {
        return creditRepository.findByJoueurIdOrderByCreatedAtDesc(joueurId);
    }

    /**
     * Calcule le montant de remboursement selon le type.
     *
     * Option 1 (EN_CAS_DE_GAIN) :
     * - Gain : joueur reçoit 75%, WILINK prend 25%
     * - Perte : remboursement fixe de 210 F CFA
     *
     * Option 2 (EN_CAS_DE_PERTE) :
     * - Gain : joueur reçoit 100%
     * - Perte : remboursement = crédit + 10% de marge
     */
    private BigDecimal calculerMontantRemboursement(BigDecimal montantAccorde,
            TypeRemboursement type, boolean aGagne) {
        return switch (type) {
            case EN_CAS_DE_GAIN -> aGagne
                    ? montantAccorde // Le 25% est prélevé sur le gain, pas sur le remboursement
                    : OPTION1_PERTE_REMBOURSEMENT;
            case EN_CAS_DE_PERTE -> aGagne
                    ? montantAccorde // Remboursement simple du crédit
                    : montantAccorde.add(montantAccorde.multiply(OPTION2_MARGE_PERTE)).setScale(2,
                            RoundingMode.HALF_UP);
            case FLEXIBLE -> montantAccorde; // Remboursement au montant initial
        };
    }
}
