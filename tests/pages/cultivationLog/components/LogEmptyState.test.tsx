import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogEmptyState from '../../../../src/pages/cultivationLog/components/LogEmptyState/LogEmptyState';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

describe('LogEmptyState', () => {
  it('invites to record the first entry', async () => {
    const onRecord = vi.fn();
    renderWithProviders(
      <LogEmptyState variant="general" onRecord={onRecord} />
    );

    expect(
      screen.getByText('Aún no has anotado ninguna labor.')
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Anotar la primera labor' })
    );

    expect(onRecord).toHaveBeenCalledTimes(1);
  });

  it('sends to the locations without beds', () => {
    renderWithProviders(<LogEmptyState variant="noBeds" />);

    expect(
      screen.getByText('Para anotar labores necesitas un bancal.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ir a mis ubicaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it('offers to clear the filters that find nothing', async () => {
    const onClearFilters = vi.fn();
    renderWithProviders(
      <LogEmptyState variant="filtered" onClearFilters={onClearFilters} />
    );

    expect(
      screen.getByText('Ninguna labor cumple estos filtros.')
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Quitar filtros' })
    );

    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('tells that the chosen bed has no entries and invites to record one', async () => {
    const onRecord = vi.fn();
    renderWithProviders(<LogEmptyState variant="bed" onRecord={onRecord} />);

    expect(
      screen.getByText('Ninguna labor en este bancal.')
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Anotar labor' }));

    expect(onRecord).toHaveBeenCalledTimes(1);
  });

  it('shows no action for the chosen bed without a handler', () => {
    renderWithProviders(<LogEmptyState variant="bed" />);

    expect(
      screen.getByText('Ninguna labor en este bancal.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('tells that this garden group has no entries and offers to see all gardens', async () => {
    const onSeeAllGardens = vi.fn();
    renderWithProviders(
      <LogEmptyState variant="gardenFilter" onSeeAllGardens={onSeeAllGardens} />
    );

    expect(
      screen.getByText('Ninguna labor en los huertos elegidos.')
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Ver todos los huertos' })
    );

    expect(onSeeAllGardens).toHaveBeenCalledTimes(1);
  });
});
