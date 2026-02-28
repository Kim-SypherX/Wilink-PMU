package com.wilink.pmu.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.wilink.pmu.enums.StatutGroupe;
import com.wilink.pmu.enums.TypeGroupe;
import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "groupes_parie")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(exclude = { "membres", "createur", "course" })
@ToString(exclude = { "membres", "createur", "course" })
public class GroupeParie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le nom du groupe est obligatoire")
    @Column(nullable = false, length = 150)
    private String nom;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "type_groupe")
    private TypeGroupe type;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "statut_groupe")
    @ColumnDefault("'OUVERT'")
    private StatutGroupe statut;

    @Column(name = "capacite_max", nullable = false)
    @Min(value = 2, message = "Capacité minimale de 2 membres")
    @Max(value = 200, message = "Capacité maximale de 200 membres")
    @ColumnDefault("10")
    @Builder.Default
    private Integer capaciteMax = 10;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "createur_id", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler", "password", "authorities" })
    private User createur;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
    private Course course;

    @Column(name = "total_gains", precision = 15, scale = 2)
    @ColumnDefault("0.00")
    @Builder.Default
    private BigDecimal totalGains = BigDecimal.ZERO;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "groupe_membres", joinColumns = @JoinColumn(name = "groupe_id"), inverseJoinColumns = @JoinColumn(name = "user_id"))
    @Builder.Default
    @JsonIgnoreProperties({ "hibernateLazyInitializer", "handler", "password", "authorities" })
    private Set<User> membres = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.statut == null) {
            this.statut = StatutGroupe.OUVERT;
        }
    }
}
