package com.wilink.pmu.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatReactionPayload {
    private Long messageId;
    private String emoji;
}
