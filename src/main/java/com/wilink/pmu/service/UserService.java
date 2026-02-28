package com.wilink.pmu.service;

import com.wilink.pmu.entity.User;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public User getProfile(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));
    }

    public User updateProfile(Long userId, String nom, String prenom, String telephone) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));

        if (nom != null)
            user.setNom(nom);
        if (prenom != null)
            user.setPrenom(prenom);
        if (telephone != null)
            user.setTelephone(telephone);

        return userRepository.save(user);
    }
}
