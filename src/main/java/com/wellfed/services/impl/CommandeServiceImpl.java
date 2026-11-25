package com.wellfed.services.impl;

import com.wellfed.entities.Commande;
import com.wellfed.entities.LigneCommande;
import com.wellfed.entities.Plat;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.PlatRepository;
import com.wellfed.services.CommandeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
@RequiredArgsConstructor
public class CommandeServiceImpl implements CommandeService {

    private final CommandeRepository commandeRepository;
    private final PlatRepository platRepository;

    @Override
    public Commande creerCommande(Commande commande) {
        if (commande.getDateHeureCommande() == null) {
            commande.setDateHeureCommande(LocalDateTime.now());
        }
        if (commande.getStatut() == null) {
            commande.setStatut(StatutCommande.EN_ATTENTE);
        }

        double totalCalcule = 0.0;
        if (commande.getLignesCommande() != null) {
            for (LigneCommande ligne : commande.getLignesCommande()) {
                if (ligne.getQuantite() == null || ligne.getQuantite() <= 0) {
                    throw new IllegalArgumentException("La quantité de chaque ligne doit être strictement positive");
                }
                Long platId = ligne.getPlat() != null ? ligne.getPlat().getId() : null;
                if (platId == null) {
                    throw new IllegalArgumentException("L'identifiant du plat est obligatoire pour chaque ligne");
                }
                Plat plat = platRepository.findById(platId)
                        .orElseThrow(() -> new EntityNotFoundException("Plat non trouvé avec l'id: " + platId));

                if (!Boolean.TRUE.equals(plat.getDisponible())) {
                    throw new IllegalStateException("Le plat '" + plat.getNom() + "' n'est pas disponible actuellement");
                }

                ligne.setPlat(plat);
                ligne.setCommande(commande);
                ligne.setPrixUnitaire(plat.getPrix());
                ligne.setSousTotal(ligne.getPrixUnitaire() * ligne.getQuantite());
                totalCalcule += ligne.getSousTotal();
            }
        }
        commande.setTotal(totalCalcule);
        return commandeRepository.save(commande);
    }

    @Override
    @Transactional(readOnly = true)
    public Commande getCommandeById(Long id) {
        return commandeRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Commande non trouvée avec l'id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Commande> getAllCommandes() {
        return commandeRepository.findAll();
    }

    @Override
    public Commande modifierStatutCommande(Long id, StatutCommande statut) {
        Commande commande = getCommandeById(id);
        commande.setStatut(statut);
        return commandeRepository.save(commande);
    }

    @Override
    public Commande ajouterLigneCommande(Long commandeId, Long platId, int quantite) {
        if (quantite <= 0) {
            throw new IllegalArgumentException("La quantité à ajouter doit être strictement positive");
        }
        Commande commande = getCommandeById(commandeId);
        if (commande.getStatut() != StatutCommande.EN_ATTENTE) {
            throw new IllegalStateException("Impossible de modifier une commande avec le statut: " + commande.getStatut());
        }

        Plat plat = platRepository.findById(platId)
                .orElseThrow(() -> new EntityNotFoundException("Plat non trouvé avec l'id: " + platId));

        if (!Boolean.TRUE.equals(plat.getDisponible())) {
            throw new IllegalStateException("Le plat '" + plat.getNom() + "' n'est pas disponible actuellement");
        }

        if (commande.getLignesCommande() == null) {
            commande.setLignesCommande(new ArrayList<>());
        }

        Optional<LigneCommande> ligneExistante = commande.getLignesCommande().stream()
                .filter(l -> l.getPlat() != null && l.getPlat().getId().equals(platId))
                .findFirst();

        if (ligneExistante.isPresent()) {
            LigneCommande ligne = ligneExistante.get();
            ligne.setQuantite(ligne.getQuantite() + quantite);
            ligne.setSousTotal(ligne.getPrixUnitaire() * ligne.getQuantite());
        } else {
            LigneCommande nouvelleLigne = LigneCommande.builder()
                    .commande(commande)
                    .plat(plat)
                    .quantite(quantite)
                    .prixUnitaire(plat.getPrix())
                    .sousTotal(plat.getPrix() * quantite)
                    .build();
            commande.getLignesCommande().add(nouvelleLigne);
        }

        recalculerTotal(commande);
        return commandeRepository.save(commande);
    }

    @Override
    public Commande supprimerLigneCommande(Long commandeId, Long ligneId) {
        Commande commande = getCommandeById(commandeId);
        if (commande.getStatut() != StatutCommande.EN_ATTENTE) {
            throw new IllegalStateException("Impossible de modifier une commande avec le statut: " + commande.getStatut());
        }

        if (commande.getLignesCommande() == null) {
            throw new EntityNotFoundException("Ligne de commande non trouvée avec l'id: " + ligneId);
        }

        LigneCommande ligneASupprimer = commande.getLignesCommande().stream()
                .filter(l -> l.getId() != null && l.getId().equals(ligneId))
                .findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Ligne de commande non trouvée avec l'id: " + ligneId));

        commande.getLignesCommande().remove(ligneASupprimer);
        recalculerTotal(commande);
        return commandeRepository.save(commande);
    }

    private void recalculerTotal(Commande commande) {
        double total = 0.0;
        if (commande.getLignesCommande() != null) {
            total = commande.getLignesCommande().stream()
                    .mapToDouble(LigneCommande::getSousTotal)
                    .sum();
        }
        commande.setTotal(total);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Commande> findCommandesByDateRange(LocalDateTime debut, LocalDateTime fin) {
        return commandeRepository.findByDateHeureCommandeBetween(debut, fin);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Commande> findCommandesByStatut(StatutCommande statut) {
        return commandeRepository.findByStatut(statut);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Commande> findCommandesByNomClient(String nomClient) {
        return commandeRepository.findByNomClientContainingIgnoreCase(nomClient);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Commande> findCommandesByType(TypeCommande typeCommande) {
        return commandeRepository.findByTypeCommande(typeCommande);
    }
}
