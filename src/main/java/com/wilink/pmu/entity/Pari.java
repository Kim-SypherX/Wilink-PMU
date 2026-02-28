package com.wilink.pmu.entity;

import com.wilink.pmu.enums.SourceFinancement;
import com.wilink.pmu.enums.StatutPari;
import com.wilink.pmu.enums.TypePari;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "paris")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(exclude = { "joueur", "course", "groupe", "combinaisons" })
@ToString(exclude = { "joueur", "course", "groupe" })
public class Pari {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "joueur_id", nullable = false)
    private User joueur;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "groupe_id")
    private GroupeParie groupe;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "type_pari", nullable = false, columnDefinition = "type_pari")
    private TypePari typePari;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "source_financement")
    @ColumnDefault("'SOLDE'")
    private SourceFinancement source;

    @Column(name = "mise_par_combinaison", nullable = false, precision = 10, scale = 2)
    @DecimalMin(value = "50", message = "Mise minimale de 50 F CFA par combinaison")
    private BigDecimal miseParCombinaison;

    @Column(name = "mise_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal miseTotal;

    @Column(name = "gain_obtenu", precision = 15, scale = 2)
    private BigDecimal gainObtenu;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "statut_pari")
    @ColumnDefault("'EN_ATTENTE'")
    private StatutPari statut;

    @ElementCollection
    @CollectionTable(name = "pari_combinaisons", joinColumns = @JoinColumn(name = "pari_id"))
    @Column(name = "combinaison")
    @Builder.Default
    private List<String> combinaisons = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.statut == null) {
            this.statut = StatutPari.EN_ATTENTE;
        }
        if (this.source == null) {
            this.source = SourceFinancement.SOLDE;
        }
    }
}
