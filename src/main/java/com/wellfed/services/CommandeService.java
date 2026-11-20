package com.wellfed.services;

import com.wellfed.entities.Commande;
import com.wellfed.entities.StatutCommande;

import java.util.List;

public interface CommandeService {

    Commande creerCommande(Commande commande);

    Commande getCommandeById(Long id);

    List<Commande> getAllCommandes();

    Commande modifierStatutCommande(Long id, StatutCommande statut);
}
