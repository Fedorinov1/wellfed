import type { Ingredient } from '../types/api';
import { apiRequest } from './client';

export interface IngredientInput {
  nom: string;
  unite?: string | null;
  quantiteStock: number;
  seuilAlerte: number;
}

export function getIngredients(): Promise<Ingredient[]> {
  return apiRequest<Ingredient[]>('/api/ingredients');
}

export function getIngredientById(id: number): Promise<Ingredient> {
  return apiRequest<Ingredient>(`/api/ingredients/${id}`);
}

export function createIngredient(input: IngredientInput): Promise<Ingredient> {
  return apiRequest<Ingredient>('/api/ingredients', {
    method: 'POST',
    body: JSON.stringify({
      nom: input.nom,
      unite: input.unite ?? null,
      quantiteStock: input.quantiteStock,
      seuilAlerte: input.seuilAlerte,
    }),
  });
}

export function updateIngredient(
  id: number,
  input: IngredientInput
): Promise<Ingredient> {
  return apiRequest<Ingredient>(`/api/ingredients/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      nom: input.nom,
      unite: input.unite ?? null,
      quantiteStock: input.quantiteStock,
      seuilAlerte: input.seuilAlerte,
    }),
  });
}

export function deleteIngredient(id: number): Promise<void> {
  return apiRequest<void>(`/api/ingredients/${id}`, {
    method: 'DELETE',
  });
}

export function searchIngredientsByNom(nom: string): Promise<Ingredient[]> {
  return apiRequest<Ingredient[]>(
    `/api/ingredients/recherche?nom=${encodeURIComponent(nom)}`
  );
}

export function getIngredientsStockBas(): Promise<Ingredient[]> {
  return apiRequest<Ingredient[]>('/api/ingredients/stock-bas');
}

export function getIngredientsByPlat(platId: number): Promise<Ingredient[]> {
  return apiRequest<Ingredient[]>(`/api/ingredients/plat/${platId}`);
}

export function addIngredientToPlat(
  ingredientId: number,
  platId: number
): Promise<Ingredient> {
  return apiRequest<Ingredient>(
    `/api/ingredients/${ingredientId}/plat/${platId}`,
    {
      method: 'PUT',
    }
  );
}

export function removeIngredientFromPlat(
  ingredientId: number,
  platId: number
): Promise<Ingredient> {
  return apiRequest<Ingredient>(
    `/api/ingredients/${ingredientId}/plat/${platId}`,
    {
      method: 'DELETE',
    }
  );
}
