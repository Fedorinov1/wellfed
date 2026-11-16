package com.wellfed.services.impl;

import com.wellfed.entities.TableRestaurant;
import com.wellfed.exceptions.BadRequestException;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.ReservationRepository;
import com.wellfed.repositories.TableRestaurantRepository;
import com.wellfed.services.TableRestaurantService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class TableRestaurantServiceImpl implements TableRestaurantService {

    private final TableRestaurantRepository tableRepository;
    private final ReservationRepository reservationRepository;

    @Override
    public TableRestaurant creerTable(TableRestaurant table) {
        if (tableRepository.existsByNumero(table.getNumero())) {
            throw new BadRequestException("Une table avec le numéro " + table.getNumero() + " existe déjà");
        }
        return tableRepository.save(table);
    }

    @Override
    @Transactional(readOnly = true)
    public TableRestaurant getTableById(Long id) {
        return tableRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Table non trouvée avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TableRestaurant> getAllTables() {
        return tableRepository.findAll();
    }

    @Override
    public TableRestaurant modifierTable(Long id, TableRestaurant table) {
        TableRestaurant existante = getTableById(id);
        if (!existante.getNumero().equals(table.getNumero())
                && tableRepository.existsByNumero(table.getNumero())) {
            throw new BadRequestException("Une table avec le numéro " + table.getNumero() + " existe déjà");
        }
        existante.setNumero(table.getNumero());
        existante.setCapacite(table.getCapacite());
        existante.setEmplacement(table.getEmplacement());
        if (table.getDisponible() != null) {
            existante.setDisponible(table.getDisponible());
        }
        return tableRepository.save(existante);
    }

    @Override
    public void supprimerTable(Long id) {
        TableRestaurant existante = getTableById(id);
        if (!reservationRepository.findByTableRestaurantId(id).isEmpty()) {
            throw new BadRequestException("Impossible de supprimer une table qui a des réservations");
        }
        tableRepository.delete(existante);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TableRestaurant> findTablesDisponibles() {
        return tableRepository.findByDisponibleTrue();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TableRestaurant> findTablesDisponiblesPourCapacite(Integer capacite) {
        return tableRepository.findByDisponibleTrueAndCapaciteGreaterThanEqual(capacite);
    }
}