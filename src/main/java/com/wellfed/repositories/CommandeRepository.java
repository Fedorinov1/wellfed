package com.wellfed.repositories;

import com.wellfed.entities.Commande;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CommandeRepository extends JpaRepository<Commande, Long> {

    List<Commande> findByDateHeureCommandeBetween(LocalDateTime debut, LocalDateTime fin);

    List<Commande> findByStatut(StatutCommande statut);

    List<Commande> findByNomClientContainingIgnoreCase(String nomClient);

    List<Commande> findByTypeCommande(TypeCommande typeCommande);
}
