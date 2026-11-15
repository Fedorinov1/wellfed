package com.wellfed.controllers;

import com.wellfed.entities.Categorie;
import com.wellfed.services.CategorieService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
@Tag(name = "Catégories", description = "Gestion des catégories de plats")
public class CategorieController {

    private final CategorieService categorieService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une nouvelle catégorie", description = "Enregistre une nouvelle catégorie de plats dans le catalogue")
    public ResponseEntity<Categorie> creerCategorie(@Valid @RequestBody Categorie categorie) {
        Categorie nouvelle = categorieService.creerCategorie(categorie);
        return new ResponseEntity<>(nouvelle, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister toutes les catégories", description = "Récupère la liste complète des catégories de plats")
    public ResponseEntity<List<Categorie>> getAllCategories() {
        return ResponseEntity.ok(categorieService.getAllCategories());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir une catégorie par ID", description = "Récupère les détails d'une catégorie spécifique par son identifiant")
    public ResponseEntity<Categorie> getCategorieById(@PathVariable Long id) {
        return ResponseEntity.ok(categorieService.getCategorieById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une catégorie existante", description = "Met à jour les informations d'une catégorie identifiée par son ID")
    public ResponseEntity<Categorie> modifierCategorie(@PathVariable Long id, @Valid @RequestBody Categorie categorie) {
        return ResponseEntity.ok(categorieService.modifierCategorie(id, categorie));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer une catégorie", description = "Supprime une catégorie du catalogue par son identifiant")
    public ResponseEntity<Void> supprimerCategorie(@PathVariable Long id) {
        categorieService.supprimerCategorie(id);
        return ResponseEntity.noContent().build();
    }
}
