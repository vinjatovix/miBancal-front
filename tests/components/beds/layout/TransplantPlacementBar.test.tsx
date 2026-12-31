import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import TransplantPlacementBar, {
  type TransplantPlacementBarProps
} from '../../../../src/components/beds/layout/TransplantPlacementBar';
import { SEEDBED_TYPE } from '../../../../src/types/Bed/Bed';
import { BRUSH_PATTERNS } from '../../../../src/types/PlantInstance/brushSelectionTypes';

function cropsOf(plantId: string, name: string, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${plantId}-${index}`,
    plantId,
    name
  }));
}

function renderBar(overrides: Partial<TransplantPlacementBarProps> = {}) {
  const props: TransplantPlacementBarProps = {
    bedName: 'Bancal grande',
    bedType: 'raised_bed',
    pattern: BRUSH_PATTERNS.singleRow,
    placedCount: 1,
    pending: [],
    conflicts: [],
    onChangeDestination: vi.fn(),
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides
  };
  render(<TransplantPlacementBar {...props} />);
  return props;
}

function confirmButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Confirmar trasplante' });
}

describe('TransplantPlacementBar', () => {
  it('announces the crops left to place', () => {
    renderBar({ pending: [{ id: 'c1', plantId: 'lettuce', name: 'Lechuga' }] });

    expect(screen.getByText('Queda 1 por colocar')).toBeInTheDocument();
    expect(screen.getByText('Lechuga')).toBeInTheDocument();
  });

  it('announces several crops left to place', () => {
    renderBar({
      pending: [
        { id: 'c1', plantId: 'lettuce', name: 'Lechuga' },
        { id: 'c2', plantId: 'onion', name: 'Cebolla' }
      ]
    });

    expect(screen.getByText('Quedan 2 por colocar')).toBeInTheDocument();
  });

  it('groups the crops of one plant with their number', () => {
    renderBar({ pending: cropsOf('lettuce', 'Lechuga', 40) });

    const list = screen.getByRole('list', { name: 'Cultivos por colocar' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual(['Lechuga × 40']);
    expect(screen.queryByText(/^Siguiente/)).not.toBeInTheDocument();
  });

  it('keeps two plants with the same name apart', () => {
    renderBar({
      pending: [
        ...cropsOf('butterhead', 'Lechuga', 2),
        ...cropsOf('iceberg', 'Lechuga', 3)
      ]
    });

    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent)
    ).toEqual(['Lechuga × 2', 'Lechuga × 3']);
  });

  it('tells which plant comes next with several plants left', () => {
    renderBar({
      pending: [
        ...cropsOf('tomato', 'Tomate', 6),
        ...cropsOf('lettuce', 'Lechuga', 12)
      ]
    });

    expect(screen.getByText('Siguiente: Tomate')).toBeInTheDocument();
  });

  it.each([
    [
      BRUSH_PATTERNS.individual,
      'Toca un punto de Bancal grande para colocar un cultivo'
    ],
    [
      BRUSH_PATTERNS.singleRow,
      'Traza una línea en Bancal grande para colocar una hilera'
    ],
    [
      BRUSH_PATTERNS.doubleRow,
      'Traza una línea en Bancal grande para colocar una doble hilera'
    ],
    [
      BRUSH_PATTERNS.staggeredTriangle,
      'Traza una línea en Bancal grande para colocar a tresbolillo'
    ]
  ])('describes the gesture of %s', (pattern, hint) => {
    renderBar({ pattern });

    expect(screen.getByText(hint)).toBeInTheDocument();
  });

  it('describes a tap in a seedbed whatever the pattern', () => {
    renderBar({
      bedType: SEEDBED_TYPE,
      pattern: BRUSH_PATTERNS.doubleRow
    });

    expect(
      screen.getByText(
        'Toca un punto de Bancal grande para colocar los cultivos juntos'
      )
    ).toBeInTheDocument();
  });

  it('describes a tap in a seedbed for a single crop', () => {
    renderBar({
      bedType: SEEDBED_TYPE,
      pending: cropsOf('lettuce', 'Lechuga', 1)
    });

    expect(
      screen.getByText('Toca un punto de Bancal grande para colocar el cultivo')
    ).toBeInTheDocument();
  });

  it('announces that every crop is placed', () => {
    renderBar();

    expect(screen.getByText('Todos colocados')).toBeInTheDocument();
  });

  it('lists one conflict per crop', () => {
    renderBar({
      conflicts: [
        { id: 'c1', name: 'Lechuga', kind: 'collision' },
        { id: 'c2', name: 'Cebolla', kind: 'outOfBounds' }
      ]
    });

    expect(
      screen.getByText('Lechuga choca con otro cultivo')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cebolla queda fuera del bancal')
    ).toBeInTheDocument();
  });

  it.each([
    [
      'no crop placed',
      {
        placedCount: 0,
        pending: [{ id: 'c1', plantId: 'lettuce', name: 'Lechuga' }]
      },
      'Coloca al menos un cultivo antes de confirmar'
    ],
    [
      'a conflict',
      {
        conflicts: [{ id: 'c1', name: 'Lechuga', kind: 'collision' as const }]
      },
      'Corrige los cultivos con conflicto antes de confirmar'
    ]
  ])('blocks the confirmation with %s', async (_label, overrides, reason) => {
    const user = userEvent.setup();
    const props = renderBar(overrides);

    await user.click(confirmButton());

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(confirmButton()).toHaveAccessibleDescription(reason);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('allows the confirmation with crops placed and crops left', async () => {
    const user = userEvent.setup();
    const props = renderBar({
      placedCount: 14,
      pending: cropsOf('lettuce', 'Lechuga', 6)
    });

    await user.click(confirmButton());

    expect(confirmButton()).not.toHaveAttribute('aria-disabled');
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls each handler', async () => {
    const user = userEvent.setup();
    const props = renderBar();

    await user.click(screen.getByRole('button', { name: 'Cambiar destino' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(confirmButton());

    expect(props.onChangeDestination).toHaveBeenCalledTimes(1);
    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('disables every action while submitting', () => {
    renderBar({ isSubmitting: true });

    expect(
      screen.getByRole('button', { name: 'Cambiar destino' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(confirmButton()).toBeDisabled();
  });

  it('shows the failure of the last attempt', () => {
    renderBar({ failureMessage: 'Un cultivo choca con otro cultivo.' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Un cultivo choca con otro cultivo.'
    );
  });

  it('takes the focus on mount', () => {
    renderBar();

    expect(
      screen.getByRole('toolbar', {
        name: 'Colocar el trasplante en Bancal grande'
      })
    ).toHaveFocus();
  });
});
