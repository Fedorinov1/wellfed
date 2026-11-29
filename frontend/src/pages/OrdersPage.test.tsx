import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Commande, Plat } from '../types/api';
import { OrdersPage } from './OrdersPage';

const MOCK_PLATS: Plat[] = [
  {
    id: 1,
    nom: 'Burger Maison',
    description: 'Steak haché frais',
    prix: 15.0,
    disponible: true,
    categorie: { id: 1, nom: 'Plats', description: null },
  },
  {
    id: 2,
    nom: 'Tiramisu',
    description: 'Dessert maison',
    prix: 7.5,
    disponible: true,
    categorie: { id: 2, nom: 'Desserts', description: null },
  },
  {
    id: 3,
    nom: 'Plat Épuisé',
    description: 'Indisponible',
    prix: 19.0,
    disponible: false,
    categorie: { id: 1, nom: 'Plats', description: null },
  },
];

const ORDER_PENDING: Commande = {
  id: 101,
  nomClient: 'Alice Martin',
  telephoneClient: '0601020304',
  dateHeureCommande: '2026-11-28T12:00:00',
  statut: 'EN_ATTENTE',
  typeCommande: 'SUR_PLACE',
  total: 30.0,
  lignesCommande: [
    {
      id: 501,
      quantite: 2,
      prixUnitaire: 15.0,
      sousTotal: 30.0,
      plat: MOCK_PLATS[0],
    },
  ],
};

const ORDER_READY: Commande = {
  id: 102,
  nomClient: 'Bob Durand',
  telephoneClient: '0699887766',
  dateHeureCommande: '2026-11-28T12:30:00',
  statut: 'PRETE',
  typeCommande: 'A_EMPORTER',
  total: 7.5,
  lignesCommande: [
    {
      id: 502,
      quantite: 1,
      prixUnitaire: 7.5,
      sousTotal: 7.5,
      plat: MOCK_PLATS[1],
    },
  ],
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('OrdersPage (FE-ORD-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates multi-line order via Pattern 1 POST /api/commandes and restricts POS selector to available dishes', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/commandes' && method === 'GET') {
          return jsonResponse([ORDER_PENDING]);
        }
        if (url === '/api/plats' && method === 'GET') {
          return jsonResponse(MOCK_PLATS);
        }
        if (url === '/api/commandes' && method === 'POST') {
          const payload = JSON.parse(String(init?.body)) as {
            nomClient: string;
            telephoneClient: string;
            typeCommande: 'SUR_PLACE' | 'A_EMPORTER' | 'LIVRAISON';
            lignesCommande: Array<{ quantite: number; plat: { id: number } }>;
          };
          const created: Commande = {
            id: 105,
            nomClient: payload.nomClient,
            telephoneClient: payload.telephoneClient,
            dateHeureCommande: '2026-11-28T13:15:00',
            statut: 'EN_ATTENTE',
            typeCommande: payload.typeCommande,
            total: 37.5,
            lignesCommande: [
              {
                id: 601,
                quantite: 2,
                prixUnitaire: 15.0,
                sousTotal: 30.0,
                plat: MOCK_PLATS[0],
              },
              {
                id: 602,
                quantite: 1,
                prixUnitaire: 7.5,
                sousTotal: 7.5,
                plat: MOCK_PLATS[1],
              },
            ],
          };
          return jsonResponse(created, 201);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<OrdersPage />);
    await screen.findByText(/Commande #101/i);
    expect(screen.getAllByText('30.000 DT').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: 'Nouvelle commande' }));
    const dialog = screen.getByRole('dialog');

    // Unavailable dish must NOT appear in POS selector
    expect(
      within(dialog).queryByRole('option', { name: /Plat Épuisé/i })
    ).not.toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Nom du client *'), 'Claire');
    await user.type(within(dialog).getByLabelText('Téléphone *'), '0611223344');
    await user.selectOptions(
      within(dialog).getByLabelText('Type *'),
      'LIVRAISON'
    );

    const qty1 = within(dialog).getByLabelText('Quantité ligne 1');
    await user.clear(qty1);
    await user.type(qty1, '2');

    await user.click(
      within(dialog).getByRole('button', { name: 'Ajouter une ligne' })
    );
    await user.selectOptions(within(dialog).getByLabelText('Plat ligne 2'), '2');

    await user.click(
      within(dialog).getByRole('button', { name: 'Créer la commande' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/commandes',
        expect.objectContaining({ method: 'POST' })
      );
    });

    const postCall = fetchMock.mock.calls.find(
      ([u, opts]) => u === '/api/commandes' && opts?.method === 'POST'
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      nomClient: 'Claire',
      telephoneClient: '0611223344',
      typeCommande: 'LIVRAISON',
      lignesCommande: [
        { quantite: 2, plat: { id: 1 } },
        { quantite: 1, plat: { id: 2 } },
      ],
    });
  });

  it('adds and removes order lines via Pattern 3/6 endpoints when statut is EN_ATTENTE', async () => {
    const user = userEvent.setup();
    let currentOrder = { ...ORDER_PENDING };

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/commandes' && method === 'GET') {
          return jsonResponse([currentOrder]);
        }
        if (url === '/api/plats' && method === 'GET') {
          return jsonResponse(MOCK_PLATS);
        }
        if (url === '/api/commandes/101/lignes' && method === 'POST') {
          const req = JSON.parse(String(init?.body)) as {
            platId: number;
            quantite: number;
          };
          currentOrder = {
            ...currentOrder,
            total: 45.0,
            lignesCommande: [
              ...currentOrder.lignesCommande,
              {
                id: 503,
                quantite: req.quantite,
                prixUnitaire: 7.5,
                sousTotal: 7.5 * req.quantite,
                plat: MOCK_PLATS[1],
              },
            ],
          };
          return jsonResponse(currentOrder);
        }
        if (url === '/api/commandes/101/lignes/501' && method === 'DELETE') {
          currentOrder = {
            ...currentOrder,
            total: 15.0,
            lignesCommande: currentOrder.lignesCommande.filter(
              (l) => l.id !== 501
            ),
          };
          return jsonResponse(currentOrder);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<OrdersPage />);
    await screen.findByText(/Commande #101/i);

    await user.selectOptions(screen.getByLabelText('Plat à ajouter'), '2');
    const qtyInput = screen.getByLabelText('Quantité à ajouter');
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: 'Ajouter un plat' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/commandes/101/lignes',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ platId: 2, quantite: 2 }),
        })
      );
    });

    await user.click(
      screen.getByRole('button', { name: 'Retirer Burger Maison' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/commandes/101/lignes/501',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('disables add-line and remove-line controls with hint when statut !== EN_ATTENTE', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/commandes') {
        return jsonResponse([ORDER_PENDING, ORDER_READY]);
      }
      if (url === '/api/plats') {
        return jsonResponse(MOCK_PLATS);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<OrdersPage />);
    await screen.findByText(/Commande #101/i);

    await user.click(screen.getByRole('button', { name: /#102 · Bob Durand/i }));
    await screen.findByText(/Commande #102 — Bob Durand/i);

    expect(
      screen.getByText(
        /Modification des lignes autorisée uniquement au statut EN_ATTENTE/i
      )
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Plat à ajouter')).toBeDisabled();
    expect(screen.getByLabelText('Quantité à ajouter')).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Ajouter un plat' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Retirer Tiramisu' })
    ).toBeDisabled();
  });

  it('updates status via query parameter and encodes /recherche client and date-pair parameters', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/commandes' && method === 'GET') {
          return jsonResponse([ORDER_PENDING]);
        }
        if (url === '/api/plats' && method === 'GET') {
          return jsonResponse(MOCK_PLATS);
        }
        if (
          url === '/api/commandes/101/statut?statut=EN_PREPARATION' &&
          method === 'PUT'
        ) {
          return jsonResponse({
            ...ORDER_PENDING,
            statut: 'EN_PREPARATION',
          });
        }
        if (url.startsWith('/api/commandes/recherche')) {
          return jsonResponse([ORDER_PENDING]);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<OrdersPage />);
    await screen.findByText(/Commande #101/i);

    // Status update via query param with no body
    await user.selectOptions(
      screen.getByLabelText('Nouveau statut'),
      'EN_PREPARATION'
    );
    await user.click(
      screen.getByRole('button', { name: 'Mettre à jour le statut' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/commandes/101/statut?statut=EN_PREPARATION',
        expect.objectContaining({ method: 'PUT' })
      );
    });
    const statusCall = fetchMock.mock.calls.find(
      ([u, opts]) =>
        u === '/api/commandes/101/statut?statut=EN_PREPARATION' &&
        opts?.method === 'PUT'
    );
    expect(statusCall?.[1]?.body).toBeUndefined();

    // Client search encoding special characters
    await user.selectOptions(screen.getByLabelText('Mode de recherche'), 'client');
    await user.type(screen.getByLabelText('Nom du client'), 'Alice & Co');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/commandes/recherche?nomClient=Alice+%26+Co',
        expect.any(Object)
      );
    });

    // Date-pair search normalized via toSpringLocalDateTime (seconds appended, no Z)
    await user.selectOptions(
      screen.getByLabelText('Mode de recherche'),
      'periode'
    );
    await user.type(screen.getByLabelText('Date de début'), '2026-11-28T09:00');
    await user.type(screen.getByLabelText('Date de fin'), '2026-11-28T18:30');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/commandes/recherche?debut=2026-11-28T09%3A00%3A00&fin=2026-11-28T18%3A30%3A00',
        expect.any(Object)
      );
    });
  });
});
