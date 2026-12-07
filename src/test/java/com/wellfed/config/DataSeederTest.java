package com.wellfed.config;

import com.wellfed.repositories.CategorieRepository;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.IngredientRepository;
import com.wellfed.repositories.LivraisonRepository;
import com.wellfed.repositories.LivreurRepository;
import com.wellfed.repositories.PlatRepository;
import com.wellfed.repositories.ReservationRepository;
import com.wellfed.repositories.TableRestaurantRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class DataSeederTest {

    @Autowired
    private CategorieRepository categorieRepository;

    @Autowired
    private PlatRepository platRepository;

    @Autowired
    private CommandeRepository commandeRepository;

    @Autowired
    private TableRestaurantRepository tableRestaurantRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private LivreurRepository livreurRepository;

    @Autowired
    private LivraisonRepository livraisonRepository;

    @Autowired
    private IngredientRepository ingredientRepository;

    private DataSeeder dataSeeder;

    @BeforeEach
    void setUp() {
        livraisonRepository.deleteAll();
        livreurRepository.deleteAll();
        reservationRepository.deleteAll();
        tableRestaurantRepository.deleteAll();
        ingredientRepository.deleteAll();
        commandeRepository.deleteAll();
        platRepository.deleteAll();
        categorieRepository.deleteAll();
        dataSeeder = new DataSeeder(
                categorieRepository,
                platRepository,
                commandeRepository,
                tableRestaurantRepository,
                reservationRepository,
                livreurRepository,
                livraisonRepository,
                ingredientRepository
        );
    }

    @Test
    @DisplayName("DataSeeder - Peuple l'ensemble des modules lorsque la base est vide")
    void shouldSeedDataWhenRepositoriesAreEmpty() {
        dataSeeder.run();

        assertThat(categorieRepository.count()).isEqualTo(4);
        assertThat(platRepository.count()).isEqualTo(12);
        assertThat(commandeRepository.count()).isEqualTo(6);
        assertThat(tableRestaurantRepository.count()).isBetween(8L, 10L);
        assertThat(reservationRepository.count()).isEqualTo(3);
        assertThat(livreurRepository.count()).isEqualTo(4);
        assertThat(livraisonRepository.count()).isEqualTo(2);
        assertThat(ingredientRepository.count()).isGreaterThanOrEqualTo(15);
        assertThat(ingredientRepository.findIngredientsStockBas().size()).isGreaterThanOrEqualTo(2);
    }

    @Test
    @DisplayName("DataSeeder - Respecte l'idempotence et ne double pas les données")
    void shouldBeIdempotentOnSubsequentRuns() {
        dataSeeder.run();
        long catCount = categorieRepository.count();
        long platCount = platRepository.count();
        long cmdCount = commandeRepository.count();
        long tableCount = tableRestaurantRepository.count();
        long resCount = reservationRepository.count();
        long livreurCount = livreurRepository.count();
        long livraisonCount = livraisonRepository.count();
        long ingCount = ingredientRepository.count();

        // Second run
        dataSeeder.run();

        assertThat(categorieRepository.count()).isEqualTo(catCount);
        assertThat(platRepository.count()).isEqualTo(platCount);
        assertThat(commandeRepository.count()).isEqualTo(cmdCount);
        assertThat(tableRestaurantRepository.count()).isEqualTo(tableCount);
        assertThat(reservationRepository.count()).isEqualTo(resCount);
        assertThat(livreurRepository.count()).isEqualTo(livreurCount);
        assertThat(livraisonRepository.count()).isEqualTo(livraisonCount);
        assertThat(ingredientRepository.count()).isEqualTo(ingCount);
    }
}
