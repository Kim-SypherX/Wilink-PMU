package com.wilink.pmu.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wilink.pmu.dto.ApiResponse;
import com.wilink.pmu.dto.ChatMessageDTO;
import com.wilink.pmu.entity.User;
import com.wilink.pmu.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final ObjectMapper objectMapper;

    /**
     * STOMP message handler — receives messages and broadcasts to the group topic.
     * Payload is JSON: { "contenu": "...", "replyToId": 42 } (replyToId optional)
     */
    @MessageMapping("/chat/{groupeId}")
    @SendTo("/topic/groupe/{groupeId}")
    public ChatMessageDTO handleChatMessage(
            @DestinationVariable Long groupeId,
            @Payload String payload,
            Principal principal) {

        User user = (User) ((org.springframework.security.authentication.UsernamePasswordAuthenticationToken) principal)
                .getPrincipal();

        // Parse JSON payload
        String contenu;
        Long replyToId = null;
        com.wilink.pmu.enums.MessageType type = com.wilink.pmu.enums.MessageType.TEXT;

        try {
            JsonNode node = objectMapper.readTree(payload);
            contenu = node.has("contenu") ? node.get("contenu").asText() : "";

            if (node.has("replyToId") && !node.get("replyToId").isNull()) {
                replyToId = node.get("replyToId").asLong();
            }

            if (node.has("type")) {
                try {
                    type = com.wilink.pmu.enums.MessageType.valueOf(node.get("type").asText());
                } catch (IllegalArgumentException e) {
                    type = com.wilink.pmu.enums.MessageType.TEXT;
                }
            }
        } catch (Exception e) {
            // Fallback: treat entire payload as plain text (backward compat)
            contenu = payload;
        }

        return chatService.saveMessage(groupeId, user.getId(), contenu, replyToId, type);
    }

    /**
     * STOMP message handler — receives reactions and broadcasts to the group topic.
     * Payload is JSON: { "messageId": 123, "emoji": "👍" }
     */
    @MessageMapping("/chat/{groupeId}/react")
    @SendTo("/topic/groupe/{groupeId}/reactions")
    public ChatMessageDTO handleReaction(
            @DestinationVariable Long groupeId,
            @Payload com.wilink.pmu.dto.ChatReactionPayload payload,
            Principal principal) {

        User user = (User) ((org.springframework.security.authentication.UsernamePasswordAuthenticationToken) principal)
                .getPrincipal();

        return chatService.addReaction(payload.getMessageId(), user.getId(), payload.getEmoji());
    }

    /**
     * REST endpoint — get message history for a group
     */
    @GetMapping("/api/groupes/{groupeId}/messages")
    public ResponseEntity<ApiResponse<List<ChatMessageDTO>>> getMessages(
            @PathVariable Long groupeId,
            @AuthenticationPrincipal User currentUser) {
        List<ChatMessageDTO> messages = chatService.getMessages(groupeId);
        return ResponseEntity.ok(ApiResponse.ok(messages));
    }

    /**
     * Upload an audio file for voice messages.
     */
    @PostMapping("/api/chat/upload")
    public ResponseEntity<ApiResponse<String>> uploadFile(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {

        com.wilink.pmu.service.FileStorageService fileStorageService = chatService.getFileStorageService();
        String fileUrl = fileStorageService.store(file, "voice");

        return ResponseEntity.ok(ApiResponse.ok("Fichier uploadé", fileUrl));
    }

    /**
     * Serve uploaded files (e.g. voice messages).
     * Protected by authentication (default security config).
     */
    @GetMapping("/api/uploads/voice/{filename:.+}")
    @ResponseBody
    public ResponseEntity<org.springframework.core.io.Resource> serveFile(@PathVariable String filename) {
        com.wilink.pmu.service.FileStorageService fileStorageService = chatService.getFileStorageService();
        java.nio.file.Path file = fileStorageService.load("voice/" + filename);
        org.springframework.core.io.Resource resource;
        try {
            resource = new org.springframework.core.io.UrlResource(file.toUri());
            if (resource.exists() || resource.isReadable()) {
                // Detect content type
                String contentType = "application/octet-stream";
                try {
                    contentType = java.nio.file.Files.probeContentType(file);
                    if (contentType == null) {
                        // Fallback based on extension
                        if (filename.endsWith(".webm"))
                            contentType = "audio/webm";
                        else if (filename.endsWith(".ogg"))
                            contentType = "audio/ogg";
                        else if (filename.endsWith(".mp3"))
                            contentType = "audio/mpeg";
                        else if (filename.endsWith(".wav"))
                            contentType = "audio/wav";
                        else
                            contentType = "application/octet-stream";
                    }
                } catch (Exception ignored) {
                }

                return ResponseEntity.ok()
                        .header(org.springframework.http.HttpHeaders.CONTENT_TYPE, contentType)
                        .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                                "inline; filename=\"" + resource.getFilename() + "\"")
                        .header(org.springframework.http.HttpHeaders.ACCEPT_RANGES, "bytes")
                        .body(resource);
            } else {
                throw new com.wilink.pmu.exception.ResourceNotFoundException("Fichier", filename);
            }
        } catch (java.net.MalformedURLException e) {
            throw new com.wilink.pmu.exception.BusinessException("Erreur de lecture du fichier");
        }
    }

}
