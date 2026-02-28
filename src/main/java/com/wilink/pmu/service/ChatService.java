package com.wilink.pmu.service;

import com.wilink.pmu.dto.ChatMessageDTO;
import com.wilink.pmu.entity.GroupeParie;
import com.wilink.pmu.entity.MessageChat;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.exception.BusinessException;
import com.wilink.pmu.exception.ResourceNotFoundException;
import com.wilink.pmu.repository.GroupeParieRepository;
import com.wilink.pmu.repository.MessageChatRepository;
import com.wilink.pmu.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final MessageChatRepository messageRepository;
    private final GroupeParieRepository groupeRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public FileStorageService getFileStorageService() {
        return fileStorageService;
    }

    @Transactional
    public ChatMessageDTO saveMessage(Long groupeId, Long userId, String contenu, Long replyToId,
            com.wilink.pmu.enums.MessageType type) {
        GroupeParie groupe = groupeRepository.findById(groupeId)
                .orElseThrow(() -> new ResourceNotFoundException("Groupe", groupeId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));

        // Vérifier que l'utilisateur est membre du groupe
        if (!groupe.getMembres().contains(user)) {
            throw new BusinessException("Vous devez être membre du groupe pour envoyer un message");
        }

        MessageChat.MessageChatBuilder builder = MessageChat.builder()
                .contenu(contenu)
                .auteur(user)
                .groupe(groupe)
                .type(type != null ? type : com.wilink.pmu.enums.MessageType.TEXT);

        // Attach reply-to reference if provided
        if (replyToId != null) {
            MessageChat replyTo = messageRepository.findById(replyToId)
                    .orElse(null);
            builder.replyTo(replyTo);
        }

        MessageChat saved = messageRepository.save(builder.build());
        return toDTO(saved);
    }

    public List<ChatMessageDTO> getMessages(Long groupeId) {
        return messageRepository.findByGroupeIdOrderByCreatedAtAsc(groupeId)
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public ChatMessageDTO addReaction(Long messageId, Long userId, String emoji) {
        MessageChat message = messageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Message", messageId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", userId));

        // Check if reaction already exists
        com.wilink.pmu.repository.MessageReactionRepository reactionRepository = context
                .getBean(com.wilink.pmu.repository.MessageReactionRepository.class);

        java.util.Optional<com.wilink.pmu.entity.MessageReaction> existing = reactionRepository
                .findByMessageIdAndUserId(messageId, userId);

        if (existing.isPresent()) {
            com.wilink.pmu.entity.MessageReaction reaction = existing.get();
            if (reaction.getEmoji().equals(emoji)) {
                // Toggle off if same emoji
                reactionRepository.delete(reaction);
            } else {
                // Update emoji
                reaction.setEmoji(emoji);
                reactionRepository.save(reaction);
            }
        } else {
            // Create new
            com.wilink.pmu.entity.MessageReaction reaction = com.wilink.pmu.entity.MessageReaction.builder()
                    .message(message)
                    .user(user)
                    .emoji(emoji)
                    .build();
            reactionRepository.save(reaction);
        }

        // Return updated message DTO
        return toDTO(message);
    }

    // Helper to inject dependency lazily or via field
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.context.ApplicationContext context;

    private ChatMessageDTO toDTO(MessageChat msg) {
        ChatMessageDTO.ChatMessageDTOBuilder builder = ChatMessageDTO.builder()
                .id(msg.getId())
                .contenu(msg.getContenu())
                .groupeId(msg.getGroupe().getId())
                .auteurId(msg.getAuteur().getId())
                .auteurPrenom(msg.getAuteur().getPrenom())
                .auteurNom(msg.getAuteur().getNom())
                .createdAt(msg.getCreatedAt())
                .type(msg.getType().name());

        // Populate reply-to info
        if (msg.getReplyTo() != null) {
            MessageChat reply = msg.getReplyTo();
            builder.replyToId(reply.getId())
                    .replyToContenu(reply.getContenu())
                    .replyToAuteurPrenom(reply.getAuteur().getPrenom())
                    .replyToAuteurNom(reply.getAuteur().getNom());
        }

        // Populate reactions
        com.wilink.pmu.repository.MessageReactionRepository reactionRepository = context
                .getBean(com.wilink.pmu.repository.MessageReactionRepository.class);
        java.util.List<com.wilink.pmu.entity.MessageReaction> reactions = reactionRepository
                .findByMessageId(msg.getId());

        java.util.Map<String, Integer> reactionCounts = new java.util.HashMap<>();
        for (com.wilink.pmu.entity.MessageReaction r : reactions) {
            reactionCounts.put(r.getEmoji(), reactionCounts.getOrDefault(r.getEmoji(), 0) + 1);
        }
        builder.reactions(reactionCounts);

        return builder.build();
    }
}
