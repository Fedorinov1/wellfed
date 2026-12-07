import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ingredient, Plat } from '../types/api';
import { InventoryPage } from './InventoryPage';

const ING_NORMAL: Ingredient = {
  id: 1,
  nom: 'Farine T55',
  unite: 'kg',
  quantiteStock: 25,
  seuilAlerte: 10,
};

const ING_EQUAL_THRESHOLD: Ingredient = {
  id: 2,
  nom: 'Mozzarella di Bufala',
  unite: 'kg',
  quantiteStock: 5,
  seuilAlerte: 5,
};

const ING_BELOW_THRESHOLD: Ingredient = {
  id: 3,
  nom: 'Basilic frais',
  unite: 'botte',
  quantiteStock: 2,
  seuilAlerte: 6,
};

const PLAT_MARGHERITA: Plat = {
  id: 11,
  nom: 'Pizza Margherita',
  description: 'Tomate, mozzarella, basilic',
  prix: 14.5,
  disponible: true,
  categorie: null,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('InventoryPage (FE-INV-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders EmptyState CTA when /api/ingredients returns []', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/ingredients' || url === '/api/plats') {
        return jsonResponse([]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<InventoryPage />);

    expect(
      await screen.findByText('Aucun ingrédient enregistré')
    ).toBeInTheDocument();

    const ctaButtons = screen.getAllByRole('button', {
      name: 'Nouvel ingrédient',
    });
    expect(ctaButtons.length).toBeGreaterThanOrEqual(2);
  });

  it('highlights quantiteStock <= seuilAlerte (including exact equality) and toggles GET /api/ingredients/stock-bas', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/ingredients') {
        return jsonResponse([
          ING_NORMAL,
          ING_EQUAL_THRESHOLD,
          ING_BELOW_THRESHOLD,
        ]);
      }
      if (url === '/api/ingredients/stock-bas') {
        return jsonResponse([ING_EQUAL_THRESHOLD, ING_BELOW_THRESHOLD]);
      }
      if (url === '/api/plats') {
        return jsonResponse([]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<InventoryPage />);

    const farineCell = await screen.findByText('Farine T55');
    const mozzaCell = screen.getByText('Mozzarella di Bufala');
    const basilicCell = screen.getByText('Basilic frais');

    const farineRow = farineCell.closest('tr');
    const mozzaRow = mozzaCell.closest('tr');
    const basilicRow = basilicCell.closest('tr');

    expect(farineRow).toHaveAttribute('data-low-stock', 'false');
    expect(within(farineRow!).getByText('Stock normal')).toBeInTheDocument();

    // Inclusive <= check: equal threshold (5 <= 5) and below threshold (2 <= 6)
    expect(mozzaRow).toHaveAttribute('data-low-stock', 'true');
    expect(within(mozzaRow!).getByText('Stock bas')).toBeInTheDocument();
    expect(basilicRow).toHaveAttribute('data-low-stock', 'true');
    expect(within(basilicRow!).getByText('Stock bas')).toBeInTheDocument();

    const toggleButton = screen.getByRole('button', {
      name: 'Stock bas uniquement',
    });
    await user.click(toggleButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/ingredients/stock-bas',
        expect.any(Object)
      );
    });
    expect(toggleButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Farine T55')).not.toBeInTheDocument();
    expect(screen.getByText('Mozzarella di Bufala')).toBeInTheDocument();
    expect(screen.getByText('Basilic frais')).toBeInTheDocument();
  });

  it('searches by ingredient name via /api/ingredients/recherche?nom= with encodeURIComponent', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/ingredients') {
        return jsonResponse([ING_NORMAL, ING_EQUAL_THRESHOLD]);
      }
      if (url === '/api/plats') {
        return jsonResponse([]);
      }
      if (url.startsWith('/api/ingredients/recherche?nom=')) {
        return jsonResponse([
          {
            id: 9,
            nom: 'Crème fraîche',
            unite: 'L',
            quantiteStock: 4,
            seuilAlerte: 2,
          },
        ]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<InventoryPage />);
    await screen.findByText('Farine T55');

    const searchInput = screen.getByLabelText('Rechercher un ingrédient');
    await user.type(searchInput, 'Crème fraîche');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/ingredients/recherche?nom=Cr%C3%A8me%20fra%C3%AEche',
        expect.any(Object)
      );
    });
    expect(await screen.findByText('Crème fraîche')).toBeInTheDocument();
  });

  it('loads dish recipe via GET /api/ingredients/plat/{platId} and executes Pattern 3 PUT and Pattern 6 DELETE', async () => {
    const user = userEvent.setup();
    let linkedIngredients: Ingredient[] = [ING_EQUAL_THRESHOLD];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/ingredients' && method === 'GET') {
          return jsonResponse([ING_NORMAL, ING_EQUAL_THRESHOLD]);
        }
        if (url === '/api/plats' && method === 'GET') {
          return jsonResponse([PLAT_MARGHERITA]);
        }
        if (url === '/api/ingredients/plat/11' && method === 'GET') {
          return jsonResponse(linkedIngredients);
        }
        if (url === '/api/ingredients/1/plat/11' && method === 'PUT') {
          linkedIngredients = [ING_EQUAL_THRESHOLD, ING_NORMAL];
          return jsonResponse(ING_NORMAL);
        }
        if (url === '/api/ingredients/2/plat/11' && method === 'DELETE') {
          linkedIngredients = [ING_NORMAL];
          return jsonResponse(ING_EQUAL_THRESHOLD);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<InventoryPage />);
    await screen.findByText('Farine T55');

    await user.selectOptions(screen.getByLabelText('Plat à composer'), '11');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/ingredients/plat/11',
        expect.any(Object)
      );
    });

    const recipePanel = screen
      .getByRole('heading', { name: 'Composition des recettes' })
      .closest('aside');
    expect(
      await within(recipePanel!).findByText('Mozzarella di Bufala')
    ).toBeInTheDocument();

    // Pattern 3: attach Farine T55 (id=1) to Pizza Margherita (id=11)
    await user.selectOptions(
      within(recipePanel!).getByLabelText('Ingrédient à associer'),
      '1'
    );
    await user.click(
      within(recipePanel!).getByRole('button', { name: 'Ajouter au plat' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/ingredients/1/plat/11',
        expect.objectContaining({ method: 'PUT' })
      );
    });
    expect(
      await within(recipePanel!).findByText('Farine T55')
    ).toBeInTheDocument();

    // Pattern 6: detach Mozzarella di Bufala (id=2) from Pizza Margherita (id=11)
    await user.click(
      within(recipePanel!).getByRole('button', {
        name: 'Retirer Mozzarella di Bufala du plat',
      })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/ingredients/2/plat/11',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
    await waitFor(() => {
      expect(
        within(recipePanel!).queryByText('Mozzarella di Bufala')
      ).not.toBeInTheDocument();
    });
  });
});
