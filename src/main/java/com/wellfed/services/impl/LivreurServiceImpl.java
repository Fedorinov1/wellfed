package com.wellfed.services.impl;

import com.wellfed.entities.Livreur;
import com.wellfed.exceptions.BadRequestException;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.LivraisonRepository;
import com.wellfed.repositories.LivreurRepository;
import com.wellfed.services.LivreurService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class LivreurServiceImpl implements LivreurService {

    private final LivreurRepository livreurRepository;
    private final LivraisonRepository livraisonRepository;

    @Override
    public Livreur creerLivreur(Livreur livreur) {
        return livreurRepository.save(livreur);
    }

    @Override
    @Transactional(readOnly = true)
    public Livreur getLivreurById(Long id) {
        return livreurRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Livreur non trouvé avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Livreur> getAllLivreurs() {
        return livreurRepository.findAll();
    }

    @Override
    public Livreur modifierLivreur(Long id, Livreur livreur) {
        Livreur existant = getLivreurById(id);
        existant.setNom(livreur.getNom());
        existant.setTelephone(livreur.getTelephone());
        if (livreur.getDisponible() != null) {
            existant.setDisponible(livreur.getDisponible());
        }
        return livreurRepository.save(existant);
    }

    @Override
    public void supprimerLivreur(Long id) {
        Livreur existant = getLivreurById(id);
        if (!livraisonRepository.findByLivreurId(id).isEmpty()) {
            throw new BadRequestException("Impossible de supprimer un livreur qui a des livraisons");
        }
        livreurRepository.delete(existant);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Livreur> findLivreursDisponibles() {
        return livreurRepository.findByDisponibleTrue();
    }
}