import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import type { CropSeedlingControl } from '../../src/components/beds/layout/CropDetailsCard/BoughtSeedlingFields';
import CropDetailsCard, {
  type CropDetailsCardProps
} from '../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import { CROP_DETAILS_STATUSES } from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import UnappliedDetailsDialog from '../../src/pages/locations/LocationLayoutPage/components/UnappliedDetailsDialog';
import { buildSeedLot, SEED_LOT_ID } from '../fixtures/seedLots/buildSeedLot';
import { expectNoAxeViolations } from '../test-utils/axe';
import {
  buildCropDetailsCardProps,
  buildFieldControl,
  buildFlagControl,
  buildSeedlingControl,
  buildSeedLotControl
} from '../test-utils/cropDetailsCardProps';

const THEMES = ['light', 'dark'] as const;
const DAY_LABEL = 'Día de siembra';
const LOT_LABEL = 'Lote de semillas';
const HOLE_BLOCK = 'Una semilla de un golpe no puede ser un plantón de vivero';
const LOT_BLOCK = 'Un plantón de vivero no lleva lote de semillas';

function renderCard(overrides: Partial<CropDetailsCardProps> = {}): void {
  render(
    <MemoryRouter>
      <main>
        <h1>Plano</h1>
        <CropDetailsCard
          {...buildCropDetailsCardProps({ onClose: vi.fn() })}
          {...overrides}
        />
      </main>
    </MemoryRouter>
  );
}

describe.each(THEMES)('crop details accessibility (%s theme)', (theme) => {
  it('has no violations while the details load', async () => {
    renderCard({ status: CROP_DETAILS_STATUSES.loading });

    expect(screen.getByLabelText(DAY_LABEL)).toBeDisabled();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations when the details cannot be loaded', async () => {
    renderCard({
      status: CROP_DETAILS_STATUSES.error,
      error: new Error('Network failure')
    });

    expect(
      screen.getByText('No se han podido cargar los datos del cultivo.')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with the field locked by a save', async () => {
    renderCard({ isSaving: true });

    expect(screen.getByLabelText(DAY_LABEL)).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with an error in the field', async () => {
    renderCard({
      sowingDay: buildFieldControl({
        error: { message: 'Elige el día de siembra', takesFocus: true }
      })
    });

    expect(screen.getByLabelText(DAY_LABEL)).toBeInvalid();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with the seed lot, the variety and the notes', async () => {
    renderCard({
      seedLot: buildSeedLotControl({
        value: SEED_LOT_ID,
        lots: [buildSeedLot()]
      }),
      variety: buildFieldControl({ value: 'Raf' }),
      notes: buildFieldControl({ isMixed: true })
    });

    expect(screen.getByRole('combobox', { name: LOT_LABEL })).toHaveValue(
      SEED_LOT_ID
    );
    expect(screen.getByRole('textbox', { name: 'Variedad' })).toBeEnabled();
    expect(
      screen.getByRole('textbox', { name: 'Notas' })
    ).toHaveAccessibleDescription('Varios valores');
    await expectNoAxeViolations(document.body, { theme });
  });

  it.each([
    ['blocked', { blockReason: LOT_BLOCK, lots: undefined }, LOT_BLOCK],
    [
      'without its options after a failure',
      { lots: undefined, hasLotsError: true },
      'Error al cargar lotes'
    ]
  ])('has no violations with the seed lot %s', async (_, lot, reason) => {
    renderCard({ seedLot: buildSeedLotControl(lot) });

    const field = screen.getByRole('combobox', { name: LOT_LABEL });
    expect(field).toBeDisabled();
    expect(field).toHaveAccessibleDescription(reason);
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with a text that will be erased in every crop', async () => {
    renderCard({
      variety: buildFieldControl({
        isMixed: true,
        eraseAll: { isPending: false, onToggle: vi.fn() }
      }),
      notes: buildFieldControl({
        eraseAll: { isPending: true, onToggle: vi.fn() }
      })
    });

    expect(
      screen.getByRole('button', { name: 'Borrar en todos: Variedad' })
    ).toBeEnabled();
    expect(
      screen.getByRole('button', {
        name: 'Cancelar el borrado en todos: Notas'
      })
    ).toBeEnabled();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with a text that is too long', async () => {
    renderCard({
      variety: buildFieldControl({
        value: 'v'.repeat(101),
        error: {
          message: 'La variedad admite 100 caracteres como máximo',
          takesFocus: true
        }
      })
    });

    expect(screen.getByRole('textbox', { name: 'Variedad' })).toBeInvalid();
    await expectNoAxeViolations(document.body, { theme });
  });

  it.each<[string, Partial<CropSeedlingControl>]>([
    [
      'marked with its fields',
      { mark: buildFlagControl({ isChecked: true }), removesLot: true }
    ],
    [
      'in the intermediate state',
      { mark: buildFlagControl({ isMixed: true }) }
    ],
    ['blocked', { blockReason: HOLE_BLOCK }]
  ])('has no violations with the seedling mark %s', async (_, seedling) => {
    renderCard({ seedling: buildSeedlingControl(seedling) });

    const box = screen.getByRole<HTMLInputElement>('checkbox', {
      name: 'Plantón de vivero'
    });
    expect([box.checked, box.indeterminate, box.disabled]).toEqual([
      seedling.mark?.isChecked ?? false,
      seedling.mark?.isMixed ?? false,
      seedling.blockReason !== undefined
    ]);
    expect(screen.queryAllByLabelText('Día en que se plantó')).toHaveLength(
      seedling.mark?.isChecked ? 1 : 0
    );
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations in the question about unapplied data', async () => {
    render(
      <UnappliedDetailsDialog
        isOpen
        onApply={vi.fn()}
        onDiscard={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByRole('dialog', { name: '¿Aplicar los datos del cultivo?' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });
});
