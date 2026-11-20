package com.wellfed.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wellfed.entities.Commande;
import com.wellfed.entities.LigneCommande;
import com.wellfed.entities.Plat;
import com.wellfed.entities.StatutCommande;
import com.wellfed.entities.TypeCommande;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.PlatRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CommandeControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CommandeRepository commandeRepository;

    @Autowired
    private PlatRepository platRepository;

    @BeforeEach
    void setUp() {
        commandeRepository.deleteAll();
        platRepository.deleteAll();
    }

    @Test
    @DisplayName("1. POST /api/commandes - Pattern 1: Crée une commande multi-lignes avec cascade, snapshot prix et calculs")
    void shouldCreateCommandeWithCascadeLinesAndPricingSnapshot() throws Exception {
        Plat plat1 = platRepository.save(Plat.builder().nom("Pizza Reine").prix(14.0).disponible(true).build());
        Plat plat2 = platRepository.save(Plat.builder().nom("Tiramisu").prix(6.5).disponible(true).build());

        Commande commande = Commande.builder()
                .nomClient("Sophie Martin")
                .telephoneClient("0612345678")
                .typeCommande(TypeCommande.SUR_PLACE)
                .lignesCommande(List.of(
                        LigneCommande.builder().plat(Plat.builder().id(plat1.getId()).build()).quantite(2).build(),
                        LigneCommande.builder().plat(Plat.builder().id(plat2.getId()).build()).quantite(1).build()
                ))
                .build();

        mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.nomClient", is("Sophie Martin")))
                .andExpect(jsonPath("$.telephoneClient", is("0612345678")))
                .andExpect(jsonPath("$.statut", is("EN_ATTENTE")))
                .andExpect(jsonPath("$.typeCommande", is("SUR_PLACE")))
                .andExpect(jsonPath("$.total", is(34.5)))
                .andExpect(jsonPath("$.lignesCommande", hasSize(2)))
                .andExpect(jsonPath("$.lignesCommande[0].id", notNullValue()))
                .andExpect(jsonPath("$.lignesCommande[0].prixUnitaire", is(14.0)))
                .andExpect(jsonPath("$.lignesCommande[0].sousTotal", is(28.0)))
                .andExpect(jsonPath("$.lignesCommande[1].id", notNullValue()))
                .andExpect(jsonPath("$.lignesCommande[1].prixUnitaire", is(6.5)))
                .andExpect(jsonPath("$.lignesCommande[1].sousTotal", is(6.5)));

        assertThat(commandeRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("2. GET /api/commandes/{id} - Récupère une commande par son identifiant avec ses lignes")
    void shouldGetCommandeById() throws Exception {
        Plat plat = platRepository.save(Plat.builder().nom("Burger Maison").prix(15.0).disponible(true).build());

        Commande commande = Commande.builder()
                .nomClient("Jean Dupont")
                .telephoneClient("0698765432")
                .typeCommande(TypeCommande.A_EMPORTER)
                .lignesCommande(List.of(
                        LigneCommande.builder().plat(Plat.builder().id(plat.getId()).build()).quantite(3).build()
                ))
                .build();

        String response = mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Commande saved = objectMapper.readValue(response, Commande.class);

        mockMvc.perform(get("/api/commandes/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.nomClient", is("Jean Dupont")))
                .andExpect(jsonPath("$.total", is(45.0)))
                .andExpect(jsonPath("$.lignesCommande", hasSize(1)))
                .andExpect(jsonPath("$.lignesCommande[0].quantite", is(3)))
                .andExpect(jsonPath("$.lignesCommande[0].prixUnitaire", is(15.0)))
                .andExpect(jsonPath("$.lignesCommande[0].sousTotal", is(45.0)));
    }

    @Test
    @DisplayName("3. GET /api/commandes - Liste l'ensemble des commandes enregistrées")
    void shouldGetAllCommandes() throws Exception {
        Plat plat = platRepository.save(Plat.builder().nom("Pizza 4 Fromages").prix(16.0).disponible(true).build());

        Commande commande1 = Commande.builder()
                .nomClient("Client Un")
                .telephoneClient("0600000001")
                .typeCommande(TypeCommande.SUR_PLACE)
                .lignesCommande(List.of(LigneCommande.builder().plat(Plat.builder().id(plat.getId()).build()).quantite(1).build()))
                .build();

        Commande commande2 = Commande.builder()
                .nomClient("Client Deux")
                .telephoneClient("0600000002")
                .typeCommande(TypeCommande.LIVRAISON)
                .lignesCommande(List.of(LigneCommande.builder().plat(Plat.builder().id(plat.getId()).build()).quantite(2).build()))
                .build();

        mockMvc.perform(post("/api/commandes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(commande1)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/commandes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(commande2)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/commandes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nomClient", is("Client Un")))
                .andExpect(jsonPath("$[1].nomClient", is("Client Deux")));
    }

    @Test
    @DisplayName("4. PUT /api/commandes/{id}/statut?statut=EN_PREPARATION - Met à jour le statut en EN_PREPARATION")
    void shouldUpdateCommandeStatusToPreparation() throws Exception {
        Commande commande = Commande.builder()
                .nomClient("Pierre Durand")
                .telephoneClient("0611223344")
                .typeCommande(TypeCommande.SUR_PLACE)
                .build();

        String response = mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Commande saved = objectMapper.readValue(response, Commande.class);
        assertThat(saved.getStatut()).isEqualTo(StatutCommande.EN_ATTENTE);

        mockMvc.perform(put("/api/commandes/{id}/statut", saved.getId())
                        .param("statut", "EN_PREPARATION"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.statut", is("EN_PREPARATION")));
    }

    @Test
    @DisplayName("5. PUT /api/commandes/{id}/statut - Transitionne à travers les statuts PRETE, LIVREE, ANNULEE")
    void shouldTransitionThroughVariousStatuses() throws Exception {
        Commande commande = Commande.builder()
                .nomClient("Alice Martin")
                .telephoneClient("0655443322")
                .typeCommande(TypeCommande.LIVRAISON)
                .build();

        String response = mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Commande saved = objectMapper.readValue(response, Commande.class);

        // Transition -> PRETE
        mockMvc.perform(put("/api/commandes/{id}/statut", saved.getId())
                        .param("statut", "PRETE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut", is("PRETE")));

        // Transition -> LIVREE
        mockMvc.perform(put("/api/commandes/{id}/statut", saved.getId())
                        .param("statut", "LIVREE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut", is("LIVREE")));

        // Transition -> ANNULEE
        mockMvc.perform(put("/api/commandes/{id}/statut", saved.getId())
                        .param("statut", "ANNULEE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut", is("ANNULEE")));
    }

    @Test
    @DisplayName("6. GET /api/commandes/99999 - Retourne 404 avec payload ErrorResponse standardisé")
    void shouldReturn404WhenCommandeNotFound() throws Exception {
        mockMvc.perform(get("/api/commandes/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.error", is("Not Found")))
                .andExpect(jsonPath("$.message", is("Commande non trouvée avec l'id: 99999")))
                .andExpect(jsonPath("$.path", is("/api/commandes/99999")))
                .andExpect(jsonPath("$.timestamp", notNullValue()));
    }

    @Test
    @DisplayName("7. POST /api/commandes - Retourne 400 Bad Request si nomClient vide ou typeCommande null")
    void shouldReturn400WhenValidationFails() throws Exception {
        Commande commandeNomVide = Commande.builder()
                .nomClient("")
                .telephoneClient("0612345678")
                .typeCommande(TypeCommande.SUR_PLACE)
                .build();

        mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commandeNomVide)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", notNullValue()));

        Commande commandeTypeNull = Commande.builder()
                .nomClient("Client Valide")
                .telephoneClient("0612345678")
                .typeCommande(null)
                .build();

        mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commandeTypeNull)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", notNullValue()));
    }

    @Test
    @DisplayName("8. Sérialisation bidirectionnelle Commande <-> LigneCommande sans récursion infinie ni StackOverflow")
    void shouldPreventCircularRecursionInSerializationAndToString() throws Exception {
        Commande commande = Commande.builder()
                .nomClient("Test Recursion")
                .telephoneClient("0600000000")
                .typeCommande(TypeCommande.SUR_PLACE)
                .build();

        Plat plat = Plat.builder().id(1L).nom("Plat Test").prix(10.0).build();

        LigneCommande ligne = LigneCommande.builder()
                .commande(commande)
                .plat(plat)
                .quantite(1)
                .prixUnitaire(10.0)
                .sousTotal(10.0)
                .build();
        commande.getLignesCommande().add(ligne);

        // Vérification toString() sans StackOverflowError
        assertThatCode(() -> {
            String commandeStr = commande.toString();
            String ligneStr = ligne.toString();
            assertThat(commandeStr).isNotNull();
            assertThat(ligneStr).isNotNull();
        }).doesNotThrowAnyException();

        // Vérification sérialisation Jackson Commande -> JSON
        String json = objectMapper.writeValueAsString(commande);
        assertThat(json).contains("Test Recursion");
        assertThat(json).doesNotContain("\"commande\":");
    }
}
