package com.wellfed.services;

import com.wellfed.entities.Livreur;

import java.util.List;

public interface LivreurService {

    Livreur creerLivreur(Livreur livreur);

    Livreur getLivreurById(Long id);

    List<Livreur> getAllLivreurs();

    Livreur modifierLivreur(Long id, Livreur livreur);

    void supprimerLivreur(Long id);

    List<Livreur> findLivreursDisponibles();
}