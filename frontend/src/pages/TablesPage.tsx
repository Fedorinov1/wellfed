import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Armchair,
  CalendarClock,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  Unlink,
  Users,
} from 'lucide-react';
import { ApiError } from '../api/client';
import {
  assignReservationTable,
  createReservation,
  createTable,
  deleteReservation,
  deleteTable,
  getReservations,
  getReservationsByPeriode,
  getReservationsByStatut,
  getTables,
  getTablesByCapacite,
  getTablesDisponibles,
  unassignReservationTable,
  updateReservation,
  updateReservationStatut,
  updateTable,
} from '../api/tables';
import { PageHeader } from '../components/layout/PageHeader';
import { AlertBanner } from '../components/ui/AlertBanner';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import type {
  Reservation,
  StatutReservation,
  TableRestaurant,
} from '../types/api';

type TableFilterMode = 'all' | 'disponibles';
type ReservationFilterMode = 'all' | 'statut' | 'periode';

const RESERVATION_STATUT_OPTIONS: Array<{
  value: StatutReservation;
  label: string;
}> = [
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'CONFIRMEE', label: 'Confirmée' },
  { value: 'ANNULEE', label: 'Annulée' },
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

export function TablesPage() {
  const [tables, setTables] = useState<TableRestaurant[]>([]);
  const [allTables, setAllTables] = useState<TableRestaurant[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filters
  const [tableFilter, setTableFilter] = useState<TableFilterMode>('all');
  const [resFilterMode, setResFilterMode] =
    useState<ReservationFilterMode>('all');
  const [filterStatut, setFilterStatut] =
    useState<StatutReservation>('EN_ATTENTE');
  const [filterDebut, setFilterDebut] = useState('');
  const [filterFin, setFilterFin] = useState('');

  // Table Create/Edit Modal
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableRestaurant | null>(
    null
  );
  const [tableNumero, setTableNumero] = useState('');
  const [tableCapacite, setTableCapacite] = useState('4');
  const [tableEmplacement, setTableEmplacement] = useState('');
  const [tableDisponible, setTableDisponible] = useState(true);
  const [savingTable, setSavingTable] = useState(false);

  // Delete confirmations
  const [deletingTable, setDeletingTable] = useState<TableRestaurant | null>(
    null
  );
  const [deletingReservation, setDeletingReservation] =
    useState<Reservation | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Create Reservation Modal (Pattern 4)
  const [resCreateOpen, setResCreateOpen] = useState(false);
  const [resNomClient, setResNomClient] = useState('');
  const [resTelephone, setResTelephone] = useState('');
  const [resNbPersonnes, setResNbPersonnes] = useState('2');
  const [resDateHeure, setResDateHeure] = useState('');
  const [eligibleTables, setEligibleTables] = useState<TableRestaurant[]>([]);
  const [eligibleLoading, setEligibleLoading] = useState(false);
  const [selectedCreateTableId, setSelectedCreateTableId] = useState('');
  const [savingResCreate, setSavingResCreate] = useState(false);

  // Edit Reservation Modal
  const [editingRes, setEditingRes] = useState<Reservation | null>(null);
  const [editResNomClient, setEditResNomClient] = useState('');
  const [editResTelephone, setEditResTelephone] = useState('');
  const [editResNbPersonnes, setEditResNbPersonnes] = useState('2');
  const [editResDateHeure, setEditResDateHeure] = useState('');
  const [savingResEdit, setSavingResEdit] = useState(false);

  // Per-reservation table assignment draft selection
  const [assignTableDrafts, setAssignTableDrafts] = useState<
    Record<number, string>
  >({});
  const [mutatingResId, setMutatingResId] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tablesData, reservationsData] = await Promise.all([
        getTables(),
        getReservations(),
      ]);
      setAllTables(tablesData);
      setTables(tablesData);
      setReservations(reservationsData);
      setTableFilter('all');
      setResFilterMode('all');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Dynamic capacity query when creating a reservation
  useEffect(() => {
    if (!resCreateOpen) {
      return;
    }
    const min = Number(resNbPersonnes);
    if (!Number.isInteger(min) || min < 1) {
      setEligibleTables([]);
      setSelectedCreateTableId('');
      return;
    }

    let cancelled = false;
    setEligibleLoading(true);
    void getTablesByCapacite(min)
      .then((list) => {
        if (cancelled) {
          return;
        }
        setEligibleTables(list);
        setSelectedCreateTableId((prev) =>
          prev && list.some((t) => String(t.id) === prev)
            ? prev
            : list.length > 0
              ? String(list[0].id)
              : ''
        );
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(getErrorMessage(err));
          setEligibleTables([]);
          setSelectedCreateTableId('');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setEligibleLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resCreateOpen, resNbPersonnes]);

  // Keep per-reservation assignment dropdown defaults synchronized
  useEffect(() => {
    setAssignTableDrafts((prev) => {
      const next: Record<number, string> = {};
      for (const r of reservations) {
        if (prev[r.id]) {
          next[r.id] = prev[r.id];
        } else if (r.tableRestaurant) {
          next[r.id] = String(r.tableRestaurant.id);
        } else if (allTables.length > 0) {
          next[r.id] = String(allTables[0].id);
        } else {
          next[r.id] = '';
        }
      }
      return next;
    });
  }, [reservations, allTables]);

  const handleTableFilterChange = async (mode: TableFilterMode) => {
    setTableFilter(mode);
    setError(null);
    try {
      if (mode === 'all') {
        const data = await getTables();
        setTables(data);
        setAllTables(data);
      } else {
        const data = await getTablesDisponibles();
        setTables(data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleReservationFilterSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      let data: Reservation[];
      if (resFilterMode === 'all') {
        data = await getReservations();
      } else if (resFilterMode === 'statut') {
        data = await getReservationsByStatut(filterStatut);
      } else {
        data = await getReservationsByPeriode(filterDebut, filterFin);
      }
      setReservations(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleResetReservationFilter = async () => {
    setResFilterMode('all');
    setFilterDebut('');
    setFilterFin('');
    setError(null);
    try {
      const data = await getReservations();
      setReservations(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Table CRUD handlers
  const openCreateTableModal = () => {
    setEditingTable(null);
    setTableNumero('');
    setTableCapacite('4');
    setTableEmplacement('');
    setTableDisponible(true);
    setTableModalOpen(true);
  };

  const openEditTableModal = (table: TableRestaurant) => {
    setEditingTable(table);
    setTableNumero(String(table.numero));
    setTableCapacite(String(table.capacite));
    setTableEmplacement(table.emplacement ?? '');
    setTableDisponible(table.disponible);
    setTableModalOpen(true);
  };

  const handleSaveTable = async (event: FormEvent) => {
    event.preventDefault();
    const numero = Number(tableNumero);
    const capacite = Number(tableCapacite);
    const emplacement = tableEmplacement.trim();

    if (!Number.isInteger(numero) || numero < 1) {
      setError('Le numéro de table doit être un entier supérieur ou égal à 1.');
      return;
    }
    if (!Number.isInteger(capacite) || capacite < 1) {
      setError('La capacité doit être d’au moins 1 couvert.');
      return;
    }
    if (emplacement.length > 100) {
      setError("L'emplacement ne doit pas dépasser 100 caractères.");
      return;
    }

    setSavingTable(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        numero,
        capacite,
        emplacement: emplacement.length > 0 ? emplacement : null,
        disponible: tableDisponible,
      };
      if (editingTable) {
        const updated = await updateTable(editingTable.id, payload);
        setSuccess(`Table #${updated.numero} mise à jour.`);
      } else {
        const created = await createTable(payload);
        setSuccess(`Table #${created.numero} créée.`);
      }
      setTableModalOpen(false);
      const refreshedAll = await getTables();
      setAllTables(refreshedAll);
      if (tableFilter === 'disponibles') {
        setTables(await getTablesDisponibles());
      } else {
        setTables(refreshedAll);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingTable(false);
    }
  };

  const handleConfirmDeleteTable = async () => {
    if (!deletingTable) {
      return;
    }
    setDeletingBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteTable(deletingTable.id);
      const deletedNum = deletingTable.numero;
      setDeletingTable(null);
      setSuccess(`Table #${deletedNum} supprimée.`);
      const refreshedAll = await getTables();
      setAllTables(refreshedAll);
      setTables(
        tableFilter === 'disponibles'
          ? await getTablesDisponibles()
          : refreshedAll
      );
    } catch (err) {
      setDeletingTable(null);
      setError(getErrorMessage(err));
    } finally {
      setDeletingBusy(false);
    }
  };

  // Reservation Create (Pattern 4)
  const openCreateReservationModal = () => {
    setResNomClient('');
    setResTelephone('');
    setResNbPersonnes('2');
    setResDateHeure('');
    setEligibleTables([]);
    setSelectedCreateTableId('');
    setResCreateOpen(true);
  };

  const handleCreateReservation = async (event: FormEvent) => {
    event.preventDefault();
    const nomClient = resNomClient.trim();
    const telephone = resTelephone.trim();
    const nbPersonnes = Number(resNbPersonnes);
    const tableId = Number(selectedCreateTableId);

    if (!nomClient) {
      setError('Le nom du client est obligatoire.');
      return;
    }
    if (nomClient.length > 100) {
      setError('Le nom du client ne doit pas dépasser 100 caractères.');
      return;
    }
    if (telephone.length > 20) {
      setError('Le téléphone ne doit pas dépasser 20 caractères.');
      return;
    }
    if (!Number.isInteger(nbPersonnes) || nbPersonnes < 1) {
      setError('Le nombre de personnes doit être au moins 1.');
      return;
    }
    if (!resDateHeure.trim()) {
      setError("La date et l'heure de réservation sont obligatoires.");
      return;
    }
    if (!selectedCreateTableId || Number.isNaN(tableId)) {
      setError(
        'Veuillez sélectionner une table disponible avec une capacité suffisante.'
      );
      return;
    }

    setSavingResCreate(true);
    setError(null);
    setSuccess(null);
    try {
      const created = await createReservation(
        {
          nomClient,
          telephone: telephone.length > 0 ? telephone : null,
          nbPersonnes,
          dateHeure: resDateHeure,
        },
        tableId
      );
      setResCreateOpen(false);
      setReservations((prev) => [created, ...prev]);
      setSuccess(`Réservation créée pour ${created.nomClient}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingResCreate(false);
    }
  };

  // Reservation Edit
  const openEditReservationModal = (reservation: Reservation) => {
    setEditingRes(reservation);
    setEditResNomClient(reservation.nomClient);
    setEditResTelephone(reservation.telephone ?? '');
    setEditResNbPersonnes(String(reservation.nbPersonnes));
    setEditResDateHeure(reservation.dateHeure.slice(0, 16));
  };

  const handleUpdateReservation = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingRes) {
      return;
    }
    const nomClient = editResNomClient.trim();
    const telephone = editResTelephone.trim();
    const nbPersonnes = Number(editResNbPersonnes);

    if (!nomClient) {
      setError('Le nom du client est obligatoire.');
      return;
    }
    if (nomClient.length > 100) {
      setError('Le nom du client ne doit pas dépasser 100 caractères.');
      return;
    }
    if (telephone.length > 20) {
      setError('Le téléphone ne doit pas dépasser 20 caractères.');
      return;
    }
    if (!Number.isInteger(nbPersonnes) || nbPersonnes < 1) {
      setError('Le nombre de personnes doit être au moins 1.');
      return;
    }
    if (!editResDateHeure.trim()) {
      setError("La date et l'heure de réservation sont obligatoires.");
      return;
    }

    setSavingResEdit(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateReservation(editingRes.id, {
        nomClient,
        telephone: telephone.length > 0 ? telephone : null,
        nbPersonnes,
        dateHeure: editResDateHeure,
      });
      setReservations((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setEditingRes(null);
      setSuccess(`Réservation #${updated.id} mise à jour.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingResEdit(false);
    }
  };

  const handleConfirmDeleteReservation = async () => {
    if (!deletingReservation) {
      return;
    }
    setDeletingBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteReservation(deletingReservation.id);
      const deletedId = deletingReservation.id;
      setReservations((prev) => prev.filter((r) => r.id !== deletedId));
      setDeletingReservation(null);
      setSuccess(`Réservation #${deletedId} supprimée.`);
    } catch (err) {
      setDeletingReservation(null);
      setError(getErrorMessage(err));
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleReservationStatusChange = async (
    reservationId: number,
    statut: StatutReservation
  ) => {
    setMutatingResId(reservationId);
    setError(null);
    setSuccess(null);
    try {
      const updated = await updateReservationStatut(reservationId, statut);
      setReservations((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setSuccess(
        `Statut de la réservation #${updated.id} passé à ${updated.statut}.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingResId(null);
    }
  };

  const handleAssignTable = async (reservationId: number) => {
    const rawTableId = assignTableDrafts[reservationId];
    const tableId = Number(rawTableId);
    if (!rawTableId || Number.isNaN(tableId)) {
      setError('Veuillez choisir une table à affecter.');
      return;
    }

    setMutatingResId(reservationId);
    setError(null);
    setSuccess(null);
    try {
      const updated = await assignReservationTable(reservationId, tableId);
      setReservations((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setSuccess(
        `Table #${updated.tableRestaurant?.numero ?? tableId} affectée à la réservation #${updated.id}.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingResId(null);
    }
  };

  const handleUnassignTable = async (reservationId: number) => {
    setMutatingResId(reservationId);
    setError(null);
    setSuccess(null);
    try {
      const updated = await unassignReservationTable(reservationId);
      setReservations((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setSuccess(`Table désaffectée de la réservation #${updated.id}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setMutatingResId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tables & Réservations"
        subtitle="Plan de salle, capacité disponible et réservations (expiration automatique des réservations EN_ATTENTE dépassées toutes les 60 s)."
        actions={
          <>
            <button
              type="button"
              onClick={openCreateTableModal}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] transition-colors hover:bg-[var(--wf-surface-muted)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouvelle table
            </button>
            <button
              type="button"
              onClick={openCreateReservationModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouvelle réservation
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
          Chargement des tables et des réservations...
        </div>
      ) : (
        <>
          {/* Section 1: Floor Tables */}
          <section aria-label="Tables du restaurant" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--wf-ink)]">
                  Plan des tables ({tables.length})
                </h2>
                <p className="text-xs text-[var(--wf-ink-muted)]">
                  Gérez les numéros de tables, capacités et disponibilités en salle.
                </p>
              </div>
              <div
                role="group"
                aria-label="Filtre de disponibilité des tables"
                className="inline-flex rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] p-1"
              >
                <button
                  type="button"
                  aria-pressed={tableFilter === 'all'}
                  onClick={() => void handleTableFilterChange('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    tableFilter === 'all'
                      ? 'bg-[var(--wf-accent)] text-white'
                      : 'text-[var(--wf-ink-muted)] hover:text-[var(--wf-ink)]'
                  }`}
                >
                  Toutes
                </button>
                <button
                  type="button"
                  aria-pressed={tableFilter === 'disponibles'}
                  onClick={() => void handleTableFilterChange('disponibles')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    tableFilter === 'disponibles'
                      ? 'bg-[var(--wf-accent)] text-white'
                      : 'text-[var(--wf-ink-muted)] hover:text-[var(--wf-ink)]'
                  }`}
                >
                  Disponibles
                </button>
              </div>
            </div>

            {tables.length === 0 ? (
              <EmptyState
                icon={<Armchair className="h-6 w-6" aria-hidden="true" />}
                title="Aucune table configurée"
                description="Créez les tables de votre restaurant pour activer la prise de réservations par capacité."
                actionLabel="Nouvelle table"
                onAction={openCreateTableModal}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tables.map((table) => (
                  <article
                    key={table.id}
                    className="flex flex-col justify-between rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[var(--wf-ink)]">
                            Table #{table.numero}
                          </h3>
                          <p className="mt-0.5 text-xs text-[var(--wf-ink-muted)]">
                            {table.emplacement || 'Emplacement non précisé'}
                          </p>
                        </div>
                        <StatusBadge status={table.disponible} />
                      </div>
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[var(--wf-bg)] px-2.5 py-1 text-xs font-medium text-[var(--wf-ink)]">
                        <Users className="h-3.5 w-3.5 text-[var(--wf-accent)]" aria-hidden="true" />
                        {table.capacite} couvert(s)
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-[var(--wf-border)] pt-3">
                      <button
                        type="button"
                        onClick={() => openEditTableModal(table)}
                        aria-label={`Modifier Table #${table.numero}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTable(table)}
                        aria-label={`Supprimer Table #${table.numero}`}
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

          {/* Section 2: Reservations */}
          <section aria-label="Réservations" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--wf-ink)]">
                  Réservations ({reservations.length})
                </h2>
                <p className="text-xs text-[var(--wf-ink-muted)]">
                  Association Pattern 4 à la création, transition de statut et affectation/désaffectation Pattern 2/5.
                </p>
              </div>
            </div>

            {/* Reservation Filter Bar */}
            <form
              noValidate
              onSubmit={(e) => void handleReservationFilterSubmit(e)}
              className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs"
            >
              <div>
                <label
                  htmlFor="res-filter-mode"
                  className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                >
                  Filtre des réservations
                </label>
                <select
                  id="res-filter-mode"
                  aria-label="Filtre des réservations"
                  value={resFilterMode}
                  onChange={(e) =>
                    setResFilterMode(e.target.value as ReservationFilterMode)
                  }
                  className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                >
                  <option value="all">Toutes</option>
                  <option value="statut">Par statut</option>
                  <option value="periode">Par période</option>
                </select>
              </div>

              {resFilterMode === 'statut' && (
                <div>
                  <label
                    htmlFor="res-filter-statut"
                    className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                  >
                    Statut
                  </label>
                  <select
                    id="res-filter-statut"
                    aria-label="Statut de réservation"
                    value={filterStatut}
                    onChange={(e) =>
                      setFilterStatut(e.target.value as StatutReservation)
                    }
                    className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                  >
                    {RESERVATION_STATUT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {resFilterMode === 'periode' && (
                <>
                  <div>
                    <label
                      htmlFor="res-filter-debut"
                      className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                    >
                      Début
                    </label>
                    <input
                      id="res-filter-debut"
                      aria-label="Date de début"
                      type="datetime-local"
                      value={filterDebut}
                      onChange={(e) => setFilterDebut(e.target.value)}
                      className="mt-1 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="res-filter-fin"
                      className="block text-xs font-medium text-[var(--wf-ink-muted)]"
                    >
                      Fin
                    </label>
                    <input
                      id="res-filter-fin"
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
                className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface-muted)] px-3.5 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-accent-soft)]"
              >
                Filtrer
              </button>

              {resFilterMode !== 'all' && (
                <button
                  type="button"
                  onClick={() => void handleResetReservationFilter()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-[var(--wf-ink-muted)] hover:bg-[var(--wf-surface-muted)] hover:text-[var(--wf-ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Réinitialiser
                </button>
              )}
            </form>

            {reservations.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-6 w-6" aria-hidden="true" />}
                title="Aucune réservation enregistrée"
                description="Planifiez une réservation client et associez-la à une table disponible adaptée à la taille du groupe."
                actionLabel="Nouvelle réservation"
                onAction={openCreateReservationModal}
              />
            ) : (
              <div className="space-y-3">
                {reservations.map((res) => {
                  const isBusy = mutatingResId === res.id;
                  return (
                    <article
                      key={res.id}
                      className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-[var(--wf-ink)]">
                              #{res.id} · {res.nomClient}
                            </h3>
                            <StatusBadge status={res.statut} />
                          </div>
                          <p className="text-sm text-[var(--wf-ink-muted)]">
                            {formatDateTime(res.dateHeure)} · {res.nbPersonnes}{' '}
                            personne(s) · {res.telephone || 'Sans téléphone'}
                          </p>
                          <p className="text-xs font-medium text-[var(--wf-ink)]">
                            Table :{' '}
                            {res.tableRestaurant
                              ? `Table #${res.tableRestaurant.numero} (${res.tableRestaurant.capacite} couverts)`
                              : 'Non assignée'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {res.statut !== 'CONFIRMEE' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleReservationStatusChange(
                                  res.id,
                                  'CONFIRMEE'
                                )
                              }
                              aria-label={`Confirmer réservation #${res.id}`}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Confirmer
                            </button>
                          )}
                          {res.statut !== 'ANNULEE' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleReservationStatusChange(
                                  res.id,
                                  'ANNULEE'
                                )
                              }
                              aria-label={`Annuler réservation #${res.id}`}
                              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Annuler
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditReservationModal(res)}
                            aria-label={`Modifier réservation #${res.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingReservation(res)}
                            aria-label={`Supprimer réservation #${res.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Supprimer
                          </button>
                        </div>
                      </div>

                      {/* Pattern 2 / Pattern 5 Table Assignment Bar */}
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--wf-border)] pt-3">
                        <label
                          htmlFor={`assign-table-${res.id}`}
                          className="text-xs font-medium text-[var(--wf-ink-muted)]"
                        >
                          Table affectée :
                        </label>
                        <select
                          id={`assign-table-${res.id}`}
                          aria-label={`Table affectée pour ${res.nomClient}`}
                          value={assignTableDrafts[res.id] ?? ''}
                          onChange={(e) =>
                            setAssignTableDrafts((prev) => ({
                              ...prev,
                              [res.id]: e.target.value,
                            }))
                          }
                          disabled={isBusy || allTables.length === 0}
                          className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-2.5 py-1.5 text-xs text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
                        >
                          {allTables.length === 0 ? (
                            <option value="">Aucune table</option>
                          ) : (
                            allTables.map((t) => (
                              <option key={t.id} value={String(t.id)}>
                                Table #{t.numero} ({t.capacite} couverts)
                              </option>
                            ))
                          )}
                        </select>
                        <button
                          type="button"
                          disabled={isBusy || allTables.length === 0}
                          onClick={() => void handleAssignTable(res.id)}
                          aria-label={`Affecter la table à ${res.nomClient}`}
                          className="rounded-lg bg-[var(--wf-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-50"
                        >
                          Affecter
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || res.tableRestaurant === null}
                          onClick={() => void handleUnassignTable(res.id)}
                          aria-label={`Désaffecter la table de ${res.nomClient}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--wf-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Unlink className="h-3.5 w-3.5" aria-hidden="true" />
                          Désaffecter
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Table Create/Edit Modal */}
      <Modal
        open={tableModalOpen}
        title={
          editingTable
            ? `Modifier la table #${editingTable.numero}`
            : 'Nouvelle table'
        }
        onClose={() => setTableModalOpen(false)}
      >
        <form
          noValidate
          onSubmit={(e) => void handleSaveTable(e)}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="table-numero"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Numéro de table *
              </label>
              <input
                id="table-numero"
                type="number"
                value={tableNumero}
                onChange={(e) => setTableNumero(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="table-capacite"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Capacité (couverts) *
              </label>
              <input
                id="table-capacite"
                type="number"
                value={tableCapacite}
                onChange={(e) => setTableCapacite(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="table-emplacement"
              className="block text-xs font-medium text-[var(--wf-ink-muted)]"
            >
              Emplacement
            </label>
            <input
              id="table-emplacement"
              type="text"
              value={tableEmplacement}
              onChange={(e) => setTableEmplacement(e.target.value)}
              placeholder="Ex. Terrasse, Salle principale..."
              className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--wf-ink)]">
            <input
              type="checkbox"
              checked={tableDisponible}
              onChange={(e) => setTableDisponible(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--wf-border)] accent-[var(--wf-accent)]"
            />
            Table disponible
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTableModalOpen(false)}
              className="rounded-lg border border-[var(--wf-border)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingTable}
              className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              {savingTable ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reservation Create Modal (Pattern 4) */}
      <Modal
        open={resCreateOpen}
        title="Nouvelle réservation (Pattern 4)"
        onClose={() => setResCreateOpen(false)}
      >
        <form
          noValidate
          onSubmit={(e) => void handleCreateReservation(e)}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="res-create-nom"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Nom du client *
              </label>
              <input
                id="res-create-nom"
                type="text"
                value={resNomClient}
                onChange={(e) => setResNomClient(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="res-create-tel"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Téléphone
              </label>
              <input
                id="res-create-tel"
                type="text"
                value={resTelephone}
                onChange={(e) => setResTelephone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="res-create-nb"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Nombre de personnes *
              </label>
              <input
                id="res-create-nb"
                type="number"
                value={resNbPersonnes}
                onChange={(e) => setResNbPersonnes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="res-create-date"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Date et heure *
              </label>
              <input
                id="res-create-date"
                type="datetime-local"
                value={resDateHeure}
                onChange={(e) => setResDateHeure(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="res-create-table"
              className="block text-xs font-medium text-[var(--wf-ink-muted)]"
            >
              Table éligible (capacité &ge; {resNbPersonnes || 1}) *
            </label>
            <select
              id="res-create-table"
              value={selectedCreateTableId}
              onChange={(e) => setSelectedCreateTableId(e.target.value)}
              disabled={eligibleLoading || eligibleTables.length === 0}
              className="mt-1 w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
            >
              {eligibleTables.length === 0 ? (
                <option value="">
                  {eligibleLoading
                    ? 'Recherche des tables...'
                    : 'Aucune table disponible pour ce nombre'}
                </option>
              ) : (
                eligibleTables.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    Table #{t.numero} — {t.capacite} couverts
                    {t.emplacement ? ` (${t.emplacement})` : ''}
                  </option>
                ))
              )}
            </select>
            <p className="mt-1 text-xs text-[var(--wf-ink-muted)]">
              Les réservations créées démarrent en statut EN_ATTENTE et expirent automatiquement après leur horaire (vérification toutes les 60 s).
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResCreateOpen(false)}
              className="rounded-lg border border-[var(--wf-border)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingResCreate}
              className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              {savingResCreate ? 'Création...' : 'Créer la réservation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reservation Edit Modal */}
      <Modal
        open={editingRes !== null}
        title={
          editingRes ? `Modifier la réservation #${editingRes.id}` : ''
        }
        onClose={() => setEditingRes(null)}
      >
        <form
          noValidate
          onSubmit={(e) => void handleUpdateReservation(e)}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="res-edit-nom"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Nom du client *
              </label>
              <input
                id="res-edit-nom"
                type="text"
                value={editResNomClient}
                onChange={(e) => setEditResNomClient(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="res-edit-tel"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Téléphone
              </label>
              <input
                id="res-edit-tel"
                type="text"
                value={editResTelephone}
                onChange={(e) => setEditResTelephone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="res-edit-nb"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Nombre de personnes *
              </label>
              <input
                id="res-edit-nb"
                type="number"
                value={editResNbPersonnes}
                onChange={(e) => setEditResNbPersonnes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="res-edit-date"
                className="block text-xs font-medium text-[var(--wf-ink-muted)]"
              >
                Date et heure *
              </label>
              <input
                id="res-edit-date"
                type="datetime-local"
                value={editResDateHeure}
                onChange={(e) => setEditResDateHeure(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--wf-border)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingRes(null)}
              className="rounded-lg border border-[var(--wf-border)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={savingResEdit}
              className="rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              {savingResEdit ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deletingTable !== null}
        title={
          deletingTable
            ? `Supprimer la table #${deletingTable.numero} ?`
            : ''
        }
        message="Cette action supprimera définitivement la table si aucune réservation n'y est rattachée."
        confirmLabel="Supprimer"
        destructive
        loading={deletingBusy}
        onConfirm={() => void handleConfirmDeleteTable()}
        onCancel={() => setDeletingTable(null)}
      />

      <ConfirmDialog
        open={deletingReservation !== null}
        title={
          deletingReservation
            ? `Supprimer la réservation #${deletingReservation.id} ?`
            : ''
        }
        message="Cette action supprimera définitivement la réservation."
        confirmLabel="Supprimer"
        destructive
        loading={deletingBusy}
        onConfirm={() => void handleConfirmDeleteReservation()}
        onCancel={() => setDeletingReservation(null)}
      />
    </div>
  );
}
