package com.wilink.pmu.controller;

import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.dto.AuthResponse;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthResponse.UserInfo>> getProfile(
            @AuthenticationPrincipal User currentUser) {
        User user = userService.getProfile(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok(toUserInfo(user)));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<AuthResponse.UserInfo>> updateProfile(
            @AuthenticationPrincipal User currentUser,
            @RequestBody Map<String, String> updates) {
        User user = userService.updateProfile(
                currentUser.getId(),
                updates.get("nom"),
                updates.get("prenom"),
                updates.get("telephone"));
        return ResponseEntity.ok(ApiResponse.ok("Profil mis à jour", toUserInfo(user)));
    }

    private AuthResponse.UserInfo toUserInfo(User user) {
        return AuthResponse.UserInfo.builder()
                .id(user.getId())
                .email(user.getEmail())
                .nom(user.getNom())
                .prenom(user.getPrenom())
                .telephone(user.getTelephone())
                .role(user.getRole().name())
                .solde(user.getSolde())
                .build();
    }
}
