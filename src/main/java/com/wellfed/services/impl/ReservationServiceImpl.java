package com.wellfed.services.impl;

import com.wellfed.entities.Reservation;
import com.wellfed.entities.StatutReservation;
import com.wellfed.entities.TableRestaurant;
import com.wellfed.exceptions.BadRequestException;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.ReservationRepository;
import com.wellfed.repositories.TableRestaurantRepository;
import com.wellfed.services.ReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class ReservationServiceImpl implements ReservationService {

    private final ReservationRepository reservationRepository;
    private final TableRestaurantRepository tableRepository;

    @Override
    public Reservation creerReservation(Reservation reservation, Long tableId) {
        if (reservation.getDateHeure().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("La date de réservation doit être dans le futur");
        }
        TableRestaurant table = trouverTable(tableId);
        verifierTable(table, reservation.getNbPersonnes());
        reservation.setTableRestaurant(table);
        reservation.setStatut(StatutReservation.EN_ATTENTE);
        return reservationRepository.save(reservation);
    }

    @Override
    @Transactional(readOnly = true)
    public Reservation getReservationById(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Réservation non trouvée avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Reservation> getAllReservations() {
        return reservationRepository.findAll();
    }

    @Override
    public Reservation modifierReservation(Long id, Reservation reservation) {
        Reservation existante = getReservationById(id);
        existante.setDateHeure(reservation.getDateHeure());
        existante.setNbPersonnes(reservation.getNbPersonnes());
        existante.setNomClient(reservation.getNomClient());
        existante.setTelephone(reservation.getTelephone());
        return reservationRepository.save(existante);
    }

    @Override
    public void supprimerReservation(Long id) {
        Reservation existante = getReservationById(id);
        reservationRepository.delete(existante);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Reservation> findReservationsByStatut(StatutReservation statut) {
        return reservationRepository.findByStatut(statut);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Reservation> findReservationsByTable(Long tableId) {
        return reservationRepository.findByTableRestaurantId(tableId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Reservation> findReservationsEntre(LocalDateTime debut, LocalDateTime fin) {
        return reservationRepository.findByDateHeureBetween(debut, fin);
    }

    @Override
    public Reservation changerStatut(Long id, StatutReservation statut) {
        Reservation reservation = getReservationById(id);
        reservation.setStatut(statut);
        return reservationRepository.save(reservation);
    }

    @Override
    public Reservation affecterReservationATable(Long reservationId, Long tableId) {
        Reservation reservation = getReservationById(reservationId);
        TableRestaurant table = trouverTable(tableId);
        verifierTable(table, reservation.getNbPersonnes());
        reservation.setTableRestaurant(table);
        return reservationRepository.save(reservation);
    }

    @Override
    public Reservation desaffecterReservationDeTable(Long reservationId) {
        Reservation reservation = getReservationById(reservationId);
        reservation.setTableRestaurant(null);
        return reservationRepository.save(reservation);
    }

    private TableRestaurant trouverTable(Long tableId) {
        return tableRepository.findById(tableId)
                .orElseThrow(() -> new EntityNotFoundException("Table non trouvée avec l'id: " + tableId));
    }

    private void verifierTable(TableRestaurant table, Integer nbPersonnes) {
        if (!Boolean.TRUE.equals(table.getDisponible())) {
            throw new BadRequestException("La table " + table.getNumero() + " n'est pas disponible");
        }
        if (nbPersonnes > table.getCapacite()) {
            throw new BadRequestException("La table " + table.getNumero() + " a une capacité de "
                    + table.getCapacite() + " personnes, demandé: " + nbPersonnes);
        }
    }

    @Override
    public int annulerReservationsExpirees() {
        List<Reservation> expirees = reservationRepository
                .findByStatutAndDateHeureBefore(StatutReservation.EN_ATTENTE, LocalDateTime.now());
        expirees.forEach(r -> r.setStatut(StatutReservation.ANNULEE));
        reservationRepository.saveAll(expirees);
        return expirees.size();
    }
}