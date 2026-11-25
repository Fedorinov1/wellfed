package com.wellfed.config;

import com.wellfed.repositories.CategorieRepository;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.repositories.PlatRepository;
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

    private DataSeeder dataSeeder;

    @BeforeEach
    void setUp() {
        commandeRepository.deleteAll();
        platRepository.deleteAll();
        categorieRepository.deleteAll();
        dataSeeder = new DataSeeder(categorieRepository, platRepository, commandeRepository);
    }

    @Test
    @DisplayName("DataSeeder - Peuple 4 catégories, 12 plats et 6 commandes lorsque la base est vide")
    void shouldSeedDataWhenRepositoriesAreEmpty() {
        dataSeeder.run();

        assertThat(categorieRepository.count()).isEqualTo(4);
        assertThat(platRepository.count()).isEqualTo(12);
        assertThat(commandeRepository.count()).isEqualTo(6);
    }

    @Test
    @DisplayName("DataSeeder - Respecte l'idempotence et ne double pas les données")
    void shouldBeIdempotentOnSubsequentRuns() {
        dataSeeder.run();
        long catCount = categorieRepository.count();
        long platCount = platRepository.count();
        long cmdCount = commandeRepository.count();

        // Second run
        dataSeeder.run();

        assertThat(categorieRepository.count()).isEqualTo(catCount);
        assertThat(platRepository.count()).isEqualTo(platCount);
        assertThat(commandeRepository.count()).isEqualTo(cmdCount);
    }
}
