package com.wellfed.services;

import com.wellfed.entities.Reservation;
import com.wellfed.entities.StatutReservation;

import java.time.LocalDateTime;
import java.util.List;

public interface ReservationService {

    int annulerReservationsExpirees();

    Reservation creerReservation(Reservation reservation, Long tableId);

    Reservation getReservationById(Long id);

    List<Reservation> getAllReservations();

    Reservation modifierReservation(Long id, Reservation reservation);

    void supprimerReservation(Long id);

    List<Reservation> findReservationsByStatut(StatutReservation statut);

    List<Reservation> findReservationsByTable(Long tableId);

    List<Reservation> findReservationsEntre(LocalDateTime debut, LocalDateTime fin);

    Reservation changerStatut(Long id, StatutReservation statut);

    Reservation affecterReservationATable(Long reservationId, Long tableId);

    Reservation desaffecterReservationDeTable(Long reservationId);
}