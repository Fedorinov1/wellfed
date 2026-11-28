import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--wf-border)] bg-[var(--wf-surface)] px-6 py-12 text-center${
        className ? ` ${className}` : ''
      }`}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--wf-surface-muted)] text-[var(--wf-accent)]">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-[var(--wf-ink)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--wf-ink-muted)]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-[var(--wf-accent)] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--wf-accent-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--wf-accent)] focus:ring-offset-2"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
