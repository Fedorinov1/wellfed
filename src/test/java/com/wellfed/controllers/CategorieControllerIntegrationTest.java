package com.wellfed.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wellfed.entities.Categorie;
import com.wellfed.repositories.CategorieRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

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
class CategorieControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CategorieRepository categorieRepository;

    @BeforeEach
    void setUp() {
        categorieRepository.deleteAll();
    }

    @Test
    @DisplayName("POST /api/categories - Doit créer une catégorie et retourner 201 avec son ID")
    void shouldCreateCategorie() throws Exception {
        Categorie categorie = Categorie.builder()
                .nom("Entrées")
                .description("Plats d'entrée légers et savoureux")
                .build();

        mockMvc.perform(post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(categorie)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.nom", is("Entrées")))
                .andExpect(jsonPath("$.description", is("Plats d'entrée légers et savoureux")));
    }

    @Test
    @DisplayName("GET /api/categories/{id} - Doit retourner la catégorie demandée")
    void shouldGetCategorieById() throws Exception {
        Categorie saved = categorieRepository.save(Categorie.builder()
                .nom("Plats Principaux")
                .description("Plats chauds et consistants")
                .build());

        mockMvc.perform(get("/api/categories/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.nom", is("Plats Principaux")))
                .andExpect(jsonPath("$.description", is("Plats chauds et consistants")));
    }

    @Test
    @DisplayName("GET /api/categories - Doit retourner toutes les catégories")
    void shouldGetAllCategories() throws Exception {
        categorieRepository.save(Categorie.builder().nom("Desserts").description("Douceurs sucrées").build());
        categorieRepository.save(Categorie.builder().nom("Boissons").description("Boissons fraîches et chaudes").build());

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nom", is("Desserts")))
                .andExpect(jsonPath("$[1].nom", is("Boissons")));
    }

    @Test
    @DisplayName("PUT /api/categories/{id} - Doit modifier une catégorie existante")
    void shouldUpdateCategorie() throws Exception {
        Categorie saved = categorieRepository.save(Categorie.builder()
                .nom("Ancien Nom")
                .description("Ancienne Description")
                .build());

        Categorie updated = Categorie.builder()
                .nom("Nouveau Nom")
                .description("Nouvelle Description mise à jour")
                .build();

        mockMvc.perform(put("/api/categories/{id}", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updated)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.nom", is("Nouveau Nom")))
                .andExpect(jsonPath("$.description", is("Nouvelle Description mise à jour")));
    }

    @Test
    @DisplayName("DELETE /api/categories/{id} - Doit supprimer la catégorie et retourner 204")
    void shouldDeleteCategorie() throws Exception {
        Categorie saved = categorieRepository.save(Categorie.builder()
                .nom("A Supprimer")
                .description("Catégorie temporaire")
                .build());

        mockMvc.perform(delete("/api/categories/{id}", saved.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/categories/{id}", saved.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("GET /api/categories/99999 - Doit retourner 404 avec ErrorResponse standardisé")
    void shouldReturn404WhenNotFound() throws Exception {
        mockMvc.perform(get("/api/categories/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.error", is("Not Found")))
                .andExpect(jsonPath("$.message", is("Catégorie non trouvée avec l'id: 99999")))
                .andExpect(jsonPath("$.path", is("/api/categories/99999")))
                .andExpect(jsonPath("$.timestamp", notNullValue()));
    }

    @Test
    @DisplayName("POST /api/categories - Doit retourner 400 avec message d'erreur de validation si nom vide")
    void shouldReturn400WhenNomIsBlank() throws Exception {
        Categorie invalidCategorie = Categorie.builder()
                .nom("")
                .description("Catégorie sans nom")
                .build();

        mockMvc.perform(post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidCategorie)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.path", is("/api/categories")))
                .andExpect(jsonPath("$.message", notNullValue()));
    }
}
