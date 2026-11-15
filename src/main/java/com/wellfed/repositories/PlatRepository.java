package com.wellfed.repositories;

import com.wellfed.entities.Plat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PlatRepository extends JpaRepository<Plat, Long> {

    List<Plat> findByCategorieId(Long categorieId);

    List<Plat> findByPrixBetween(Double minPrix, Double maxPrix);

    List<Plat> findByDisponibleTrue();
}
