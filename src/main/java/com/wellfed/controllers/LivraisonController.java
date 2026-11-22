package com.wellfed.controllers;

import com.wellfed.entities.Livraison;
import com.wellfed.entities.StatutLivraison;
import com.wellfed.services.LivraisonService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/livraisons")
@RequiredArgsConstructor
@Tag(name = "Livraisons", description = "Gestion des livraisons")
public class LivraisonController {

    private final LivraisonService livraisonService;

    @PostMapping
    @Operation(summary = "Créer une livraison", description = "Enregistre une nouvelle livraison en attente d'un livreur")
    public ResponseEntity<Livraison> creerLivraison(@Valid @RequestBody Livraison livraison) {
        return new ResponseEntity<>(livraisonService.creerLivraison(livraison), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister toutes les livraisons", description = "Récupère la liste complète des livraisons")
    public ResponseEntity<List<Livraison>> getAllLivraisons() {
        return ResponseEntity.ok(livraisonService.getAllLivraisons());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir une livraison par ID", description = "Récupère les détails d'une livraison")
    public ResponseEntity<Livraison> getLivraisonById(@PathVariable Long id) {
        return ResponseEntity.ok(livraisonService.getLivraisonById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une livraison", description = "Met à jour l'adresse d'une livraison")
    public ResponseEntity<Livraison> modifierLivraison(@PathVariable Long id, @Valid @RequestBody Livraison livraison) {
        return ResponseEntity.ok(livraisonService.modifierLivraison(id, livraison));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer une livraison", description = "Supprime une livraison par son identifiant")
    public ResponseEntity<Void> supprimerLivraison(@PathVariable Long id) {
        livraisonService.supprimerLivraison(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/statut/{statut}")
    @Operation(summary = "Filtrer les livraisons par statut", description = "EN_ATTENTE, EN_COURS ou LIVREE")
    public ResponseEntity<List<Livraison>> findLivraisonsByStatut(@PathVariable StatutLivraison statut) {
        return ResponseEntity.ok(livraisonService.findLivraisonsByStatut(statut));
    }

    @GetMapping("/livreur/{livreurId}")
    @Operation(summary = "Livraisons d'un livreur", description = "Récupère toutes les livraisons d'un livreur")
    public ResponseEntity<List<Livraison>> findLivraisonsByLivreur(@PathVariable Long livreurId) {
        return ResponseEntity.ok(livraisonService.findLivraisonsByLivreur(livreurId));
    }

    @PutMapping("/{id}/statut")
    @Operation(summary = "Changer le statut d'une livraison", description = "Passe la livraison à EN_COURS ou LIVREE")
    public ResponseEntity<Livraison> changerStatut(@PathVariable Long id, @RequestParam StatutLivraison statut) {
        return ResponseEntity.ok(livraisonService.changerStatut(id, statut));
    }

    @PutMapping("/{livraisonId}/livreur/{livreurId}")
    @Operation(summary = "Affecter un livreur à une livraison (Pattern 2)", description = "Associe un livreur disponible à une livraison")
    public ResponseEntity<Livraison> affecterLivreur(@PathVariable Long livraisonId, @PathVariable Long livreurId) {
        return ResponseEntity.ok(livraisonService.affecterLivreur(livraisonId, livreurId));
    }

    @DeleteMapping("/{livraisonId}/livreur")
    @Operation(summary = "Désaffecter le livreur d'une livraison (Pattern 5)", description = "Dissocie le livreur de la livraison et le rend disponible")
    public ResponseEntity<Livraison> desaffecterLivreur(@PathVariable Long livraisonId) {
        return ResponseEntity.ok(livraisonService.desaffecterLivreur(livraisonId));
    }
}