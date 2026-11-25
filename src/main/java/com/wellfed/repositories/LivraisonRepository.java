package com.wellfed.repositories;

import com.wellfed.entities.Livraison;
import com.wellfed.entities.StatutLivraison;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LivraisonRepository extends JpaRepository<Livraison, Long> {

    List<Livraison> findByStatut(StatutLivraison statut);

    List<Livraison> findByLivreurId(Long livreurId);
}