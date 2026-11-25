package com.wellfed.scheduling;

import com.wellfed.entities.Ingredient;
import com.wellfed.services.IngredientService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class StockScheduler {

    private final IngredientService ingredientService;

    @Scheduled(fixedRate = 3600000, initialDelay = 60000)
    public void alerterStockBas() {
        List<Ingredient> bas = ingredientService.findIngredientsStockBas();
        for (Ingredient i : bas) {
            log.warn("ALERTE STOCK: {} - stock {} {} (seuil {})",
                    i.getNom(), i.getQuantiteStock(), i.getUnite(), i.getSeuilAlerte());
        }
    }
}