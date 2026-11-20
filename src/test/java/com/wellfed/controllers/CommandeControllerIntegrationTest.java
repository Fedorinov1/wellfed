package com.wellfed.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wellfed.dto.AjoutLigneRequest;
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

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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

    @Autowired
    private com.wellfed.services.CommandeService commandeService;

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
    @DisplayName("5b. PUT /api/commandes/{id}/statut?statut=INVALID - Retourne 400 Bad Request pour paramètre enum invalide")
    void shouldReturn400WhenStatusParameterIsInvalid() throws Exception {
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

        mockMvc.perform(put("/api/commandes/{id}/statut", saved.getId())
                        .param("statut", "INVALID_STATUS"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")));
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
    @DisplayName("7b. POST /api/commandes - Retourne 400 Bad Request si une ligne de commande a une quantité nulle ou négative")
    void shouldReturn400WhenOrderLineHasInvalidQuantity() throws Exception {
        Plat plat = platRepository.save(Plat.builder().nom("Pizza Reine").prix(14.0).disponible(true).build());

        String jsonNullQuantite = "{" +
                "\"nomClient\": \"Client Test\"," +
                "\"telephoneClient\": \"0612345678\"," +
                "\"typeCommande\": \"SUR_PLACE\"," +
                "\"lignesCommande\": [{" +
                "\"plat\": {\"id\": " + plat.getId() + "}," +
                "\"quantite\": null" +
                "}]" +
                "}";

        mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonNullQuantite))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")));

        String jsonNegativeQuantite = "{" +
                "\"nomClient\": \"Client Test\"," +
                "\"telephoneClient\": \"0612345678\"," +
                "\"typeCommande\": \"SUR_PLACE\"," +
                "\"lignesCommande\": [{" +
                "\"plat\": {\"id\": " + plat.getId() + "}," +
                "\"quantite\": -5" +
                "}]" +
                "}";

        mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonNegativeQuantite))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")));
    }

    @Test
    @DisplayName("7c. POST /api/commandes - Retourne 400 Bad Request si un plat commandé est indisponible")
    void shouldReturn400WhenCreatingOrderWithUnavailableDish() throws Exception {
        Plat platIndispo = platRepository.save(Plat.builder().nom("Plat Rupture").prix(12.0).disponible(false).build());

        Commande commande = Commande.builder()
                .nomClient("Client Test")
                .telephoneClient("0612345678")
                .typeCommande(TypeCommande.SUR_PLACE)
                .lignesCommande(List.of(
                        LigneCommande.builder().plat(Plat.builder().id(platIndispo.getId()).build()).quantite(1).build()
                ))
                .build();

        mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", is("Le plat 'Plat Rupture' n'est pas disponible actuellement")));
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

        // Vérification toString(), equals() et hashCode() sans StackOverflowError
        assertThatCode(() -> {
            String commandeStr = commande.toString();
            String ligneStr = ligne.toString();
            assertThat(commandeStr).isNotNull();
            assertThat(ligneStr).isNotNull();
            int cmdHash = commande.hashCode();
            int ligneHash = ligne.hashCode();
            assertThat(cmdHash).isNotNull();
            assertThat(ligneHash).isNotNull();
            assertThat(commande.equals(commande)).isTrue();
            assertThat(ligne.equals(ligne)).isTrue();
        }).doesNotThrowAnyException();

        // Vérification sérialisation Jackson Commande -> JSON
        String json = objectMapper.writeValueAsString(commande);
        assertThat(json).contains("Test Recursion");
        assertThat(json).doesNotContain("\"commande\":");
    }

    @Test
    @DisplayName("9. POST /api/commandes/{id}/lignes - Pattern 3: Ajoute un nouveau plat à une commande active EN_ATTENTE")
    void shouldAddNewDishToPendingOrder() throws Exception {
        Plat plat = platRepository.save(Plat.builder().nom("Pâtes Carbonara").prix(13.0).disponible(true).build());

        Commande commande = commandeRepository.save(Commande.builder()
                .nomClient("Lucas Martin")
                .telephoneClient("0611223344")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(StatutCommande.EN_ATTENTE)
                .total(0.0)
                .lignesCommande(new ArrayList<>())
                .build());

        AjoutLigneRequest request = AjoutLigneRequest.builder()
                .platId(plat.getId())
                .quantite(2)
                .build();

        mockMvc.perform(post("/api/commandes/{id}/lignes", commande.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(commande.getId().intValue())))
                .andExpect(jsonPath("$.total", is(26.0)))
                .andExpect(jsonPath("$.lignesCommande", hasSize(1)))
                .andExpect(jsonPath("$.lignesCommande[0].plat.nom", is("Pâtes Carbonara")))
                .andExpect(jsonPath("$.lignesCommande[0].quantite", is(2)))
                .andExpect(jsonPath("$.lignesCommande[0].prixUnitaire", is(13.0)))
                .andExpect(jsonPath("$.lignesCommande[0].sousTotal", is(26.0)));

        Commande updated = commandeRepository.findById(commande.getId()).orElseThrow();
        assertThat(updated.getTotal()).isEqualTo(26.0);
        assertThat(updated.getLignesCommande()).hasSize(1);
    }

    @Test
    @DisplayName("9b. CommandeService.ajouterLigneCommande - Rejette une quantité <= 0 avec IllegalArgumentException")
    void shouldThrowIllegalArgumentExceptionWhenAddingNonPositiveQuantityInService() {
        Plat plat = platRepository.save(Plat.builder().nom("Plat Test Qte").prix(10.0).disponible(true).build());
        Commande commande = commandeRepository.save(Commande.builder()
                .nomClient("Test Service Qte")
                .telephoneClient("0600000000")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(StatutCommande.EN_ATTENTE)
                .total(0.0)
                .build());

        org.assertj.core.api.Assertions.assertThatThrownBy(() ->
                commandeService.ajouterLigneCommande(commande.getId(), plat.getId(), 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("La quantité à ajouter doit être strictement positive");

        org.assertj.core.api.Assertions.assertThatThrownBy(() ->
                commandeService.ajouterLigneCommande(commande.getId(), plat.getId(), -3))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("La quantité à ajouter doit être strictement positive");
    }

    @Test
    @DisplayName("10. POST /api/commandes/{id}/lignes - Pattern 3: Incrémente la quantité si le plat existe déjà sans dupliquer de ligne")
    void shouldIncrementQuantityForExistingDish() throws Exception {
        Plat plat = platRepository.save(Plat.builder().nom("Pizza Margherita").prix(11.0).disponible(true).build());

        Commande commande = Commande.builder()
                .nomClient("Claire Leroy")
                .telephoneClient("0622334455")
                .typeCommande(TypeCommande.A_EMPORTER)
                .statut(StatutCommande.EN_ATTENTE)
                .lignesCommande(new ArrayList<>(List.of(
                        LigneCommande.builder().plat(plat).quantite(2).build()
                )))
                .build();

        String creationResponse = mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Commande saved = objectMapper.readValue(creationResponse, Commande.class);
        assertThat(saved.getTotal()).isEqualTo(22.0);

        // Ajout de 3 unités supplémentaires du même plat
        AjoutLigneRequest request = AjoutLigneRequest.builder()
                .platId(plat.getId())
                .quantite(3)
                .build();

        mockMvc.perform(post("/api/commandes/{id}/lignes", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.total", is(55.0)))
                .andExpect(jsonPath("$.lignesCommande", hasSize(1)))
                .andExpect(jsonPath("$.lignesCommande[0].quantite", is(5)))
                .andExpect(jsonPath("$.lignesCommande[0].prixUnitaire", is(11.0)))
                .andExpect(jsonPath("$.lignesCommande[0].sousTotal", is(55.0)));

        Commande updated = commandeRepository.findById(saved.getId()).orElseThrow();
        assertThat(updated.getTotal()).isEqualTo(55.0);
        assertThat(updated.getLignesCommande()).hasSize(1);
        assertThat(updated.getLignesCommande().get(0).getQuantite()).isEqualTo(5);
    }

    @Test
    @DisplayName("11. DELETE /api/commandes/{id}/lignes/{ligneId} - Pattern 6: Supprime la ligne via orphanRemoval et recalcule le total")
    void shouldRemoveLineAndRecalculateTotal() throws Exception {
        Plat plat1 = platRepository.save(Plat.builder().nom("Entrecôte").prix(20.0).disponible(true).build());
        Plat plat2 = platRepository.save(Plat.builder().nom("Frites").prix(5.0).disponible(true).build());

        Commande commande = Commande.builder()
                .nomClient("Marc Bernard")
                .telephoneClient("0633445566")
                .typeCommande(TypeCommande.SUR_PLACE)
                .lignesCommande(List.of(
                        LigneCommande.builder().plat(plat1).quantite(1).build(),
                        LigneCommande.builder().plat(plat2).quantite(2).build()
                ))
                .build();

        String creationResponse = mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Commande saved = objectMapper.readValue(creationResponse, Commande.class);
        assertThat(saved.getTotal()).isEqualTo(30.0);
        assertThat(saved.getLignesCommande()).hasSize(2);

        Long ligneFritesId = saved.getLignesCommande().stream()
                .filter(l -> l.getPlat().getNom().equals("Frites"))
                .findFirst().orElseThrow().getId();

        mockMvc.perform(delete("/api/commandes/{id}/lignes/{ligneId}", saved.getId(), ligneFritesId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.total", is(20.0)))
                .andExpect(jsonPath("$.lignesCommande", hasSize(1)))
                .andExpect(jsonPath("$.lignesCommande[0].plat.nom", is("Entrecôte")))
                .andExpect(jsonPath("$.lignesCommande[0].sousTotal", is(20.0)));

        Commande reloaded = commandeRepository.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getTotal()).isEqualTo(20.0);
        assertThat(reloaded.getLignesCommande()).hasSize(1);
    }

    @Test
    @DisplayName("12. POST /api/commandes/{id}/lignes - Retourne 400 Bad Request si statut != EN_ATTENTE")
    void shouldReturn400WhenAddingLineToNonPendingOrder() throws Exception {
        StatutCommande[] nonPendingStatuses = {
                StatutCommande.EN_PREPARATION,
                StatutCommande.PRETE,
                StatutCommande.LIVREE,
                StatutCommande.ANNULEE
        };

        Plat plat = platRepository.save(Plat.builder().nom("Plat Test").prix(10.0).disponible(true).build());

        for (StatutCommande statut : nonPendingStatuses) {
            Commande commande = commandeRepository.save(Commande.builder()
                    .nomClient("Client Invalide " + statut)
                    .telephoneClient("0600000000")
                    .statut(statut)
                    .typeCommande(TypeCommande.SUR_PLACE)
                    .total(10.0)
                    .build());

            AjoutLigneRequest request = AjoutLigneRequest.builder()
                    .platId(plat.getId())
                    .quantite(1)
                    .build();

            mockMvc.perform(post("/api/commandes/{id}/lignes", commande.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status", is(400)))
                    .andExpect(jsonPath("$.error", is("Bad Request")))
                    .andExpect(jsonPath("$.message", is("Impossible de modifier une commande avec le statut: " + statut)))
                    .andExpect(jsonPath("$.path", is("/api/commandes/" + commande.getId() + "/lignes")));
        }
    }

    @Test
    @DisplayName("13. DELETE /api/commandes/{id}/lignes/{ligneId} - Retourne 400 Bad Request si statut != EN_ATTENTE")
    void shouldReturn400WhenDeletingLineFromNonPendingOrder() throws Exception {
        Plat plat = platRepository.save(Plat.builder().nom("Plat Test").prix(10.0).disponible(true).build());

        Commande commande = Commande.builder()
                .nomClient("Client En Préparation")
                .telephoneClient("0600000000")
                .typeCommande(TypeCommande.A_EMPORTER)
                .lignesCommande(List.of(LigneCommande.builder().plat(plat).quantite(1).build()))
                .build();

        String response = mockMvc.perform(post("/api/commandes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(commande)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        Commande saved = objectMapper.readValue(response, Commande.class);
        Long ligneId = saved.getLignesCommande().get(0).getId();

        // Mettre à jour le statut en EN_PREPARATION
        mockMvc.perform(put("/api/commandes/{id}/statut", saved.getId())
                        .param("statut", "EN_PREPARATION"))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/commandes/{id}/lignes/{ligneId}", saved.getId(), ligneId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", is("Impossible de modifier une commande avec le statut: EN_PREPARATION")))
                .andExpect(jsonPath("$.path", is("/api/commandes/" + saved.getId() + "/lignes/" + ligneId)));
    }

    @Test
    @DisplayName("14. POST /api/commandes/{id}/lignes - Retourne 404 si platId inexistant")
    void shouldReturn404WhenAddingNonExistentDish() throws Exception {
        Commande commande = commandeRepository.save(Commande.builder()
                .nomClient("Test 404")
                .telephoneClient("0600000000")
                .statut(StatutCommande.EN_ATTENTE)
                .typeCommande(TypeCommande.SUR_PLACE)
                .total(0.0)
                .build());

        AjoutLigneRequest request = AjoutLigneRequest.builder()
                .platId(99999L)
                .quantite(1)
                .build();

        mockMvc.perform(post("/api/commandes/{id}/lignes", commande.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.error", is("Not Found")))
                .andExpect(jsonPath("$.message", is("Plat non trouvé avec l'id: 99999")));
    }

    @Test
    @DisplayName("14b. POST /api/commandes/{id}/lignes - Retourne 400 si plat indisponible")
    void shouldReturn400WhenAddingUnavailableDishToOrder() throws Exception {
        Plat platIndispo = platRepository.save(Plat.builder().nom("Dessert Epuisé").prix(5.0).disponible(false).build());

        Commande commande = commandeRepository.save(Commande.builder()
                .nomClient("Test Indispo Ligne")
                .telephoneClient("0600000000")
                .statut(StatutCommande.EN_ATTENTE)
                .typeCommande(TypeCommande.SUR_PLACE)
                .total(0.0)
                .build());

        AjoutLigneRequest request = AjoutLigneRequest.builder()
                .platId(platIndispo.getId())
                .quantite(1)
                .build();

        mockMvc.perform(post("/api/commandes/{id}/lignes", commande.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", is("Le plat 'Dessert Epuisé' n'est pas disponible actuellement")));
    }

    @Test
    @DisplayName("15. DELETE /api/commandes/{id}/lignes/{ligneId} - Retourne 404 si ligneId inexistant")
    void shouldReturn404WhenDeletingNonExistentLine() throws Exception {
        Commande commande = commandeRepository.save(Commande.builder()
                .nomClient("Test 404 Ligne")
                .telephoneClient("0600000000")
                .statut(StatutCommande.EN_ATTENTE)
                .typeCommande(TypeCommande.SUR_PLACE)
                .total(0.0)
                .build());

        mockMvc.perform(delete("/api/commandes/{id}/lignes/99999", commande.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.error", is("Not Found")))
                .andExpect(jsonPath("$.message", is("Ligne de commande non trouvée avec l'id: 99999")));
    }

    @Test
    @DisplayName("16. GET /api/commandes/recherche - Filtre les commandes par plage de dates")
    void shouldFilterCommandesByDateRange() throws Exception {
        LocalDateTime now = LocalDateTime.now();

        Commande c1 = commandeRepository.save(Commande.builder()
                .nomClient("Client Passé")
                .telephoneClient("0600000001")
                .typeCommande(TypeCommande.SUR_PLACE)
                .dateHeureCommande(now.minusDays(2))
                .statut(StatutCommande.LIVREE)
                .total(10.0)
                .build());

        Commande c2 = commandeRepository.save(Commande.builder()
                .nomClient("Client Récent")
                .telephoneClient("0600000002")
                .typeCommande(TypeCommande.A_EMPORTER)
                .dateHeureCommande(now)
                .statut(StatutCommande.EN_ATTENTE)
                .total(20.0)
                .build());

        String debutStr = now.minusHours(1).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        String finStr = now.plusHours(1).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

        mockMvc.perform(get("/api/commandes/recherche")
                        .param("debut", debutStr)
                        .param("fin", finStr))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nomClient", is("Client Récent")));
    }

    @Test
    @DisplayName("16b. GET /api/commandes/recherche - Retourne 400 Bad Request si debut sans fin ou debut après fin")
    void shouldReturn400WhenDateRangeParametersAreInvalid() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        String debutStr = now.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        String finStr = now.minusDays(1).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

        // Seul debut renseigné
        mockMvc.perform(get("/api/commandes/recherche")
                        .param("debut", debutStr))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")));

        // Seul fin renseigné
        mockMvc.perform(get("/api/commandes/recherche")
                        .param("fin", debutStr))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")));

        // debut après fin
        mockMvc.perform(get("/api/commandes/recherche")
                        .param("debut", debutStr)
                        .param("fin", finStr))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")));
    }

    @Test
    @DisplayName("17. GET /api/commandes/recherche - Filtre les commandes par statut")
    void shouldFilterCommandesByStatut() throws Exception {
        commandeRepository.save(Commande.builder()
                .nomClient("Client Attente")
                .telephoneClient("0600000001")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(StatutCommande.EN_ATTENTE)
                .total(10.0)
                .build());

        commandeRepository.save(Commande.builder()
                .nomClient("Client Prêt")
                .telephoneClient("0600000002")
                .typeCommande(TypeCommande.LIVRAISON)
                .statut(StatutCommande.PRETE)
                .total(20.0)
                .build());

        mockMvc.perform(get("/api/commandes/recherche")
                        .param("statut", "EN_ATTENTE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nomClient", is("Client Attente")))
                .andExpect(jsonPath("$[0].statut", is("EN_ATTENTE")));
    }

    @Test
    @DisplayName("18. GET /api/commandes/recherche - Filtre les commandes par nom client insensible à la casse")
    void shouldFilterCommandesByNomClient() throws Exception {
        commandeRepository.save(Commande.builder()
                .nomClient("Sophie Martin")
                .telephoneClient("0600000001")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(StatutCommande.EN_ATTENTE)
                .total(15.0)
                .build());

        commandeRepository.save(Commande.builder()
                .nomClient("Jean Dupont")
                .telephoneClient("0600000002")
                .typeCommande(TypeCommande.LIVRAISON)
                .statut(StatutCommande.EN_ATTENTE)
                .total(25.0)
                .build());

        mockMvc.perform(get("/api/commandes/recherche")
                        .param("nomClient", "martin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nomClient", is("Sophie Martin")));
    }

    @Test
    @DisplayName("19. GET /api/commandes/recherche - Filtre les commandes par type de commande")
    void shouldFilterCommandesByTypeCommande() throws Exception {
        commandeRepository.save(Commande.builder()
                .nomClient("Client Sur Place")
                .telephoneClient("0600000001")
                .typeCommande(TypeCommande.SUR_PLACE)
                .statut(StatutCommande.EN_ATTENTE)
                .total(10.0)
                .build());

        commandeRepository.save(Commande.builder()
                .nomClient("Client Livraison")
                .telephoneClient("0600000002")
                .typeCommande(TypeCommande.LIVRAISON)
                .statut(StatutCommande.EN_ATTENTE)
                .total(30.0)
                .build());

        mockMvc.perform(get("/api/commandes/recherche")
                        .param("typeCommande", "LIVRAISON"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nomClient", is("Client Livraison")))
                .andExpect(jsonPath("$[0].typeCommande", is("LIVRAISON")));
    }
}
