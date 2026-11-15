package com.wellfed.controllers;

import com.wellfed.entities.Plat;
import com.wellfed.services.PlatService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/plats")
@RequiredArgsConstructor
@Tag(name = "Plats", description = "Gestion des plats du menu")
public class PlatController {

    private final PlatService platService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer un nouveau plat", description = "Enregistre un nouveau plat dans le catalogue du restaurant")
    public ResponseEntity<Plat> creerPlat(@Valid @RequestBody Plat plat) {
        Plat nouveau = platService.creerPlat(plat);
        return new ResponseEntity<>(nouveau, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister tous les plats", description = "Récupère la liste complète des plats")
    public ResponseEntity<List<Plat>> getAllPlats() {
        return ResponseEntity.ok(platService.getAllPlats());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir un plat par ID", description = "Récupère les détails d'un plat spécifique par son identifiant")
    public ResponseEntity<Plat> getPlatById(@PathVariable Long id) {
        return ResponseEntity.ok(platService.getPlatById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un plat", description = "Met à jour les informations d'un plat existant")
    public ResponseEntity<Plat> modifierPlat(@PathVariable Long id, @Valid @RequestBody Plat plat) {
        return ResponseEntity.ok(platService.modifierPlat(id, plat));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer un plat", description = "Supprime un plat du catalogue par son identifiant")
    public ResponseEntity<Void> supprimerPlat(@PathVariable Long id) {
        platService.supprimerPlat(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/categorie/{categorieId}")
    @Operation(summary = "Filtrer les plats par catégorie", description = "Récupère tous les plats associés à une catégorie donnée")
    public ResponseEntity<List<Plat>> findPlatsByCategorie(@PathVariable Long categorieId) {
        return ResponseEntity.ok(platService.findPlatsByCategorie(categorieId));
    }

    @GetMapping("/prix")
    @Operation(summary = "Filtrer les plats par intervalle de prix", description = "Récupère les plats dont le prix est compris entre min et max")
    public ResponseEntity<List<Plat>> findPlatsByPrixBetween(@RequestParam Double min, @RequestParam Double max) {
        return ResponseEntity.ok(platService.findPlatsByPrixBetween(min, max));
    }

    @GetMapping("/disponible")
    @Operation(summary = "Lister les plats disponibles", description = "Récupère uniquement les plats actuellement disponibles à la commande")
    public ResponseEntity<List<Plat>> findPlatsDisponibles() {
        return ResponseEntity.ok(platService.findPlatsDisponibles());
    }

    @PutMapping("/{platId}/categorie/{categorieId}")
    @Operation(summary = "Affecter un plat à une catégorie (Pattern 2)", description = "Associe un plat à une catégorie spécifique")
    public ResponseEntity<Plat> affecterPlatACategorie(@PathVariable Long platId, @PathVariable Long categorieId) {
        return ResponseEntity.ok(platService.affecterPlatACategorie(platId, categorieId));
    }

    @DeleteMapping("/{platId}/categorie")
    @Operation(summary = "Désaffecter un plat de sa catégorie (Pattern 5)", description = "Dissocie un plat de sa catégorie actuelle")
    public ResponseEntity<Plat> desaffecterPlatDeCategorie(@PathVariable Long platId) {
        return ResponseEntity.ok(platService.desaffecterPlatDeCategorie(platId));
    }
}
