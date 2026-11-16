package com.wellfed.repositories;

import com.wellfed.entities.TableRestaurant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TableRestaurantRepository extends JpaRepository<TableRestaurant, Long> {

    List<TableRestaurant> findByDisponibleTrue();

    List<TableRestaurant> findByCapaciteGreaterThanEqual(Integer capacite);

    List<TableRestaurant> findByDisponibleTrueAndCapaciteGreaterThanEqual(Integer capacite);

    boolean existsByNumero(Integer numero);
}