package com.wellfed.services.impl;

import com.wellfed.entities.Ingredient;
import com.wellfed.entities.Plat;
import com.wellfed.exceptions.BadRequestException;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.IngredientRepository;
import com.wellfed.repositories.PlatRepository;
import com.wellfed.services.IngredientService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class IngredientServiceImpl implements IngredientService {

    private final IngredientRepository ingredientRepository;
    private final PlatRepository platRepository;

    @Override
    public Ingredient creerIngredient(Ingredient ingredient) {
        return ingredientRepository.save(ingredient);
    }

    @Override
    @Transactional(readOnly = true)
    public Ingredient getIngredientById(Long id) {
        return ingredientRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Ingrédient non trouvé avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Ingredient> getAllIngredients() {
        return ingredientRepository.findAll();
    }

    @Override
    public Ingredient modifierIngredient(Long id, Ingredient ingredient) {
        Ingredient existant = getIngredientById(id);
        existant.setNom(ingredient.getNom());
        existant.setUnite(ingredient.getUnite());
        existant.setQuantiteStock(ingredient.getQuantiteStock());
        existant.setSeuilAlerte(ingredient.getSeuilAlerte());
        return ingredientRepository.save(existant);
    }

    @Override
    public void supprimerIngredient(Long id) {
        Ingredient existant = getIngredientById(id);
        ingredientRepository.delete(existant);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Ingredient> rechercherParNom(String nom) {
        return ingredientRepository.findByNomContainingIgnoreCase(nom);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Ingredient> findIngredientsStockBas() {
        return ingredientRepository.findIngredientsStockBas();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Ingredient> findIngredientsByPlat(Long platId) {
        return ingredientRepository.findByPlatId(platId);
    }

    @Override
    public Ingredient ajouterAuPlat(Long ingredientId, Long platId) {
        Ingredient ingredient = getIngredientById(ingredientId);
        Plat plat = platRepository.findById(platId)
                .orElseThrow(() -> new EntityNotFoundException("Plat non trouvé avec l'id: " + platId));
        boolean dejaLie = ingredient.getPlats().stream().anyMatch(p -> p.getId().equals(platId));
        if (dejaLie) {
            throw new BadRequestException("L'ingrédient est déjà associé à ce plat");
        }
        ingredient.getPlats().add(plat);
        return ingredientRepository.save(ingredient);
    }

    @Override
    public Ingredient retirerDuPlat(Long ingredientId, Long platId) {
        Ingredient ingredient = getIngredientById(ingredientId);
        boolean retire = ingredient.getPlats().removeIf(p -> p.getId().equals(platId));
        if (!retire) {
            throw new BadRequestException("L'ingrédient n'est pas associé à ce plat");
        }
        return ingredientRepository.save(ingredient);
    }
}