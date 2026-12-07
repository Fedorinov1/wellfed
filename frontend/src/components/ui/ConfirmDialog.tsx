import { Modal } from './Modal';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Annuler',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="text-sm leading-relaxed text-[var(--wf-ink-muted)]">
        {message}
      </p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          className="rounded-lg border border-[var(--wf-border)] bg-[var(--wf-surface)] px-4 py-2 text-sm font-medium text-[var(--wf-ink)] transition-colors hover:bg-[var(--wf-surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={loading}
          aria-busy={loading}
          onClick={onConfirm}
          className={`rounded-lg px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            destructive
              ? 'bg-[var(--wf-danger)] hover:bg-red-800'
              : 'bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
