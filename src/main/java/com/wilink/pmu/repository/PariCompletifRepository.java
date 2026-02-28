package com.wilink.pmu.repository;

import com.wilink.pmu.entity.PariCompletif;
import com.wilink.pmu.enums.StatutCompletif;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PariCompletifRepository extends JpaRepository<PariCompletif, Long> {

    List<PariCompletif> findByStatut(StatutCompletif statut);

    List<PariCompletif> findByCourseId(Long courseId);

    List<PariCompletif> findByCourseIdAndStatut(Long courseId, StatutCompletif statut);
}
