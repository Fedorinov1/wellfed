import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlertBanner } from './AlertBanner';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('renders crisp French labels for backend enum values', () => {
    render(
      <div>
        <StatusBadge status="EN_ATTENTE" />
        <StatusBadge status="EN_PREPARATION" />
        <StatusBadge status="PRETE" />
        <StatusBadge status="CONFIRMEE" />
        <StatusBadge status="EN_COURS" />
        <StatusBadge status="LIVREE" />
        <StatusBadge status="ANNULEE" />
        <StatusBadge status="SUR_PLACE" />
        <StatusBadge status="A_EMPORTER" />
        <StatusBadge status="LIVRAISON" />
      </div>
    );

    expect(screen.getByText('En attente')).toBeInTheDocument();
    expect(screen.getByText('En préparation')).toBeInTheDocument();
    expect(screen.getByText('Prête')).toBeInTheDocument();
    expect(screen.getByText('Confirmée')).toBeInTheDocument();
    expect(screen.getByText('En cours')).toBeInTheDocument();
    expect(screen.getByText('Livrée')).toBeInTheDocument();
    expect(screen.getByText('Annulée')).toBeInTheDocument();
    expect(screen.getByText('Sur place')).toBeInTheDocument();
    expect(screen.getByText('À emporter')).toBeInTheDocument();
    expect(screen.getByText('Livraison')).toBeInTheDocument();
  });

  it('supports boolean availability and stock status keys', () => {
    render(
      <div>
        <StatusBadge status={true} />
        <StatusBadge status={false} />
        <StatusBadge status="STOCK_BAS" />
        <StatusBadge status="STOCK_OK" />
      </div>
    );

    expect(screen.getByText('Disponible')).toBeInTheDocument();
    expect(screen.getByText('Indisponible')).toBeInTheDocument();
    expect(screen.getByText('Stock bas')).toBeInTheDocument();
    expect(screen.getByText('Stock normal')).toBeInTheDocument();
  });
});

describe('AlertBanner', () => {
  it('renders message safely as plain text inside role="alert" and fires onDismiss', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const xssMessage = '<img src=x onerror=alert(1)> Impossible de supprimer';

    render(
      <AlertBanner variant="error" message={xssMessage} onDismiss={onDismiss} />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(xssMessage);
    expect(alert.querySelector('img')).toBeNull();
    expect(alert.querySelector('script')).toBeNull();

    await user.click(screen.getByRole('button', { name: "Fermer l'alerte" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('returns null when message is null or empty', () => {
    const { container, rerender } = render(<AlertBanner message={null} />);
    expect(container.firstChild).toBeNull();

    rerender(<AlertBanner message="   " />);
    expect(container.firstChild).toBeNull();
  });
});

describe('EmptyState', () => {
  it('displays title, description, and fires onAction when CTA button is clicked', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <EmptyState
        title="Aucune table configurée"
        description="Ajoutez votre première table pour accepter des réservations."
        actionLabel="Créer une table"
        onAction={onAction}
      />
    );

    expect(screen.getByText('Aucune table configurée')).toBeInTheDocument();
    expect(
      screen.getByText('Ajoutez votre première table pour accepter des réservations.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Créer une table' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});

describe('Modal and ConfirmDialog', () => {
  it('renders ConfirmDialog inside an accessible dialog and triggers onConfirm and onCancel', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        title="Supprimer la catégorie ?"
        message="Cette action supprimera également les plats associés."
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        destructive={true}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Supprimer la catégorie ?')).toBeInTheDocument();
    expect(
      screen.getByText('Cette action supprimera également les plats associés.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('closes Modal on Escape key and backdrop click', () => {
    const onClose = vi.fn();

    render(
      <Modal open={true} title="Détails" onClose={onClose}>
        <p>Contenu du modal</p>
      </Modal>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    const backdrop = screen.getByTestId('modal-backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
