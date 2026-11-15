package com.wellfed.services;

import com.wellfed.entities.Plat;

import java.util.List;

public interface PlatService {

    Plat creerPlat(Plat plat);

    Plat getPlatById(Long id);

    List<Plat> getAllPlats();

    Plat modifierPlat(Long id, Plat plat);

    void supprimerPlat(Long id);

    List<Plat> findPlatsByCategorie(Long categorieId);

    List<Plat> findPlatsByPrixBetween(Double minPrix, Double maxPrix);

    List<Plat> findPlatsDisponibles();

    Plat affecterPlatACategorie(Long platId, Long categorieId);

    Plat desaffecterPlatDeCategorie(Long platId);
}
