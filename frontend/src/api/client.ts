import type { ApiErrorPayload } from '../types/api';

export class ApiError extends Error {
  status: number;
  payload?: ApiErrorPayload;

  constructor(status: number, message: string, payload?: ApiErrorPayload) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let payload: ApiErrorPayload | undefined;
    try {
      const data: unknown = await response.json();
      if (data !== null && typeof data === 'object') {
        payload = data as ApiErrorPayload;
      }
    } catch {
      // Non-JSON proxy or network error body
    }

    const message =
      typeof payload?.message === 'string' && payload.message.trim().length > 0
        ? payload.message
        : `Erreur HTTP ${response.status}`;

    throw new ApiError(response.status, message, payload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function toSpringLocalDateTime(value: string): string {
  if (!value) {
    return '';
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  const withoutZone = trimmed.replace(/(Z|[+-]\d{2}:\d{2})$/, '');
  if (withoutZone.length === 16) {
    return `${withoutZone}:00`;
  }
  return withoutZone.slice(0, 19);
}
