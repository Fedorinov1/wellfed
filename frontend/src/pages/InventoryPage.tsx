import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Link2,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Unlink,
} from 'lucide-react';
import { ApiError } from '../api/client';
import {
  addIngredientToPlat,
  createIngredient,
  deleteIngredient,
  getIngredients,
  getIngredientsByPlat,
  getIngredientsStockBas,
  removeIngredientFromPlat,
  searchIngredientsByNom,
  updateIngredient,
} from '../api/inventory';
import { getPlats } from '../api/menu';
import { PageHeader } from '../components/layout/PageHeader';
import { AlertBanner } from '../components/ui/AlertBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import type { Ingredient, Plat } from '../types/api';

function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return 'Une erreur inattendue est survenue.';
}

function isLowStock(ingredient: Ingredient): boolean {
  return ingredient.quantiteStock <= ingredient.seuilAlerte;
}

export function InventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [allIngredients, setAllIngredients] = useState<Ingredient[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filter state
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [stockBasOnly, setStockBasOnly] = useState(false);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(
    null
  );
  const [formNom, setFormNom] = useState('');
  const [formUnite, setFormUnite] = useState('');
  const [formQuantiteStock, setFormQuantiteStock] = useState('');
  const [formSeuilAlerte, setFormSeuilAlerte] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete dialog state
  const [deletingIngredient, setDeletingIngredient] =
    useState<Ingredient | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Recipe Composition state
  const [selectedPlatId, setSelectedPlatId] = useState<string>('');
  const [dishIngredients, setDishIngredients] = useState<Ingredient[]>([]);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [selectedAttachIngredientId, setSelectedAttachIngredientId] =
    useState<string>('');
  const [recipeMutating, setRecipeMutating] = useState(false);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ingredientsData, platsData] = await Promise.all([
        getIngredients(),
        getPlats(),
      ]);
      setIngredients(ingredientsData);
      setAllIngredients(ingredientsData);
      setPlats(platsData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const reloadActiveView = useCallback(
    async (nextStockBasOnly: boolean, nextSearch: string) => {
      setLoading(true);
      setError(null);
      try {
        const [allData, filteredData] = await Promise.all([
          getIngredients(),
          nextStockBasOnly
            ? getIngredientsStockBas()
            : nextSearch.trim().length > 0
              ? searchIngredientsByNom(nextSearch.trim())
              : Promise.resolve<Ingredient[] | null>(null),
        ]);
        setAllIngredients(allData);
        setIngredients(filteredData ?? allData);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const loadRecipeForPlat = useCallback(async (platIdStr: string) => {
    setSelectedPlatId(platIdStr);
    setSelectedAttachIngredientId('');
    if (!platIdStr) {
      setDishIngredients([]);
      return;
    }
    setRecipeLoading(true);
    setError(null);
    try {
      const linked = await getIngredientsByPlat(Number(platIdStr));
      setDishIngredients(linked);
    } catch (err) {
      setError(getErrorMessage(err));
      setDishIngredients([]);
    } finally {
      setRecipeLoading(false);
    }
  }, []);

  const handleSearchSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSuccess(null);
    const trimmed = searchInput.trim();
    setStockBasOnly(false);
    setActiveSearch(trimmed);
    setLoading(true);
    setError(null);
    try {
      const data =
        trimmed.length > 0
          ? await searchIngredientsByNom(trimmed)
          : await getIngredients();
      setIngredients(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStockBas = async () => {
    setSuccess(null);
    const next = !stockBasOnly;
    setStockBasOnly(next);
    setActiveSearch('');
    setSearchInput('');
    setLoading(true);
    setError(null);
    try {
      const data = next ? await getIngredientsStockBas() : await getIngredients();
      setIngredients(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = async () => {
    setSuccess(null);
    setStockBasOnly(false);
    setSearchInput('');
    setActiveSearch('');
    setLoading(true);
    setError(null);
    try {
      const data = await getIngredients();
      setAllIngredients(data);
      setIngredients(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingIngredient(null);
    setFormNom('');
    setFormUnite('');
    setFormQuantiteStock('0');
    setFormSeuilAlerte('0');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setFormNom(ingredient.nom);
    setFormUnite(ingredient.unite ?? '');
    setFormQuantiteStock(String(ingredient.quantiteStock));
    setFormSeuilAlerte(String(ingredient.seuilAlerte));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveIngredient = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);

    const trimmedNom = formNom.trim();
    const trimmedUnite = formUnite.trim();
    const parsedStock = Number(formQuantiteStock);
    const parsedSeuil = Number(formSeuilAlerte);

    if (!trimmedNom) {
      setFormError("Le nom de l'ingrédient est obligatoire.");
      return;
    }
    if (trimmedNom.length > 100) {
      setFormError('Le nom ne doit pas dépasser 100 caractères.');
      return;
    }
    if (trimmedUnite.length > 20) {
      setFormError("L'unité ne doit pas dépasser 20 caractères.");
      return;
    }
    if (
      formQuantiteStock.trim() === '' ||
      Number.isNaN(parsedStock) ||
      parsedStock < 0
    ) {
      setFormError('La quantité en stock doit être supérieure ou égale à 0.');
      return;
    }
    if (
      formSeuilAlerte.trim() === '' ||
      Number.isNaN(parsedSeuil) ||
      parsedSeuil < 0
    ) {
      setFormError("Le seuil d'alerte doit être supérieur ou égal à 0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nom: trimmedNom,
        unite: trimmedUnite.length > 0 ? trimmedUnite : null,
        quantiteStock: parsedStock,
        seuilAlerte: parsedSeuil,
      };
      if (editingIngredient) {
        await updateIngredient(editingIngredient.id, payload);
        setSuccess(`Ingrédient « ${trimmedNom} » mis à jour.`);
      } else {
        await createIngredient(payload);
        setSuccess(`Ingrédient « ${trimmedNom} » ajouté au stock.`);
      }
      setModalOpen(false);
      await reloadActiveView(stockBasOnly, activeSearch);
      if (selectedPlatId) {
        await loadRecipeForPlat(selectedPlatId);
      }
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingIngredient) {
      return;
    }
    setDeletingBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteIngredient(deletingIngredient.id);
      const removedName = deletingIngredient.nom;
      setDeletingIngredient(null);
      setSuccess(`Ingrédient « ${removedName} » supprimé.`);
      await reloadActiveView(stockBasOnly, activeSearch);
      if (selectedPlatId) {
        await loadRecipeForPlat(selectedPlatId);
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setDeletingIngredient(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleAttachIngredient = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedPlatId || !selectedAttachIngredientId) {
      return;
    }
    setRecipeMutating(true);
    setError(null);
    setSuccess(null);
    try {
      const platId = Number(selectedPlatId);
      const ingredientId = Number(selectedAttachIngredientId);
      await addIngredientToPlat(ingredientId, platId);
      setSelectedAttachIngredientId('');
      const linked = await getIngredientsByPlat(platId);
      setDishIngredients(linked);
      setSuccess('Ingrédient associé à la recette du plat.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRecipeMutating(false);
    }
  };

  const handleDetachIngredient = async (ingredientId: number) => {
    if (!selectedPlatId) {
      return;
    }
    setRecipeMutating(true);
    setError(null);
    setSuccess(null);
    try {
      const platId = Number(selectedPlatId);
      await removeIngredientFromPlat(ingredientId, platId);
      const linked = await getIngredientsByPlat(platId);
      setDishIngredients(linked);
      setSuccess('Ingrédient retiré de la recette du plat.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRecipeMutating(false);
    }
  };

  const lowStockCount = allIngredients.filter(isLowStock).length;
  const availableToLink = allIngredients.filter(
    (ing) => !dishIngredients.some((linked) => linked.id === ing.id)
  );
  const hasActiveFilter = stockBasOnly || activeSearch.length > 0;

  return (
    <section className="space-y-6">
      <PageHeader
        title="Inventaire"
        subtitle="Suivi des stocks d'ingrédients et recettes des plats"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouvel ingrédient
          </button>
        }
      />

      <AlertBanner
        variant="error"
        message={error}
        onDismiss={() => setError(null)}
      />
      <AlertBanner
        variant="success"
        message={success}
        onDismiss={() => setSuccess(null)}
      />

      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            <strong>{lowStockCount}</strong> ingrédient
            {lowStockCount > 1 ? 's' : ''} en stock bas (quantité ≤ seuil
            d&apos;alerte).
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Ingredients stock management */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <form
                noValidate
                onSubmit={(e) => {
                  void handleSearchSubmit(e);
                }}
                className="flex flex-1 items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--wf-ink-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Rechercher un ingrédient par nom..."
                    aria-label="Rechercher un ingrédient"
                    className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] py-2 pr-3 pl-9 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface-muted)] px-3 py-2 text-sm font-medium text-[var(--wf-ink)] transition-colors hover:bg-stone-200"
                >
                  Rechercher
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={stockBasOnly}
                  onClick={() => {
                    void handleToggleStockBas();
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    stockBasOnly
                      ? 'border-red-300 bg-red-100 text-red-900'
                      : 'border-[var(--wf-border)] bg-[var(--wf-surface)] text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Stock bas uniquement
                </button>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      void handleResetFilters();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm font-medium text-[var(--wf-ink-muted)] transition-colors hover:bg-[var(--wf-surface-muted)] hover:text-[var(--wf-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Réinitialiser
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-8 text-center text-sm text-[var(--wf-ink-muted)]">
              Chargement des ingrédients...
            </div>
          ) : ingredients.length === 0 ? (
            hasActiveFilter ? (
              <EmptyState
                title="Aucun ingrédient trouvé"
                description="Aucun ingrédient ne correspond aux critères actuels."
                icon={<Package className="h-6 w-6" aria-hidden="true" />}
                actionLabel="Réinitialiser les filtres"
                onAction={() => {
                  void handleResetFilters();
                }}
              />
            ) : (
              <EmptyState
                title="Aucun ingrédient enregistré"
                description="Ajoutez vos ingrédients pour suivre les niveaux de stock et configurer les recettes des plats."
                icon={<Package className="h-6 w-6" aria-hidden="true" />}
                actionLabel="Nouvel ingrédient"
                onAction={openCreateModal}
              />
            )
          ) : (
            <div className="overflow-hidden rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] shadow-xs">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--wf-border)] text-left text-sm">
                  <thead className="bg-[var(--wf-surface-muted)] text-xs font-semibold uppercase tracking-wide text-[var(--wf-ink-muted)]">
                    <tr>
                      <th className="px-4 py-3">Ingrédient</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Seuil d&apos;alerte</th>
                      <th className="px-4 py-3">État</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wf-border)]">
                    {ingredients.map((ing) => {
                      const low = isLowStock(ing);
                      return (
                        <tr
                          key={ing.id}
                          data-low-stock={low ? 'true' : 'false'}
                          className={
                            low
                              ? 'bg-red-50/70 transition-colors hover:bg-red-50'
                              : 'transition-colors hover:bg-[var(--wf-surface-muted)]/50'
                          }
                        >
                          <td className="px-4 py-3 font-medium text-[var(--wf-ink)]">
                            {ing.nom}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-[var(--wf-ink)]">
                            {ing.quantiteStock}
                            {ing.unite ? ` ${ing.unite}` : ''}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-[var(--wf-ink-muted)]">
                            {ing.seuilAlerte}
                            {ing.unite ? ` ${ing.unite}` : ''}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              status={low ? 'STOCK_BAS' : 'STOCK_OK'}
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(ing)}
                                aria-label={`Modifier ${ing.nom}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] transition-colors hover:bg-[var(--wf-surface-muted)]"
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingIngredient(ing)}
                                aria-label={`Supprimer ${ing.nom}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right col: Dish Recipe Composition (Pattern 3 & Pattern 6) */}
        <aside className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Link2
              className="h-5 w-5 text-[var(--wf-accent)]"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-[var(--wf-ink)]">
              Composition des recettes
            </h2>
          </div>

          <p className="mb-4 text-xs text-[var(--wf-ink-muted)]">
            Sélectionnez un plat pour consulter, associer (Pattern 3) ou retirer
            (Pattern 6) ses ingrédients.
          </p>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="recipe-plat-select"
                className="mb-1.5 block text-xs font-medium text-[var(--wf-ink)]"
              >
                Plat à composer
              </label>
              <select
                id="recipe-plat-select"
                aria-label="Plat à composer"
                value={selectedPlatId}
                onChange={(e) => {
                  void loadRecipeForPlat(e.target.value);
                }}
                className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              >
                <option value="">— Sélectionner un plat —</option>
                {plats.map((plat) => (
                  <option key={plat.id} value={String(plat.id)}>
                    {plat.nom}
                  </option>
                ))}
              </select>
            </div>

            {selectedPlatId && (
              <div className="space-y-4 border-t border-[var(--wf-border)] pt-4">
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--wf-ink-muted)]">
                    Ingrédients du plat
                  </h3>

                  {recipeLoading ? (
                    <p className="text-sm text-[var(--wf-ink-muted)]">
                      Chargement de la recette...
                    </p>
                  ) : dishIngredients.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[var(--wf-border)] bg-[var(--wf-surface-muted)]/50 px-3 py-4 text-center text-xs text-[var(--wf-ink-muted)]">
                      Aucun ingrédient associé à ce plat.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {dishIngredients.map((ing) => (
                        <li
                          key={ing.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface-muted)]/40 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--wf-ink)]">
                              {ing.nom}
                            </p>
                            <p className="text-xs text-[var(--wf-ink-muted)]">
                              Stock : {ing.quantiteStock}
                              {ing.unite ? ` ${ing.unite}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={recipeMutating}
                            onClick={() => {
                              void handleDetachIngredient(ing.id);
                            }}
                            aria-label={`Retirer ${ing.nom} du plat`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50"
                          >
                            <Unlink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Retirer
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <form
                  noValidate
                  onSubmit={(e) => {
                    void handleAttachIngredient(e);
                  }}
                  className="space-y-2 border-t border-[var(--wf-border)] pt-4"
                >
                  <label
                    htmlFor="recipe-attach-ingredient"
                    className="block text-xs font-medium text-[var(--wf-ink)]"
                  >
                    Ajouter un ingrédient au plat
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="recipe-attach-ingredient"
                      aria-label="Ingrédient à associer"
                      value={selectedAttachIngredientId}
                      onChange={(e) =>
                        setSelectedAttachIngredientId(e.target.value)
                      }
                      disabled={availableToLink.length === 0 || recipeMutating}
                      className="min-w-0 flex-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none disabled:opacity-50"
                    >
                      <option value="">
                        {availableToLink.length === 0
                          ? 'Tous les ingrédients sont associés'
                          : '— Choisir un ingrédient —'}
                      </option>
                      {availableToLink.map((ing) => (
                        <option key={ing.id} value={String(ing.id)}>
                          {ing.nom}
                          {ing.unite ? ` (${ing.unite})` : ''}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={!selectedAttachIngredientId || recipeMutating}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--wf-accent)] px-3 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Ajouter au plat
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Create / Edit Ingredient Modal */}
      <Modal
        open={modalOpen}
        title={
          editingIngredient
            ? `Modifier « ${editingIngredient.nom} »`
            : 'Nouvel ingrédient'
        }
        onClose={() => setModalOpen(false)}
      >
        <form
          noValidate
          onSubmit={(e) => {
            void handleSaveIngredient(e);
          }}
          className="space-y-4"
        >
          <AlertBanner
            variant="error"
            message={formError}
            onDismiss={() => setFormError(null)}
          />

          <div>
            <label
              htmlFor="ingredient-nom"
              className="mb-1 block text-sm font-medium text-[var(--wf-ink)]"
            >
              Nom *
            </label>
            <input
              id="ingredient-nom"
              type="text"
              maxLength={100}
              value={formNom}
              onChange={(e) => setFormNom(e.target.value)}
              placeholder="Ex. Tomates San Marzano"
              className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ingredient-unite"
              className="mb-1 block text-sm font-medium text-[var(--wf-ink)]"
            >
              Unité
            </label>
            <input
              id="ingredient-unite"
              type="text"
              maxLength={20}
              value={formUnite}
              onChange={(e) => setFormUnite(e.target.value)}
              placeholder="Ex. kg, L, g, pièces"
              className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ingredient-stock"
                className="mb-1 block text-sm font-medium text-[var(--wf-ink)]"
              >
                Quantité en stock *
              </label>
              <input
                id="ingredient-stock"
                type="number"
                step="any"
                min="0"
                value={formQuantiteStock}
                onChange={(e) => setFormQuantiteStock(e.target.value)}
                className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ingredient-seuil"
                className="mb-1 block text-sm font-medium text-[var(--wf-ink)]"
              >
                Seuil d&apos;alerte *
              </label>
              <input
                id="ingredient-seuil"
                type="number"
                step="any"
                min="0"
                value={formSeuilAlerte}
                onChange={(e) => setFormSeuilAlerte(e.target.value)}
                className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              {saving
                ? 'Enregistrement...'
                : editingIngredient
                  ? 'Enregistrer'
                  : "Créer l'ingrédient"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deletingIngredient !== null}
        title="Supprimer l'ingrédient ?"
        message={
          deletingIngredient
            ? `Voulez-vous vraiment supprimer « ${deletingIngredient.nom} » du stock ?`
            : ''
        }
        confirmLabel="Supprimer"
        destructive={true}
        loading={deletingBusy}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        onCancel={() => setDeletingIngredient(null)}
      />
    </section>
  );
}
