package com.wellfed.services;

import com.wellfed.entities.Categorie;

import java.util.List;

public interface CategorieService {

    Categorie creerCategorie(Categorie categorie);

    Categorie getCategorieById(Long id);

    List<Categorie> getAllCategories();

    Categorie modifierCategorie(Long id, Categorie categorie);

    void supprimerCategorie(Long id);
}
