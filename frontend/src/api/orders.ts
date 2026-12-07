import { apiRequest, toSpringLocalDateTime } from './client';
import type {
  AjoutLigneRequest,
  Commande,
  CommandeCreateInput,
  StatutCommande,
  TypeCommande,
} from '../types/api';

export interface OrderSearchFilters {
  debut?: string;
  fin?: string;
  statut?: StatutCommande;
  nomClient?: string;
  typeCommande?: TypeCommande;
}

export function getCommandes(): Promise<Commande[]> {
  return apiRequest<Commande[]>('/api/commandes');
}

export function getCommandeById(id: number): Promise<Commande> {
  return apiRequest<Commande>(`/api/commandes/${id}`);
}

export function createCommande(payload: CommandeCreateInput): Promise<Commande> {
  return apiRequest<Commande>('/api/commandes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCommandeStatut(
  id: number,
  statut: StatutCommande
): Promise<Commande> {
  const params = new URLSearchParams({ statut });
  return apiRequest<Commande>(
    `/api/commandes/${id}/statut?${params.toString()}`,
    {
      method: 'PUT',
    }
  );
}

export function addCommandeLigne(
  id: number,
  payload: AjoutLigneRequest
): Promise<Commande> {
  return apiRequest<Commande>(`/api/commandes/${id}/lignes`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function removeCommandeLigne(
  id: number,
  ligneId: number
): Promise<Commande> {
  return apiRequest<Commande>(`/api/commandes/${id}/lignes/${ligneId}`, {
    method: 'DELETE',
  });
}

export async function searchCommandes(
  filters: OrderSearchFilters
): Promise<Commande[]> {
  const params = new URLSearchParams();
  const rawDebut = filters.debut?.trim() ?? '';
  const rawFin = filters.fin?.trim() ?? '';

  if (rawDebut || rawFin) {
    if (!rawDebut || !rawFin) {
      throw new Error(
        'Les dates de début et de fin doivent être toutes les deux renseignées.'
      );
    }
    const debutIso = toSpringLocalDateTime(rawDebut);
    const finIso = toSpringLocalDateTime(rawFin);
    if (debutIso > finIso) {
      throw new Error(
        'La date de début doit être antérieure ou égale à la date de fin.'
      );
    }
    params.set('debut', debutIso);
    params.set('fin', finIso);
  } else if (filters.statut) {
    params.set('statut', filters.statut);
  } else if (filters.nomClient && filters.nomClient.trim().length > 0) {
    params.set('nomClient', filters.nomClient.trim());
  } else if (filters.typeCommande) {
    params.set('typeCommande', filters.typeCommande);
  }

  const query = params.toString();
  if (!query) {
    return getCommandes();
  }
  return apiRequest<Commande[]>(`/api/commandes/recherche?${query}`);
}
