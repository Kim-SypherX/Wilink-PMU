package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.dto.PlacerPariRequest;
import com.wilink.pmu.entity.Pari;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.service.PariService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/paris")
@RequiredArgsConstructor
public class PariController {

    private final PariService pariService;

    @PostMapping
    public ResponseEntity<ApiResponse<Pari>> placerPari(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody PlacerPariRequest request) {
        Pari pari = pariService.placerPari(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Pari placé avec succès", pari));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Pari>>> mesParis(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(pariService.getMesParis(currentUser.getId())));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Pari>> getPari(
            @AuthenticationPrincipal User currentUser,
            @PathVariable Long id) {
        Pari pari = pariService.getPariById(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok(pari));
    }
}
