package com.wellfed.controllers;

import com.wellfed.entities.Commande;
import com.wellfed.entities.LigneCommande;
import com.wellfed.entities.Plat;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import com.wellfed.repositories.CategorieRepository;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.PlatRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.ArrayList;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AnalyticsControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CommandeRepository commandeRepository;

    @Autowired
    private PlatRepository platRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @BeforeEach
    void setUp() {
        commandeRepository.deleteAll();
        platRepository.deleteAll();
        categorieRepository.deleteAll();
    }

    private Commande createTestCommande(String nomClient, StatutCommande statut, Double total, LocalDateTime dateHeure) {
        Commande commande = Commande.builder()
                .nomClient(nomClient)
                .telephoneClient("0612345678")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(statut)
                .total(total)
                .dateHeureCommande(dateHeure)
                .lignesCommande(new ArrayList<>())
                .build();
        return commandeRepository.save(commande);
    }

    @Test
    @DisplayName("GET /api/analytics/chiffre-affaires - Total global sans filtre de dates")
    void shouldReturnGlobalRevenue() throws Exception {
        createTestCommande("Client 1", StatutCommande.LIVREE, 50.0, LocalDateTime.now());
        createTestCommande("Client 2", StatutCommande.LIVREE, 30.0, LocalDateTime.now());

        mockMvc.perform(get("/api/analytics/chiffre-affaires"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenu", is(80.0)))
                .andExpect(jsonPath("$.nombreCommandes", is(2)));
    }

    @Test
    @DisplayName("GET /api/analytics/chiffre-affaires - Filtrage par plage de dates")
    void shouldFilterRevenueByDateRange() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        createTestCommande("Client Ancien", StatutCommande.LIVREE, 100.0, now.minusDays(10));
        createTestCommande("Client Récent", StatutCommande.LIVREE, 40.0, now.minusDays(1));

        String startDate = now.minusDays(2).toString();
        String endDate = now.toString();

        mockMvc.perform(get("/api/analytics/chiffre-affaires")
                        .param("startDate", startDate)
                        .param("endDate", endDate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenu", is(40.0)))
                .andExpect(jsonPath("$.nombreCommandes", is(1)));
    }

    @Test
    @DisplayName("GET /api/analytics/chiffre-affaires - Retourne 0.0 et 0 commandes quand la base est vide")
    void shouldReturnZeroWhenNoOrders() throws Exception {
        mockMvc.perform(get("/api/analytics/chiffre-affaires"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRevenu", is(0.0)))
                .andExpect(jsonPath("$.nombreCommandes", is(0)));
    }

    @Test
    @DisplayName("GET /api/analytics/chiffre-affaires - Retourne 400 si startDate > endDate")
    void shouldReturnBadRequestWhenStartDateAfterEndDate() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        mockMvc.perform(get("/api/analytics/chiffre-affaires")
                        .param("startDate", now.toString())
                        .param("endDate", now.minusDays(1).toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Bad Request")));
    }

    @Test
    @DisplayName("GET /api/analytics/chiffre-affaires - Retourne 400 si une seule date est fournie")
    void shouldReturnBadRequestWhenOnlyOneDateProvided() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        mockMvc.perform(get("/api/analytics/chiffre-affaires")
                        .param("startDate", now.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Bad Request")));

        mockMvc.perform(get("/api/analytics/chiffre-affaires")
                        .param("endDate", now.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Bad Request")));
    }

    @Test
    @DisplayName("GET /api/analytics/top-plats - Classement des plats par quantité vendue avec limite")
    void shouldReturnTopDishesRankedByQuantity() throws Exception {
        Plat plat1 = platRepository.save(Plat.builder().nom("Burger Gourmet").prix(15.0).disponible(true).build());
        Plat plat2 = platRepository.save(Plat.builder().nom("Pizza Reine").prix(12.0).disponible(true).build());
        Plat plat3 = platRepository.save(Plat.builder().nom("Salade César").prix(10.0).disponible(true).build());

        Commande commande = Commande.builder()
                .nomClient("Client Test")
                .telephoneClient("0612345678")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(StatutCommande.LIVREE)
                .total(121.0)
                .dateHeureCommande(LocalDateTime.now())
                .lignesCommande(new ArrayList<>())
                .build();

        LigneCommande lc1 = LigneCommande.builder()
                .commande(commande)
                .plat(plat1)
                .quantite(5)
                .prixUnitaire(15.0)
                .sousTotal(75.0)
                .build();

        LigneCommande lc2 = LigneCommande.builder()
                .commande(commande)
                .plat(plat2)
                .quantite(3)
                .prixUnitaire(12.0)
                .sousTotal(36.0)
                .build();

        LigneCommande lc3 = LigneCommande.builder()
                .commande(commande)
                .plat(plat3)
                .quantite(1)
                .prixUnitaire(10.0)
                .sousTotal(10.0)
                .build();

        commande.getLignesCommande().add(lc1);
        commande.getLignesCommande().add(lc2);
        commande.getLignesCommande().add(lc3);
        commandeRepository.save(commande);

        mockMvc.perform(get("/api/analytics/top-plats").param("limit", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nomPlat", is("Burger Gourmet")))
                .andExpect(jsonPath("$[0].quantiteVendue", is(5)))
                .andExpect(jsonPath("$[0].chiffreAffaires", is(75.0)))
                .andExpect(jsonPath("$[1].nomPlat", is("Pizza Reine")))
                .andExpect(jsonPath("$[1].quantiteVendue", is(3)))
                .andExpect(jsonPath("$[1].chiffreAffaires", is(36.0)));
    }

    @Test
    @DisplayName("GET /api/analytics/commandes-par-statut - Regroupement par statut")
    void shouldReturnOrdersGroupedByStatus() throws Exception {
        createTestCommande("Client 1", StatutCommande.EN_ATTENTE, 25.0, LocalDateTime.now());
        createTestCommande("Client 2", StatutCommande.PRETE, 45.0, LocalDateTime.now());
        createTestCommande("Client 3", StatutCommande.LIVREE, 60.0, LocalDateTime.now());
        createTestCommande("Client 4", StatutCommande.LIVREE, 15.0, LocalDateTime.now());

        mockMvc.perform(get("/api/analytics/commandes-par-statut"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[?(@.statut == 'EN_ATTENTE')].count", contains(1)))
                .andExpect(jsonPath("$[?(@.statut == 'PRETE')].count", contains(1)))
                .andExpect(jsonPath("$[?(@.statut == 'LIVREE')].count", contains(2)));
    }
}
