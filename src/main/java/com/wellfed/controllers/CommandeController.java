package com.wellfed.controllers;

import com.wellfed.entities.Commande;
import com.wellfed.entities.StatutCommande;
import com.wellfed.services.CommandeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
@RequestMapping("/api/commandes")
@RequiredArgsConstructor
@Tag(name = "Commandes", description = "Gestion des commandes et du suivi des lignes de commande")
public class CommandeController {

    private final CommandeService commandeService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une commande (Pattern 1)", description = "Crée une commande avec ses lignes et persiste en cascade")
    public ResponseEntity<Commande> creerCommande(@Valid @RequestBody Commande commande) {
        Commande nouvelle = commandeService.creerCommande(commande);
        return new ResponseEntity<>(nouvelle, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister toutes les commandes", description = "Récupère l'ensemble des commandes enregistrées")
    public ResponseEntity<List<Commande>> getAllCommandes() {
        return ResponseEntity.ok(commandeService.getAllCommandes());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir une commande par ID", description = "Récupère les détails d'une commande par son identifiant")
    public ResponseEntity<Commande> getCommandeById(@PathVariable Long id) {
        return ResponseEntity.ok(commandeService.getCommandeById(id));
    }

    @PutMapping("/{id}/statut")
    @Operation(summary = "Mettre à jour le statut de la commande", description = "Met à jour le statut du cycle de vie d'une commande")
    public ResponseEntity<Commande> modifierStatut(@PathVariable Long id, @RequestParam StatutCommande statut) {
        return ResponseEntity.ok(commandeService.modifierStatutCommande(id, statut));
    }
}
