package com.wilink.pmu.repository;

import com.wilink.pmu.entity.Course;
import com.wilink.pmu.enums.StatutCourse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findByStatut(StatutCourse statut);

    List<Course> findByStatutOrderByDateHeureAsc(StatutCourse statut);

    java.util.Optional<Course> findByPmuRefCode(String pmuRefCode);
}
