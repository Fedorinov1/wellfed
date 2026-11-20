package com.wellfed.controllers;

import com.wellfed.dto.AjoutLigneRequest;
import com.wellfed.entities.Commande;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import com.wellfed.services.CommandeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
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

import java.time.LocalDateTime;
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

    @PostMapping("/{id}/lignes")
    @Operation(summary = "Ajouter une ligne de commande (Pattern 3)", description = "Ajoute un plat à une commande active via collection .add()")
    public ResponseEntity<Commande> ajouterLigne(
            @PathVariable Long id,
            @Valid @RequestBody AjoutLigneRequest request) {
        return ResponseEntity.ok(commandeService.ajouterLigneCommande(id, request.getPlatId(), request.getQuantite()));
    }

    @DeleteMapping("/{id}/lignes/{ligneId}")
    @Operation(summary = "Supprimer une ligne de commande (Pattern 6)", description = "Supprime un plat de la commande via collection .remove()")
    public ResponseEntity<Commande> supprimerLigne(
            @PathVariable Long id,
            @PathVariable Long ligneId) {
        return ResponseEntity.ok(commandeService.supprimerLigneCommande(id, ligneId));
    }

    @GetMapping("/recherche")
    @Operation(summary = "Rechercher et filtrer les commandes", description = "Filtre les commandes par date, statut, nom du client ou type")
    public ResponseEntity<List<Commande>> rechercherCommandes(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime debut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fin,
            @RequestParam(required = false) StatutCommande statut,
            @RequestParam(required = false) String nomClient,
            @RequestParam(required = false) TypeCommande typeCommande) {
        if (debut != null || fin != null) {
            if (debut == null || fin == null) {
                throw new IllegalArgumentException("Les paramètres 'debut' et 'fin' doivent être tous les deux renseignés pour un filtre par date");
            }
            if (debut.isAfter(fin)) {
                throw new IllegalArgumentException("La date de début doit être antérieure à la date de fin");
            }
            return ResponseEntity.ok(commandeService.findCommandesByDateRange(debut, fin));
        }
        if (statut != null) {
            return ResponseEntity.ok(commandeService.findCommandesByStatut(statut));
        }
        if (nomClient != null) {
            return ResponseEntity.ok(commandeService.findCommandesByNomClient(nomClient));
        }
        if (typeCommande != null) {
            return ResponseEntity.ok(commandeService.findCommandesByType(typeCommande));
        }
        return ResponseEntity.ok(commandeService.getAllCommandes());
    }
}
