package com.wellfed.controllers;

import com.wellfed.entities.Reservation;
import com.wellfed.entities.StatutReservation;
import com.wellfed.services.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@Tag(name = "Réservations", description = "Gestion des réservations de tables")
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping
    @Operation(summary = "Créer une réservation sur une table existante (Pattern 4)", description = "Crée une réservation et l'associe à la table indiquée par tableId")
    public ResponseEntity<Reservation> creerReservation(@Valid @RequestBody Reservation reservation,
                                                        @RequestParam Long tableId) {
        return new ResponseEntity<>(reservationService.creerReservation(reservation, tableId), HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Lister toutes les réservations", description = "Récupère la liste complète des réservations")
    public ResponseEntity<List<Reservation>> getAllReservations() {
        return ResponseEntity.ok(reservationService.getAllReservations());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir une réservation par ID", description = "Récupère les détails d'une réservation")
    public ResponseEntity<Reservation> getReservationById(@PathVariable Long id) {
        return ResponseEntity.ok(reservationService.getReservationById(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une réservation", description = "Met à jour les informations d'une réservation existante")
    public ResponseEntity<Reservation> modifierReservation(@PathVariable Long id,
                                                           @Valid @RequestBody Reservation reservation) {
        return ResponseEntity.ok(reservationService.modifierReservation(id, reservation));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer une réservation", description = "Supprime une réservation par son identifiant")
    public ResponseEntity<Void> supprimerReservation(@PathVariable Long id) {
        reservationService.supprimerReservation(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/statut/{statut}")
    @Operation(summary = "Filtrer les réservations par statut", description = "EN_ATTENTE, CONFIRMEE ou ANNULEE")
    public ResponseEntity<List<Reservation>> findReservationsByStatut(@PathVariable StatutReservation statut) {
        return ResponseEntity.ok(reservationService.findReservationsByStatut(statut));
    }

    @GetMapping("/table/{tableId}")
    @Operation(summary = "Réservations d'une table", description = "Récupère toutes les réservations d'une table donnée")
    public ResponseEntity<List<Reservation>> findReservationsByTable(@PathVariable Long tableId) {
        return ResponseEntity.ok(reservationService.findReservationsByTable(tableId));
    }

    @GetMapping("/periode")
    @Operation(summary = "Réservations sur une période", description = "Format des dates: 2026-12-01T18:00:00")
    public ResponseEntity<List<Reservation>> findReservationsEntre(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime debut,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fin) {
        return ResponseEntity.ok(reservationService.findReservationsEntre(debut, fin));
    }

    @PutMapping("/{id}/statut")
    @Operation(summary = "Changer le statut d'une réservation", description = "Confirme ou annule une réservation")
    public ResponseEntity<Reservation> changerStatut(@PathVariable Long id, @RequestParam StatutReservation statut) {
        return ResponseEntity.ok(reservationService.changerStatut(id, statut));
    }

    @PutMapping("/{reservationId}/table/{tableId}")
    @Operation(summary = "Affecter une réservation à une table (Pattern 2)", description = "Associe une réservation à une table")
    public ResponseEntity<Reservation> affecterReservationATable(@PathVariable Long reservationId,
                                                                 @PathVariable Long tableId) {
        return ResponseEntity.ok(reservationService.affecterReservationATable(reservationId, tableId));
    }

    @DeleteMapping("/{reservationId}/table")
    @Operation(summary = "Désaffecter une réservation de sa table (Pattern 5)", description = "Dissocie une réservation de sa table actuelle")
    public ResponseEntity<Reservation> desaffecterReservationDeTable(@PathVariable Long reservationId) {
        return ResponseEntity.ok(reservationService.desaffecterReservationDeTable(reservationId));
    }
}