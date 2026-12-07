import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Livraison, Livreur } from '../types/api';
import { DeliveriesPage } from './DeliveriesPage';

const COURIER_KARIM: Livreur = {
  id: 1,
  nom: 'Karim Benali',
  telephone: '0610203040',
  disponible: true,
};

const COURIER_SOPHIE: Livreur = {
  id: 2,
  nom: 'Sophie Laurent',
  telephone: '0650607080',
  disponible: false,
};

const DELIVERY_PENDING_NO_COURIER: Livraison = {
  id: 100,
  adresse: '25 Avenue Victor Hugo, Lyon',
  dateCreation: '2026-11-28T14:00:00',
  statut: 'EN_ATTENTE',
  livreur: null,
};

const DELIVERY_IN_PROGRESS: Livraison = {
  id: 101,
  adresse: '8 Rue Garibaldi, Lyon',
  dateCreation: '2026-11-28T14:15:00',
  statut: 'EN_COURS',
  livreur: COURIER_SOPHIE,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('DeliveriesPage (FE-DEL-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders EmptyState onboarding CTAs when /api/livreurs and /api/livraisons return []', async () => {
    const fetchMock = vi.fn(async () => jsonResponse([]));
    vi.stubGlobal('fetch', fetchMock);

    render(<DeliveriesPage />);

    expect(
      await screen.findByText('Aucun livreur enregistré')
    ).toBeInTheDocument();
    expect(screen.getByText('Aucune livraison en file')).toBeInTheDocument();

    expect(
      screen.getAllByRole('button', { name: 'Nouveau livreur' }).length
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getAllByRole('button', { name: 'Nouvelle livraison' }).length
    ).toBeGreaterThanOrEqual(2);
  });

  it('disables EN_COURS ("Démarrer") action with explanatory message when livreur === null', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/livreurs') {
        return jsonResponse([COURIER_KARIM]);
      }
      if (url === '/api/livreurs/disponibles') {
        return jsonResponse([COURIER_KARIM]);
      }
      if (url === '/api/livraisons') {
        return jsonResponse([DELIVERY_PENDING_NO_COURIER]);
      }
      return jsonResponse([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<DeliveriesPage />);
    await screen.findByText('Livraison #100');

    expect(
      screen.getByRole('button', { name: 'Démarrer livraison #100' })
    ).toBeDisabled();
    expect(
      screen.getByText(/Affectez un livreur avant de démarrer \(EN_COURS\)/i)
    ).toBeInTheDocument();
  });

  it('assigns available courier via Pattern 2 PUT and unassigns via Pattern 5 DELETE while refreshing deliveries and couriers', async () => {
    const user = userEvent.setup();
    let currentCouriers: Livreur[] = [COURIER_KARIM];
    let currentDeliveries: Livraison[] = [DELIVERY_PENDING_NO_COURIER];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/livreurs' && method === 'GET') {
          return jsonResponse(currentCouriers);
        }
        if (url === '/api/livreurs/disponibles' && method === 'GET') {
          return jsonResponse(currentCouriers.filter((c) => c.disponible));
        }
        if (url === '/api/livraisons' && method === 'GET') {
          return jsonResponse(currentDeliveries);
        }
        if (url === '/api/livraisons/100/livreur/1' && method === 'PUT') {
          const busyKarim: Livreur = { ...COURIER_KARIM, disponible: false };
          currentCouriers = [busyKarim];
          currentDeliveries = [
            { ...DELIVERY_PENDING_NO_COURIER, livreur: busyKarim },
          ];
          return jsonResponse(currentDeliveries[0]);
        }
        if (url === '/api/livraisons/100/livreur' && method === 'DELETE') {
          const freeKarim: Livreur = { ...COURIER_KARIM, disponible: true };
          currentCouriers = [freeKarim];
          currentDeliveries = [
            { ...DELIVERY_PENDING_NO_COURIER, livreur: null },
          ];
          return jsonResponse(currentDeliveries[0]);
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<DeliveriesPage />);
    await screen.findByText('Livraison #100');

    await user.selectOptions(
      screen.getByLabelText('Livreur disponible pour livraison #100'),
      '1'
    );
    await user.click(
      screen.getByRole('button', {
        name: 'Affecter livreur à livraison #100',
      })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/livraisons/100/livreur/1',
        expect.objectContaining({ method: 'PUT' })
      );
    });
    expect(
      await screen.findByText(/Livreur : Karim Benali/)
    ).toBeInTheDocument();
    expect(screen.getByText('0 disponible(s) pour affectation')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: 'Désaffecter livreur de livraison #100',
      })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/livraisons/100/livreur',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
    expect(
      await screen.findByText(/Aucun livreur assigné/)
    ).toBeInTheDocument();
    expect(screen.getByText('1 disponible(s) pour affectation')).toBeInTheDocument();
  });

  it('transitions status to LIVREE freeing courier and surfaces backend 400 errors in AlertBanner', async () => {
    const user = userEvent.setup();
    let currentCouriers: Livreur[] = [COURIER_SOPHIE];
    let currentDeliveries: Livraison[] = [DELIVERY_IN_PROGRESS];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';

        if (url === '/api/livreurs' && method === 'GET') {
          return jsonResponse(currentCouriers);
        }
        if (url === '/api/livreurs/disponibles' && method === 'GET') {
          return jsonResponse(currentCouriers.filter((c) => c.disponible));
        }
        if (url === '/api/livraisons' && method === 'GET') {
          return jsonResponse(currentDeliveries);
        }
        if (
          url === '/api/livraisons/101/statut?statut=LIVREE' &&
          method === 'PUT'
        ) {
          const freedSophie: Livreur = { ...COURIER_SOPHIE, disponible: true };
          currentCouriers = [freedSophie];
          currentDeliveries = [
            { ...DELIVERY_IN_PROGRESS, statut: 'LIVREE', livreur: freedSophie },
          ];
          return jsonResponse(currentDeliveries[0]);
        }
        if (url === '/api/livreurs/2' && method === 'DELETE') {
          return jsonResponse(
            {
              timestamp: '2026-11-28T16:55:00',
              status: 400,
              error: 'Bad Request',
              message:
                'Impossible de supprimer un livreur qui a des livraisons',
              path: '/api/livreurs/2',
            },
            400
          );
        }
        return jsonResponse([]);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<DeliveriesPage />);
    await screen.findByText('Livraison #101');
    expect(screen.getByText('0 disponible(s) pour affectation')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Marquer livrée livraison #101' })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/livraisons/101/statut?statut=LIVREE',
        expect.objectContaining({ method: 'PUT' })
      );
    });
    expect(
      await screen.findByText('1 disponible(s) pour affectation')
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Supprimer livreur Sophie Laurent' })
    );
    const confirmDialog = screen.getByRole('dialog');
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Supprimer' })
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Impossible de supprimer un livreur qui a des livraisons'
    );
  });
});
