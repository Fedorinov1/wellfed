package com.wellfed.services;

import com.wellfed.entities.Commande;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;

import java.time.LocalDateTime;
import java.util.List;

public interface CommandeService {

    Commande creerCommande(Commande commande);

    Commande getCommandeById(Long id);

    List<Commande> getAllCommandes();

    Commande modifierStatutCommande(Long id, StatutCommande statut);

    Commande ajouterLigneCommande(Long commandeId, Long platId, int quantite);

    Commande supprimerLigneCommande(Long commandeId, Long ligneId);

    List<Commande> findCommandesByDateRange(LocalDateTime debut, LocalDateTime fin);

    List<Commande> findCommandesByStatut(StatutCommande statut);

    List<Commande> findCommandesByNomClient(String nomClient);

    List<Commande> findCommandesByType(TypeCommande typeCommande);
}
