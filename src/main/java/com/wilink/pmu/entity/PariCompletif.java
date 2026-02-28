package com.wilink.pmu.entity;

import com.wilink.pmu.enums.StatutCompletif;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "paris_completifs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(exclude = { "course", "participations" })
@ToString(exclude = { "course", "participations" })
public class PariCompletif {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @NotBlank(message = "La combinaison est obligatoire")
    @Column(nullable = false, length = 30)
    private String combinaison;

    @Column(name = "mise_cible", nullable = false, precision = 10, scale = 2)
    @DecimalMin(value = "100", message = "Mise cible minimale de 100 F CFA")
    private BigDecimal miseCible;

    @Column(name = "mise_cumulee", nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0.00")
    @Builder.Default
    private BigDecimal miseCumulee = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "statut_completif")
    @ColumnDefault("'EN_ATTENTE'")
    private StatutCompletif statut;

    @OneToMany(mappedBy = "pariCompletif", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<ParticipationCompletif> participations = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.statut == null) {
            this.statut = StatutCompletif.EN_ATTENTE;
        }
    }
}
