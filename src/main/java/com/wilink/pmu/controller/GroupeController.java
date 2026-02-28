package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.dto.CreerGroupeRequest;
import com.wilink.pmu.entity.GroupeParie;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.service.GroupeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/groupes")
@RequiredArgsConstructor
public class GroupeController {

    private final GroupeService groupeService;

    @PostMapping
    public ResponseEntity<ApiResponse<GroupeParie>> creerGroupe(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody CreerGroupeRequest request) {
        GroupeParie groupe = groupeService.creerGroupe(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Groupe créé avec succès", groupe));
    }

    @PostMapping("/{id}/rejoindre")
    public ResponseEntity<ApiResponse<GroupeParie>> rejoindreGroupe(
            @AuthenticationPrincipal User currentUser,
            @PathVariable Long id) {
        GroupeParie groupe = groupeService.rejoindreGroupe(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok("Vous avez rejoint le groupe", groupe));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<GroupeParie>>> getGroupesOuverts() {
        return ResponseEntity.ok(ApiResponse.ok(groupeService.getGroupesOuverts()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GroupeParie>> getGroupe(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(groupeService.getGroupeById(id)));
    }
}
