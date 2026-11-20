package com.wellfed.services.impl;

import com.wellfed.entities.Commande;
import com.wellfed.entities.LigneCommande;
import com.wellfed.entities.Plat;
import com.wellfed.entities.StatutCommande;
import com.wellfed.exceptions.EntityNotFoundException;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.PlatRepository;
import com.wellfed.services.CommandeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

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
                Long platId = ligne.getPlat() != null ? ligne.getPlat().getId() : null;
                if (platId == null) {
                    throw new IllegalArgumentException("L'identifiant du plat est obligatoire pour chaque ligne");
                }
                Plat plat = platRepository.findById(platId)
                        .orElseThrow(() -> new EntityNotFoundException("Plat non trouvé avec l'id: " + platId));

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
}
