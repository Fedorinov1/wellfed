package com.wellfed.controllers;

import com.wellfed.entities.Ingredient;
import com.wellfed.services.IngredientService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ingredients")
@RequiredArgsConstructor
@Tag(name = "Ingrédients", description = "Gestion des ingrédients et du stock")
public class IngredientController {

    private final IngredientService ingredientService;

    @PostMapping
    @Operation(summary = "Créer un ingrédient", description = "Enregistre un nouvel ingrédient avec son stock")
    public ResponseEntity<Ingredient> creerIngredient(@Valid @RequestBody Ingredient ingredient) {
        return new ResponseEntity<>(ingredientService.creerIngredient(ingredient), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister tous les ingrédients", description = "Récupère la liste complète des ingrédients")
    public ResponseEntity<List<Ingredient>> getAllIngredients() {
        return ResponseEntity.ok(ingredientService.getAllIngredients());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir un ingrédient par ID", description = "Récupère les détails d'un ingrédient")
    public ResponseEntity<Ingredient> getIngredientById(@PathVariable Long id) {
        return ResponseEntity.ok(ingredientService.getIngredientById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un ingrédient", description = "Met à jour un ingrédient et son stock")
    public ResponseEntity<Ingredient> modifierIngredient(@PathVariable Long id,
                                                         @Valid @RequestBody Ingredient ingredient) {
        return ResponseEntity.ok(ingredientService.modifierIngredient(id, ingredient));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer un ingrédient", description = "Supprime un ingrédient par son identifiant")
    public ResponseEntity<Void> supprimerIngredient(@PathVariable Long id) {
        ingredientService.supprimerIngredient(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/recherche")
    @Operation(summary = "Rechercher par nom", description = "Recherche partielle, insensible à la casse")
    public ResponseEntity<List<Ingredient>> rechercherParNom(@RequestParam String nom) {
        return ResponseEntity.ok(ingredientService.rechercherParNom(nom));
    }

    @GetMapping("/stock-bas")
    @Operation(summary = "Ingrédients en stock bas", description = "Ingrédients dont le stock est inférieur ou égal au seuil d'alerte (JPQL)")
    public ResponseEntity<List<Ingredient>> findIngredientsStockBas() {
        return ResponseEntity.ok(ingredientService.findIngredientsStockBas());
    }

    @GetMapping("/plat/{platId}")
    @Operation(summary = "Ingrédients d'un plat", description = "Récupère les ingrédients associés à un plat")
    public ResponseEntity<List<Ingredient>> findIngredientsByPlat(@PathVariable Long platId) {
        return ResponseEntity.ok(ingredientService.findIngredientsByPlat(platId));
    }

    @PutMapping("/{ingredientId}/plat/{platId}")
    @Operation(summary = "Ajouter un ingrédient à un plat (Pattern 3)", description = "Associe un ingrédient à un plat")
    public ResponseEntity<Ingredient> ajouterAuPlat(@PathVariable Long ingredientId, @PathVariable Long platId) {
        return ResponseEntity.ok(ingredientService.ajouterAuPlat(ingredientId, platId));
    }

    @DeleteMapping("/{ingredientId}/plat/{platId}")
    @Operation(summary = "Retirer un ingrédient d'un plat (Pattern 6)", description = "Dissocie un ingrédient d'un plat")
    public ResponseEntity<Ingredient> retirerDuPlat(@PathVariable Long ingredientId, @PathVariable Long platId) {
        return ResponseEntity.ok(ingredientService.retirerDuPlat(ingredientId, platId));
    }
}