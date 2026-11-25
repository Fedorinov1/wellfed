package com.wellfed.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wellfed.entities.Reservation;
import com.wellfed.entities.StatutReservation;
import com.wellfed.entities.TableRestaurant;
import com.wellfed.repositories.ReservationRepository;
import com.wellfed.repositories.TableRestaurantRepository;
import com.wellfed.services.ReservationService;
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

import static org.assertj.core.api.Assertions.assertThat;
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
class ReservationControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private TableRestaurantRepository tableRepository;

    @Autowired
    private ReservationService reservationService;

    private TableRestaurant table;

    @BeforeEach
    void setUp() {
        reservationRepository.deleteAll();
        tableRepository.deleteAll();
        table = tableRepository.save(
                TableRestaurant.builder().numero(1).capacite(4).emplacement("Terrasse").build());
    }

    private Reservation.ReservationBuilder reservationValide() {
        return Reservation.builder()
                .dateHeure(LocalDateTime.now().plusDays(7))
                .nbPersonnes(3)
                .nomClient("Ali Ben Salah")
                .telephone("20123456");
    }

    @Test
    @DisplayName("1. POST /api/reservations?tableId= - Pattern 4: créer une réservation sur une table existante")
    void shouldCreateReservationOnExistingTable() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .param("tableId", table.getId().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reservationValide().build())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.nomClient", is("Ali Ben Salah")))
                .andExpect(jsonPath("$.statut", is("EN_ATTENTE")))
                .andExpect(jsonPath("$.tableRestaurant.id", is(table.getId().intValue())))
                .andExpect(jsonPath("$.tableRestaurant.reservations").doesNotExist());
    }

    @Test
    @DisplayName("2. GET /api/reservations/{id} - Doit retourner la réservation par son identifiant")
    void shouldGetReservationById() throws Exception {
        Reservation saved = reservationRepository.save(reservationValide().tableRestaurant(table).build());

        mockMvc.perform(get("/api/reservations/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.nbPersonnes", is(3)));
    }

    @Test
    @DisplayName("3. GET /api/reservations - Doit lister toutes les réservations")
    void shouldGetAllReservations() throws Exception {
        reservationRepository.save(reservationValide().nomClient("Client 1").tableRestaurant(table).build());
        reservationRepository.save(reservationValide().nomClient("Client 2").tableRestaurant(table).build());

        mockMvc.perform(get("/api/reservations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    @DisplayName("4. PUT /api/reservations/{id} - Doit modifier une réservation existante")
    void shouldUpdateReservation() throws Exception {
        Reservation saved = reservationRepository.save(reservationValide().tableRestaurant(table).build());

        Reservation updated = reservationValide().nomClient("Nouveau Nom").nbPersonnes(2).build();

        mockMvc.perform(put("/api/reservations/{id}", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updated)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nomClient", is("Nouveau Nom")))
                .andExpect(jsonPath("$.nbPersonnes", is(2)));
    }

    @Test
    @DisplayName("5. DELETE /api/reservations/{id} - Doit supprimer la réservation et renvoyer 204")
    void shouldDeleteReservation() throws Exception {
        Reservation saved = reservationRepository.save(reservationValide().tableRestaurant(table).build());

        mockMvc.perform(delete("/api/reservations/{id}", saved.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/reservations/{id}", saved.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("6. PUT /api/reservations/{id}/statut - Doit changer le statut")
    void shouldChangeStatut() throws Exception {
        Reservation saved = reservationRepository.save(reservationValide().tableRestaurant(table).build());

        mockMvc.perform(put("/api/reservations/{id}/statut", saved.getId())
                        .param("statut", "CONFIRMEE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut", is("CONFIRMEE")));
    }

    @Test
    @DisplayName("7. GET /api/reservations/statut/{statut} - Doit filtrer par statut")
    void shouldFilterByStatut() throws Exception {
        reservationRepository.save(reservationValide().nomClient("A").statut(StatutReservation.CONFIRMEE).tableRestaurant(table).build());
        reservationRepository.save(reservationValide().nomClient("B").statut(StatutReservation.EN_ATTENTE).tableRestaurant(table).build());
        reservationRepository.save(reservationValide().nomClient("C").statut(StatutReservation.CONFIRMEE).tableRestaurant(table).build());

        mockMvc.perform(get("/api/reservations/statut/{statut}", "CONFIRMEE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    @DisplayName("8. GET /api/reservations/table/{tableId} - Doit retourner les réservations d'une table")
    void shouldFilterByTable() throws Exception {
        TableRestaurant autre = tableRepository.save(TableRestaurant.builder().numero(2).capacite(6).build());
        reservationRepository.save(reservationValide().nomClient("A").tableRestaurant(table).build());
        reservationRepository.save(reservationValide().nomClient("B").tableRestaurant(autre).build());

        mockMvc.perform(get("/api/reservations/table/{tableId}", table.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nomClient", is("A")));
    }

    @Test
    @DisplayName("9. GET /api/reservations/periode - Doit filtrer par intervalle de dates")
    void shouldFilterByPeriod() throws Exception {
        reservationRepository.save(reservationValide().nomClient("Dedans")
                .dateHeure(LocalDateTime.of(2030, 6, 15, 20, 0)).tableRestaurant(table).build());
        reservationRepository.save(reservationValide().nomClient("Dehors")
                .dateHeure(LocalDateTime.of(2030, 8, 1, 20, 0)).tableRestaurant(table).build());

        mockMvc.perform(get("/api/reservations/periode")
                        .param("debut", "2030-06-01T00:00:00")
                        .param("fin", "2030-06-30T23:59:59"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nomClient", is("Dedans")));
    }

    @Test
    @DisplayName("10. PUT /api/reservations/{reservationId}/table/{tableId} - Pattern 2: affecter à une table")
    void shouldAssignReservationToTable() throws Exception {
        Reservation saved = reservationRepository.save(reservationValide().build());

        mockMvc.perform(put("/api/reservations/{reservationId}/table/{tableId}", saved.getId(), table.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tableRestaurant.id", is(table.getId().intValue())))
                .andExpect(jsonPath("$.tableRestaurant.numero", is(1)));
    }

    @Test
    @DisplayName("11. DELETE /api/reservations/{reservationId}/table - Pattern 5: désaffecter de la table")
    void shouldUnassignReservationFromTable() throws Exception {
        Reservation saved = reservationRepository.save(reservationValide().tableRestaurant(table).build());

        mockMvc.perform(delete("/api/reservations/{reservationId}/table", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(saved.getId().intValue())))
                .andExpect(jsonPath("$.tableRestaurant", nullValue()));
    }

    @Test
    @DisplayName("12. POST /api/reservations - Doit retourner 400 si la table est trop petite")
    void shouldReturn400WhenTableTooSmall() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .param("tableId", table.getId().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reservationValide().nbPersonnes(10).build())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.message", notNullValue()));
    }

    @Test
    @DisplayName("13. POST /api/reservations - Doit retourner 400 si la table n'est pas disponible")
    void shouldReturn400WhenTableNotAvailable() throws Exception {
        table.setDisponible(false);
        tableRepository.save(table);

        mockMvc.perform(post("/api/reservations")
                        .param("tableId", table.getId().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reservationValide().build())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", is("La table 1 n'est pas disponible")));
    }

    @Test
    @DisplayName("14. POST /api/reservations - Doit retourner 400 si la date est dans le passé")
    void shouldReturn400WhenDateInPast() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .param("tableId", table.getId().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                reservationValide().dateHeure(LocalDateTime.now().minusDays(1)).build())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", is("La date de réservation doit être dans le futur")));
    }

    @Test
    @DisplayName("15. POST /api/reservations - Doit retourner 400 si le nom du client est vide")
    void shouldReturn400WhenValidationFails() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .param("tableId", table.getId().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reservationValide().nomClient("").build())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Bad Request")));
    }

    @Test
    @DisplayName("16. POST /api/reservations?tableId=99999 - Doit retourner 404 si la table n'existe pas")
    void shouldReturn404WhenTableNotFound() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .param("tableId", "99999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reservationValide().build())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", is("Table non trouvée avec l'id: 99999")));
    }

    @Test
    @DisplayName("17. GET /api/reservations/99999 - Doit retourner 404 avec ErrorResponse conforme")
    void shouldReturn404WhenReservationNotFound() throws Exception {
        mockMvc.perform(get("/api/reservations/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", is("Réservation non trouvée avec l'id: 99999")))
                .andExpect(jsonPath("$.path", is("/api/reservations/99999")));
    }

    @Test
    @DisplayName("18. Annulation automatique - Les réservations EN_ATTENTE expirées passent à ANNULEE")
    void shouldCancelExpiredPendingReservations() {
        Reservation expiree = reservationRepository.save(reservationValide()
                .dateHeure(LocalDateTime.now().minusDays(1)).tableRestaurant(table).build());
        Reservation confirmee = reservationRepository.save(reservationValide()
                .dateHeure(LocalDateTime.now().minusDays(1))
                .statut(StatutReservation.CONFIRMEE).tableRestaurant(table).build());
        Reservation future = reservationRepository.save(reservationValide().tableRestaurant(table).build());

        int nombre = reservationService.annulerReservationsExpirees();

        assertThat(nombre).isEqualTo(1);
        assertThat(reservationRepository.findById(expiree.getId()).orElseThrow().getStatut())
                .isEqualTo(StatutReservation.ANNULEE);
        assertThat(reservationRepository.findById(confirmee.getId()).orElseThrow().getStatut())
                .isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(reservationRepository.findById(future.getId()).orElseThrow().getStatut())
                .isEqualTo(StatutReservation.EN_ATTENTE);
    }
}