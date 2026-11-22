package com.wellfed.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ingredients")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ingredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le nom de l'ingrédient est obligatoire")
    @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
    @Column(nullable = false, length = 100)
    private String nom;

    @Size(max = 20, message = "L'unité ne doit pas dépasser 20 caractères")
    @Column(length = 20)
    private String unite;

    @NotNull(message = "La quantité en stock est obligatoire")
    @PositiveOrZero(message = "La quantité en stock ne peut pas être négative")
    @Column(nullable = false)
    private Double quantiteStock;

    @NotNull(message = "Le seuil d'alerte est obligatoire")
    @PositiveOrZero(message = "Le seuil d'alerte ne peut pas être négatif")
    @Column(nullable = false)
    private Double seuilAlerte;

    @ManyToMany
    @JoinTable(name = "plat_ingredient",
            joinColumns = @JoinColumn(name = "ingredient_id"),
            inverseJoinColumns = @JoinColumn(name = "plat_id"))
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @Builder.Default
    private List<Plat> plats = new ArrayList<>();
}