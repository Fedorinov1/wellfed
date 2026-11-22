package com.wellfed.services;

import com.wellfed.entities.Ingredient;

import java.util.List;

public interface IngredientService {

    Ingredient creerIngredient(Ingredient ingredient);

    Ingredient getIngredientById(Long id);

    List<Ingredient> getAllIngredients();

    Ingredient modifierIngredient(Long id, Ingredient ingredient);

    void supprimerIngredient(Long id);

    List<Ingredient> rechercherParNom(String nom);

    List<Ingredient> findIngredientsStockBas();

    List<Ingredient> findIngredientsByPlat(Long platId);

    Ingredient ajouterAuPlat(Long ingredientId, Long platId);

    Ingredient retirerDuPlat(Long ingredientId, Long platId);
}