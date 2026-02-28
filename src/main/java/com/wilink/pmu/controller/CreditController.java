package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.dto.DemanderCreditRequest;
import com.wilink.pmu.entity.Credit;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.service.CreditService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class CreditController {

    private final CreditService creditService;

    @PostMapping("/api/admin/credits")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Credit>> accorderCredit(
            @AuthenticationPrincipal User adminUser,
            @Valid @RequestBody DemanderCreditRequest request) {
        Credit credit = creditService.accorderCredit(adminUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Crédit accordé avec succès", credit));
    }

    @GetMapping("/api/credits")
    public ResponseEntity<ApiResponse<List<Credit>>> mesCredits(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(creditService.getMesCredits(currentUser.getId())));
    }

    @PostMapping("/api/credits/{id}/rembourser")
    public ResponseEntity<ApiResponse<Credit>> rembourserCredit(
            @AuthenticationPrincipal User currentUser,
            @PathVariable Long id) {
        Credit credit = creditService.rembourserCredit(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok("Crédit remboursé avec succès", credit));
    }
}
