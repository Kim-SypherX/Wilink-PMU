package com.wilink.pmu.entity;

import com.wilink.pmu.enums.StatutCredit;
import com.wilink.pmu.enums.TypeRemboursement;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "credits")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(exclude = { "joueur", "adminAccordeur" })
@ToString(exclude = { "joueur", "adminAccordeur" })
public class Credit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "joueur_id", nullable = false)
    private User joueur;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_accordeur_id", nullable = false)
    private User adminAccordeur;

    @Column(name = "montant_accorde", nullable = false, precision = 10, scale = 2)
    @DecimalMin(value = "200", message = "Crédit minimum de 200 F CFA")
    private BigDecimal montantAccorde;

    @Column(name = "montant_rembourse", nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0.00")
    @Builder.Default
    private BigDecimal montantRembourse = BigDecimal.ZERO;

    @Column(name = "montant_restant", nullable = false, precision = 10, scale = 2)
    private BigDecimal montantRestant;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "type_remboursement", nullable = false, columnDefinition = "type_remboursement")
    private TypeRemboursement typeRemboursement;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "statut_credit")
    @ColumnDefault("'ACTIF'")
    private StatutCredit statut;

    @Column(name = "date_echeance")
    private LocalDate dateEcheance;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.statut == null) {
            this.statut = StatutCredit.ACTIF;
        }
    }
}
