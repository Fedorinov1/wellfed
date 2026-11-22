package com.wellfed.services;

import com.wellfed.entities.Livraison;
import com.wellfed.entities.StatutLivraison;

import java.util.List;

public interface LivraisonService {

    Livraison creerLivraison(Livraison livraison);

    Livraison getLivraisonById(Long id);

    List<Livraison> getAllLivraisons();

    Livraison modifierLivraison(Long id, Livraison livraison);

    void supprimerLivraison(Long id);

    List<Livraison> findLivraisonsByStatut(StatutLivraison statut);

    List<Livraison> findLivraisonsByLivreur(Long livreurId);

    Livraison changerStatut(Long id, StatutLivraison statut);

    Livraison affecterLivreur(Long livraisonId, Long livreurId);

    Livraison desaffecterLivreur(Long livraisonId);
}