import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, toSpringLocalDateTime } from './client';
import type { ApiErrorPayload, Categorie } from '../types/api';

describe('apiRequest', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it('returns parsed JSON for HTTP 200 and forwards Content-Type: application/json', async () => {
    const categories: Categorie[] = [
      { id: 1, nom: 'Entrées', description: 'Pour commencer' },
    ];
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(categories), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await apiRequest<Categorie[]>('/api/categories');

    expect(result).toEqual(categories);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/categories', {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  });

  it('returns parsed JSON for HTTP 201 and preserves Content-Type alongside custom headers', async () => {
    const created: Categorie = { id: 5, nom: 'Desserts', description: null };
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await apiRequest<Categorie>('/api/categories', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: JSON.stringify({ nom: 'Desserts', description: null }),
    });

    expect(result).toEqual(created);
    expect(fetchMock).toHaveBeenCalledWith('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ nom: 'Desserts', description: null }),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
  });

  it('returns undefined without throwing on HTTP 204 No Content', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    const result = await apiRequest<void>('/api/categories/1', {
      method: 'DELETE',
    });

    expect(result).toBeUndefined();
  });

  it('parses Spring Boot 400 validation ErrorResponse into ApiError', async () => {
    const payload: ApiErrorPayload = {
      timestamp: '2026-11-28T16:00:00',
      status: 400,
      error: 'Bad Request',
      message: 'nom: Le nom du plat est obligatoire, prix: Le prix doit être supérieur à zéro',
      path: '/api/plats',
    };
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(payload), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    let caught: unknown;
    try {
      await apiRequest('/api/plats', { method: 'POST', body: '{}' });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiError);
    const apiErr = caught as ApiError;
    expect(apiErr.status).toBe(400);
    expect(apiErr.message).toBe(payload.message);
    expect(apiErr.payload).toEqual(payload);
  });

  it('parses Spring Boot 404 EntityNotFoundException ErrorResponse into ApiError', async () => {
    const payload: ApiErrorPayload = {
      timestamp: '2026-11-28T16:01:00',
      status: 404,
      error: 'Not Found',
      message: 'Plat introuvable avec ID : 999',
      path: '/api/plats/999',
    };
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(payload), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(apiRequest('/api/plats/999')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      message: 'Plat introuvable avec ID : 999',
      payload,
    });
  });

  it('parses Spring Boot 500 Internal Server Error ErrorResponse into ApiError', async () => {
    const payload: ApiErrorPayload = {
      timestamp: '2026-11-28T16:02:00',
      status: 500,
      error: 'Internal Server Error',
      message: 'Une erreur interne est survenue.',
      path: '/api/commandes',
    };
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(payload), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(apiRequest('/api/commandes')).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      message: 'Une erreur interne est survenue.',
      payload,
    });
  });

  it('falls back to "Erreur HTTP {status}" when an error response body is non-JSON', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('502 Bad Gateway', {
        status: 502,
        headers: { 'Content-Type': 'text/plain' },
      })
    );

    let caught: unknown;
    try {
      await apiRequest('/api/categories');
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiError);
    const apiErr = caught as ApiError;
    expect(apiErr.status).toBe(502);
    expect(apiErr.message).toBe('Erreur HTTP 502');
    expect(apiErr.payload).toBeUndefined();
  });
});

describe('toSpringLocalDateTime', () => {
  it('appends :00 seconds to HTML datetime-local values (YYYY-MM-DDTHH:mm)', () => {
    const formatted = toSpringLocalDateTime('2026-12-01T18:30');
    expect(formatted).toBe('2026-12-01T18:30:00');
    expect(formatted.endsWith('Z')).toBe(false);
  });

  it('strips trailing Z and milliseconds from ISO UTC timestamps', () => {
    const formatted = toSpringLocalDateTime('2026-12-01T18:30:00.000Z');
    expect(formatted).toBe('2026-12-01T18:30:00');
    expect(formatted.endsWith('Z')).toBe(false);
  });

  it('normalizes short datetime values with trailing Z without outputting Z', () => {
    const formatted = toSpringLocalDateTime('2026-12-01T18:30Z');
    expect(formatted).toBe('2026-12-01T18:30:00');
    expect(formatted.endsWith('Z')).toBe(false);
  });

  it('preserves empty strings', () => {
    expect(toSpringLocalDateTime('')).toBe('');
  });
});
