package com.wellfed.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tables_restaurant")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TableRestaurant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Le numéro de table est obligatoire")
    @Positive(message = "Le numéro doit être supérieur à zéro")
    @Column(nullable = false, unique = true)
    private Integer numero;

    @NotNull(message = "La capacité est obligatoire")
    @Min(value = 1, message = "La capacité doit être d'au moins 1 personne")
    @Column(nullable = false)
    private Integer capacite;

    @Size(max = 100, message = "L'emplacement ne doit pas dépasser 100 caractères")
    @Column(length = 100)
    private String emplacement;

    @Builder.Default
    @Column(nullable = false)
    private Boolean disponible = true;

    @OneToMany(mappedBy = "tableRestaurant")
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @Builder.Default
    private List<Reservation> reservations = new ArrayList<>();
}