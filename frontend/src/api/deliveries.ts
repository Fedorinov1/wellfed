import type { Livraison, Livreur, StatutLivraison } from '../types/api';
import { apiRequest } from './client';

export interface LivreurInput {
  nom: string;
  telephone?: string | null;
  disponible?: boolean;
}

export interface LivraisonInput {
  adresse: string;
}

export function getLivreurs(): Promise<Livreur[]> {
  return apiRequest<Livreur[]>('/api/livreurs');
}

export function getLivreursDisponibles(): Promise<Livreur[]> {
  return apiRequest<Livreur[]>('/api/livreurs/disponibles');
}

export function createLivreur(input: LivreurInput): Promise<Livreur> {
  return apiRequest<Livreur>('/api/livreurs', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateLivreur(
  id: number,
  input: LivreurInput
): Promise<Livreur> {
  return apiRequest<Livreur>(`/api/livreurs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteLivreur(id: number): Promise<void> {
  return apiRequest<void>(`/api/livreurs/${id}`, {
    method: 'DELETE',
  });
}

export function getLivraisons(): Promise<Livraison[]> {
  return apiRequest<Livraison[]>('/api/livraisons');
}

export function createLivraison(input: LivraisonInput): Promise<Livraison> {
  return apiRequest<Livraison>('/api/livraisons', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateLivraison(
  id: number,
  input: LivraisonInput
): Promise<Livraison> {
  return apiRequest<Livraison>(`/api/livraisons/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteLivraison(id: number): Promise<void> {
  return apiRequest<void>(`/api/livraisons/${id}`, {
    method: 'DELETE',
  });
}

export function getLivraisonsByStatut(
  statut: StatutLivraison
): Promise<Livraison[]> {
  return apiRequest<Livraison[]>(`/api/livraisons/statut/${statut}`);
}

export function getLivraisonsByLivreur(
  livreurId: number
): Promise<Livraison[]> {
  return apiRequest<Livraison[]>(`/api/livraisons/livreur/${livreurId}`);
}

export function updateLivraisonStatut(
  id: number,
  statut: StatutLivraison
): Promise<Livraison> {
  return apiRequest<Livraison>(
    `/api/livraisons/${id}/statut?statut=${encodeURIComponent(statut)}`,
    {
      method: 'PUT',
    }
  );
}

export function assignLivreur(
  livraisonId: number,
  livreurId: number
): Promise<Livraison> {
  return apiRequest<Livraison>(
    `/api/livraisons/${livraisonId}/livreur/${livreurId}`,
    {
      method: 'PUT',
    }
  );
}

export function unassignLivreur(livraisonId: number): Promise<Livraison> {
  return apiRequest<Livraison>(`/api/livraisons/${livraisonId}/livreur`, {
    method: 'DELETE',
  });
}
