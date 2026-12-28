import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import AgendaEmptyState from '../../../../src/pages/reminders/components/AgendaEmptyState/AgendaEmptyState';

describe('AgendaEmptyState', () => {
  it('displays title and guidance text in the general state', () => {
    render(<AgendaEmptyState variant="general" />);

    expect(
      screen.getByText('No tienes tareas pendientes.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Usa la agenda para apuntar cuándo regar, abonar o podar.'
      )
    ).toBeInTheDocument();
  });

  it('triggers onCreate when clicking create button in the general state', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<AgendaEmptyState variant="general" onCreate={onCreate} />);

    await user.click(
      screen.getByRole('button', { name: 'Nuevo recordatorio' })
    );

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('shows no action in the general state without a handler', () => {
    render(<AgendaEmptyState variant="general" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('links to the locations when there are no beds', () => {
    render(
      <MemoryRouter>
        <AgendaEmptyState variant="noBeds" />
      </MemoryRouter>
    );

    expect(
      screen.getByText('Para crear recordatorios necesitas al menos un bancal.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ir a mis localizaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it('displays explanation in the filtered state', () => {
    render(<AgendaEmptyState variant="filtered" />);

    expect(
      screen.getByText('No hay recordatorios con estos filtros.')
    ).toBeInTheDocument();
  });

  it('triggers onClearFilters when clicking clear button in the filtered state', async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();
    render(
      <AgendaEmptyState variant="filtered" onClearFilters={onClearFilters} />
    );

    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));

    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('tells that the chosen bed has no reminders and invites to create one', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(<AgendaEmptyState variant="bed" onCreate={onCreate} />);

    expect(
      screen.getByText('No hay recordatorios en este bancal.')
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        'Usa la agenda para apuntar cuándo regar, abonar o podar.'
      )
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Nuevo recordatorio' })
    );

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('shows no action for the chosen bed without a handler', () => {
    render(<AgendaEmptyState variant="bed" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('tells that this garden group has no reminders and offers to see all gardens', async () => {
    const user = userEvent.setup();
    const onSeeAllGardens = vi.fn();
    render(
      <AgendaEmptyState
        variant="gardenFilter"
        onSeeAllGardens={onSeeAllGardens}
      />
    );

    expect(
      screen.getByText('Ningún recordatorio en los huertos elegidos.')
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Ver todos los huertos' })
    );

    expect(onSeeAllGardens).toHaveBeenCalledTimes(1);
  });
});
