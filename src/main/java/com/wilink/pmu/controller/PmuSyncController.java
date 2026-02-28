package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.service.CourseSyncService;
import com.wilink.pmu.service.PmuApiService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Endpoints ADMIN pour la synchronisation PMU.fr.
 * Sécurisés : ADMIN uniquement.
 */
@RestController
@RequestMapping("/api/admin/pmu")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class PmuSyncController {

    private final CourseSyncService courseSyncService;
    private final PmuApiService pmuApiService;

    /**
     * POST /api/admin/pmu/sync
     * Déclenche une synchronisation immédiate du programme du jour depuis PMU.fr.
     * Crée les nouvelles courses et publie les résultats ARRIVEE_DEFINITIVE.
     */
    @PostMapping("/sync")
    public ResponseEntity<ApiResponse<Map<String, Object>>> syncMaintenant() {
        CourseSyncService.SyncResult result = courseSyncService.syncProgramme();
        return ResponseEntity.ok(ApiResponse.ok("Synchronisation PMU terminée", Map.of(
                "nouvellesCourses", result.nouvellesCourses(),
                "resultatsPublies", result.resultatsPublies(),
                "totalCoursesPmu", result.coursesVues().size())));
    }

    /**
     * GET /api/admin/pmu/programme
     * Consulte le programme PMU.fr en temps réel SANS sauvegarder.
     * Utile pour prévisualiser avant sync.
     */
    @GetMapping("/programme")
    public ResponseEntity<ApiResponse<List<PmuApiService.PmuCourse>>> getProgramme(
            @RequestParam(required = false) String date) {
        String dateStr = date != null ? date : PmuApiService.formatDate(LocalDate.now());
        List<PmuApiService.PmuCourse> programme = pmuApiService.getProgramme(dateStr);
        return ResponseEntity.ok(ApiResponse.ok(
                "Programme PMU du " + dateStr + " (" + programme.size() + " courses)",
                programme));
    }
}
