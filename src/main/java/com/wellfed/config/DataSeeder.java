package com.wellfed.config;

import com.wellfed.entities.Categorie;
import com.wellfed.entities.Commande;
import com.wellfed.entities.LigneCommande;
import com.wellfed.entities.Plat;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import com.wellfed.repositories.CategorieRepository;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.PlatRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Component
@Profile("!test")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final CategorieRepository categorieRepository;
    private final PlatRepository platRepository;
    private final CommandeRepository commandeRepository;

    @Override
    @Transactional
    public void run(String... args) {
        if (categorieRepository.count() > 0 || commandeRepository.count() > 0) {
            log.info("Base de données déjà initialisée, saut du DataSeeder.");
            return;
        }

        log.info("Démarrage du peuplement initial des données de démonstration...");

        // 1. Catégories (Entrées, Plats, Desserts, Boissons)
        Categorie entrees = categorieRepository.save(Categorie.builder()
                .nom("Entrées")
                .description("Entrées fraîches et mises en bouche")
                .build());
        Categorie plats = categorieRepository.save(Categorie.builder()
                .nom("Plats")
                .description("Plats de résistance gourmands")
                .build());
        Categorie desserts = categorieRepository.save(Categorie.builder()
                .nom("Desserts")
                .description("Douceurs sucrées de la maison")
                .build());
        Categorie boissons = categorieRepository.save(Categorie.builder()
                .nom("Boissons")
                .description("Boissons fraîches et chaudes")
                .build());

        // 2. 12 Plats réalistes
        Plat saladeCesar = platRepository.save(Plat.builder()
                .nom("Salade César")
                .description("Poulet grillé, parmesan, croûtons")
                .prix(11.50)
                .disponible(true)
                .categorie(entrees)
                .build());
        Plat soupeOignon = platRepository.save(Plat.builder()
                .nom("Soupe à l'Oignon")
                .description("Gratinée au fromage emmental")
                .prix(8.50)
                .disponible(true)
                .categorie(entrees)
                .build());
        Plat bruschetta = platRepository.save(Plat.builder()
                .nom("Bruschetta Tomate Basilic")
                .description("Pain frotté à l'ail et tomates fraîches")
                .prix(7.00)
                .disponible(true)
                .categorie(entrees)
                .build());

        Plat burgerMaison = platRepository.save(Plat.builder()
                .nom("Burger Gourmet Maison")
                .description("Boeuf charolais, cheddar affiné, frites")
                .prix(16.50)
                .disponible(true)
                .categorie(plats)
                .build());
        Plat paveSaumon = platRepository.save(Plat.builder()
                .nom("Pavé de Saumon Rôti")
                .description("Riz basmati et légumes de saison")
                .prix(18.00)
                .disponible(true)
                .categorie(plats)
                .build());
        Plat entrecoteGrillee = platRepository.save(Plat.builder()
                .nom("Entrecôte Grillée 300g")
                .description("Sauce poivre vert et pommes grenailles")
                .prix(22.00)
                .disponible(true)
                .categorie(plats)
                .build());
        Plat risottoChampignons = platRepository.save(Plat.builder()
                .nom("Risotto aux Champignons")
                .description("Crème de truffe et parmesan")
                .prix(15.00)
                .disponible(true)
                .categorie(plats)
                .build());

        Plat tiramisu = platRepository.save(Plat.builder()
                .nom("Tiramisu Traditionnel")
                .description("Café arabica et mascarpone crémeux")
                .prix(6.50)
                .disponible(true)
                .categorie(desserts)
                .build());
        Plat fondantChocolat = platRepository.save(Plat.builder()
                .nom("Fondant au Chocolat")
                .description("Coeur coulant, glace vanille bourbon")
                .prix(7.50)
                .disponible(true)
                .categorie(desserts)
                .build());
        Plat tarteTatin = platRepository.save(Plat.builder()
                .nom("Tarte Tatin Caramélisée")
                .description("Pommes caramélisées, crème fraîche")
                .prix(7.00)
                .disponible(true)
                .categorie(desserts)
                .build());

        Plat cafeEspresso = platRepository.save(Plat.builder()
                .nom("Café Espresso")
                .description("Pur arabica sélectionné")
                .prix(2.50)
                .disponible(true)
                .categorie(boissons)
                .build());
        Plat limonadeArtisanale = platRepository.save(Plat.builder()
                .nom("Limonade Artisanale")
                .description("Citron bio et menthe fraîche")
                .prix(4.50)
                .disponible(true)
                .categorie(boissons)
                .build());

        // 3. 6 Commandes réparties sur plusieurs dates et avec statuts variés
        LocalDateTime now = LocalDateTime.now();
        seedCommande("Jean Dupont", "0611223344", TypeCommande.SUR_PLACE, StatutCommande.LIVREE, now.minusDays(5),
                List.of(new LigneItem(burgerMaison, 2), new LigneItem(limonadeArtisanale, 2), new LigneItem(tiramisu, 2)));

        seedCommande("Alice Bernard", "0622334455", TypeCommande.A_EMPORTER, StatutCommande.LIVREE, now.minusDays(3),
                List.of(new LigneItem(paveSaumon, 1), new LigneItem(soupeOignon, 1), new LigneItem(fondantChocolat, 1)));

        seedCommande("Marc Dubois", "0633445566", TypeCommande.LIVRAISON, StatutCommande.LIVREE, now.minusDays(1),
                List.of(new LigneItem(burgerMaison, 3), new LigneItem(cafeEspresso, 3)));

        seedCommande("Claire Petit", "0644556677", TypeCommande.SUR_PLACE, StatutCommande.PRETE, now.minusHours(4),
                List.of(new LigneItem(saladeCesar, 2), new LigneItem(risottoChampignons, 1), new LigneItem(tarteTatin, 2)));

        seedCommande("Thomas Roux", "0655667788", TypeCommande.A_EMPORTER, StatutCommande.EN_PREPARATION, now.minusHours(1),
                List.of(new LigneItem(entrecoteGrillee, 1), new LigneItem(bruschetta, 1)));

        seedCommande("Emma Leroy", "0666778899", TypeCommande.SUR_PLACE, StatutCommande.ANNULEE, now.minusDays(2),
                List.of(new LigneItem(burgerMaison, 1), new LigneItem(limonadeArtisanale, 1)));

        log.info("Initialisation des données terminée avec succès : 4 catégories, 12 plats, 6 commandes.");
    }

    private void seedCommande(String client, String tel, TypeCommande type, StatutCommande statut,
                              LocalDateTime date, List<LigneItem> items) {
        Commande commande = Commande.builder()
                .nomClient(client)
                .telephoneClient(tel)
                .typeCommande(type)
                .statut(statut)
                .dateHeureCommande(date)
                .lignesCommande(new ArrayList<>())
                .build();

        double total = 0.0;
        for (LigneItem item : items) {
            double sousTotal = item.plat().getPrix() * item.quantite();
            total += sousTotal;
            commande.getLignesCommande().add(LigneCommande.builder()
                    .commande(commande)
                    .plat(item.plat())
                    .quantite(item.quantite())
                    .prixUnitaire(item.plat().getPrix())
                    .sousTotal(sousTotal)
                    .build());
        }
        commande.setTotal(total);
        commandeRepository.save(commande);
    }

    private record LigneItem(Plat plat, int quantite) {}
}
