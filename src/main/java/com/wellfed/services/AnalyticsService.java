package com.wellfed.services;

import com.wellfed.dto.RevenuStatsDTO;

import java.time.LocalDateTime;

public interface AnalyticsService {

    RevenuStatsDTO getChiffreAffaires(LocalDateTime debut, LocalDateTime fin);
}
