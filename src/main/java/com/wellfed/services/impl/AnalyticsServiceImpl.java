package com.wellfed.services.impl;

import com.wellfed.dto.RevenuStatsDTO;
import com.wellfed.repositories.CommandeRepository;
import com.wellfed.services.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final CommandeRepository commandeRepository;

    @Override
    public RevenuStatsDTO getChiffreAffaires(LocalDateTime debut, LocalDateTime fin) {
        return commandeRepository.getRevenuGlobal();
    }
}
