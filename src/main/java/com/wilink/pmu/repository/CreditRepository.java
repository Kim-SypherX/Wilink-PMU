package com.wilink.pmu.repository;

import com.wilink.pmu.entity.Credit;
import com.wilink.pmu.enums.StatutCredit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CreditRepository extends JpaRepository<Credit, Long> {

    List<Credit> findByJoueurIdAndStatut(Long joueurId, StatutCredit statut);

    List<Credit> findByJoueurIdOrderByCreatedAtDesc(Long joueurId);
}
