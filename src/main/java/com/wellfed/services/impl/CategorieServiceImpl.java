package com.wellfed.services.impl;

import com.wellfed.entities.Categorie;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.CategorieRepository;
import com.wellfed.services.CategorieService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class CategorieServiceImpl implements CategorieService {

    private final CategorieRepository categorieRepository;

    @Override
    public Categorie creerCategorie(Categorie categorie) {
        return categorieRepository.save(categorie);
    }

    @Override
    @Transactional(readOnly = true)
    public Categorie getCategorieById(Long id) {
        return categorieRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Catégorie non trouvée avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Categorie> getAllCategories() {
        return categorieRepository.findAll();
    }

    @Override
    public Categorie modifierCategorie(Long id, Categorie categorie) {
        Categorie existante = getCategorieById(id);
        existante.setNom(categorie.getNom());
        existante.setDescription(categorie.getDescription());
        return categorieRepository.save(existante);
    }

    @Override
    public void supprimerCategorie(Long id) {
        Categorie existante = getCategorieById(id);
        categorieRepository.delete(existante);
    }
}
