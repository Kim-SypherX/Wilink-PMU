package com.wilink.pmu.dto;

import com.wilink.pmu.enums.TypeRemboursement;
import jakarta.validation.constraints.DecimalMax;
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
public class DemanderCreditRequest {

    @NotNull(message = "Le montant est obligatoire")
    @DecimalMin(value = "200", message = "Crédit minimum de 200 F CFA")
    @DecimalMax(value = "1000", message = "Crédit maximum de 1000 F CFA")
    private BigDecimal montant;

    @NotNull(message = "Le type de remboursement est obligatoire")
    private TypeRemboursement typeRemboursement;

    @NotNull(message = "L'identifiant du joueur est obligatoire")
    private Long joueurId;
}
