package com.wellfed.services;

import com.wellfed.dto.RevenuStatsDTO;
import com.wellfed.dto.StatutCommandeDTO;
import com.wellfed.dto.TopPlatDTO;

import java.time.LocalDateTime;
import java.util.List;

public interface AnalyticsService {

    RevenuStatsDTO getChiffreAffaires(LocalDateTime debut, LocalDateTime fin);

    List<TopPlatDTO> getTopPlats(int limit);

    List<StatutCommandeDTO> getCommandesParStatut();
}
