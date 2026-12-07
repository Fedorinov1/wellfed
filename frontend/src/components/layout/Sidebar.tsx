import { useState } from 'react';
import { NavLink } from 'react-router';
import {
  Armchair,
  Bike,
  LayoutDashboard,
  Menu,
  Package,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/menu', label: 'Menu & Catégories', icon: UtensilsCrossed },
  { to: '/orders', label: 'Commandes', icon: ShoppingBag },
  { to: '/tables', label: 'Tables & Réservations', icon: Armchair },
  { to: '/deliveries', label: 'Livraisons', icon: Bike },
  { to: '/inventory', label: 'Inventaire', icon: Package },
];

export function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="flex items-center justify-between border-b border-[var(--wf-border)] bg-[var(--wf-surface)] px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--wf-accent)] text-white">
            <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight text-[var(--wf-ink)]">
              Well Fed
            </p>
            <p className="text-xs text-[var(--wf-ink-muted)]">
              Gestion Restaurant
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={mobileOpen}
          aria-controls="primary-navigation"
          className="inline-flex items-center justify-center rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] p-2 text-[var(--wf-ink)] hover:bg-[var(--wf-surface-muted)]"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
        />
      )}

      <aside
        id="primary-navigation"
        aria-label="Navigation principale"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-[var(--wf-border)] bg-[var(--wf-surface)] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--wf-border)] px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--wf-accent)] text-white shadow-sm">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight text-[var(--wf-ink)]">
                Well Fed
              </span>
              <span className="block text-xs text-[var(--wf-ink-muted)]">
                Gestion Restaurant
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer le menu"
            className="rounded-lg p-1.5 text-[var(--wf-ink-muted)] hover:bg-[var(--wf-surface-muted)] lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-accent-hover)]'
                    : 'text-[var(--wf-ink-muted)] hover:bg-[var(--wf-surface-muted)] hover:text-[var(--wf-ink)]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[var(--wf-border)] px-5 py-3 text-xs text-[var(--wf-ink-muted)]">
          API Spring Boot · /api
        </div>
      </aside>
    </>
  );
}
