package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.dto.ContribuerCompletifRequest;
import com.wilink.pmu.entity.PariCompletif;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.service.CompletifService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/completifs")
@RequiredArgsConstructor
public class CompletifController {

    private final CompletifService completifService;

    @PostMapping
    public ResponseEntity<ApiResponse<PariCompletif>> creerCompletif(
            @AuthenticationPrincipal User currentUser,
            @RequestBody Map<String, Object> request) {

        if (!request.containsKey("courseId") || !request.containsKey("combinaison") ||
                !request.containsKey("miseCible") || !request.containsKey("contributionInitiale")) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(
                            "Tous les champs sont obligatoires (courseId, combinaison, miseCible, contributionInitiale)"));
        }

        Long courseId = Long.valueOf(request.get("courseId").toString());
        String combinaison = (String) request.get("combinaison");
        BigDecimal miseCible = new BigDecimal(request.get("miseCible").toString());
        BigDecimal contributionInitiale = new BigDecimal(request.get("contributionInitiale").toString());

        PariCompletif completif = completifService.creerCompletif(
                currentUser.getId(), courseId, combinaison, miseCible, contributionInitiale);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Completif créé avec succès", completif));
    }

    @PostMapping("/{id}/contribuer")
    public ResponseEntity<ApiResponse<PariCompletif>> contribuer(
            @AuthenticationPrincipal User currentUser,
            @PathVariable Long id,
            @Valid @RequestBody ContribuerCompletifRequest request) {
        PariCompletif completif = completifService.contribuer(currentUser.getId(), id, request.getMontant());
        return ResponseEntity.ok(ApiResponse.ok("Contribution enregistrée", completif));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PariCompletif>>> getCompletifsOuverts() {
        return ResponseEntity.ok(ApiResponse.ok(completifService.getCompletifsOuverts()));
    }
}
