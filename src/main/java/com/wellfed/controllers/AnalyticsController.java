package com.wellfed.controllers;

import com.wellfed.dto.RevenuStatsDTO;
import com.wellfed.services.AnalyticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@Tag(name = "Analytics", description = "Statistiques de ventes et rapports d'activité")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/chiffre-affaires")
    @Operation(summary = "Obtenir le chiffre d'affaires", description = "Calcule le chiffre d'affaires total et le nombre de commandes, avec filtrage optionnel par plage de dates")
    public ResponseEntity<RevenuStatsDTO> getChiffreAffaires(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        return ResponseEntity.ok(analyticsService.getChiffreAffaires(startDate, endDate));
    }
}
