package com.wilink.pmu.service;

import com.wilink.pmu.entity.Course;
import com.wilink.pmu.enums.StatutCourse;
import com.wilink.pmu.exception.BusinessException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.CourseRepository;
import com.wilink.pmu.repository.PariCompletifRepository;
import com.wilink.pmu.enums.StatutCompletif;
import com.wilink.pmu.entity.PariCompletif;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final PariService pariService;
    private final CompletifService completifService;
    private final PariCompletifRepository pariCompletifRepository;

    public List<Course> getCoursesDisponibles() {
        return courseRepository.findByStatutOrderByDateHeureAsc(StatutCourse.EN_ATTENTE);
    }

    public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }

    public Course getCourseById(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", id));
    }

    @Transactional
    public Course creerCourse(Course course) {
        return courseRepository.save(course);
    }

    /**
     * Publie le résultat officiel d'une course.
     * Déclenche automatiquement :
     * 1. Le traitement des paris classiques (avec partage groupe si applicable)
     * 2. Le traitement des complétifs validés (gains proportionnels aux mises)
     */
    @Transactional
    public Course publierResultat(Long courseId, String resultatOfficiel) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course", courseId));

        if (course.getStatut() == StatutCourse.TERMINEE) {
            throw new BusinessException("Le résultat de cette course a déjà été publié");
        }

        course.setResultatOfficiel(resultatOfficiel);
        course.setStatut(StatutCourse.TERMINEE);
        courseRepository.save(course);

        // 1. Traiter paris classiques + groupes
        pariService.traiterResultats(courseId, resultatOfficiel);

        // 2. Traiter complétifs validés (COMPLET)
        traiterResultatsCompletifs(courseId, resultatOfficiel);

        return course;
    }

    /**
     * Traite les complétifs validés d'une course :
     * détecte ordre/désordre et distribue les gains proportionnellement.
     */
    private void traiterResultatsCompletifs(Long courseId, String resultatOfficiel) {
        List<PariCompletif> completifsValides = pariCompletifRepository
                .findByCourseIdAndStatut(courseId, StatutCompletif.COMPLET);

        Set<String> numsResultat = Arrays.stream(resultatOfficiel.split("-"))
                .map(String::trim).collect(Collectors.toSet());

        for (PariCompletif completif : completifsValides) {
            String combo = completif.getCombinaison();

            boolean ordre = combo.equalsIgnoreCase(resultatOfficiel);
            boolean desordre = !ordre && Arrays.stream(combo.split("-"))
                    .map(String::trim).collect(Collectors.toSet()).equals(numsResultat);

            if (ordre || desordre) {
                // Multiplicateur simplifié basé sur la mise cible
                // (le type de pari du completif n'est pas stocké — on déduit par nombre de
                // numéros)
                int nombreNums = combo.split("-").length;
                BigDecimal multiplicateur = switch (nombreNums) {
                    case 5 -> ordre ? BigDecimal.valueOf(800) : BigDecimal.valueOf(15);
                    case 4 -> ordre ? BigDecimal.valueOf(300) : BigDecimal.valueOf(8);
                    case 3 -> ordre ? BigDecimal.valueOf(50) : BigDecimal.valueOf(4);
                    default -> BigDecimal.valueOf(10);
                };

                BigDecimal gainTotal = completif.getMiseCumulee().multiply(multiplicateur);
                completifService.distribuerGains(completif.getId(), gainTotal);
            } else {
                // Perdant : rembourser les participations non validées
                completif.setStatut(StatutCompletif.JOUE);
                pariCompletifRepository.save(completif);
            }
        }

        // Rembourser les complétifs EN_ATTENTE (jamais complétés) → restituer les mises
        List<PariCompletif> completifsEnAttente = pariCompletifRepository
                .findByCourseIdAndStatut(courseId, StatutCompletif.EN_ATTENTE);
        for (PariCompletif completif : completifsEnAttente) {
            completifService.rembourserCompletif(completif.getId());
        }
    }
}
