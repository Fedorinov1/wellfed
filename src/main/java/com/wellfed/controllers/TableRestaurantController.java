package com.wellfed.controllers;

import com.wellfed.entities.TableRestaurant;
import com.wellfed.services.TableRestaurantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tables")
@RequiredArgsConstructor
@Tag(name = "Tables", description = "Gestion des tables du restaurant")
public class TableRestaurantController {

    private final TableRestaurantService tableService;

    @PostMapping
    @Operation(summary = "Créer une table", description = "Enregistre une nouvelle table dans le restaurant")
    public ResponseEntity<TableRestaurant> creerTable(@Valid @RequestBody TableRestaurant table) {
        return new ResponseEntity<>(tableService.creerTable(table), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister toutes les tables", description = "Récupère la liste complète des tables")
    public ResponseEntity<List<TableRestaurant>> getAllTables() {
        return ResponseEntity.ok(tableService.getAllTables());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir une table par ID", description = "Récupère les détails d'une table")
    public ResponseEntity<TableRestaurant> getTableById(@PathVariable Long id) {
        return ResponseEntity.ok(tableService.getTableById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une table", description = "Met à jour les informations d'une table existante")
    public ResponseEntity<TableRestaurant> modifierTable(@PathVariable Long id,
                                                         @Valid @RequestBody TableRestaurant table) {
        return ResponseEntity.ok(tableService.modifierTable(id, table));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer une table", description = "Supprime une table qui n'a aucune réservation")
    public ResponseEntity<Void> supprimerTable(@PathVariable Long id) {
        tableService.supprimerTable(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/disponibles")
    @Operation(summary = "Lister les tables disponibles", description = "Récupère les tables actuellement disponibles")
    public ResponseEntity<List<TableRestaurant>> findTablesDisponibles() {
        return ResponseEntity.ok(tableService.findTablesDisponibles());
    }

    @GetMapping("/disponibles/capacite")
    @Operation(summary = "Tables disponibles pour N personnes", description = "Tables disponibles dont la capacité est au moins égale au nombre demandé")
    public ResponseEntity<List<TableRestaurant>> findTablesDisponiblesPourCapacite(@RequestParam Integer min) {
        return ResponseEntity.ok(tableService.findTablesDisponiblesPourCapacite(min));
    }
}