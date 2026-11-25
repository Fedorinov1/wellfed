package com.wellfed.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wellfed.entities.Reservation;
import com.wellfed.entities.TableRestaurant;
import com.wellfed.repositories.ReservationRepository;
import com.wellfed.repositories.TableRestaurantRepository;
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
class TableRestaurantControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TableRestaurantRepository tableRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @BeforeEach
    void setUp() {
        reservationRepository.deleteAll();
        tableRepository.deleteAll();
    }

    @Test
    @DisplayName("1. POST /api/tables - Doit créer une table et retourner 201 avec ID généré")
    void shouldCreateTable() throws Exception {
        TableRestaurant table = TableRestaurant.builder()
                .numero(1).capacite(4).emplacement("Terrasse").build();

        mockMvc.perform(post("/api/tables")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(table)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.numero", is(1)))
                .andExpect(jsonPath("$.capacite", is(4)))
                .andExpect(jsonPath("$.disponible", is(true)))
                .andExpect(jsonPath("$.reservations").doesNotExist());
    }

    @Test
    @DisplayName("2. GET /api/tables/{id} - Doit retourner la table par son identifiant")
    void shouldGetTableById() throws Exception {
        TableRestaurant saved = tableRepository.save(
                TableRestaurant.builder().numero(2).capacite(6).emplacement("Salle").build());

        mockMvc.perform(get("/api/tables/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.emplacement", is("Salle")));
    }

    @Test
    @DisplayName("3. GET /api/tables - Doit lister toutes les tables")
    void shouldGetAllTables() throws Exception {
        tableRepository.save(TableRestaurant.builder().numero(1).capacite(2).build());
        tableRepository.save(TableRestaurant.builder().numero(2).capacite(4).build());

        mockMvc.perform(get("/api/tables"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    @DisplayName("4. PUT /api/tables/{id} - Doit modifier une table existante")
    void shouldUpdateTable() throws Exception {
        TableRestaurant saved = tableRepository.save(
                TableRestaurant.builder().numero(3).capacite(2).build());

        TableRestaurant updated = TableRestaurant.builder()
                .numero(3).capacite(8).emplacement("Salon privé").disponible(false).build();

        mockMvc.perform(put("/api/tables/{id}", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updated)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capacite", is(8)))
                .andExpect(jsonPath("$.emplacement", is("Salon privé")))
                .andExpect(jsonPath("$.disponible", is(false)));
    }

    @Test
    @DisplayName("5. DELETE /api/tables/{id} - Doit supprimer la table et renvoyer 204")
    void shouldDeleteTable() throws Exception {
        TableRestaurant saved = tableRepository.save(
                TableRestaurant.builder().numero(4).capacite(2).build());

        mockMvc.perform(delete("/api/tables/{id}", saved.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/tables/{id}", saved.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("6. GET /api/tables/disponibles/capacite?min=4 - Tables disponibles pour N personnes")
    void shouldFilterAvailableTablesByCapacity() throws Exception {
        tableRepository.save(TableRestaurant.builder().numero(1).capacite(2).build());
        tableRepository.save(TableRestaurant.builder().numero(2).capacite(4).build());
        tableRepository.save(TableRestaurant.builder().numero(3).capacite(6).disponible(false).build());
        tableRepository.save(TableRestaurant.builder().numero(4).capacite(8).build());

        mockMvc.perform(get("/api/tables/disponibles/capacite").param("min", "4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].numero", is(2)))
                .andExpect(jsonPath("$[1].numero", is(4)));
    }

    @Test
    @DisplayName("7. POST /api/tables - Doit retourner 400 si le numéro existe déjà")
    void shouldReturn400WhenNumeroAlreadyExists() throws Exception {
        tableRepository.save(TableRestaurant.builder().numero(5).capacite(4).build());

        TableRestaurant doublon = TableRestaurant.builder().numero(5).capacite(2).build();

        mockMvc.perform(post("/api/tables")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(doublon)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", is("Une table avec le numéro 5 existe déjà")));
    }

    @Test
    @DisplayName("8. POST /api/tables - Doit retourner 400 si la capacité est invalide")
    void shouldReturn400WhenValidationFails() throws Exception {
        TableRestaurant invalide = TableRestaurant.builder().numero(6).capacite(0).build();

        mockMvc.perform(post("/api/tables")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalide)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Bad Request")))
                .andExpect(jsonPath("$.message", notNullValue()));
    }

    @Test
    @DisplayName("9. DELETE /api/tables/{id} - Doit retourner 400 si la table a des réservations")
    void shouldReturn400WhenDeletingTableWithReservations() throws Exception {
        TableRestaurant table = tableRepository.save(
                TableRestaurant.builder().numero(7).capacite(4).build());
        reservationRepository.save(Reservation.builder()
                .dateHeure(LocalDateTime.now().plusDays(3))
                .nbPersonnes(2).nomClient("Sami").tableRestaurant(table).build());

        mockMvc.perform(delete("/api/tables/{id}", table.getId()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", is("Impossible de supprimer une table qui a des réservations")));
    }

    @Test
    @DisplayName("10. GET /api/tables/99999 - Doit retourner 404 avec ErrorResponse conforme")
    void shouldReturn404WhenTableNotFound() throws Exception {
        mockMvc.perform(get("/api/tables/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.message", is("Table non trouvée avec l'id: 99999")))
                .andExpect(jsonPath("$.path", is("/api/tables/99999")));
    }
}