package com.wellfed.services.impl;

import com.wellfed.entities.Livraison;
import com.wellfed.entities.Livreur;
import com.wellfed.entities.StatutLivraison;
import com.wellfed.exceptions.BadRequestException;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.LivraisonRepository;
import com.wellfed.repositories.LivreurRepository;
import com.wellfed.services.LivraisonService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class LivraisonServiceImpl implements LivraisonService {

    private final LivraisonRepository livraisonRepository;
    private final LivreurRepository livreurRepository;

    @Override
    public Livraison creerLivraison(Livraison livraison) {
        livraison.setStatut(StatutLivraison.EN_ATTENTE);
        livraison.setLivreur(null);
        return livraisonRepository.save(livraison);
    }

    @Override
    @Transactional(readOnly = true)
    public Livraison getLivraisonById(Long id) {
        return livraisonRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Livraison non trouvée avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Livraison> getAllLivraisons() {
        return livraisonRepository.findAll();
    }

    @Override
    public Livraison modifierLivraison(Long id, Livraison livraison) {
        Livraison existante = getLivraisonById(id);
        existante.setAdresse(livraison.getAdresse());
        return livraisonRepository.save(existante);
    }

    @Override
    public void supprimerLivraison(Long id) {
        Livraison existante = getLivraisonById(id);
        libererLivreur(existante);
        livraisonRepository.delete(existante);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Livraison> findLivraisonsByStatut(StatutLivraison statut) {
        return livraisonRepository.findByStatut(statut);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Livraison> findLivraisonsByLivreur(Long livreurId) {
        return livraisonRepository.findByLivreurId(livreurId);
    }

    @Override
    public Livraison changerStatut(Long id, StatutLivraison statut) {
        Livraison livraison = getLivraisonById(id);
        if (statut == StatutLivraison.EN_COURS && livraison.getLivreur() == null) {
            throw new BadRequestException("Impossible de démarrer une livraison sans livreur");
        }
        livraison.setStatut(statut);
        if (statut == StatutLivraison.LIVREE) {
            libererLivreur(livraison);
        }
        return livraisonRepository.save(livraison);
    }

    @Override
    public Livraison affecterLivreur(Long livraisonId, Long livreurId) {
        Livraison livraison = getLivraisonById(livraisonId);
        Livreur livreur = livreurRepository.findById(livreurId)
                .orElseThrow(() -> new EntityNotFoundException("Livreur non trouvé avec l'id: " + livreurId));
        if (!Boolean.TRUE.equals(livreur.getDisponible())) {
            throw new BadRequestException("Le livreur " + livreur.getNom() + " n'est pas disponible");
        }
        libererLivreur(livraison);
        livreur.setDisponible(false);
        livreurRepository.save(livreur);
        livraison.setLivreur(livreur);
        return livraisonRepository.save(livraison);
    }

    @Override
    public Livraison desaffecterLivreur(Long livraisonId) {
        Livraison livraison = getLivraisonById(livraisonId);
        libererLivreur(livraison);
        livraison.setLivreur(null);
        return livraisonRepository.save(livraison);
    }

    private void libererLivreur(Livraison livraison) {
        Livreur ancien = livraison.getLivreur();
        if (ancien != null) {
            ancien.setDisponible(true);
            livreurRepository.save(ancien);
        }
    }
}