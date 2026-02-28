package com.wilink.pmu.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageDTO {
    private Long id;
    private String contenu;
    private Long groupeId;
    private Long auteurId;
    private String auteurPrenom;
    private String auteurNom;
    private LocalDateTime createdAt;

    // Type of message (TEXT, AUDIO, IMAGE)
    @Builder.Default
    private String type = "TEXT";

    // Reply-to fields
    private Long replyToId;
    private String replyToContenu;
    private String replyToAuteurPrenom;
    private String replyToAuteurNom;

    // Reactions: emoji -> count
    @Builder.Default
    private java.util.Map<String, Integer> reactions = new java.util.HashMap<>();

    // Helper to check if current user reacted (not strictly needed if we just show
    // counts, but useful for UI state)
    // For now, simpler to just list all reactions or counts.
    // Let's stick to Map<String, Integer> for the summary.
}
