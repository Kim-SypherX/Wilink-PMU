package com.wilink.pmu.dto;

import com.wilink.pmu.enums.SourceFinancement;
import com.wilink.pmu.enums.TypePari;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlacerPariRequest {

    @NotNull(message = "L'identifiant de la course est obligatoire")
    private Long courseId;

    @NotNull(message = "Le type de pari est obligatoire")
    private TypePari typePari;

    @NotEmpty(message = "Au moins une combinaison est requise")
    private List<String> combinaisons;

    @NotNull(message = "La mise par combinaison est obligatoire")
    @DecimalMin(value = "50", message = "Mise minimale de 50 F CFA par combinaison")
    private BigDecimal miseParCombinaison;

    @NotNull(message = "La source de financement est obligatoire")
    private SourceFinancement source;

    // Optionnel : si pari via un groupe
    private Long groupeId;
}
