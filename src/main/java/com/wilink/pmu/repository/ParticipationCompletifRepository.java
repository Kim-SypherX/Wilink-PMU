package com.wilink.pmu.repository;

import com.wilink.pmu.entity.ParticipationCompletif;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ParticipationCompletifRepository extends JpaRepository<ParticipationCompletif, Long> {

    List<ParticipationCompletif> findByPariCompletifId(Long pariCompletifId);

    List<ParticipationCompletif> findByJoueurId(Long joueurId);
}
