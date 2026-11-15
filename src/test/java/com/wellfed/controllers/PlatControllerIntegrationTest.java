package com.wellfed.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wellfed.entities.Categorie;
import com.wellfed.entities.Plat;
import com.wellfed.repositories.CategorieRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlatControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PlatRepository platRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @BeforeEach
    void setUp() {
        platRepository.deleteAll();
        categorieRepository.deleteAll();
    }

    @Test
    @DisplayName("1. POST /api/plats - Doit créer un plat et retourner 201 avec ID généré")
    void shouldCreatePlat() throws Exception {
        Plat plat = Plat.builder()
                .nom("Burger Maison")
                .description("Burger pur boeuf avec cheddar affiné")
                .prix(16.50)
                .disponible(true)
                .build();

        mockMvc.perform(post("/api/plats")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(plat)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.nom", is("Burger Maison")))
                .andExpect(jsonPath("$.description", is("Burger pur boeuf avec cheddar affiné")))
                .andExpect(jsonPath("$.prix", is(16.50)))
                .andExpect(jsonPath("$.disponible", is(true)))
                .andExpect(jsonPath("$.categorie", nullValue()));
    }

    @Test
    @DisplayName("2. GET /api/plats/{id} - Doit retourner le plat créé par son identifiant")
    void shouldGetPlatById() throws Exception {
        Plat saved = platRepository.save(Plat.builder()
                .nom("Salade César")
                .description("Salade romaine, poulet grillé, parmesan")
                .prix(12.0)
                .disponible(true)
                .build());

        mockMvc.perform(get("/api/plats/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.nom", is("Salade César")))
                .andExpect(jsonPath("$.prix", is(12.0)))
                .andExpect(jsonPath("$.disponible", is(true)));
    }

    @Test
    @DisplayName("3. GET /api/plats - Doit lister tous les plats du catalogue")
    void shouldGetAllPlats() throws Exception {
        platRepository.save(Plat.builder().nom("Pizza Margherita").prix(13.0).disponible(true).build());
        platRepository.save(Plat.builder().nom("Pâtes Carbonara").prix(15.0).disponible(true).build());

        mockMvc.perform(get("/api/plats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom", is("Pizza Margherita")))
                .andExpect(jsonPath("$[1].nom", is("Pâtes Carbonara")));
    }

    @Test
    @DisplayName("4. PUT /api/plats/{id} - Doit modifier les informations d'un plat existant")
    void shouldUpdatePlat() throws Exception {
        Plat saved = platRepository.save(Plat.builder()
                .nom("Ancien Plat")
                .description("Ancienne description")
                .prix(10.0)
                .disponible(true)
                .build());

        Plat updated = Plat.builder()
                .nom("Plat Modifié")
                .description("Nouvelle description enrichie")
                .prix(18.5)
                .disponible(false)
                .build();

        mockMvc.perform(put("/api/plats/{id}", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updated)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.nom", is("Plat Modifié")))
                .andExpect(jsonPath("$.description", is("Nouvelle description enrichie")))
                .andExpect(jsonPath("$.prix", is(18.5)))
                .andExpect(jsonPath("$.disponible", is(false)));
    }

    @Test
    @DisplayName("5. DELETE /api/plats/{id} - Doit supprimer le plat et renvoyer 204 No Content")
    void shouldDeletePlat() throws Exception {
        Plat saved = platRepository.save(Plat.builder()
                .nom("Plat Éphémère")
                .prix(9.99)
                .disponible(true)
                .build());

        mockMvc.perform(delete("/api/plats/{id}", saved.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/plats/{id}", saved.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("6. PUT /api/plats/{platId}/categorie/{categorieId} - Pattern 2: affecter un plat à une catégorie")
    void shouldAssignPlatToCategorie() throws Exception {
        Categorie cat = categorieRepository.save(Categorie.builder()
                .nom("Pizzas")
                .description("Pizzas cuites au feu de bois")
                .build());

        Plat plat = platRepository.save(Plat.builder()
                .nom("Pizza 4 Fromages")
                .prix(15.5)
                .disponible(true)
                .build());

        mockMvc.perform(put("/api/plats/{platId}/categorie/{categorieId}", plat.getId(), cat.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(plat.getId().intValue())))
                .andExpect(jsonPath("$.categorie", notNullValue()))
                .andExpect(jsonPath("$.categorie.id", is(cat.getId().intValue())))
                .andExpect(jsonPath("$.categorie.nom", is("Pizzas")));
    }

    @Test
    @DisplayName("7. GET /api/plats/categorie/{categorieId} - Doit filtrer les plats par catégorie")
    void shouldFilterPlatsByCategorie() throws Exception {
        Categorie cat1 = categorieRepository.save(Categorie.builder().nom("Desserts").build());
        Categorie cat2 = categorieRepository.save(Categorie.builder().nom("Boissons").build());

        Plat plat1 = Plat.builder().nom("Tiramisu").prix(7.0).disponible(true).categorie(cat1).build();
        Plat plat2 = Plat.builder().nom("Tarte Tatin").prix(8.0).disponible(true).categorie(cat1).build();
        Plat plat3 = Plat.builder().nom("Limonade").prix(4.5).disponible(true).categorie(cat2).build();

        platRepository.save(plat1);
        platRepository.save(plat2);
        platRepository.save(plat3);

        mockMvc.perform(get("/api/plats/categorie/{categorieId}", cat1.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom", is("Tiramisu")))
                .andExpect(jsonPath("$[1].nom", is("Tarte Tatin")));
    }

    @Test
    @DisplayName("8. GET /api/plats/prix?min=10.0&max=30.0 - Doit filtrer les plats par intervalle de prix")
    void shouldFilterPlatsByPriceRange() throws Exception {
        platRepository.save(Plat.builder().nom("Entrée Moins Chère").prix(5.0).disponible(true).build());
        platRepository.save(Plat.builder().nom("Plat Moyen").prix(18.0).disponible(true).build());
        platRepository.save(Plat.builder().nom("Plat Haut de Gamme").prix(28.0).disponible(true).build());
        platRepository.save(Plat.builder().nom("Plat Très Cher").prix(55.0).disponible(true).build());

        mockMvc.perform(get("/api/plats/prix")
                        .param("min", "10.0")
                        .param("max", "30.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom", is("Plat Moyen")))
                .andExpect(jsonPath("$[1].nom", is("Plat Haut de Gamme")));
    }

    @Test
    @DisplayName("9. GET /api/plats/disponible - Doit retourner uniquement les plats disponibles")
    void shouldFilterPlatsByDisponibilite() throws Exception {
        platRepository.save(Plat.builder().nom("Plat Dispo 1").prix(12.0).disponible(true).build());
        platRepository.save(Plat.builder().nom("Plat Rupture").prix(14.0).disponible(false).build());
        platRepository.save(Plat.builder().nom("Plat Dispo 2").prix(16.0).disponible(true).build());

        mockMvc.perform(get("/api/plats/disponible"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom", is("Plat Dispo 1")))
                .andExpect(jsonPath("$[1].nom", is("Plat Dispo 2")));
    }

    @Test
    @DisplayName("10. DELETE /api/plats/{platId}/categorie - Pattern 5: désaffecter un plat de sa catégorie")
    void shouldUnassignPlatFromCategorie() throws Exception {
        Categorie cat = categorieRepository.save(Categorie.builder().nom("Spécialités").build());
        Plat plat = platRepository.save(Plat.builder()
                .nom("Plat Spécial")
                .prix(22.0)
                .disponible(true)
                .categorie(cat)
                .build());

        mockMvc.perform(delete("/api/plats/{platId}/categorie", plat.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(plat.getId().intValue())))
                .andExpect(jsonPath("$.categorie", nullValue()));
    }

    @Test
    @DisplayName("11. Sérialisation bidirectionnelle Plat <-> Categorie sans récursion infinie ni StackOverflowError")
    void shouldPreventCircularRecursionInSerializationAndToString() throws Exception {
        Categorie cat = categorieRepository.save(Categorie.builder()
                .nom("Végétarien")
                .description("Plats sans viande")
                .build());

        Plat plat = platRepository.save(Plat.builder()
                .nom("Curry de Légumes")
                .prix(14.0)
                .disponible(true)
                .categorie(cat)
                .build());

        cat.getPlats().add(plat);

        // Vérification toString() sans StackOverflowError
        assertThatCode(() -> {
            String platStr = plat.toString();
            String catStr = cat.toString();
            assertThat(platStr).isNotNull();
            assertThat(catStr).isNotNull();
        }).doesNotThrowAnyException();

        // Vérification sérialisation Jackson Plat -> JSON sans récursion
        String platJson = objectMapper.writeValueAsString(plat);
        assertThat(platJson).contains("Curry de Légumes");
        assertThat(platJson).contains("Végétarien");

        // Vérification sérialisation Jackson Categorie -> JSON (plats ignorés par @JsonIgnore)
        String catJson = objectMapper.writeValueAsString(cat);
        assertThat(catJson).contains("Végétarien");
        assertThat(catJson).doesNotContain("Curry de Légumes");

        // Vérification via endpoint REST
        mockMvc.perform(get("/api/plats/{id}", plat.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nom", is("Curry de Légumes")))
                .andExpect(jsonPath("$.categorie.nom", is("Végétarien")))
                .andExpect(jsonPath("$.categorie.plats").doesNotExist());
    }

    @Test
    @DisplayName("12. POST /api/plats - Doit retourner 400 si prix négatif ou nom vide")
    void shouldReturn400WhenPlatValidationFails() throws Exception {
        Plat platPrixNegatif = Plat.builder()
                .nom("Plat Prix Négatif")
                .prix(-5.0)
                .disponible(true)
                .build();

        mockMvc.perform(post("/api/plats")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(platPrixNegatif)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", notNullValue()));

        Plat platNomVide = Plat.builder()
                .nom("")
                .prix(10.0)
                .disponible(true)
                .build();

        mockMvc.perform(post("/api/plats")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(platNomVide)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", notNullValue()));
    }

    @Test
    @DisplayName("13. GET /api/plats/99999 - Doit retourner 404 avec ErrorResponse conforme")
    void shouldReturn404WhenPlatNotFound() throws Exception {
        mockMvc.perform(get("/api/plats/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.error", is("Not Found")))
                .andExpect(jsonPath("$.message", is("Plat non trouvé avec l'id: 99999")))
                .andExpect(jsonPath("$.path", is("/api/plats/99999")))
                .andExpect(jsonPath("$.timestamp", notNullValue()));
    }
}
