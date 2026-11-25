package com.wellfed.controllers;

import com.wellfed.entities.Livreur;
import com.wellfed.services.LivreurService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/livreurs")
@RequiredArgsConstructor
@Tag(name = "Livreurs", description = "Gestion des livreurs")
public class LivreurController {

    private final LivreurService livreurService;

    @PostMapping
    @Operation(summary = "Créer un livreur", description = "Enregistre un nouveau livreur")
    public ResponseEntity<Livreur> creerLivreur(@Valid @RequestBody Livreur livreur) {
        return new ResponseEntity<>(livreurService.creerLivreur(livreur), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister tous les livreurs", description = "Récupère la liste complète des livreurs")
    public ResponseEntity<List<Livreur>> getAllLivreurs() {
        return ResponseEntity.ok(livreurService.getAllLivreurs());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir un livreur par ID", description = "Récupère les détails d'un livreur")
    public ResponseEntity<Livreur> getLivreurById(@PathVariable Long id) {
        return ResponseEntity.ok(livreurService.getLivreurById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un livreur", description = "Met à jour les informations d'un livreur")
    public ResponseEntity<Livreur> modifierLivreur(@PathVariable Long id, @Valid @RequestBody Livreur livreur) {
        return ResponseEntity.ok(livreurService.modifierLivreur(id, livreur));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer un livreur", description = "Supprime un livreur qui n'a aucune livraison")
    public ResponseEntity<Void> supprimerLivreur(@PathVariable Long id) {
        livreurService.supprimerLivreur(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/disponibles")
    @Operation(summary = "Lister les livreurs disponibles", description = "Récupère les livreurs actuellement disponibles")
    public ResponseEntity<List<Livreur>> findLivreursDisponibles() {
        return ResponseEntity.ok(livreurService.findLivreursDisponibles());
    }
}