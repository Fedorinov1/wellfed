package com.wellfed.repositories;

import com.wellfed.dto.RevenuStatsDTO;
import com.wellfed.dto.StatutCommandeDTO;
import com.wellfed.dto.TopPlatDTO;
import com.wellfed.entities.Commande;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CommandeRepository extends JpaRepository<Commande, Long> {

    List<Commande> findByDateHeureCommandeBetween(LocalDateTime debut, LocalDateTime fin);

    List<Commande> findByStatut(StatutCommande statut);

    List<Commande> findByNomClientContainingIgnoreCase(String nomClient);

    List<Commande> findByTypeCommande(TypeCommande typeCommande);

    @Query("SELECT new com.wellfed.dto.RevenuStatsDTO(COALESCE(SUM(c.total), 0.0), COUNT(c)) FROM Commande c")
    RevenuStatsDTO getRevenuGlobal();

    @Query("SELECT new com.wellfed.dto.RevenuStatsDTO(COALESCE(SUM(c.total), 0.0), COUNT(c)) " +
           "FROM Commande c WHERE c.dateHeureCommande BETWEEN :debut AND :fin")
    RevenuStatsDTO getRevenuBetweenDates(@Param("debut") LocalDateTime debut, @Param("fin") LocalDateTime fin);

    @Query("SELECT new com.wellfed.dto.TopPlatDTO(lc.plat.nom, SUM(lc.quantite), SUM(lc.sousTotal)) " +
           "FROM Commande c JOIN c.lignesCommande lc " +
           "GROUP BY lc.plat.id, lc.plat.nom " +
           "ORDER BY SUM(lc.quantite) DESC")
    List<TopPlatDTO> findTopPlats(Pageable pageable);

    @Query("SELECT new com.wellfed.dto.StatutCommandeDTO(c.statut, COUNT(c)) " +
           "FROM Commande c GROUP BY c.statut")
    List<StatutCommandeDTO> countCommandesParStatut();
}
