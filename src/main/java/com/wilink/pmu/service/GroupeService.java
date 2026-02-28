package com.wilink.pmu.service;

import com.wilink.pmu.dto.CreerGroupeRequest;
import com.wilink.pmu.entity.Course;
import com.wilink.pmu.entity.GroupeParie;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.enums.StatutCourse;
import com.wilink.pmu.enums.StatutGroupe;
import com.wilink.pmu.enums.TypeGroupe;
import com.wilink.pmu.exception.BusinessException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.CourseRepository;
import com.wilink.pmu.repository.GroupeParieRepository;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class GroupeService {

    private final GroupeParieRepository groupeRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    /**
     * Crée un groupe BLEU (équipe connue) ou tente de rejoindre/créer un groupe
     * ORANGE
     * (matching automatique si un groupe de même capacité existe pour cette
     * course).
     */
    @Transactional
    public GroupeParie creerOuRejoindreGroupe(Long createurId, CreerGroupeRequest request) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        if (course.getStatut() != StatutCourse.EN_ATTENTE) {
            throw new BusinessException("Impossible de créer un groupe pour une course terminée ou en cours");
        }

        User createur = userRepository.findById(createurId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", createurId));

        if (request.getTypeGroupe() == TypeGroupe.ORANGE) {
            return gererGroupeOrange(createur, course, request.getCapaciteMax());
        } else {
            return creerGroupeBleu(createur, course, request);
        }
    }

    /**
     * Groupe BLEU : équipe privée, le créateur donne le nom et les membres s'y
     * invitent.
     */
    private GroupeParie creerGroupeBleu(User createur, Course course, CreerGroupeRequest request) {
        GroupeParie groupe = GroupeParie.builder()
                .nom(request.getNom())
                .type(TypeGroupe.BLEU)
                .capaciteMax(request.getCapaciteMax())
                .createur(createur)
                .course(course)
                .build();
        groupe.getMembres().add(createur);
        return groupeRepository.save(groupe);
    }

    /**
     * Groupe ORANGE : auto-matching.
     * S'il existe déjà un groupe ORANGE ouvert pour cette course avec la même
     * capacité
     * → rejoindre automatiquement.
     * Sinon → en créer un nouveau.
     */
    private GroupeParie gererGroupeOrange(User createur, Course course, int capaciteMax) {
        // Cherche un groupe orange ouvert de même capacité pour cette course
        Optional<GroupeParie> groupeExistant = groupeRepository
                .findFirstByTypeAndStatutAndCourseIdAndCapaciteMax(
                        TypeGroupe.ORANGE, StatutGroupe.OUVERT, course.getId(), capaciteMax);

        if (groupeExistant.isPresent()) {
            GroupeParie groupe = groupeExistant.get();

            // Vérifier que l'utilisateur n'est pas déjà membre
            if (groupe.getMembres().contains(createur)) {
                throw new BusinessException("Vous êtes déjà dans un groupe orange de cette capacité pour cette course");
            }

            groupe.getMembres().add(createur);
            if (groupe.getMembres().size() >= groupe.getCapaciteMax()) {
                groupe.setStatut(StatutGroupe.COMPLET);
            }
            return groupeRepository.save(groupe);
        } else {
            // Créer un nouveau groupe orange
            int numGroupe = groupeRepository
                    .countByTypeAndCourseIdAndCapaciteMax(TypeGroupe.ORANGE, course.getId(), capaciteMax) + 1;

            GroupeParie groupe = GroupeParie.builder()
                    .nom("Groupe Orange " + capaciteMax + " membres #" + numGroupe)
                    .type(TypeGroupe.ORANGE)
                    .capaciteMax(capaciteMax)
                    .createur(createur)
                    .course(course)
                    .build();
            groupe.getMembres().add(createur);
            return groupeRepository.save(groupe);
        }
    }

    @Transactional
    public GroupeParie rejoindreGroupe(Long groupeId, Long userId) {
        GroupeParie groupe = groupeRepository.findById(groupeId)
                .orElseThrow(() -> new ResourceNotFoundException("Groupe", groupeId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));

        if (groupe.getStatut() != StatutGroupe.OUVERT) {
            throw new BusinessException("Ce groupe n'accepte plus de nouveaux membres");
        }

        if (groupe.getMembres().contains(user)) {
            throw new BusinessException("Vous êtes déjà membre de ce groupe");
        }

        if (groupe.getMembres().size() >= groupe.getCapaciteMax()) {
            throw new BusinessException("Le groupe a atteint sa capacité maximale");
        }

        groupe.getMembres().add(user);

        if (groupe.getMembres().size() >= groupe.getCapaciteMax()) {
            groupe.setStatut(StatutGroupe.COMPLET);
        }

        return groupeRepository.save(groupe);
    }

    public List<GroupeParie> getGroupesOuverts() {
        return groupeRepository.findAll().stream()
                .filter(g -> g.getStatut() == StatutGroupe.OUVERT)
                .toList();
    }

    public List<GroupeParie> getGroupesDisponibles(Long courseId) {
        return groupeRepository.findByCourseId(courseId).stream()
                .filter(g -> g.getStatut() == StatutGroupe.OUVERT)
                .toList();
    }

    public GroupeParie getGroupeById(Long id) {
        return groupeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Groupe", id));
    }

    // Gardé pour compatibilité avec l'ancien endpoint
    @Transactional
    public GroupeParie creerGroupe(Long createurId, CreerGroupeRequest request) {
        return creerOuRejoindreGroupe(createurId, request);
    }
}
