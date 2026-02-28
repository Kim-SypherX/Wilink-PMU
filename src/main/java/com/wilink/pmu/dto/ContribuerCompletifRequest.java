package com.wilink.pmu.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContribuerCompletifRequest {

    @NotNull(message = "L'identifiant du pari completif est obligatoire")
    private Long pariCompletifId;

    @NotNull(message = "Le montant est obligatoire")
    @DecimalMin(value = "1", message = "Contribution minimale de 1 F CFA")
    private BigDecimal montant;
}
