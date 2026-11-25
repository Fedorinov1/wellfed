package com.wellfed.dto;

import com.wellfed.entities.StatutCommande;

public record StatutCommandeDTO(
    StatutCommande statut,
    Long count
) {}
