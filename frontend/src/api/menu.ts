import { apiRequest } from './client';
import type { Categorie, Plat, PlatInput } from '../types/api';

export interface CategorieInput {
  nom: string;
  description?: string | null;
}

export interface PlatUpdateInput {
  nom: string;
  description?: string | null;
  prix: number;
  disponible: boolean;
}

export function getCategories(): Promise<Categorie[]> {
  return apiRequest<Categorie[]>('/api/categories');
}

export function createCategorie(payload: CategorieInput): Promise<Categorie> {
  return apiRequest<Categorie>('/api/categories', {
    method: 'POST',
    body: JSON.stringify({
      nom: payload.nom,
      description: payload.description ?? null,
    }),
  });
}

export function updateCategorie(
  id: number,
  payload: CategorieInput
): Promise<Categorie> {
  return apiRequest<Categorie>(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      nom: payload.nom,
      description: payload.description ?? null,
    }),
  });
}

export function deleteCategorie(id: number): Promise<void> {
  return apiRequest<void>(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}

export function getPlats(): Promise<Plat[]> {
  return apiRequest<Plat[]>('/api/plats');
}

export function createPlat(payload: PlatInput): Promise<Plat> {
  return apiRequest<Plat>('/api/plats', {
    method: 'POST',
    body: JSON.stringify({
      nom: payload.nom,
      description: payload.description ?? null,
      prix: payload.prix,
      disponible: payload.disponible ?? true,
      categorie: payload.categorie ?? null,
    }),
  });
}

export function updatePlat(id: number, payload: PlatUpdateInput): Promise<Plat> {
  // Backend PlatServiceImpl.modifierPlat intentionally preserves existing categorie;
  // category changes must use Pattern 2 (assignPlatCategory) or Pattern 5 (unassignPlatCategory).
  return apiRequest<Plat>(`/api/plats/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      nom: payload.nom,
      description: payload.description ?? null,
      prix: payload.prix,
      disponible: payload.disponible,
    }),
  });
}

export function deletePlat(id: number): Promise<void> {
  return apiRequest<void>(`/api/plats/${id}`, {
    method: 'DELETE',
  });
}

export function getPlatsByCategorie(categorieId: number): Promise<Plat[]> {
  return apiRequest<Plat[]>(`/api/plats/categorie/${categorieId}`);
}

export function getPlatsByPrix(min: number, max: number): Promise<Plat[]> {
  const params = new URLSearchParams({
    min: String(min),
    max: String(max),
  });
  return apiRequest<Plat[]>(`/api/plats/prix?${params.toString()}`);
}

export function getPlatsDisponibles(): Promise<Plat[]> {
  return apiRequest<Plat[]>('/api/plats/disponible');
}

export function assignPlatCategory(
  platId: number,
  categorieId: number
): Promise<Plat> {
  return apiRequest<Plat>(`/api/plats/${platId}/categorie/${categorieId}`, {
    method: 'PUT',
  });
}

export function unassignPlatCategory(platId: number): Promise<Plat> {
  return apiRequest<Plat>(`/api/plats/${platId}/categorie`, {
    method: 'DELETE',
  });
}
