package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.entity.Course;
import com.wilink.pmu.enums.TypePari;
import com.wilink.pmu.service.CourseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;

    // --- Public endpoints ---

    @GetMapping("/api/courses")
    public ResponseEntity<ApiResponse<List<Course>>> getCoursesDisponibles() {
        return ResponseEntity.ok(ApiResponse.ok(courseService.getCoursesDisponibles()));
    }

    @GetMapping("/api/courses/{id}")
    public ResponseEntity<ApiResponse<Course>> getCourse(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(courseService.getCourseById(id)));
    }

    // --- Admin endpoints ---

    @PostMapping("/api/admin/courses")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Course>> creerCourse(@Valid @RequestBody Map<String, Object> request) {
        Course course = Course.builder()
                .lieu((String) request.get("lieu"))
                .dateHeure(LocalDateTime.parse((String) request.get("dateHeure")))
                .typePariDisponible(TypePari.valueOf((String) request.get("typePariDisponible")))
                .nombreChevaux((Integer) request.getOrDefault("nombreChevaux", 20))
                .build();

        Course created = courseService.creerCourse(course);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Course créée avec succès", created));
    }

    @PutMapping("/api/admin/courses/{id}/resultat")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Course>> publierResultat(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        String resultat = request.get("resultatOfficiel");
        Course course = courseService.publierResultat(id, resultat);
        return ResponseEntity.ok(ApiResponse.ok("Résultat publié et paris traités", course));
    }
}
