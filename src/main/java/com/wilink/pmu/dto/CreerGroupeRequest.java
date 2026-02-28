package com.wilink.pmu.dto;

import com.wilink.pmu.enums.TypeGroupe;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreerGroupeRequest {

    @NotBlank(message = "Le nom du groupe est obligatoire")
    private String nom;

    @NotNull(message = "Le type de groupe est obligatoire")
    private TypeGroupe typeGroupe;

    @Min(value = 2, message = "Capacité minimale de 2 membres")
    @Max(value = 200, message = "Capacité maximale de 200 membres")
    private int capaciteMax;

    @NotNull(message = "L'identifiant de la course est obligatoire")
    private Long courseId;
}
