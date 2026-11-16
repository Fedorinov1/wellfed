package com.wellfed.repositories;

import com.wellfed.entities.Reservation;
import com.wellfed.entities.StatutReservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByStatut(StatutReservation statut);

    List<Reservation> findByDateHeureBetween(LocalDateTime debut, LocalDateTime fin);

    List<Reservation> findByTableRestaurantId(Long tableId);

    List<Reservation> findByStatutAndDateHeureBefore(StatutReservation statut, LocalDateTime date);
}