package com.wellfed.services.impl;

import com.wellfed.entities.Categorie;
import com.wellfed.entities.Plat;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.CategorieRepository;
import com.wellfed.repositories.PlatRepository;
import com.wellfed.services.PlatService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class PlatServiceImpl implements PlatService {

    private final PlatRepository platRepository;
    private final CategorieRepository categorieRepository;

    @Override
    public Plat creerPlat(Plat plat) {
        return platRepository.save(plat);
    }

    @Override
    @Transactional(readOnly = true)
    public Plat getPlatById(Long id) {
        return platRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Plat non trouvé avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Plat> getAllPlats() {
        return platRepository.findAll();
    }

    @Override
    public Plat modifierPlat(Long id, Plat plat) {
        Plat existant = getPlatById(id);
        existant.setNom(plat.getNom());
        existant.setDescription(plat.getDescription());
        existant.setPrix(plat.getPrix());
        if (plat.getDisponible() != null) {
            existant.setDisponible(plat.getDisponible());
        }
        return platRepository.save(existant);
    }

    @Override
    public void supprimerPlat(Long id) {
        Plat existant = getPlatById(id);
        platRepository.delete(existant);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Plat> findPlatsByCategorie(Long categorieId) {
        return platRepository.findByCategorieId(categorieId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Plat> findPlatsByPrixBetween(Double minPrix, Double maxPrix) {
        return platRepository.findByPrixBetween(minPrix, maxPrix);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Plat> findPlatsDisponibles() {
        return platRepository.findByDisponibleTrue();
    }

    @Override
    public Plat affecterPlatACategorie(Long platId, Long categorieId) {
        Plat plat = getPlatById(platId);
        Categorie categorie = categorieRepository.findById(categorieId)
                .orElseThrow(() -> new EntityNotFoundException("Catégorie non trouvée avec l'id: " + categorieId));
        plat.setCategorie(categorie);
        return platRepository.save(plat);
    }

    @Override
    public Plat desaffecterPlatDeCategorie(Long platId) {
        Plat plat = getPlatById(platId);
        plat.setCategorie(null);
        return platRepository.save(plat);
    }
}
