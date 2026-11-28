import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Bike,
  CheckCircle2,
  Edit3,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Unlink,
} from 'lucide-react';
import { ApiError } from '../api/client';
import {
  assignLivreur,
  createLivraison,
  createLivreur,
  deleteLivraison,
  deleteLivreur,
  getLivraisons,
  getLivraisonsByLivreur,
  getLivraisonsByStatut,
  getLivreurs,
  getLivreursDisponibles,
  unassignLivreur,
  updateLivraison,
  updateLivraisonStatut,
  updateLivreur,
} from '../api/deliveries';
import { PageHeader } from '../components/layout/PageHeader';
import { AlertBanner } from '../components/ui/AlertBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import type { Livraison, Livreur, StatutLivraison } from '../types/api';

type StatutFilter = 'ALL' | StatutLivraison;

const STATUT_FILTER_OPTIONS: Array<{ value: StatutFilter; label: string }> = [
  { value: 'ALL', label: 'Toutes' },
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'EN_COURS', label: 'En cours' },
  { value: 'LIVREE', label: 'Livrée' },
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

export function DeliveriesPage() {
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [availableLivreurs, setAvailableLivreurs] = useState<Livreur[]>([]);
  const [livraisons, setLivraisons] = useState<Livraison[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Delivery filters
  const [statutFilter, setStatutFilter] = useState<StatutFilter>('ALL');
  const [courierFilter, setCourierFilter] = useState<string>('ALL');

  // Assign courier dropdown drafts per livraison id
  const [assignDrafts, setAssignDrafts] = useState<Record<number, string>>({});
  const [mutatingDeliveryId, setMutatingDeliveryId] = useState<number | null>(
    null
  );

  // Courier Create/Edit modal
  const [courierModalOpen, setCourierModalOpen] = useState(false);
  const [editingCourier, setEditingCourier] = useState<Livreur | null>(null);
  const [courierNom, setCourierNom] = useState('');
  const [courierTel, setCourierTel] = useState('');
  const [courierDisponible, setCourierDisponible] = useState(true);
  const [savingCourier, setSavingCourier] = useState(false);

  // Delivery Create/Edit modal
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState<Livraison | null>(
    null
  );
  const [deliveryAdresse, setDeliveryAdresse] = useState('');
  const [savingDelivery, setSavingDelivery] = useState(false);

  // Delete confirmations
  const [deletingCourier, setDeletingCourier] = useState<Livreur | null>(null);
  const [deletingDelivery, setDeletingDelivery] = useState<Livraison | null>(
    null
  );
  const [deletingBusy, setDeletingBusy] = useState(false);

  const fetchDeliveriesForActiveFilters = useCallback(
    async (nextStatut: StatutFilter, nextCourier: string) => {
      if (nextCourier !== 'ALL') {
        return getLivraisonsByLivreur(Number(nextCourier));
      }
      if (nextStatut !== 'ALL') {
        return getLivraisonsByStatut(nextStatut);
      }
      return getLivraisons();
    },
    []
  );

  const refreshBoard = useCallback(
    async (
      activeStatut: StatutFilter = statutFilter,
      activeCourier: string = courierFilter
    ) => {
      const [couriersData, availableData, deliveriesData] = await Promise.all([
        getLivreurs(),
        getLivreursDisponibles(),
        fetchDeliveriesForActiveFilters(activeStatut, activeCourier),
      ]);
      setLivreurs(couriersData);
      setAvailableLivreurs(availableData);
      setLivraisons(deliveriesData);
    },
    [courierFilter, fetchDeliveriesForActiveFilters, statutFilter]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void Promise.all([
      getLivreurs(),
      getLivreursDisponibles(),
      getLivraisons(),
    ])
      .then(([couriersData, availableData, deliveriesData]) => {
        if (!active) {
          return;
        }
        setLivreurs(couriersData);
        setAvailableLivreurs(availableData);
        setLivraisons(deliveriesData);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Synchronize default selected available courier per delivery
  useEffect(() => {
    setAssignDrafts((prev) => {
      const next: Record<number, string> = {};
      for (const d of livraisons) {
        const existing = prev[d.id];
        if (
          existing &&
          availableLivreurs.some((c) => String(c.id) === existing)
        ) {
          next[d.id] = existing;
        } else if (availableLivreurs.length > 0) {
          next[d.id] = String(availableLivreurs[0].id);
        } else {
          next[d.id] = '';
        }
      }
      return next;
    });
  }, [livraisons, availableLivreurs]);

  const handleStatutFilterChange = async (nextStatut: StatutFilter) => {
    setStatutFilter(nextStatut);
    setCourierFilter('ALL');
    setError(null);
    try {
      const data = await fetchDeliveriesForActiveFilters(nextStatut, 'ALL');
      setLivraisons(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCourierFilterChange = async (nextCourier: string) => {
    setCourierFilter(nextCourier);
    setStatutFilter('ALL');
    setError(null);
    try {
      const data = await fetchDeliveriesForActiveFilters('ALL', nextCourier);
      setLivraisons(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleResetFilters = async () => {
    setStatutFilter('ALL');
    setCourierFilter('ALL');
    setError(null);
    try {
      setLivraisons(await getLivraisons());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Courier CRUD
  const openCreateCourierModal = () => {
    setEditingCourier(null);
    setCourierNom('');
    setCourierTel('');
    setCourierDisponible(true);
    setCourierModalOpen(true);
  };

  const openEditCourierModal = (courier: Livreur) => {
    setEditingCourier(courier);
    setCourierNom(courier.nom);
    setCourierTel(courier.telephone ?? '');
    setCourierDisponible(courier.disponible);
    setCourierModalOpen(true);
  };

  const handleSaveCourier = async (event: FormEvent) => {
    event.preventDefault();
    const nom = courierNom.trim();
    const telephone = courierTel.trim();

    if (!nom) {
      setError('Le nom du livreur est obligatoire.');
      return;
    }
    if (nom.length > 100) {
      setError('Le nom du livreur ne doit pas dépasser 100 caractères.');
      return;
    }
    if (telephone.length > 20) {
      setError('Le téléphone ne doit pas dépasser 20 caractères.');
      return;
    }

    setSavingCourier(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        nom,
        telephone: telephone.length > 0 ? telephone : null,
        disponible: courierDisponible,
      };
      if (editingCourier) {
        const updated = await updateLivreur(editingCourier.id, payload);
        setSuccess(`Livreur ${updated.nom} mis à jour.`);
      } else {
        const created = await createLivreur(payload);
        setSuccess(`Livreur ${created.nom} ajouté à la flotte.`);
      }
      setCourierModalOpen(false);
      await refreshBoard();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingCourier(false);
    }
  };

  const handleConfirmDeleteCourier = async () => {
    if (!deletingCourier) {
      return;
    }
    setDeletingBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteLivreur(deletingCourier.id);
      const deletedNom = deletingCourier.nom;
      setDeletingCourier(null);
      setSuccess(`Livreur ${deletedNom} supprimé.`);
      await refreshBoard();
    } catch (err) {
      setDeletingCourier(null);
      setError(getErrorMessage(err));
    } finally {
      setDeletingBusy(false);
    }
  };

  // Delivery CRUD
  const openCreateDeliveryModal = () => {
    setEditingDelivery(null);
    setDeliveryAdresse('');
    setDeliveryModalOpen(true);
  };

  const openEditDeliveryModal = (delivery: Livraison) => {
    setEditingDelivery(delivery);
    setDeliveryAdresse(delivery.adresse);
    setDeliveryModalOpen(true);
  };

  const handleSaveDelivery = async (event: FormEvent) => {
    event.preventDefault();
    const adresse = deliveryAdresse.trim();

    if (!adresse) {
      setError("L'adresse de livraison est obligatoire.");
      return;
    }
    if (adresse.length > 255) {
      setError("L'adresse de livraison ne doit pas dépasser 255 caractères.");
      return;
    }

    setSavingDelivery(true);
    setError(null);
    setSuccess(null);
    try {
      if (editingDelivery) {
        const updated = await updateLivraison(editingDelivery.id, { adresse });
        setSuccess(`Livraison #${updated.id} mise à jour.`);
      } else {
        const created = await createLivraison({ adresse });
        setSuccess(
          `Livraison #${created.id} créée en attente d'un livreur.`
        );
      }
      setDeliveryModalOpen(false);
      await refreshBoard();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingDelivery(false);
    }
  };

  const handleConfirmDeleteDelivery = async () => {
    if (!deletingDelivery) {
      return;
    }
    setDeletingBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteLivraison(deletingDelivery.id);
      const deletedId = deletingDelivery.id;
      setDeletingDelivery(null);
      setSuccess(`Livraison #${deletedId} supprimée.`);
      await refreshBoard();
    } catch (err) {
      setDeletingDelivery(null);
      setError(getErrorMessage(err));
    } finally {
      setDeletingBusy(false);
    }
  };

  // Pattern 2: Assign available courier
  const handleAssignCourier = async (livraisonId: number) => {
    const rawCourierId = assignDrafts[livraisonId];
    const livreurId = Number(rawCourierId);
    if (!rawCourierId || Number.isNaN(livreurId)) {
      setError('Veuillez sélectionner un livreur disponible.');
      return;
    }

    setMutatingDeliveryId(livraisonId);
    setError(null);
    setSuccess(null);
    try {
      const updated = await assignLivreur(livraisonId, livreurId);
      await refreshBoard();
      setSuccess(
        `Livreur ${updated.livreur?.nom ?? ''} affecté à la livraison #${updated.id}.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingDeliveryId(null);
    }
  };

  // Pattern 5: Unassign courier
  const handleUnassignCourier = async (livraisonId: number) => {
    setMutatingDeliveryId(livraisonId);
    setError(null);
    setSuccess(null);
    try {
      const updated = await unassignLivreur(livraisonId);
      await refreshBoard();
      setSuccess(`Livreur désaffecté de la livraison #${updated.id}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingDeliveryId(null);
    }
  };

  const handleDeliveryStatusChange = async (
    livraison: Livraison,
    statut: StatutLivraison
  ) => {
    if (statut === 'EN_COURS' && livraison.livreur === null) {
      setError(
        "Impossible de démarrer une livraison sans livreur affecté."
      );
      return;
    }

    setMutatingDeliveryId(livraison.id);
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateLivraisonStatut(livraison.id, statut);
      await refreshBoard();
      setSuccess(
        `Livraison #${updated.id} passée au statut ${updated.statut}.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingDeliveryId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Livraisons & Livreurs"
        subtitle="Flotte de livreurs disponibles et suivi des expéditions (les livraisons suivent leur adresse, date et livreur indépendamment des commandes)."
        actions={
          <>
            <button
              type="button"
              onClick={openCreateCourierModal}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] transition-colors hover:bg-[var(--wf-surface-muted)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouveau livreur
            </button>
            <button
              type="button"
              onClick={openCreateDeliveryModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouvelle livraison
            </button>
          </>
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

      {loading ? (
        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-8 text-center text-sm text-[var(--wf-ink-muted)]">
          Chargement des livreurs et des livraisons...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Panel: Couriers Fleet */}
          <section
            aria-label="Flotte de livreurs"
            className="space-y-4 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[var(--wf-ink)]">
                  Livreurs ({livreurs.length})
                </h2>
                <p className="text-xs text-[var(--wf-ink-muted)]">
                  {availableLivreurs.length} disponible(s) pour affectation
                </p>
              </div>
            </div>

            {livreurs.length === 0 ? (
              <EmptyState
                icon={<Bike className="h-6 w-6" aria-hidden="true" />}
                title="Aucun livreur enregistré"
                description="Ajoutez vos livreurs pour pouvoir les affecter aux livraisons en attente."
                actionLabel="Nouveau livreur"
                onAction={openCreateCourierModal}
              />
            ) : (
              <div className="space-y-3">
                {livreurs.map((courier) => (
                  <article
                    key={courier.id}
                    className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[var(--wf-ink)]">
                          {courier.nom}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--wf-ink-muted)]">
                          {courier.telephone || 'Sans téléphone'}
                        </p>
                      </div>
                      <StatusBadge status={courier.disponible} />
                    </div>
                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-[var(--wf-border)] pt-3">
                      <button
                        type="button"
                        onClick={() => openEditCourierModal(courier)}
                        aria-label={`Modifier livreur ${courier.nom}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCourier(courier)}
                        aria-label={`Supprimer livreur ${courier.nom}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Supprimer
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Right Panel: Deliveries Dispatch */}
          <section
            aria-label="Tableau des livraisons"
            className="space-y-4 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[var(--wf-ink)]">
                  Livraisons ({livraisons.length})
                </h2>
                <p className="text-xs text-[var(--wf-ink-muted)]">
                  Suivi indépendant par adresse, statut et affectation livreur (Pattern 2/5).
                </p>
              </div>
            </div>

            {/* Dispatch Filter Toolbar */}
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs">
              <div>
                <label
                  htmlFor="del-filter-statut"
                  className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                >
                  Statut
                </label>
                <select
                  id="del-filter-statut"
                  aria-label="Filtrer livraisons par statut"
                  value={statutFilter}
                  onChange={(e) =>
                    void handleStatutFilterChange(
                      e.target.value as StatutFilter
                    )
                  }
                  className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                >
                  {STATUT_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="del-filter-courier"
                  className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                >
                  Livreur
                </label>
                <select
                  id="del-filter-courier"
                  aria-label="Filtrer livraisons par livreur"
                  value={courierFilter}
                  onChange={(e) =>
                    void handleCourierFilterChange(e.target.value)
                  }
                  className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                >
                  <option value="ALL">Tous les livreurs</option>
                  {livreurs.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.nom}
                    </option>
                  ))}
                </select>
              </div>

              {(statutFilter !== 'ALL' || courierFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => void handleResetFilters()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-[var(--wf-ink-muted)] hover:bg-[var(--wf-surface-muted)] hover:text-[var(--wf-ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Réinitialiser
                </button>
              )}
            </div>

            {livraisons.length === 0 ? (
              <EmptyState
                icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
                title="Aucune livraison en file"
                description="Créez une livraison pour la dispatcher vers un livreur disponible. Chaque nouvelle livraison démarre en EN_ATTENTE."
                actionLabel="Nouvelle livraison"
                onAction={openCreateDeliveryModal}
              />
            ) : (
              <div className="space-y-3">
                {livraisons.map((delivery) => {
                  const isBusy = mutatingDeliveryId === delivery.id;
                  const hasCourier = delivery.livreur !== null;
                  const canStart =
                    hasCourier && delivery.statut === 'EN_ATTENTE' && !isBusy;
                  const canComplete =
                    delivery.statut === 'EN_COURS' && !isBusy;

                  return (
                    <article
                      key={delivery.id}
                      className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-[var(--wf-ink)]">
                              Livraison #{delivery.id}
                            </h3>
                            <StatusBadge status={delivery.statut} />
                          </div>
                          <p className="text-sm font-medium text-[var(--wf-ink)]">
                            {delivery.adresse}
                          </p>
                          <p className="text-xs text-[var(--wf-ink-muted)]">
                            Créée le {formatDateTime(delivery.dateCreation)} ·{' '}
                            {delivery.livreur
                              ? `Livreur : ${delivery.livreur.nom}`
                              : 'Aucun livreur assigné'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditDeliveryModal(delivery)}
                            aria-label={`Modifier livraison #${delivery.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDelivery(delivery)}
                            aria-label={`Supprimer livraison #${delivery.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Supprimer
                          </button>
                        </div>
                      </div>

                      {/* Pattern 2 / Pattern 5 Courier Assignment */}
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--wf-border)] pt-3">
                        <label
                          htmlFor={`assign-courier-${delivery.id}`}
                          className="text-xs font-medium text-[var(--wf-ink-muted)]"
                        >
                          Livreur disponible :
                        </label>
                        <select
                          id={`assign-courier-${delivery.id}`}
                          aria-label={`Livreur disponible pour livraison #${delivery.id}`}
                          value={assignDrafts[delivery.id] ?? ''}
                          onChange={(e) =>
                            setAssignDrafts((prev) => ({
                              ...prev,
                              [delivery.id]: e.target.value,
                            }))
                          }
                          disabled={isBusy || availableLivreurs.length === 0}
                          className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-2.5 py-1.5 text-xs text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                        >
                          {availableLivreurs.length === 0 ? (
                            <option value="">Aucun livreur disponible</option>
                          ) : (
                            availableLivreurs.map((c) => (
                              <option key={c.id} value={String(c.id)}>
                                {c.nom}
                              </option>
                            ))
                          )}
                        </select>
                        <button
                          type="button"
                          disabled={isBusy || availableLivreurs.length === 0}
                          onClick={() => void handleAssignCourier(delivery.id)}
                          aria-label={`Affecter livreur à livraison #${delivery.id}`}
                          className="rounded-lg bg-[var(--wf-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Affecter
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || !hasCourier}
                          onClick={() =>
                            void handleUnassignCourier(delivery.id)
                          }
                          aria-label={`Désaffecter livreur de livraison #${delivery.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                          Désaffecter
                        </button>
                      </div>

                      {/* Status Lifecycle Controls with EN_COURS Courier Guard */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--wf-bg)] px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!canStart}
                            onClick={() =>
                              void handleDeliveryStatusChange(
                                delivery,
                                'EN_COURS'
                              )
                            }
                            aria-label={`Démarrer livraison #${delivery.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Démarrer
                          </button>
                          <button
                            type="button"
                            disabled={!canComplete}
                            onClick={() =>
                              void handleDeliveryStatusChange(
                                delivery,
                                'LIVREE'
                              )
                            }
                            aria-label={`Marquer livrée livraison #${delivery.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Marquer livrée
                          </button>
                        </div>

                        {!hasCourier && (
                          <span className="text-xs font-medium text-amber-800">
                            Affectez un livreur avant de démarrer (EN_COURS).
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Courier Create/Edit Modal */}
      <Modal
        open={courierModalOpen}
        title={
          editingCourier
            ? `Modifier le livreur ${editingCourier.nom}`
            : 'Nouveau livreur'
        }
        onClose={() => setCourierModalOpen(false)}
      >
        <form
          noValidate
          onSubmit={(e) => void handleSaveCourier(e)}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="courier-nom"
              className="block text-xs font-medium text-[var(--wf-ink-muted)]"
            >
              Nom du livreur *
            </label>
            <input
              id="courier-nom"
              type="text"
              value={courierNom}
              onChange={(e) => setCourierNom(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="courier-tel"
              className="block text-xs font-medium text-[var(--wf-ink-muted)]"
            >
              Téléphone
            </label>
            <input
              id="courier-tel"
              type="text"
              value={courierTel}
              onChange={(e) => setCourierTel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--wf-ink)]">
            <input
              type="checkbox"
              checked={courierDisponible}
              onChange={(e) => setCourierDisponible(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--wf-border)] accent-[var(--wf-accent)]"
            />
            Livreur disponible
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCourierModalOpen(false)}
              className="rounded-lg border border-[var(--wf-border)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingCourier}
              className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              {savingCourier ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delivery Create/Edit Modal */}
      <Modal
        open={deliveryModalOpen}
        title={
          editingDelivery
            ? `Modifier la livraison #${editingDelivery.id}`
            : 'Nouvelle livraison'
        }
        onClose={() => setDeliveryModalOpen(false)}
      >
        <form
          noValidate
          onSubmit={(e) => void handleSaveDelivery(e)}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="delivery-adresse"
              className="block text-xs font-medium text-[var(--wf-ink-muted)]"
            >
              Adresse de livraison *
            </label>
            <input
              id="delivery-adresse"
              type="text"
              value={deliveryAdresse}
              onChange={(e) => setDeliveryAdresse(e.target.value)}
              placeholder="Ex. 12 Rue de la Paix, 75002 Paris"
              className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            />
            {!editingDelivery && (
              <p className="mt-1.5 text-xs text-[var(--wf-ink-muted)]">
                Toute nouvelle livraison démarre au statut EN_ATTENTE sans livreur assigné.
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeliveryModalOpen(false)}
              className="rounded-lg border border-[var(--wf-border)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingDelivery}
              className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              {savingDelivery ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deletingCourier !== null}
        title={
          deletingCourier
            ? `Supprimer le livreur ${deletingCourier.nom} ?`
            : ''
        }
        message="Cette action supprimera définitivement le livreur s'il n'est associé à aucune livraison."
        confirmLabel="Supprimer"
        destructive
        loading={deletingBusy}
        onConfirm={() => void handleConfirmDeleteCourier()}
        onCancel={() => setDeletingCourier(null)}
      />

      <ConfirmDialog
        open={deletingDelivery !== null}
        title={
          deletingDelivery
            ? `Supprimer la livraison #${deletingDelivery.id} ?`
            : ''
        }
        message="Cette action supprimera définitivement cette livraison et libérera le livreur éventuel."
        confirmLabel="Supprimer"
        destructive
        loading={deletingBusy}
        onConfirm={() => void handleConfirmDeleteDelivery()}
        onCancel={() => setDeletingDelivery(null)}
      />
    </div>
  );
}
