package com.wilink.pmu.service;

import com.wilink.pmu.entity.Transaction;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.enums.StatutTransaction;
import com.wilink.pmu.enums.TypeTransaction;
import com.wilink.pmu.exception.InsufficientBalanceException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.TransactionRepository;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Service critique pour toutes les opérations financières.
 * Chaque opération est atomique (transactionnelle) et crée un audit trail.
 * Utilise des verrous pessimistes pour prévenir les race conditions.
 */
@Service
@RequiredArgsConstructor
public class WalletService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    /**
     * Créditer le compte d'un utilisateur.
     * Utilise un verrou pessimiste pour garantir l'atomicité.
     */
    @Transactional
    public Transaction crediter(Long userId, BigDecimal montant, TypeTransaction type, String description) {
        if (montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Le montant doit être positif");
        }

        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));

        BigDecimal soldeAvant = user.getSolde();
        BigDecimal soldeApres = soldeAvant.add(montant);
        user.setSolde(soldeApres);
        userRepository.save(user);

        return creerTransaction(user, type, montant, soldeAvant, soldeApres, description);
    }

    /**
     * Débiter le compte d'un utilisateur.
     * Vérifie que le solde est suffisant avant le débit.
     */
    @Transactional
    public Transaction debiter(Long userId, BigDecimal montant, TypeTransaction type, String description) {
        if (montant.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Le montant doit être positif");
        }

        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));

        BigDecimal soldeAvant = user.getSolde();
        if (soldeAvant.compareTo(montant) < 0) {
            throw new InsufficientBalanceException(
                    "Solde insuffisant. Solde actuel : " + soldeAvant + " F CFA, montant requis : " + montant
                            + " F CFA");
        }

        BigDecimal soldeApres = soldeAvant.subtract(montant);
        user.setSolde(soldeApres);
        userRepository.save(user);

        return creerTransaction(user, type, montant, soldeAvant, soldeApres, description);
    }

    private Transaction creerTransaction(User user, TypeTransaction type, BigDecimal montant,
            BigDecimal soldeAvant, BigDecimal soldeApres, String description) {
        Transaction transaction = Transaction.builder()
                .user(user)
                .type(type)
                .montant(montant)
                .soldeAvant(soldeAvant)
                .soldeApres(soldeApres)
                .description(description)
                .reference("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .statut(StatutTransaction.TERMINE)
                .build();

        return transactionRepository.save(transaction);
    }
}
