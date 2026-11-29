import { cloneElement, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  Ingredient,
  Livraison,
  Livreur,
  RevenuStatsDTO,
  StatutCommandeDTO,
  TopPlatDTO,
} from '../types/api';
import { DashboardPage } from './DashboardPage';

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div
        data-testid="recharts-responsive-container"
        style={{ width: 600, height: 280 }}
      >
        {isValidElement(children)
          ? cloneElement(
              children as React.ReactElement<{
                width?: number;
                height?: number;
              }>,
              { width: 600, height: 280 }
            )
          : children}
      </div>
    ),
  };
});

const REVENU_GLOBAL: RevenuStatsDTO = {
  totalRevenu: 482.5,
  nombreCommandes: 12,
};

const REVENU_FILTERED: RevenuStatsDTO = {
  totalRevenu: 150.0,
  nombreCommandes: 4,
};

const TOP_PLATS: TopPlatDTO[] = [
  { nomPlat: 'Pizza Margherita', quantiteVendue: 14, chiffreAffaires: 203.0 },
  { nomPlat: 'Pâtes Carbonara', quantiteVendue: 9, chiffreAffaires: 139.5 },
];

const STATUTS: StatutCommandeDTO[] = [
  { statut: 'LIVREE', count: 8 },
  { statut: 'EN_ATTENTE', count: 4 },
];

const STOCK_BAS: Ingredient[] = [
  {
    id: 2,
    nom: 'Mozzarella di Bufala',
    unite: 'kg',
    quantiteStock: 3,
    seuilAlerte: 5,
  },
];

const LIVRAISONS: Livraison[] = [
  {
    id: 101,
    adresse: '12 Rue de Rivoli',
    dateCreation: '2026-11-28T12:00:00',
    statut: 'EN_COURS',
    livreur: {
      id: 1,
      nom: 'Karim',
      telephone: '0611223344',
      disponible: false,
    },
  },
  {
    id: 102,
    adresse: '8 Avenue Victor Hugo',
    dateCreation: '2026-11-28T11:00:00',
    statut: 'LIVREE',
    livreur: null,
  },
];

const LIVREURS: Livreur[] = [
  { id: 1, nom: 'Karim', telephone: '0611223344', disponible: false },
  { id: 2, nom: 'Nadia', telephone: '0699887766', disponible: true },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createDashboardFetchStub() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();

    if (url === '/api/analytics/chiffre-affaires') {
      return jsonResponse(REVENU_GLOBAL);
    }
    if (url.startsWith('/api/analytics/chiffre-affaires?')) {
      return jsonResponse(REVENU_FILTERED);
    }
    if (url.startsWith('/api/analytics/top-plats')) {
      return jsonResponse(TOP_PLATS);
    }
    if (url === '/api/analytics/commandes-par-statut') {
      return jsonResponse(STATUTS);
    }
    if (url === '/api/ingredients/stock-bas') {
      return jsonResponse(STOCK_BAS);
    }
    if (url === '/api/livraisons') {
      return jsonResponse(LIVRAISONS);
    }
    if (url === '/api/livreurs') {
      return jsonResponse(LIVREURS);
    }
    return jsonResponse([]);
  });
}

describe('DashboardPage (FE-ANA-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches analytics, low-stock, and live delivery data on load and renders KPI cards', async () => {
    const fetchMock = createDashboardFetchStub();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByTestId('kpi-total-revenu')).toHaveTextContent(
      '482.500 DT'
    );
    expect(screen.getByTestId('kpi-nombre-commandes')).toHaveTextContent('12');
    expect(screen.getByTestId('kpi-stock-bas')).toHaveTextContent('1');
    expect(screen.getByTestId('kpi-live-deliveries')).toHaveTextContent(
      '1 / 1 dispo'
    );

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/analytics/chiffre-affaires',
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/analytics/top-plats?limit=5',
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/analytics/commandes-par-statut',
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/ingredients/stock-bas',
      expect.any(Object)
    );
    expect(fetchMock).toHaveBeenCalledWith('/api/livraisons', expect.any(Object));
    expect(fetchMock).toHaveBeenCalledWith('/api/livreurs', expect.any(Object));
  });

  it('blocks unpaired or inverted date bounds client-side with AlertBanner without calling /chiffre-affaires', async () => {
    const user = userEvent.setup();
    const fetchMock = createDashboardFetchStub();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await screen.findByTestId('kpi-total-revenu');
    const initialCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).includes('/api/analytics/chiffre-affaires')
    ).length;
    expect(initialCalls).toBe(1);

    // 1) Unpaired: startDate without endDate
    const startInput = screen.getByLabelText('Date de début');
    const endInput = screen.getByLabelText('Date de fin');

    await user.type(startInput, '2026-11-20T09:00');
    await user.click(screen.getByRole('button', { name: 'Filtrer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Veuillez renseigner la date de début et la date de fin'
    );
    expect(
      fetchMock.mock.calls.filter(([u]) =>
        String(u).includes('/api/analytics/chiffre-affaires')
      ).length
    ).toBe(1);

    // 2) Inverted: startDate > endDate
    await user.type(endInput, '2026-11-18T18:00');
    await user.click(screen.getByRole('button', { name: 'Filtrer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La date de début doit être antérieure ou égale à la date de fin.'
    );
    expect(
      fetchMock.mock.calls.filter(([u]) =>
        String(u).includes('/api/analytics/chiffre-affaires')
      ).length
    ).toBe(1);
  });

  it('issues /api/analytics/chiffre-affaires?startDate=...&endDate=... without trailing Z when paired dates are valid', async () => {
    const user = userEvent.setup();
    const fetchMock = createDashboardFetchStub();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await screen.findByTestId('kpi-total-revenu');

    await user.type(
      screen.getByLabelText('Date de début'),
      '2026-11-20T08:30'
    );
    await user.type(screen.getByLabelText('Date de fin'), '2026-11-28T23:00');
    await user.click(screen.getByRole('button', { name: 'Filtrer' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/analytics/chiffre-affaires?startDate=2026-11-20T08%3A30%3A00&endDate=2026-11-28T23%3A00%3A00',
        expect.any(Object)
      );
    });
    expect(screen.getByTestId('kpi-total-revenu')).toHaveTextContent(
      '150.000 DT'
    );
    expect(screen.getByTestId('kpi-nombre-commandes')).toHaveTextContent('4');
  });

  it('renders Recharts v3 Top Plats and Commandes par Statut chart containers, low-stock alerts, and live delivery summary', async () => {
    const fetchMock = createDashboardFetchStub();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    const topPlatsContainer = await screen.findByTestId('chart-top-plats');
    const statutContainer = screen.getByTestId('chart-commandes-statut');

    expect(
      topPlatsContainer.querySelector('.recharts-wrapper')
    ).toBeInTheDocument();
    expect(
      statutContainer.querySelector('.recharts-wrapper')
    ).toBeInTheDocument();

    expect(screen.getByText('Mozzarella di Bufala')).toBeInTheDocument();
    expect(screen.getByText('Stock bas')).toBeInTheDocument();
    expect(
      screen.getByText('Synthèse opérationnelle des livraisons')
    ).toBeInTheDocument();
  });
});
