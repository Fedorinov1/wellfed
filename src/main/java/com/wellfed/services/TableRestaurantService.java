package com.wellfed.services;

import com.wellfed.entities.TableRestaurant;

import java.util.List;

public interface TableRestaurantService {

    TableRestaurant creerTable(TableRestaurant table);

    TableRestaurant getTableById(Long id);

    List<TableRestaurant> getAllTables();

    TableRestaurant modifierTable(Long id, TableRestaurant table);

    void supprimerTable(Long id);

    List<TableRestaurant> findTablesDisponibles();

    List<TableRestaurant> findTablesDisponiblesPourCapacite(Integer capacite);
}