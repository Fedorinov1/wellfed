import type {
  Reservation,
  StatutReservation,
  TableRestaurant,
} from '../types/api';
import { apiRequest, toSpringLocalDateTime } from './client';

export interface TableRestaurantInput {
  numero: number;
  capacite: number;
  emplacement?: string | null;
  disponible?: boolean;
}

export interface ReservationInput {
  dateHeure: string;
  nbPersonnes: number;
  nomClient: string;
  telephone?: string | null;
}

export function getTables(): Promise<TableRestaurant[]> {
  return apiRequest<TableRestaurant[]>('/api/tables');
}

export function getTablesDisponibles(): Promise<TableRestaurant[]> {
  return apiRequest<TableRestaurant[]>('/api/tables/disponibles');
}

export function getTablesByCapacite(min: number): Promise<TableRestaurant[]> {
  return apiRequest<TableRestaurant[]>(
    `/api/tables/disponibles/capacite?min=${encodeURIComponent(String(min))}`
  );
}

export function createTable(
  input: TableRestaurantInput
): Promise<TableRestaurant> {
  return apiRequest<TableRestaurant>('/api/tables', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateTable(
  id: number,
  input: TableRestaurantInput
): Promise<TableRestaurant> {
  return apiRequest<TableRestaurant>(`/api/tables/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteTable(id: number): Promise<void> {
  return apiRequest<void>(`/api/tables/${id}`, {
    method: 'DELETE',
  });
}

export function getReservations(): Promise<Reservation[]> {
  return apiRequest<Reservation[]>('/api/reservations');
}

export function createReservation(
  reservation: ReservationInput,
  tableId: number
): Promise<Reservation> {
  const payload: ReservationInput = {
    ...reservation,
    dateHeure: toSpringLocalDateTime(reservation.dateHeure),
  };

  return apiRequest<Reservation>(
    `/api/reservations?tableId=${encodeURIComponent(String(tableId))}`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function updateReservation(
  id: number,
  reservation: ReservationInput
): Promise<Reservation> {
  const payload: ReservationInput = {
    ...reservation,
    dateHeure: toSpringLocalDateTime(reservation.dateHeure),
  };

  return apiRequest<Reservation>(`/api/reservations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteReservation(id: number): Promise<void> {
  return apiRequest<void>(`/api/reservations/${id}`, {
    method: 'DELETE',
  });
}

export function getReservationsByStatut(
  statut: StatutReservation
): Promise<Reservation[]> {
  return apiRequest<Reservation[]>(`/api/reservations/statut/${statut}`);
}

export function getReservationsByTable(tableId: number): Promise<Reservation[]> {
  return apiRequest<Reservation[]>(`/api/reservations/table/${tableId}`);
}

export function getReservationsByPeriode(
  debut: string,
  fin: string
): Promise<Reservation[]> {
  const debutNorm = toSpringLocalDateTime(debut);
  const finNorm = toSpringLocalDateTime(fin);

  if (!debutNorm || !finNorm) {
    return Promise.reject(
      new Error('Les dates de début et de fin sont obligatoires.')
    );
  }
  if (debutNorm > finNorm) {
    return Promise.reject(
      new Error('La date de début doit être antérieure ou égale à la date de fin.')
    );
  }

  const params = new URLSearchParams({
    debut: debutNorm,
    fin: finNorm,
  });

  return apiRequest<Reservation[]>(
    `/api/reservations/periode?${params.toString()}`
  );
}

export function updateReservationStatut(
  id: number,
  statut: StatutReservation
): Promise<Reservation> {
  return apiRequest<Reservation>(
    `/api/reservations/${id}/statut?statut=${encodeURIComponent(statut)}`,
    {
      method: 'PUT',
    }
  );
}

export function assignReservationTable(
  reservationId: number,
  tableId: number
): Promise<Reservation> {
  return apiRequest<Reservation>(
    `/api/reservations/${reservationId}/table/${tableId}`,
    {
      method: 'PUT',
    }
  );
}

export function unassignReservationTable(
  reservationId: number
): Promise<Reservation> {
  return apiRequest<Reservation>(`/api/reservations/${reservationId}/table`, {
    method: 'DELETE',
  });
}
