package com.wilink.pmu.repository;

import com.wilink.pmu.entity.Pari;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PariRepository extends JpaRepository<Pari, Long> {

    List<Pari> findByJoueurIdOrderByCreatedAtDesc(Long joueurId);

    List<Pari> findByCourseIdAndStatut(Long courseId, com.wilink.pmu.enums.StatutPari statut);
}
