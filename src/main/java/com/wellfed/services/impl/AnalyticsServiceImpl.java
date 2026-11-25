package com.wellfed.services.impl;

import com.wellfed.dto.RevenuStatsDTO;
import com.wellfed.dto.StatutCommandeDTO;
import com.wellfed.dto.TopPlatDTO;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.services.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final CommandeRepository commandeRepository;

    @Override
    public RevenuStatsDTO getChiffreAffaires(LocalDateTime debut, LocalDateTime fin) {
        if (debut != null || fin != null) {
            if (debut == null || fin == null) {
                throw new IllegalArgumentException("Les paramètres 'debut' et 'fin' doivent être tous les deux renseignés pour un filtre par date");
            }
            if (debut.isAfter(fin)) {
                throw new IllegalArgumentException("La date de début doit être antérieure à la date de fin");
            }
            return commandeRepository.getRevenuBetweenDates(debut, fin);
        }
        return commandeRepository.getRevenuGlobal();
    }

    @Override
    public List<TopPlatDTO> getTopPlats(int limit) {
        int effectiveLimit = limit > 0 ? limit : 5;
        return commandeRepository.findTopPlats(PageRequest.of(0, effectiveLimit));
    }

    @Override
    public List<StatutCommandeDTO> getCommandesParStatut() {
        return commandeRepository.countCommandesParStatut();
    }
}
