import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, RotateCcw, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { ApiError } from '../api/client';
import { getPlats } from '../api/menu';
import {
  addCommandeLigne,
  createCommande,
  getCommandes,
  removeCommandeLigne,
  searchCommandes,
  updateCommandeStatut,
} from '../api/orders';
import { PageHeader } from '../components/layout/PageHeader';
import { AlertBanner } from '../components/ui/AlertBanner';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatCurrency } from '../utils/currency';
import type {
  Commande,
  Plat,
  StatutCommande,
  TypeCommande,
} from '../types/api';

type SearchMode = 'all' | 'statut' | 'type' | 'client' | 'periode';

interface PosLineDraft {
  key: number;
  platId: string;
  quantite: string;
}

const STATUT_OPTIONS: Array<{ value: StatutCommande; label: string }> = [
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'EN_PREPARATION', label: 'En préparation' },
  { value: 'PRETE', label: 'Prête' },
  { value: 'LIVREE', label: 'Livrée' },
  { value: 'ANNULEE', label: 'Annulée' },
];

const TYPE_OPTIONS: Array<{ value: TypeCommande; label: string }> = [
  { value: 'SUR_PLACE', label: 'Sur place' },
  { value: 'A_EMPORTER', label: 'À emporter' },
  { value: 'LIVRAISON', label: 'Livraison' },
];

function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return 'Une erreur inattendue est survenue.';
}

function formatDateTime(iso: string): string {
  if (!iso) {
    return '—';
  }
  return iso.replace('T', ' ').slice(0, 16);
}

export function OrdersPage() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Search/filter state
  const [searchMode, setSearchMode] = useState<SearchMode>('all');
  const [filterStatut, setFilterStatut] = useState<StatutCommande>('EN_ATTENTE');
  const [filterType, setFilterType] = useState<TypeCommande>('SUR_PLACE');
  const [filterClient, setFilterClient] = useState('');
  const [filterDebut, setFilterDebut] = useState('');
  const [filterFin, setFilterFin] = useState('');

  // Selected order mutations
  const [nextStatut, setNextStatut] = useState<StatutCommande>('EN_ATTENTE');
  const [updatingStatut, setUpdatingStatut] = useState(false);
  const [addPlatId, setAddPlatId] = useState('');
  const [addQuantite, setAddQuantite] = useState('1');
  const [mutatingLine, setMutatingLine] = useState(false);

  // POS Modal state
  const [posOpen, setPosOpen] = useState(false);
  const [posNomClient, setPosNomClient] = useState('');
  const [posTelephone, setPosTelephone] = useState('');
  const [posType, setPosType] = useState<TypeCommande>('SUR_PLACE');
  const [posLines, setPosLines] = useState<PosLineDraft[]>([
    { key: 1, platId: '', quantite: '1' },
  ]);
  const [nextLineKey, setNextLineKey] = useState(2);
  const [posSaving, setPosSaving] = useState(false);

  const availablePlats = useMemo(
    () => plats.filter((p) => p.disponible === true),
    [plats]
  );

  const selectedOrder = useMemo(
    () => commandes.find((c) => c.id === selectedId) ?? commandes[0] ?? null,
    [commandes, selectedId]
  );

  useEffect(() => {
    if (selectedOrder) {
      setNextStatut(selectedOrder.statut);
    }
  }, [selectedOrder]);

  useEffect(() => {
    if (!addPlatId && availablePlats.length > 0) {
      setAddPlatId(String(availablePlats[0].id));
    }
  }, [availablePlats, addPlatId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ordersData, platsData] = await Promise.all([
        getCommandes(),
        getPlats(),
      ]);
      setCommandes(ordersData);
      setPlats(platsData);
      if (ordersData.length > 0) {
        setSelectedId((prev) =>
          prev !== null && ordersData.some((o) => o.id === prev)
            ? prev
            : ordersData[0].id
        );
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const syncUpdatedOrder = (updated: Commande) => {
    setCommandes((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      if (exists) {
        return prev.map((c) => (c.id === updated.id ? updated : c));
      }
      return [updated, ...prev];
    });
    setSelectedId(updated.id);
  };

  const handleSearchSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (searchMode === 'client' && !filterClient.trim()) {
      setError('Veuillez saisir un nom de client pour rechercher.');
      return;
    }

    setLoading(true);
    try {
      let results: Commande[];
      switch (searchMode) {
        case 'all':
          results = await getCommandes();
          break;
        case 'statut':
          results = await searchCommandes({ statut: filterStatut });
          break;
        case 'type':
          results = await searchCommandes({ typeCommande: filterType });
          break;
        case 'client':
          results = await searchCommandes({ nomClient: filterClient });
          break;
        case 'periode':
          results = await searchCommandes({
            debut: filterDebut,
            fin: filterFin,
          });
          break;
      }
      setCommandes(results);
      setSelectedId(results.length > 0 ? results[0].id : null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetSearch = async () => {
    setSearchMode('all');
    setFilterClient('');
    setFilterDebut('');
    setFilterFin('');
    setLoading(true);
    setError(null);
    try {
      const ordersData = await getCommandes();
      setCommandes(ordersData);
      setSelectedId(ordersData.length > 0 ? ordersData[0].id : null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedOrder) {
      return;
    }
    setUpdatingStatut(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateCommandeStatut(selectedOrder.id, nextStatut);
      syncUpdatedOrder(updated);
      setSuccess(
        `Statut de la commande #${updated.id} mis à jour (${updated.statut}).`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingStatut(false);
    }
  };

  const handleAddLine = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedOrder || selectedOrder.statut !== 'EN_ATTENTE') {
      return;
    }
    const platIdNum = Number(addPlatId);
    const qtyNum = Number(addQuantite);
    if (!addPlatId || Number.isNaN(platIdNum)) {
      setError('Veuillez sélectionner un plat disponible.');
      return;
    }
    if (Number.isNaN(qtyNum) || qtyNum <= 0 || !Number.isInteger(qtyNum)) {
      setError('La quantité doit être un entier strictement positif.');
      return;
    }

    setMutatingLine(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await addCommandeLigne(selectedOrder.id, {
        platId: platIdNum,
        quantite: qtyNum,
      });
      syncUpdatedOrder(updated);
      setAddQuantite('1');
      setSuccess(`Plat ajouté à la commande #${updated.id}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingLine(false);
    }
  };

  const handleRemoveLine = async (ligneId: number) => {
    if (!selectedOrder || selectedOrder.statut !== 'EN_ATTENTE') {
      return;
    }
    setMutatingLine(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await removeCommandeLigne(selectedOrder.id, ligneId);
      syncUpdatedOrder(updated);
      setSuccess(`Ligne retirée de la commande #${updated.id}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingLine(false);
    }
  };

  // POS Modal handlers
  const openPosModal = () => {
    const defaultPlatId =
      availablePlats.length > 0 ? String(availablePlats[0].id) : '';
    setPosNomClient('');
    setPosTelephone('');
    setPosType('SUR_PLACE');
    setPosLines([{ key: 1, platId: defaultPlatId, quantite: '1' }]);
    setNextLineKey(2);
    setPosOpen(true);
  };

  const addPosLineRow = () => {
    const defaultPlatId =
      availablePlats.length > 0 ? String(availablePlats[0].id) : '';
    setPosLines((prev) => [
      ...prev,
      { key: nextLineKey, platId: defaultPlatId, quantite: '1' },
    ]);
    setNextLineKey((prev) => prev + 1);
  };

  const updatePosLineRow = (
    key: number,
    patch: Partial<Omit<PosLineDraft, 'key'>>
  ) => {
    setPosLines((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  };

  const removePosLineRow = (key: number) => {
    setPosLines((prev) => prev.filter((row) => row.key !== key));
  };

  const posEstimatedTotal = useMemo(() => {
    return posLines.reduce((sum, row) => {
      const plat = availablePlats.find((p) => String(p.id) === row.platId);
      const qty = Number(row.quantite);
      if (!plat || Number.isNaN(qty) || qty <= 0) {
        return sum;
      }
      return sum + plat.prix * qty;
    }, 0);
  }, [posLines, availablePlats]);

  const handleCreateOrder = async (event: FormEvent) => {
    event.preventDefault();
    const nomClient = posNomClient.trim();
    const telephoneClient = posTelephone.trim();

    if (!nomClient) {
      setError('Le nom du client est obligatoire.');
      return;
    }
    if (nomClient.length > 100) {
      setError('Le nom du client ne doit pas dépasser 100 caractères.');
      return;
    }
    if (!telephoneClient) {
      setError('Le téléphone du client est obligatoire.');
      return;
    }
    if (telephoneClient.length > 20) {
      setError('Le téléphone du client ne doit pas dépasser 20 caractères.');
      return;
    }
    if (posLines.length === 0) {
      setError('Ajoutez au moins un plat à la commande.');
      return;
    }

    const parsedLines: Array<{ quantite: number; plat: { id: number } }> = [];
    for (const row of posLines) {
      const platId = Number(row.platId);
      const quantite = Number(row.quantite);
      if (!row.platId || Number.isNaN(platId)) {
        setError('Chaque ligne doit sélectionner un plat disponible.');
        return;
      }
      if (Number.isNaN(quantite) || quantite <= 0 || !Number.isInteger(quantite)) {
        setError('Chaque quantité doit être un entier strictement positif.');
        return;
      }
      parsedLines.push({ quantite, plat: { id: platId } });
    }

    setPosSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const created = await createCommande({
        nomClient,
        telephoneClient,
        typeCommande: posType,
        lignesCommande: parsedLines,
      });
      setPosOpen(false);
      syncUpdatedOrder(created);
      setSuccess(`Commande #${created.id} créée pour ${created.nomClient}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPosSaving(false);
    }
  };

  const isSelectedEditable = selectedOrder?.statut === 'EN_ATTENTE';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commandes"
        subtitle="Prise de commande POS, suivi du cycle de vie et gestion des lignes."
        actions={
          <button
            type="button"
            onClick={openPosModal}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouvelle commande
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

      {/* Search & Filter Toolbar */}
      <section
        aria-label="Recherche et filtres des commandes"
        className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs"
      >
        <form
          noValidate
          onSubmit={(e) => void handleSearchSubmit(e)}
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="orders-search-mode"
              className="block text-xs font-medium text-[var(--wf-ink-muted)]"
            >
              Mode de filtre
            </label>
            <select
              id="orders-search-mode"
              aria-label="Mode de recherche"
              value={searchMode}
              onChange={(e) => setSearchMode(e.target.value as SearchMode)}
              className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            >
              <option value="all">Toutes les commandes</option>
              <option value="statut">Par statut</option>
              <option value="type">Par type</option>
              <option value="client">Par client</option>
              <option value="periode">Par période</option>
            </select>
          </div>

          {searchMode === 'statut' && (
            <div>
              <label
                htmlFor="orders-filter-statut"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Statut
              </label>
              <select
                id="orders-filter-statut"
                aria-label="Filtrer par statut"
                value={filterStatut}
                onChange={(e) =>
                  setFilterStatut(e.target.value as StatutCommande)
                }
                className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              >
                {STATUT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {searchMode === 'type' && (
            <div>
              <label
                htmlFor="orders-filter-type"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Type
              </label>
              <select
                id="orders-filter-type"
                aria-label="Filtrer par type"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as TypeCommande)}
                className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {searchMode === 'client' && (
            <div>
              <label
                htmlFor="orders-filter-client"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Client
              </label>
              <input
                id="orders-filter-client"
                aria-label="Nom du client"
                type="text"
                value={filterClient}
                onChange={(e) => setFilterClient(e.target.value)}
                placeholder="Ex. Jean Dupont"
                className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          )}

          {searchMode === 'periode' && (
            <>
              <div>
                <label
                  htmlFor="orders-filter-debut"
                  className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                >
                  Début
                </label>
                <input
                  id="orders-filter-debut"
                  aria-label="Date de début"
                  type="datetime-local"
                  value={filterDebut}
                  onChange={(e) => setFilterDebut(e.target.value)}
                  className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="orders-filter-fin"
                  className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                >
                  Fin
                </label>
                <input
                  id="orders-filter-fin"
                  aria-label="Date de fin"
                  type="datetime-local"
                  value={filterFin}
                  onChange={(e) => setFilterFin(e.target.value)}
                  className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface-muted)] px-3.5 py-2 text-sm font-medium text-[var(--wf-ink)] transition-colors hover:bg-[var(--wf-accent-soft)]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Rechercher
          </button>

          {searchMode !== 'all' && (
            <button
              type="button"
              onClick={() => void handleResetSearch()}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-[var(--wf-ink-muted)] hover:bg-[var(--wf-surface-muted)] hover:text-[var(--wf-ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Réinitialiser
            </button>
          )}
        </form>
      </section>

      {/* Master-Detail Content */}
      {loading ? (
        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-8 text-center text-sm text-[var(--wf-ink-muted)]">
          Chargement des commandes...
        </div>
      ) : commandes.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          title="Aucune commande trouvée"
          description="Aucune commande ne correspond à vos filtres ou aucune commande n'a encore été créée."
          actionLabel="Nouvelle commande"
          onAction={openPosModal}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Orders List */}
          <div className="space-y-3 lg:col-span-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--wf-ink-muted)]">
              File des commandes ({commandes.length})
            </h2>
            <div className="space-y-2.5">
              {commandes.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedId(order.id)}
                    aria-pressed={isSelected}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[var(--wf-accent)] bg-[var(--wf-accent-soft)]/30 shadow-xs'
                        : 'border-[var(--wf-border)] bg-[var(--wf-surface)] hover:bg-[var(--wf-bg)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--wf-ink)]">
                          #{order.id} · {order.nomClient}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--wf-ink-muted)]">
                          {order.telephoneClient} ·{' '}
                          {formatDateTime(order.dateHeureCommande)}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold text-[var(--wf-accent-hover)]">
                        {formatCurrency(order.total)}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={order.statut} />
                        <StatusBadge status={order.typeCommande} />
                      </div>
                      <span className="text-xs text-[var(--wf-ink-muted)]">
                        {order.lignesCommande.length} article(s)
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Panel */}
          {selectedOrder && (
            <section
              aria-label={`Détails de la commande #${selectedOrder.id}`}
              className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-2xs lg:col-span-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--wf-border)] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[var(--wf-ink)]">
                    Commande #{selectedOrder.id} — {selectedOrder.nomClient}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--wf-ink-muted)]">
                    Tél : {selectedOrder.telephoneClient} · Créée le{' '}
                    {formatDateTime(selectedOrder.dateHeureCommande)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={selectedOrder.statut} />
                    <StatusBadge status={selectedOrder.typeCommande} />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-[var(--wf-ink-muted)]">
                    Total serveur
                  </p>
                  <p className="text-2xl font-bold text-[var(--wf-accent-hover)]">
                    {formatCurrency(selectedOrder.total)}
                  </p>
                </div>
              </div>

              {/* Status transition controls */}
              <div className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-bg)] p-3.5">
                <div className="flex-1 min-w-[180px]">
                  <label
                    htmlFor="detail-next-statut"
                    className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                  >
                    Cycle de vie de la commande
                  </label>
                  <select
                    id="detail-next-statut"
                    aria-label="Nouveau statut"
                    value={nextStatut}
                    onChange={(e) =>
                      setNextStatut(e.target.value as StatutCommande)
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                  >
                    {STATUT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={updatingStatut}
                  onClick={() => void handleStatusUpdate()}
                  className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
                >
                  {updatingStatut ? 'Mise à jour...' : 'Mettre à jour le statut'}
                </button>
              </div>

              {/* Lines List */}
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--wf-ink)]">
                    Lignes de commande ({selectedOrder.lignesCommande.length})
                  </h3>
                  {!isSelectedEditable && (
                    <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1">
                      Modification des lignes autorisée uniquement au statut EN_ATTENTE
                    </span>
                  )}
                </div>

                {selectedOrder.lignesCommande.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[var(--wf-border)] p-4 text-sm text-[var(--wf-ink-muted)]">
                    Aucune ligne dans cette commande.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-[var(--wf-border)]">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[var(--wf-bg)] text-xs uppercase text-[var(--wf-ink-muted)]">
                        <tr>
                          <th className="px-3 py-2.5">Plat</th>
                          <th className="px-3 py-2.5 text-right">Qté</th>
                          <th className="px-3 py-2.5 text-right">PU</th>
                          <th className="px-3 py-2.5 text-right">Sous-total</th>
                          <th className="px-3 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--wf-border)]">
                        {selectedOrder.lignesCommande.map((ligne) => (
                          <tr key={ligne.id}>
                            <td className="px-3 py-2.5 font-medium text-[var(--wf-ink)]">
                              {ligne.plat.nom}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              {ligne.quantite}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              {formatCurrency(ligne.prixUnitaire)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold">
                              {formatCurrency(ligne.sousTotal)}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                disabled={!isSelectedEditable || mutatingLine}
                                onClick={() => void handleRemoveLine(ligne.id)}
                                aria-label={`Retirer ${ligne.plat.nom}`}
                                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Retirer
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Add Line Form (Pattern 3) */}
              <form
                noValidate
                onSubmit={(e) => void handleAddLine(e)}
                className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-bg)] p-3.5"
              >
                <div className="flex-1 min-w-[200px]">
                  <label
                    htmlFor="add-ligne-plat"
                    className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                  >
                    Ajouter un plat (Pattern 3)
                  </label>
                  <select
                    id="add-ligne-plat"
                    aria-label="Plat à ajouter"
                    disabled={!isSelectedEditable || mutatingLine}
                    value={addPlatId}
                    onChange={(e) => setAddPlatId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {availablePlats.length === 0 ? (
                      <option value="">Aucun plat disponible</option>
                    ) : (
                      availablePlats.map((plat) => (
                        <option key={plat.id} value={String(plat.id)}>
                          {plat.nom} ({formatCurrency(plat.prix)})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="w-24">
                  <label
                    htmlFor="add-ligne-qty"
                    className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                  >
                    Quantité
                  </label>
                  <input
                    id="add-ligne-qty"
                    aria-label="Quantité à ajouter"
                    type="number"
                    min="1"
                    step="1"
                    disabled={!isSelectedEditable || mutatingLine}
                    value={addQuantite}
                    onChange={(e) => setAddQuantite(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    !isSelectedEditable ||
                    mutatingLine ||
                    availablePlats.length === 0
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wf-accent)] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--wf-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Ajouter un plat
                </button>
              </form>
            </section>
          )}
        </div>
      )}

      {/* POS New Order Modal (Pattern 1 Cascade) */}
      <Modal
        open={posOpen}
        title="Nouvelle commande (POS)"
        onClose={() => setPosOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form
          noValidate
          onSubmit={(e) => void handleCreateOrder(e)}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="pos-nom-client"
                className="block text-sm font-medium text-[var(--wf-ink)]"
              >
                Nom du client *
              </label>
              <input
                id="pos-nom-client"
                type="text"
                required
                maxLength={100}
                value={posNomClient}
                onChange={(e) => setPosNomClient(e.target.value)}
                placeholder="Ex. Marie Curie"
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pos-telephone"
                className="block text-sm font-medium text-[var(--wf-ink)]"
              >
                Téléphone *
              </label>
              <input
                id="pos-telephone"
                type="text"
                required
                maxLength={20}
                value={posTelephone}
                onChange={(e) => setPosTelephone(e.target.value)}
                placeholder="0612345678"
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pos-type"
                className="block text-sm font-medium text-[var(--wf-ink)]"
              >
                Type *
              </label>
              <select
                id="pos-type"
                value={posType}
                onChange={(e) => setPosType(e.target.value as TypeCommande)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--wf-ink)]">
                Lignes de commande (plats disponibles uniquement)
              </span>
              <button
                type="button"
                onClick={addPosLineRow}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--wf-border)] px-2.5 py-1 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Ajouter une ligne
              </button>
            </div>

            {availablePlats.length === 0 ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Aucun plat disponible actuellement dans le catalogue.
              </p>
            ) : (
              <div className="space-y-2">
                {posLines.map((row, idx) => (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-bg)] p-2.5"
                  >
                    <select
                      aria-label={`Plat ligne ${idx + 1}`}
                      value={row.platId}
                      onChange={(e) =>
                        updatePosLineRow(row.key, { platId: e.target.value })
                      }
                      className="flex-1 min-w-[200px] rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-1.5 text-sm text-[var(--wf-ink)]"
                    >
                      {availablePlats.map((plat) => (
                        <option key={plat.id} value={String(plat.id)}>
                          {plat.nom} ({formatCurrency(plat.prix)})
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`Quantité ligne ${idx + 1}`}
                      type="number"
                      min="1"
                      step="1"
                      value={row.quantite}
                      onChange={(e) =>
                        updatePosLineRow(row.key, { quantite: e.target.value })
                      }
                      className="w-20 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-2.5 py-1.5 text-sm text-[var(--wf-ink)]"
                    />
                    {posLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePosLineRow(row.key)}
                        aria-label={`Supprimer ligne ${idx + 1}`}
                        className="rounded-md p-1.5 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--wf-border)] pt-3">
            <p className="text-sm font-semibold text-[var(--wf-ink)]">
              Total estimé : {formatCurrency(posEstimatedTotal)}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPosOpen(false)}
                className="rounded-lg border border-[var(--wf-border)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={posSaving || availablePlats.length === 0}
                className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
              >
                {posSaving ? 'Création...' : 'Créer la commande'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
