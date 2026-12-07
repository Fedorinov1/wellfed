package com.wellfed.config;

import com.wellfed.entities.Categorie;
import com.wellfed.entities.Commande;
import com.wellfed.entities.Ingredient;
import com.wellfed.entities.LigneCommande;
import com.wellfed.entities.Livraison;
import com.wellfed.entities.Livreur;
import com.wellfed.entities.Plat;
import com.wellfed.entities.Reservation;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.StatutLivraison;
import com.wellfed.entities.StatutReservation;
import com.wellfed.entities.TableRestaurant;
import com.wellfed.entities.TypeCommande;
import com.wellfed.repositories.CategorieRepository;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.IngredientRepository;
import com.wellfed.repositories.LivraisonRepository;
import com.wellfed.repositories.LivreurRepository;
import com.wellfed.repositories.PlatRepository;
import com.wellfed.repositories.ReservationRepository;
import com.wellfed.repositories.TableRestaurantRepository;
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
    private final TableRestaurantRepository tableRestaurantRepository;
    private final ReservationRepository reservationRepository;
    private final LivreurRepository livreurRepository;
    private final LivraisonRepository livraisonRepository;
    private final IngredientRepository ingredientRepository;

    @Override
    @Transactional
    public void run(String... args) {
        LocalDateTime now = LocalDateTime.now();

        seedMenuAndCommandes(now);
        seedTablesAndReservations(now);
        seedLivreursAndLivraisons(now);
        seedIngredients();
    }

    private void seedMenuAndCommandes(LocalDateTime now) {
        if (categorieRepository.count() > 0 || commandeRepository.count() > 0) {
            log.info("Catalogue et commandes déjà initialisés, saut du peuplement menu/commandes.");
            return;
        }

        log.info("Peuplement des catégories, plats et commandes (prix en TND/DT)...");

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

        // 2. 12 Plats réalistes (tarifs en TND / DT)
        Plat saladeCesar = platRepository.save(Plat.builder()
                .nom("Salade César")
                .description("Poulet grillé, parmesan, croûtons")
                .prix(14.500)
                .disponible(true)
                .categorie(entrees)
                .build());
        Plat soupeOignon = platRepository.save(Plat.builder()
                .nom("Soupe à l'Oignon")
                .description("Gratinée au fromage emmental")
                .prix(11.000)
                .disponible(true)
                .categorie(entrees)
                .build());
        Plat bruschetta = platRepository.save(Plat.builder()
                .nom("Bruschetta Tomate Basilic")
                .description("Pain frotté à l'ail et tomates fraîches")
                .prix(9.500)
                .disponible(true)
                .categorie(entrees)
                .build());

        Plat burgerMaison = platRepository.save(Plat.builder()
                .nom("Burger Gourmet Maison")
                .description("Boeuf frais, cheddar affiné, frites maison")
                .prix(24.500)
                .disponible(true)
                .categorie(plats)
                .build());
        Plat paveSaumon = platRepository.save(Plat.builder()
                .nom("Pavé de Saumon Rôti")
                .description("Riz basmati et légumes de saison")
                .prix(34.000)
                .disponible(true)
                .categorie(plats)
                .build());
        Plat entrecoteGrillee = platRepository.save(Plat.builder()
                .nom("Entrecôte Grillée 300g")
                .description("Sauce poivre vert et pommes grenailles")
                .prix(42.500)
                .disponible(true)
                .categorie(plats)
                .build());
        Plat risottoChampignons = platRepository.save(Plat.builder()
                .nom("Risotto aux Champignons")
                .description("Crème de champignons et parmesan")
                .prix(26.000)
                .disponible(true)
                .categorie(plats)
                .build());

        Plat tiramisu = platRepository.save(Plat.builder()
                .nom("Tiramisu Traditionnel")
                .description("Café arabica et mascarpone crémeux")
                .prix(9.500)
                .disponible(true)
                .categorie(desserts)
                .build());
        Plat fondantChocolat = platRepository.save(Plat.builder()
                .nom("Fondant au Chocolat")
                .description("Coeur coulant, glace vanille")
                .prix(11.500)
                .disponible(true)
                .categorie(desserts)
                .build());
        Plat tarteTatin = platRepository.save(Plat.builder()
                .nom("Tarte Tatin Caramélisée")
                .description("Pommes caramélisées, crème fraîche")
                .prix(10.500)
                .disponible(true)
                .categorie(desserts)
                .build());

        Plat cafeEspresso = platRepository.save(Plat.builder()
                .nom("Café Espresso")
                .description("Pur arabica sélectionné")
                .prix(4.200)
                .disponible(true)
                .categorie(boissons)
                .build());
        Plat limonadeArtisanale = platRepository.save(Plat.builder()
                .nom("Limonade Artisanale")
                .description("Citron frais et menthe")
                .prix(6.500)
                .disponible(true)
                .categorie(boissons)
                .build());

        // 3. 6 Commandes réparties sur plusieurs dates et avec statuts variés
        seedCommande("Yasmine Ben Salah", "+216 22 114 580", TypeCommande.SUR_PLACE, StatutCommande.LIVREE, now.minusDays(5),
                List.of(new LigneItem(burgerMaison, 2), new LigneItem(limonadeArtisanale, 2), new LigneItem(tiramisu, 2)));

        seedCommande("Karim Bouazizi", "+216 55 320 411", TypeCommande.A_EMPORTER, StatutCommande.LIVREE, now.minusDays(3),
                List.of(new LigneItem(paveSaumon, 1), new LigneItem(soupeOignon, 1), new LigneItem(fondantChocolat, 1)));

        seedCommande("Ines Khelifi", "+216 98 640 215", TypeCommande.LIVRAISON, StatutCommande.LIVREE, now.minusDays(1),
                List.of(new LigneItem(burgerMaison, 3), new LigneItem(cafeEspresso, 3)));

        seedCommande("Mehdi Ayari", "+216 29 778 902", TypeCommande.SUR_PLACE, StatutCommande.PRETE, now.minusHours(4),
                List.of(new LigneItem(saladeCesar, 2), new LigneItem(risottoChampignons, 1), new LigneItem(tarteTatin, 2)));

        seedCommande("Sarra Jaziri", "+216 52 190 834", TypeCommande.A_EMPORTER, StatutCommande.EN_PREPARATION, now.minusHours(1),
                List.of(new LigneItem(entrecoteGrillee, 1), new LigneItem(bruschetta, 1)));

        seedCommande("Omar Trimech", "+216 24 503 771", TypeCommande.SUR_PLACE, StatutCommande.ANNULEE, now.minusDays(2),
                List.of(new LigneItem(burgerMaison, 1), new LigneItem(limonadeArtisanale, 1)));

        log.info("Catalogue et commandes peuplés : 4 catégories, 12 plats, 6 commandes.");
    }

    private void seedTablesAndReservations(LocalDateTime now) {
        List<TableRestaurant> tables;
        if (tableRestaurantRepository.count() == 0) {
            tables = tableRestaurantRepository.saveAll(List.of(
                    TableRestaurant.builder().numero(1).capacite(2).emplacement("Salle Principale").disponible(true).build(),
                    TableRestaurant.builder().numero(2).capacite(2).emplacement("Terrasse").disponible(true).build(),
                    TableRestaurant.builder().numero(3).capacite(4).emplacement("Salle Principale").disponible(false).build(),
                    TableRestaurant.builder().numero(4).capacite(4).emplacement("Salle Principale").disponible(true).build(),
                    TableRestaurant.builder().numero(5).capacite(4).emplacement("Terrasse").disponible(true).build(),
                    TableRestaurant.builder().numero(6).capacite(6).emplacement("Salle Principale").disponible(true).build(),
                    TableRestaurant.builder().numero(7).capacite(6).emplacement("Terrasse").disponible(true).build(),
                    TableRestaurant.builder().numero(8).capacite(8).emplacement("Salon VIP").disponible(false).build(),
                    TableRestaurant.builder().numero(9).capacite(8).emplacement("Salon VIP").disponible(true).build()
            ));
            log.info("Tables initialisées : {} tables.", tables.size());
        } else {
            tables = tableRestaurantRepository.findAll();
            log.info("Tables déjà initialisées, saut du peuplement des tables.");
        }

        if (reservationRepository.count() == 0 && !tables.isEmpty()) {
            TableRestaurant table3 = findTableByNumero(tables, 3, tables.get(0));
            TableRestaurant table5 = findTableByNumero(tables, 5, tables.get(0));
            TableRestaurant table8 = findTableByNumero(tables, 8, tables.get(0));

            reservationRepository.saveAll(List.of(
                    Reservation.builder()
                            .nomClient("Amel Chaabane")
                            .telephone("+216 22 910 345")
                            .nbPersonnes(4)
                            .dateHeure(now.plusHours(3))
                            .statut(StatutReservation.CONFIRMEE)
                            .tableRestaurant(table3)
                            .build(),
                    Reservation.builder()
                            .nomClient("Hichem Zouari")
                            .telephone("+216 54 620 118")
                            .nbPersonnes(7)
                            .dateHeure(now.plusDays(1).withHour(20).withMinute(0).withSecond(0).withNano(0))
                            .statut(StatutReservation.CONFIRMEE)
                            .tableRestaurant(table8)
                            .build(),
                    Reservation.builder()
                            .nomClient("Nour Haddad")
                            .telephone("+216 97 334 892")
                            .nbPersonnes(3)
                            .dateHeure(now.plusDays(2).withHour(13).withMinute(30).withSecond(0).withNano(0))
                            .statut(StatutReservation.EN_ATTENTE)
                            .tableRestaurant(table5)
                            .build()
            ));
            log.info("Réservations initialisées : 3 réservations.");
        }
    }

    private void seedLivreursAndLivraisons(LocalDateTime now) {
        List<Livreur> livreurs;
        if (livreurRepository.count() == 0) {
            livreurs = livreurRepository.saveAll(List.of(
                    Livreur.builder().nom("Youssef Ben Ali").telephone("+216 22 345 678").disponible(false).build(),
                    Livreur.builder().nom("Amine Trabelsi").telephone("+216 55 812 340").disponible(true).build(),
                    Livreur.builder().nom("Mehdi Gharbi").telephone("+216 98 410 225").disponible(true).build(),
                    Livreur.builder().nom("Sami Mansouri").telephone("+216 29 764 110").disponible(true).build()
            ));
            log.info("Livreurs initialisés : {} livreurs.", livreurs.size());
        } else {
            livreurs = livreurRepository.findAll();
            log.info("Livreurs déjà initialisés, saut du peuplement des livreurs.");
        }

        if (livraisonRepository.count() == 0 && livreurs.size() >= 2) {
            livraisonRepository.saveAll(List.of(
                    Livraison.builder()
                            .adresse("18 Avenue Habib Bourguiba, Tunis")
                            .dateCreation(now.minusMinutes(25))
                            .statut(StatutLivraison.EN_COURS)
                            .livreur(livreurs.get(0))
                            .build(),
                    Livraison.builder()
                            .adresse("42 Rue du Lac Biwa, Les Berges du Lac 1, Tunis")
                            .dateCreation(now.minusHours(3))
                            .statut(StatutLivraison.LIVREE)
                            .livreur(livreurs.get(1))
                            .build()
            ));
            log.info("Livraisons initialisées : 2 livraisons.");
        }
    }

    private void seedIngredients() {
        if (ingredientRepository.count() > 0) {
            log.info("Ingrédients déjà initialisés, saut du peuplement du stock.");
            return;
        }

        List<Plat> allPlats = platRepository.findAll();
        Plat burger = findPlatByNom(allPlats, "Burger Gourmet Maison");
        Plat salade = findPlatByNom(allPlats, "Salade César");
        Plat saumon = findPlatByNom(allPlats, "Pavé de Saumon Rôti");

        List<Ingredient> ingredients = new ArrayList<>(List.of(
                // 3 ingrédients volontairement sous le seuil d'alerte pour le @Scheduled StockScheduler
                Ingredient.builder().nom("Filet de saumon").unite("kg").quantiteStock(1.5).seuilAlerte(4.0).build(),
                Ingredient.builder().nom("Huile d'olive extra vierge").unite("L").quantiteStock(2.0).seuilAlerte(5.0).build(),
                Ingredient.builder().nom("Fromage Mozzarella").unite("kg").quantiteStock(2.5).seuilAlerte(3.0).build(),
                // Stock normal (> seuilAlerte)
                Ingredient.builder().nom("Viande hachée boeuf").unite("kg").quantiteStock(18.0).seuilAlerte(5.0).build(),
                Ingredient.builder().nom("Blanc de poulet").unite("kg").quantiteStock(14.5).seuilAlerte(4.0).build(),
                Ingredient.builder().nom("Entrecôte de boeuf").unite("kg").quantiteStock(12.0).seuilAlerte(3.5).build(),
                Ingredient.builder().nom("Tomates fraîches").unite("kg").quantiteStock(22.0).seuilAlerte(6.0).build(),
                Ingredient.builder().nom("Laitue romaine").unite("pièces").quantiteStock(30.0).seuilAlerte(8.0).build(),
                Ingredient.builder().nom("Oignons jaunes").unite("kg").quantiteStock(16.0).seuilAlerte(4.0).build(),
                Ingredient.builder().nom("Pommes de terre").unite("kg").quantiteStock(35.0).seuilAlerte(10.0).build(),
                Ingredient.builder().nom("Riz basmati").unite("kg").quantiteStock(20.0).seuilAlerte(5.0).build(),
                Ingredient.builder().nom("Crème fraîche liquide").unite("L").quantiteStock(9.5).seuilAlerte(3.0).build(),
                Ingredient.builder().nom("Beurre doux").unite("kg").quantiteStock(7.0).seuilAlerte(2.0).build(),
                Ingredient.builder().nom("Citrons frais").unite("pièces").quantiteStock(65.0).seuilAlerte(15.0).build(),
                Ingredient.builder().nom("Oeufs frais").unite("pièces").quantiteStock(120.0).seuilAlerte(30.0).build(),
                Ingredient.builder().nom("Farine de blé").unite("kg").quantiteStock(25.0).seuilAlerte(6.0).build()
        ));

        if (saumon != null) {
            ingredients.get(0).getPlats().add(saumon);
        }
        if (burger != null) {
            ingredients.get(3).getPlats().add(burger);
            ingredients.get(6).getPlats().add(burger);
        }
        if (salade != null) {
            ingredients.get(4).getPlats().add(salade);
            ingredients.get(7).getPlats().add(salade);
        }

        ingredientRepository.saveAll(ingredients);
        log.info("Ingrédients initialisés : {} ingrédients (dont 3 sous le seuil d'alerte).", ingredients.size());
    }

    private TableRestaurant findTableByNumero(List<TableRestaurant> tables, int numero, TableRestaurant fallback) {
        return tables.stream()
                .filter(t -> Integer.valueOf(numero).equals(t.getNumero()))
                .findFirst()
                .orElse(fallback);
    }

    private Plat findPlatByNom(List<Plat> plats, String nom) {
        return plats.stream()
                .filter(p -> nom.equalsIgnoreCase(p.getNom()))
                .findFirst()
                .orElse(null);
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
