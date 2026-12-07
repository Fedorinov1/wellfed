import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Reservation, TableRestaurant } from '../types/api';
import { TablesPage } from './TablesPage';

const TABLE_1: TableRestaurant = {
  id: 1,
  numero: 1,
  capacite: 2,
  emplacement: 'Fenêtre',
  disponible: true,
};

const TABLE_2: TableRestaurant = {
  id: 2,
  numero: 2,
  capacite: 6,
  emplacement: 'Terrasse',
  disponible: true,
};

const RESERVATION_1: Reservation = {
  id: 10,
  dateHeure: '2026-12-01T19:30:00',
  nbPersonnes: 2,
  nomClient: 'Claire Moreau',
  telephone: '0611223344',
  statut: 'EN_ATTENTE',
  tableRestaurant: TABLE_1,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('TablesPage (FE-TAB-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders EmptyState with primary creation CTAs when /api/tables and /api/reservations return []', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/tables' || url === '/api/reservations') {
        return jsonResponse([]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<TablesPage />);

    expect(
      await screen.findByText('Aucune table configurée')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Aucune réservation enregistrée')
    ).toBeInTheDocument();

    // Primary creation CTAs in header and empty states
    const newTableButtons = screen.getAllByRole('button', {
      name: 'Nouvelle table',
    });
    expect(newTableButtons.length).toBeGreaterThanOrEqual(2);

    const newReservationButtons = screen.getAllByRole('button', {
      name: 'Nouvelle réservation',
    });
    expect(newReservationButtons.length).toBeGreaterThanOrEqual(2);
  });

  it('queries /api/tables/disponibles/capacite?min={nbPersonnes} and submits Pattern 4 POST /api/reservations?tableId= without Z suffix', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/tables' && method === 'GET') {
          return jsonResponse([TABLE_1, TABLE_2]);
        }
        if (url === '/api/reservations' && method === 'GET') {
          return jsonResponse([]);
        }
        if (url === '/api/tables/disponibles/capacite?min=2') {
          return jsonResponse([TABLE_1, TABLE_2]);
        }
        if (url === '/api/tables/disponibles/capacite?min=5') {
          return jsonResponse([TABLE_2]);
        }
        if (url === '/api/reservations?tableId=2' && method === 'POST') {
          const body = JSON.parse(String(init?.body)) as {
            nomClient: string;
            telephone: string | null;
            nbPersonnes: number;
            dateHeure: string;
          };
          const created: Reservation = {
            id: 22,
            nomClient: body.nomClient,
            telephone: body.telephone,
            nbPersonnes: body.nbPersonnes,
            dateHeure: body.dateHeure,
            statut: 'EN_ATTENTE',
            tableRestaurant: TABLE_2,
          };
          return jsonResponse(created, 201);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<TablesPage />);
    await screen.findByText('Table #1');

    await user.click(
      screen.getAllByRole('button', { name: 'Nouvelle réservation' })[0]
    );
    const dialog = screen.getByRole('dialog');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/tables/disponibles/capacite?min=2',
        expect.any(Object)
      );
    });

    await user.type(within(dialog).getByLabelText('Nom du client *'), 'Lucas');
    await user.type(
      within(dialog).getByLabelText('Téléphone'),
      '0699887766'
    );

    const nbInput = within(dialog).getByLabelText('Nombre de personnes *');
    await user.clear(nbInput);
    await user.type(nbInput, '5');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/tables/disponibles/capacite?min=5',
        expect.any(Object)
      );
    });

    await user.type(
      within(dialog).getByLabelText('Date et heure *'),
      '2026-12-15T20:00'
    );

    await user.click(
      within(dialog).getByRole('button', { name: 'Créer la réservation' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/reservations?tableId=2',
        expect.objectContaining({ method: 'POST' })
      );
    });

    const postCall = fetchMock.mock.calls.find(
      ([u, opts]) =>
        u === '/api/reservations?tableId=2' && opts?.method === 'POST'
    );
    const submitted = JSON.parse(String(postCall?.[1]?.body)) as {
      dateHeure: string;
      nbPersonnes: number;
      nomClient: string;
    };
    expect(submitted.nomClient).toBe('Lucas');
    expect(submitted.nbPersonnes).toBe(5);
    expect(submitted.dateHeure).toBe('2026-12-15T20:00:00');
    expect(submitted.dateHeure.endsWith('Z')).toBe(false);
  });

  it('calls Pattern 2 PUT /api/reservations/{id}/table/{tableId} and Pattern 5 DELETE /api/reservations/{id}/table', async () => {
    const user = userEvent.setup();
    let currentRes = { ...RESERVATION_1 };

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/tables' && method === 'GET') {
          return jsonResponse([TABLE_1, TABLE_2]);
        }
        if (url === '/api/reservations' && method === 'GET') {
          return jsonResponse([currentRes]);
        }
        if (url === '/api/reservations/10/table/2' && method === 'PUT') {
          currentRes = { ...currentRes, tableRestaurant: TABLE_2 };
          return jsonResponse(currentRes);
        }
        if (url === '/api/reservations/10/table' && method === 'DELETE') {
          currentRes = { ...currentRes, tableRestaurant: null };
          return jsonResponse(currentRes);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<TablesPage />);
    await screen.findByText(/Claire Moreau/);

    await user.selectOptions(
      screen.getByLabelText('Table affectée pour Claire Moreau'),
      '2'
    );
    await user.click(
      screen.getByRole('button', {
        name: 'Affecter la table à Claire Moreau',
      })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/reservations/10/table/2',
        expect.objectContaining({ method: 'PUT' })
      );
    });
    expect(
      await screen.findByText(/Table : Table #2 \(6 couverts\)/)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: 'Désaffecter la table de Claire Moreau',
      })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/reservations/10/table',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
    expect(await screen.findByText(/Non assignée/)).toBeInTheDocument();
  });

  it('updates reservation status via ?statut= and surfaces backend 400 errors in AlertBanner', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/tables' && method === 'GET') {
          return jsonResponse([TABLE_1]);
        }
        if (url === '/api/reservations' && method === 'GET') {
          return jsonResponse([RESERVATION_1]);
        }
        if (
          url === '/api/reservations/10/statut?statut=CONFIRMEE' &&
          method === 'PUT'
        ) {
          return jsonResponse({ ...RESERVATION_1, statut: 'CONFIRMEE' });
        }
        if (url === '/api/tables/1' && method === 'DELETE') {
          return jsonResponse(
            {
              timestamp: '2026-11-28T16:50:00',
              status: 400,
              error: 'Bad Request',
              message:
                'Impossible de supprimer une table qui a des réservations',
              path: '/api/tables/1',
            },
            400
          );
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<TablesPage />);
    await screen.findByText(/Claire Moreau/);

    await user.click(
      screen.getByRole('button', { name: 'Confirmer réservation #10' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/reservations/10/statut?statut=CONFIRMEE',
        expect.objectContaining({ method: 'PUT' })
      );
    });

    await user.click(
      screen.getByRole('button', { name: 'Supprimer Table #1' })
    );
    const confirmDialog = screen.getByRole('dialog');
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Supprimer' })
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Impossible de supprimer une table qui a des réservations'
    );
  });
});
