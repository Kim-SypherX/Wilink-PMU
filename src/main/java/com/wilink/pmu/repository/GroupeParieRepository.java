package com.wilink.pmu.repository;

import com.wilink.pmu.entity.GroupeParie;
import com.wilink.pmu.enums.StatutGroupe;
import com.wilink.pmu.enums.TypeGroupe;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GroupeParieRepository extends JpaRepository<GroupeParie, Long> {

    List<GroupeParie> findByStatut(StatutGroupe statut);

    List<GroupeParie> findByCourseId(Long courseId);

    /**
     * Pour l'auto-matching Orange : trouver le premier groupe orange ouvert de même
     * capacité
     */
    Optional<GroupeParie> findFirstByTypeAndStatutAndCourseIdAndCapaciteMax(
            TypeGroupe type, StatutGroupe statut, Long courseId, Integer capaciteMax);

    /** Pour numéroter les groupes Orange créés */
    int countByTypeAndCourseIdAndCapaciteMax(TypeGroupe type, Long courseId, Integer capaciteMax);
}
