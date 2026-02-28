package com.wilink.pmu.entity;

import com.wilink.pmu.enums.StatutCourse;
import com.wilink.pmu.enums.TypePari;
import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "courses")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le lieu est obligatoire")
    @Column(nullable = false, length = 150)
    private String lieu;

    @NotNull(message = "La date et heure sont obligatoires")
    @Column(name = "date_heure", nullable = false)
    private LocalDateTime dateHeure;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "type_pari_disponible", nullable = false, columnDefinition = "type_pari")
    private TypePari typePariDisponible;

    @Column(name = "nombre_chevaux", nullable = false)
    @ColumnDefault("20")
    @Min(value = 3, message = "Il faut au moins 3 chevaux")
    @Builder.Default
    private Integer nombreChevaux = 20;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "statut_course")
    @ColumnDefault("'EN_ATTENTE'")
    private StatutCourse statut;

    @Column(name = "resultat_officiel", length = 50)
    private String resultatOfficiel;

    @Column(name = "pmu_ref_code", unique = true, length = 30)
    private String pmuRefCode; // ex: "20260222-R1C3"

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.statut == null) {
            this.statut = StatutCourse.EN_ATTENTE;
        }
    }
}
