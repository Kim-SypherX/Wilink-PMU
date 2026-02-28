package com.wilink.pmu.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "participations_completif")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(exclude = { "pariCompletif", "joueur" })
@ToString(exclude = { "pariCompletif", "joueur" })
public class ParticipationCompletif {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pari_completif_id", nullable = false)
    private PariCompletif pariCompletif;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "joueur_id", nullable = false)
    private User joueur;

    @Column(name = "montant_contribue", nullable = false, precision = 10, scale = 2)
    @DecimalMin(value = "1", message = "Contribution minimale de 1 F CFA")
    private BigDecimal montantContribue;

    @Column(name = "gain_partiel", precision = 15, scale = 2)
    private BigDecimal gainPartiel;
}
