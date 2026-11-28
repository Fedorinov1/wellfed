import type {
  RevenuStatsDTO,
  StatutCommandeDTO,
  TopPlatDTO,
} from '../types/api';
import { apiRequest, toSpringLocalDateTime } from './client';

export function getChiffreAffaires(
  startDate?: string,
  endDate?: string
): Promise<RevenuStatsDTO> {
  const rawStart = startDate?.trim() ?? '';
  const rawEnd = endDate?.trim() ?? '';

  if (!rawStart && !rawEnd) {
    return apiRequest<RevenuStatsDTO>('/api/analytics/chiffre-affaires');
  }

  if (!rawStart || !rawEnd) {
    throw new Error(
      'Les dates de début et de fin doivent être renseignées ensemble.'
    );
  }

  const normalizedStart = toSpringLocalDateTime(rawStart);
  const normalizedEnd = toSpringLocalDateTime(rawEnd);

  if (!normalizedStart || !normalizedEnd) {
    throw new Error(
      'Les dates de début et de fin doivent être renseignées ensemble.'
    );
  }

  if (normalizedStart > normalizedEnd) {
    throw new Error(
      'La date de début doit être antérieure ou égale à la date de fin.'
    );
  }

  const params = new URLSearchParams({
    startDate: normalizedStart,
    endDate: normalizedEnd,
  });
  return apiRequest<RevenuStatsDTO>(
    `/api/analytics/chiffre-affaires?${params.toString()}`
  );
}

export function getTopPlats(limit = 5): Promise<TopPlatDTO[]> {
  const params = new URLSearchParams({
    limit: String(limit),
  });
  return apiRequest<TopPlatDTO[]>(
    `/api/analytics/top-plats?${params.toString()}`
  );
}

export function getCommandesParStatut(): Promise<StatutCommandeDTO[]> {
  return apiRequest<StatutCommandeDTO[]>('/api/analytics/commandes-par-statut');
}
