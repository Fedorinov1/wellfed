package com.wellfed.controllers;

import com.wellfed.entities.Commande;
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
}
