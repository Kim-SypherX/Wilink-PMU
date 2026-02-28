package com.wilink.pmu.service;

import com.wilink.pmu.entity.Course;
import com.wilink.pmu.enums.StatutCourse;
import com.wilink.pmu.enums.TypePari;
import com.wilink.pmu.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Service de synchronisation automatique des courses depuis PMU.fr.
 * Équivalent du surveillerCourses() du module Node.js — mais géré en tâche
 * planifiée Spring.
 *
 * - Toutes les 5 minutes : importe les nouvelles courses du jour
 * - Détecte les courses ARRIVEE_DEFINITIVE → publie le résultat automatiquement
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class CourseSyncService {

    private final PmuApiService pmuApiService;
    private final CourseRepository courseRepository;
    private final CourseService courseService;

    // ─────────────────────────────────────────
    // Synchro automatique toutes les 5 minutes
    // ─────────────────────────────────────────
    @Scheduled(fixedDelayString = "${application.pmu.sync-interval-ms:300000}", initialDelayString = "${application.pmu.initial-delay-ms:10000}")
    public void syncAuto() {
        if (!Boolean.parseBoolean(System.getProperty("pmu.sync.enabled", "true")))
            return;
        log.info("🔄 Synchro automatique PMU.fr démarrée...");
        try {
            SyncResult result = syncProgramme();
            log.info("✅ Synchro PMU terminée — {} nouvelle(s) course(s), {} résultat(s) publié(s)",
                    result.nouvellesCourses(), result.resultatsPublies());
        } catch (Exception e) {
            log.warn("⚠️ Erreur synchro PMU: {}", e.getMessage());
        }
    }

    // ─────────────────────────────────────────
    // Logique principale (aussi appelable manuellement)
    // ─────────────────────────────────────────
    @Transactional
    public SyncResult syncProgramme() {
        String dateStr = PmuApiService.formatDate(LocalDate.now());
        List<PmuApiService.PmuCourse> pmuCourses = pmuApiService.getProgramme(dateStr);

        int nouvellesCourses = 0;
        int resultatsPublies = 0;

        for (PmuApiService.PmuCourse pmuCourse : pmuCourses) {

            // 1. Vérifier si la course existe déjà
            boolean existe = courseRepository.findByPmuRefCode(pmuCourse.refCode()).isPresent();

            if (!existe) {
                // 2. Créer la nouvelle course
                TypePari typePari = deduireTypePari(pmuCourse.nombrePartants());
                String lieu = pmuCourse.hippodrome() + " — " + pmuCourse.libelle();

                Course course = Course.builder()
                        .lieu(lieu.length() > 148 ? lieu.substring(0, 148) : lieu)
                        .dateHeure(pmuCourse.dateHeure())
                        .typePariDisponible(typePari)
                        .nombreChevaux(Math.max(pmuCourse.nombrePartants(), 3))
                        .pmuRefCode(pmuCourse.refCode())
                        .build();

                courseRepository.save(course);
                nouvellesCourses++;
                log.info("✨ Nouvelle course importée : {} [{}]", pmuCourse.hippodrome(), pmuCourse.refCode());
            }

            // 3. Vérifier si la course est terminée (résultat disponible)
            if ("ARRIVEE_DEFINITIVE".equals(pmuCourse.statutPmu())) {
                courseRepository.findByPmuRefCode(pmuCourse.refCode()).ifPresent(course -> {
                    if (course.getStatut() == StatutCourse.EN_ATTENTE
                            || course.getStatut() == StatutCourse.EN_COURS) {

                        PmuApiService.PmuResultat resultat = pmuApiService.getResultats(
                                dateStr, pmuCourse.numReunion(), pmuCourse.numCourse());

                        if (resultat.definitif() && !resultat.arrivee().isBlank()) {
                            try {
                                courseService.publierResultat(course.getId(), resultat.arrivee());
                                log.info("🏁 Résultat publié automatiquement : {} → {}",
                                        pmuCourse.refCode(), resultat.arrivee());
                            } catch (Exception e) {
                                log.warn("⚠️ Erreur publication résultat {} : {}", pmuCourse.refCode(), e.getMessage());
                            }
                        }
                    }
                });
                resultatsPublies++;
            }
        }

        return new SyncResult(nouvellesCourses, resultatsPublies, pmuCourses);
    }

    // ─────────────────────────────────────────
    // Déduit le type de pari selon le nombre de partants
    // ─────────────────────────────────────────
    private TypePari deduireTypePari(int nbPartants) {
        if (nbPartants >= 5)
            return TypePari.QUINTE;
        if (nbPartants >= 4)
            return TypePari.QUARTE;
        return TypePari.TIERCE;
    }

    // ─────────────────────────────────────────
    // Record de résultat de synchro
    // ─────────────────────────────────────────
    public record SyncResult(
            int nouvellesCourses,
            int resultatsPublies,
            List<PmuApiService.PmuCourse> coursesVues) {
    }
}
