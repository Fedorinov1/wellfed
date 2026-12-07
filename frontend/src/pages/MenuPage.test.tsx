import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Categorie, Plat } from '../types/api';
import { MenuPage } from './MenuPage';

const MOCK_CATEGORIES: Categorie[] = [
  { id: 1, nom: 'Entrées', description: 'Pour commencer' },
  { id: 2, nom: 'Plats', description: 'Plats principaux' },
];

const MOCK_PLATS: Plat[] = [
  {
    id: 10,
    nom: 'Salade César',
    description: 'Laitue romaine, parmesan et croûtons',
    prix: 12.5,
    disponible: true,
    categorie: MOCK_CATEGORIES[0],
  },
  {
    id: 11,
    nom: 'Magret de canard',
    description: 'Sauce au miel et épices',
    prix: 24.0,
    disponible: false,
    categorie: MOCK_CATEGORIES[1],
  },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('MenuPage (FE-MENU-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads and renders categories and dishes from /api/categories and /api/plats', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/categories') {
        return jsonResponse(MOCK_CATEGORIES);
      }
      if (url === '/api/plats') {
        return jsonResponse(MOCK_PLATS);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<MenuPage />);

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Salade César' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Magret de canard' })
    ).toBeInTheDocument();
    expect(screen.getByText('12.500 DT')).toBeInTheDocument();
    expect(screen.getByText('24.000 DT')).toBeInTheDocument();
    expect(screen.getByText('Pour commencer')).toBeInTheDocument();
    expect(screen.getByText('Plats principaux')).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/categories',
      expect.objectContaining({ headers: expect.any(Object) })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/plats',
      expect.objectContaining({ headers: expect.any(Object) })
    );
  });

  it('filters via /api/plats/categorie/{id}, /api/plats/disponible, and /api/plats/prix', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/categories') {
        return jsonResponse(MOCK_CATEGORIES);
      }
      if (url === '/api/plats') {
        return jsonResponse(MOCK_PLATS);
      }
      if (url === '/api/plats/categorie/1') {
        return jsonResponse([MOCK_PLATS[0]]);
      }
      if (url === '/api/plats/disponible') {
        return jsonResponse([MOCK_PLATS[0]]);
      }
      if (url === '/api/plats/prix?min=10&max=20') {
        return jsonResponse([MOCK_PLATS[0]]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<MenuPage />);
    await screen.findByRole('heading', { level: 3, name: 'Salade César' });

    // Category filter
    await user.selectOptions(
      screen.getByLabelText('Filtrer par catégorie'),
      '1'
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plats/categorie/1',
        expect.any(Object)
      );
    });
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Magret de canard' })
    ).not.toBeInTheDocument();

    // Available-only filter
    await user.click(
      screen.getByRole('button', { name: 'Disponibles uniquement' })
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plats/disponible',
        expect.any(Object)
      );
    });

    // Price range filter
    await user.type(screen.getByLabelText('Prix min (DT)'), '10');
    await user.type(screen.getByLabelText('Prix max (DT)'), '20');
    await user.click(screen.getByRole('button', { name: 'Filtrer par prix' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plats/prix?min=10&max=20',
        expect.any(Object)
      );
    });
  });

  it('edits dish fields via PUT /api/plats/{id} and executes Pattern 2/5 category assign/unassign separately', async () => {
    const user = userEvent.setup();
    let currentPlats = [...MOCK_PLATS];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/categories' && method === 'GET') {
          return jsonResponse(MOCK_CATEGORIES);
        }
        if (url === '/api/plats' && method === 'GET') {
          return jsonResponse(currentPlats);
        }
        if (url === '/api/plats/10' && method === 'PUT') {
          const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
          const updated: Plat = {
            ...currentPlats[0],
            nom: String(body.nom),
            description: (body.description as string | null) ?? null,
            prix: Number(body.prix),
            disponible: Boolean(body.disponible),
          };
          currentPlats = [updated, currentPlats[1]];
          return jsonResponse(updated);
        }
        if (url === '/api/plats/10/categorie/2' && method === 'PUT') {
          const updated: Plat = {
            ...currentPlats[0],
            categorie: MOCK_CATEGORIES[1],
          };
          currentPlats = [updated, currentPlats[1]];
          return jsonResponse(updated);
        }
        if (url === '/api/plats/10/categorie' && method === 'DELETE') {
          const updated: Plat = {
            ...currentPlats[0],
            categorie: null,
          };
          currentPlats = [updated, currentPlats[1]];
          return jsonResponse(updated);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<MenuPage />);
    await screen.findByRole('heading', { level: 3, name: 'Salade César' });

    // Edit dish via modal and switch category 1 -> 2 (Pattern 2)
    await user.click(screen.getByRole('button', { name: 'Modifier Salade César' }));
    const dialog = screen.getByRole('dialog');
    const nameInput = within(dialog).getByLabelText('Nom du plat *');
    await user.clear(nameInput);
    await user.type(nameInput, 'Salade César Royale');
    await user.selectOptions(within(dialog).getByLabelText('Catégorie'), '2');
    await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plats/10',
        expect.objectContaining({ method: 'PUT' })
      );
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plats/10/categorie/2',
        expect.objectContaining({ method: 'PUT' })
      );
    });

    const putPlatCall = fetchMock.mock.calls.find(
      ([u, opts]) => u === '/api/plats/10' && opts?.method === 'PUT'
    );
    expect(putPlatCall).toBeDefined();
    const sentBody = JSON.parse(String(putPlatCall?.[1]?.body)) as Record<
      string,
      unknown
    >;
    expect(sentBody).toEqual({
      nom: 'Salade César Royale',
      description: 'Laitue romaine, parmesan et croûtons',
      prix: 12.5,
      disponible: true,
    });
    expect(sentBody).not.toHaveProperty('categorie');

    // Now unassign via inline Pattern 5 select -> ""
    await user.selectOptions(
      screen.getByLabelText('Catégorie pour Salade César Royale'),
      ''
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/plats/10/categorie',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('shows a cascade-delete warning ConfirmDialog before calling DELETE /api/categories/{id}', async () => {
    const user = userEvent.setup();
    let cats = [...MOCK_CATEGORIES];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/categories' && method === 'GET') {
          return jsonResponse(cats);
        }
        if (url === '/api/plats' && method === 'GET') {
          return jsonResponse(MOCK_PLATS);
        }
        if (url === '/api/categories/1' && method === 'DELETE') {
          cats = cats.filter((c) => c.id !== 1);
          return new Response(null, { status: 204 });
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<MenuPage />);
    await screen.findByRole('heading', { level: 3, name: 'Salade César' });

    await user.click(
      screen.getByRole('button', { name: 'Supprimer catégorie Entrées' })
    );

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(/suppression en cascade de tous ses plats associés/i)
    ).toBeInTheDocument();

    // Must not have called DELETE yet before confirmation
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/categories/1',
      expect.objectContaining({ method: 'DELETE' })
    );

    await user.click(
      within(dialog).getByRole('button', { name: 'Supprimer la catégorie' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/categories/1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });
});
