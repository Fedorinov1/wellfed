import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  Banknote,
  Bike,
  CalendarRange,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getChiffreAffaires,
  getCommandesParStatut,
  getTopPlats,
} from '../api/analytics';
import { ApiError, toSpringLocalDateTime } from '../api/client';
import { getLivraisons, getLivreurs } from '../api/deliveries';
import { getIngredientsStockBas } from '../api/inventory';
import { PageHeader } from '../components/layout/PageHeader';
import { AlertBanner } from '../components/ui/AlertBanner';
import { STATUS_BADGE_MAP, StatusBadge } from '../components/ui/StatusBadge';
import { formatCurrency } from '../utils/currency';
import type {
  Ingredient,
  Livraison,
  Livreur,
  RevenuStatsDTO,
  StatutCommande,
  StatutCommandeDTO,
  TopPlatDTO,
} from '../types/api';

const STATUT_CHART_COLORS: Record<StatutCommande, string> = {
  EN_ATTENTE: '#d97706',
  EN_PREPARATION: '#2563eb',
  PRETE: '#4f46e5',
  LIVREE: '#059669',
  ANNULEE: '#dc2626',
};

function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return 'Une erreur inattendue est survenue.';
}

export function DashboardPage() {
  const [revenuStats, setRevenuStats] = useState<RevenuStatsDTO>({
    totalRevenu: 0,
    nombreCommandes: 0,
  });
  const [topPlats, setTopPlats] = useState<TopPlatDTO[]>([]);
  const [commandesParStatut, setCommandesParStatut] = useState<
    StatutCommandeDTO[]
  >([]);
  const [stockBas, setStockBas] = useState<Ingredient[]>([]);
  const [livraisons, setLivraisons] = useState<Livraison[]>([]);
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);

  const [topLimit, setTopLimit] = useState<number>(5);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [filteringRevenue, setFilteringRevenue] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (limitValue: number) => {
    setLoading(true);
    setError(null);
    try {
      const [
        revenuData,
        topPlatsData,
        statutsData,
        stockBasData,
        livraisonsData,
        livreursData,
      ] = await Promise.all([
        getChiffreAffaires(),
        getTopPlats(limitValue),
        getCommandesParStatut(),
        getIngredientsStockBas(),
        getLivraisons(),
        getLivreurs(),
      ]);
      setRevenuStats(revenuData);
      setTopPlats(topPlatsData);
      setCommandesParStatut(statutsData);
      setStockBas(stockBasData);
      setLivraisons(livraisonsData);
      setLivreurs(livreursData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(5);
  }, [loadDashboard]);

  const handleFilterSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const hasStart = startDate.trim().length > 0;
    const hasEnd = endDate.trim().length > 0;

    if (hasStart !== hasEnd) {
      setError(
        'Veuillez renseigner la date de début et la date de fin pour filtrer le chiffre d’affaires.'
      );
      return;
    }

    if (hasStart && hasEnd) {
      const normalizedStart = toSpringLocalDateTime(startDate);
      const normalizedEnd = toSpringLocalDateTime(endDate);
      if (normalizedStart > normalizedEnd) {
        setError(
          'La date de début doit être antérieure ou égale à la date de fin.'
        );
        return;
      }
    }

    setFilteringRevenue(true);
    try {
      const stats = await getChiffreAffaires(startDate, endDate);
      setRevenuStats(stats);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setFilteringRevenue(false);
    }
  };

  const handleResetDates = async () => {
    setStartDate('');
    setEndDate('');
    setError(null);
    setFilteringRevenue(true);
    try {
      const stats = await getChiffreAffaires();
      setRevenuStats(stats);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setFilteringRevenue(false);
    }
  };

  const handleTopLimitChange = async (nextLimit: number) => {
    setTopLimit(nextLimit);
    setError(null);
    try {
      const data = await getTopPlats(nextLimit);
      setTopPlats(data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const statutChartData = useMemo(
    () =>
      commandesParStatut.map((entry) => ({
        statut: entry.statut,
        label: STATUS_BADGE_MAP[entry.statut]?.label ?? entry.statut,
        count: entry.count,
        color: STATUT_CHART_COLORS[entry.statut] ?? '#78716c',
      })),
    [commandesParStatut]
  );

  const activeDeliveries = useMemo(
    () => livraisons.filter((l) => l.statut !== 'LIVREE'),
    [livraisons]
  );
  const availableCouriers = useMemo(
    () => livreurs.filter((l) => l.disponible),
    [livreurs]
  );

  return (
    <section className="space-y-6">
      <PageHeader
        title="Tableau de bord"
        subtitle="Vue d'ensemble des ventes, commandes et alertes de stock"
      />

      <AlertBanner
        variant="error"
        message={error}
        onDismiss={() => setError(null)}
      />

      {/* Paired date-range filter & top-plats limit bar */}
      <form
        noValidate
        onSubmit={(e) => {
          void handleFilterSubmit(e);
        }}
        className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-4 shadow-xs"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            <div>
              <label
                htmlFor="analytics-start-date"
                className="mb-1 block text-xs font-medium text-[var(--wf-ink)]"
              >
                Date de début
              </label>
              <input
                id="analytics-start-date"
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="analytics-end-date"
                className="mb-1 block text-xs font-medium text-[var(--wf-ink)]"
              >
                Date de fin
              </label>
              <input
                id="analytics-end-date"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label
                htmlFor="top-plats-limit"
                className="mb-1 block text-xs font-medium text-[var(--wf-ink)]"
              >
                Top plats affichés
              </label>
              <select
                id="top-plats-limit"
                value={String(topLimit)}
                onChange={(e) => {
                  void handleTopLimitChange(Number(e.target.value));
                }}
                className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm text-[var(--wf-ink)] focus:border-[var(--wf-accent)] focus:outline-none"
              >
                <option value="5">Top 5</option>
                <option value="10">Top 10</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={filteringRevenue}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)] disabled:opacity-60"
            >
              <CalendarRange className="h-4 w-4" aria-hidden="true" />
              Filtrer
            </button>

            <button
              type="button"
              disabled={filteringRevenue}
              onClick={() => {
                void handleResetDates();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-3 py-2 text-sm font-medium text-[var(--wf-ink-muted)] transition-colors hover:bg-[var(--wf-surface-muted)] hover:text-[var(--wf-ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Réinitialiser
            </button>
          </div>
        </div>
      </form>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--wf-ink-muted)]">
            <span>Chiffre d&apos;affaires total</span>
            <Banknote className="h-4 w-4 text-[var(--wf-accent)]" aria-hidden="true" />
          </div>
          <p
            data-testid="kpi-total-revenu"
            className="mt-2 text-2xl font-bold tabular-nums text-[var(--wf-ink)]"
          >
            {loading ? '—' : formatCurrency(revenuStats.totalRevenu)}
          </p>
          <p className="mt-1 text-xs text-[var(--wf-ink-muted)]">
            Hors commandes annulées
          </p>
        </div>

        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--wf-ink-muted)]">
            <span>Nombre de commandes</span>
            <ShoppingBag
              className="h-4 w-4 text-[var(--wf-accent)]"
              aria-hidden="true"
            />
          </div>
          <p
            data-testid="kpi-nombre-commandes"
            className="mt-2 text-2xl font-bold tabular-nums text-[var(--wf-ink)]"
          >
            {loading ? '—' : String(revenuStats.nombreCommandes ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[var(--wf-ink-muted)]">
            Commandes comptabilisées sur la période
          </p>
        </div>

        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--wf-ink-muted)]">
            <span>Ingrédients en stock bas</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                stockBas.length > 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
              aria-hidden="true"
            />
          </div>
          <p
            data-testid="kpi-stock-bas"
            className="mt-2 text-2xl font-bold tabular-nums text-[var(--wf-ink)]"
          >
            {loading ? '—' : String(stockBas.length)}
          </p>
          <p className="mt-1 text-xs text-[var(--wf-ink-muted)]">
            <Link
              to="/inventory"
              className="font-medium text-[var(--wf-accent)] hover:underline"
            >
              Voir l&apos;inventaire
            </Link>
          </p>
        </div>

        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--wf-ink-muted)]">
            <span>Livraisons actives / Livreurs</span>
            <Bike className="h-4 w-4 text-[var(--wf-accent)]" aria-hidden="true" />
          </div>
          <p
            data-testid="kpi-live-deliveries"
            className="mt-2 text-2xl font-bold tabular-nums text-[var(--wf-ink)]"
          >
            {loading
              ? '—'
              : `${activeDeliveries.length} / ${availableCouriers.length} dispo`}
          </p>
          <p className="mt-1 text-xs text-[var(--wf-ink-muted)]">
            Compteurs en direct (/api/livraisons &amp; /api/livreurs)
          </p>
        </div>
      </div>

      {/* Recharts v3 Analytics Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp
                className="h-5 w-5 text-[var(--wf-accent)]"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold text-[var(--wf-ink)]">
                Top Plats vendus
              </h2>
            </div>
            <span className="text-xs text-[var(--wf-ink-muted)]">
              Top {topLimit}
            </span>
          </div>

          {topPlats.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--wf-border)] bg-[var(--wf-surface-muted)]/40 px-4 py-12 text-center text-sm text-[var(--wf-ink-muted)]">
              Aucune vente de plat enregistrée pour le moment.
            </p>
          ) : (
            <div data-testid="chart-top-plats" className="h-72 w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={topPlats}
                  margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="nomPlat" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value, name, item) => {
                      if (item?.dataKey === 'chiffreAffaires') {
                        const numeric =
                          typeof value === 'number' ? value : Number(value);
                        return [formatCurrency(numeric), name];
                      }
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <Bar
                    yAxisId="left"
                    dataKey="quantiteVendue"
                    name="Quantité vendue"
                    fill="#b45309"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="chiffreAffaires"
                    name="Chiffre d'affaires (DT)"
                    fill="#0f766e"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--wf-ink)]">
              Commandes par statut
            </h2>
            <span className="text-xs text-[var(--wf-ink-muted)]">
              Répartition globale
            </span>
          </div>

          {statutChartData.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--wf-border)] bg-[var(--wf-surface-muted)]/40 px-4 py-12 text-center text-sm text-[var(--wf-ink-muted)]">
              Aucune commande enregistrée pour le moment.
            </p>
          ) : (
            <div
              data-testid="chart-commandes-statut"
              className="h-72 w-full"
            >
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={statutChartData}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {statutChartData.map((entry) => (
                      <Cell key={entry.statut} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Operational Summaries: Low Stock Alerts & Live Delivery Fleet */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--wf-ink)]">
              Alertes de stock bas
            </h2>
            <Link
              to="/inventory"
              className="text-xs font-medium text-[var(--wf-accent)] hover:underline"
            >
              Gérer l&apos;inventaire
            </Link>
          </div>

          {stockBas.length === 0 ? (
            <p className="text-sm text-[var(--wf-ink-muted)]">
              Tous les stocks d&apos;ingrédients sont au-dessus de leur seuil
              d&apos;alerte.
            </p>
          ) : (
            <ul className="space-y-2">
              {stockBas.map((ing) => (
                <li
                  key={ing.id}
                  className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-sm"
                >
                  <div>
                    <span className="font-medium text-[var(--wf-ink)]">
                      {ing.nom}
                    </span>
                    <span className="ml-2 text-xs text-[var(--wf-ink-muted)]">
                      ({ing.quantiteStock} / seuil {ing.seuilAlerte}
                      {ing.unite ? ` ${ing.unite}` : ''})
                    </span>
                  </div>
                  <StatusBadge status="STOCK_BAS" />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[var(--wf-border)] bg-[var(--wf-surface)] p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--wf-ink)]">
                Synthèse opérationnelle des livraisons
              </h2>
              <p className="text-xs text-[var(--wf-ink-muted)]">
                Données en direct depuis /api/livraisons et /api/livreurs
              </p>
            </div>
            <Link
              to="/deliveries"
              className="text-xs font-medium text-[var(--wf-accent)] hover:underline"
            >
              Voir le dispatch
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface-muted)]/50 p-3">
              <p className="text-xs text-[var(--wf-ink-muted)]">
                Livraisons en attente / en cours
              </p>
              <p className="mt-1 text-lg font-semibold text-[var(--wf-ink)]">
                {activeDeliveries.length}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface-muted)]/50 p-3">
              <p className="text-xs text-[var(--wf-ink-muted)]">
                Livreurs disponibles
              </p>
              <p className="mt-1 text-lg font-semibold text-[var(--wf-ink)]">
                {availableCouriers.length} / {livreurs.length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
