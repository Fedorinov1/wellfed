import type {
  StatutCommande,
  StatutLivraison,
  StatutReservation,
  TypeCommande,
} from '../../types/api';

export type StatusBadgeKey =
  | StatutCommande
  | TypeCommande
  | StatutReservation
  | StatutLivraison
  | 'DISPONIBLE'
  | 'INDISPONIBLE'
  | 'STOCK_OK'
  | 'STOCK_BAS'
  | 'true'
  | 'false';

export interface StatusBadgeStyle {
  label: string;
  className: string;
}

export const STATUS_BADGE_MAP: Record<StatusBadgeKey, StatusBadgeStyle> = {
  EN_ATTENTE: {
    label: 'En attente',
    className: 'border-amber-200 bg-amber-100 text-amber-800',
  },
  EN_PREPARATION: {
    label: 'En préparation',
    className: 'border-blue-200 bg-blue-100 text-blue-800',
  },
  PRETE: {
    label: 'Prête',
    className: 'border-indigo-200 bg-indigo-100 text-indigo-800',
  },
  CONFIRMEE: {
    label: 'Confirmée',
    className: 'border-emerald-200 bg-emerald-100 text-emerald-800',
  },
  EN_COURS: {
    label: 'En cours',
    className: 'border-sky-200 bg-sky-100 text-sky-800',
  },
  LIVREE: {
    label: 'Livrée',
    className: 'border-emerald-200 bg-emerald-100 text-emerald-800',
  },
  ANNULEE: {
    label: 'Annulée',
    className: 'border-red-200 bg-red-100 text-red-800',
  },
  SUR_PLACE: {
    label: 'Sur place',
    className: 'border-stone-200 bg-stone-100 text-stone-800',
  },
  A_EMPORTER: {
    label: 'À emporter',
    className: 'border-orange-200 bg-orange-100 text-orange-800',
  },
  LIVRAISON: {
    label: 'Livraison',
    className: 'border-purple-200 bg-purple-100 text-purple-800',
  },
  DISPONIBLE: {
    label: 'Disponible',
    className: 'border-emerald-200 bg-emerald-100 text-emerald-800',
  },
  INDISPONIBLE: {
    label: 'Indisponible',
    className: 'border-stone-200 bg-stone-100 text-stone-700',
  },
  STOCK_OK: {
    label: 'Stock normal',
    className: 'border-emerald-200 bg-emerald-100 text-emerald-800',
  },
  STOCK_BAS: {
    label: 'Stock bas',
    className: 'border-red-200 bg-red-100 text-red-800',
  },
  true: {
    label: 'Disponible',
    className: 'border-emerald-200 bg-emerald-100 text-emerald-800',
  },
  false: {
    label: 'Indisponible',
    className: 'border-stone-200 bg-stone-100 text-stone-700',
  },
};

const FALLBACK_BADGE_STYLE: StatusBadgeStyle = {
  label: 'Inconnu',
  className: 'border-stone-200 bg-stone-100 text-stone-700',
};

export interface StatusBadgeProps {
  status: StatusBadgeKey | boolean;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const key = (typeof status === 'boolean' ? String(status) : status) as StatusBadgeKey;
  const entry: StatusBadgeStyle = STATUS_BADGE_MAP[key] ?? {
    ...FALLBACK_BADGE_STYLE,
    label: String(status),
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${entry.className}${
        className ? ` ${className}` : ''
      }`}
    >
      {label ?? entry.label}
    </span>
  );
}
