import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CropDetailsCard, {
  type CropDetailsCardProps
} from '../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import { CROP_DETAILS_STATUSES } from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { CropOriginControl } from '../../src/components/beds/layout/CropOriginFields/CropOriginFields';
import PlantingConfirmation from '../../src/pages/locations/LocationLayoutPage/components/PlantingConfirmation';
import { CROP_ORIGINS } from '../../src/shared/utils/cropOrigin';
import { buildSeedLot, SEED_LOT_ID } from '../fixtures/seedLots/buildSeedLot';
import { expectNoAxeViolations } from '../test-utils/axe';
import { SAVING_LOCK } from '../test-utils/cropFieldLocks';
import {
  buildCropDetailsCardProps,
  buildFieldControl,
  buildOriginControl,
  buildSeedLotControl
} from '../test-utils/cropDetailsCardProps';
import {
  ORIGIN_NAMES,
  ORIGIN_NOTICES,
  ORIGIN_TEXTS,
  originOption
} from '../test-utils/cropOriginField';
import {
  loadedCardDay,
  openGardenWithCrops,
  SAVED_SEEDS
} from '../test-utils/cropDetailsPage';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  showCatalog,
  showUnplacedCrops,
  stubLayoutPage
} from '../test-utils/layoutInteractionPage';
import {
  CONFIRM_PLANTING,
  PLANTING_BLOCKED_BY_CHANGES
} from '../test-utils/plantingConfirmationPage';

vi.mock('../../src/services/locations.service', async () => {
  const mocks = await import('../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../src/services/beds.service', async () => {
  const mocks = await import('../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../src/services/plants.service', async () => {
  const mocks = await import('../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock('../../src/services/plantInstances.service', async (importOriginal) => {
  const mocks = await import('../test-utils/layoutServiceMocks');
  return {
    ...(await importOriginal<object>()),
    ...mocks.buildPlantInstancesServiceMock()
  };
});

vi.mock('../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const THEMES = ['light', 'dark'] as const;
const DAY_LABEL = 'Día de siembra';
const LOT_LABEL = 'Lote de semillas';
const {
  blockedFuture: FUTURE_BLOCK,
  leavesLog: LEAVES_LOG,
  blockedArrival: ARRIVAL_BLOCK
} = ORIGIN_TEXTS;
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
    renderCard({ planLock: SAVING_LOCK });

    expect(screen.getByLabelText(DAY_LABEL)).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );
    await expectNoAxeViolations(document.body, { theme });
  });

  it.each([
    ['free', false],
    ['blocked', true]
  ])(
    'has no violations with the confirmation of a planting %s',
    async (_, hasUnsavedChanges) => {
      renderCard({
        action: (
          <PlantingConfirmation
            plantings={[
              {
                id: 'crop-1',
                bedId: 'bed-a',
                version: 1,
                plantedAt: '2026-12-10'
              }
            ]}
            today="2026-12-25"
            hasUnsavedChanges={hasUnsavedChanges}
            isConfirming={false}
            onConfirm={vi.fn()}
          />
        )
      });

      expect(
        screen.getByRole('button', { name: CONFIRM_PLANTING })
      ).toBeVisible();
      expect(screen.queryAllByText(PLANTING_BLOCKED_BY_CHANGES)).toHaveLength(
        hasUnsavedChanges ? 1 : 0
      );
      await expectNoAxeViolations(document.body, { theme });
    }
  );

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

  it.each([
    [
      'a nursery that is too long',
      {
        value: 'v'.repeat(101),
        error: {
          message: 'El vivero admite 100 caracteres como máximo',
          takesFocus: true
        }
      }
    ],
    [
      'several nurseries',
      { isMixed: true, eraseAll: { isPending: false, onToggle: vi.fn() } }
    ]
  ])('has no violations with %s', async (_, nursery) => {
    renderCard({
      origin: buildOriginControl({
        value: CROP_ORIGINS.boughtSeedling,
        showsSeedling: true,
        notices: { boughtSeedling: [ORIGIN_NOTICES.leavesPlantingLog] },
        nursery: buildFieldControl(nursery)
      })
    });

    expect(screen.getByRole('textbox', { name: 'Vivero' })).toBeEnabled();
    expect(screen.getByText(ORIGIN_TEXTS.leavesPlantingLog)).toBeVisible();
    await expectNoAxeViolations(document.body, { theme });
  });

  it.each<[string, Partial<CropOriginControl>]>([
    [
      'with the fields of a seedling, a reason and a notice',
      {
        value: CROP_ORIGINS.boughtSeedling,
        optionBlocks: { seed: FUTURE_BLOCK },
        notices: { boughtSeedling: [ORIGIN_NOTICES.leavesLog] }
      }
    ],
    ['with several values', { value: null, hint: 'Varios valores' }],
    ['blocked', { blockReason: ARRIVAL_BLOCK }]
  ])(
    'has no violations with the question about the origin %s',
    async (_, origin) => {
      renderCard({ origin: buildOriginControl(origin) });

      const isSeedling = origin.value === CROP_ORIGINS.boughtSeedling;
      const option = originOption(ORIGIN_NAMES.boughtSeedling);
      expect((option as HTMLInputElement).checked).toBe(isSeedling);
      expect((option as HTMLInputElement).disabled).toBe(
        origin.blockReason !== undefined
      );
      expect(screen.queryAllByLabelText('Día en que se plantó')).toHaveLength(
        isSeedling ? 1 : 0
      );
      for (const text of [FUTURE_BLOCK, LEAVES_LOG]) {
        expect(screen.queryAllByText(text)).toHaveLength(isSeedling ? 1 : 0);
      }
      await expectNoAxeViolations(document.body, { theme });
    }
  );
});

describe.each(THEMES)('planting column accessibility (%s theme)', (theme) => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  function column(): HTMLElement {
    return screen.getByRole('region', { name: 'Panel de cultivos' });
  }

  it('has no violations with the tab of the catalog', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);

    expect(screen.getByRole('tabpanel', { name: 'Catálogo' })).toBeVisible();
    await expectNoAxeViolations(column(), { theme });
  });

  it('has no violations with the tab of the unplaced crops', async () => {
    const { user } = await openInteractionPage();
    await showUnplacedCrops(user);

    expect(screen.getByRole('tabpanel', { name: 'Sin sitio 1' })).toBeVisible();
    await expectNoAxeViolations(column(), { theme });
  });

  it('has no violations while a plant is placed', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));

    expect(
      screen.getByRole('group', { name: 'Colocar Albahaca' })
    ).toBeVisible();
    await expectNoAxeViolations(column(), { theme });
  });

  it('has no violations with a hole and the data of its seeds', async () => {
    const { user } = await openGardenWithCrops(SAVED_SEEDS);
    await user.click(namedButton(/^Golpe de/));
    await loadedCardDay();

    expect(
      screen.getByRole('region', { name: 'Golpe de semillas' })
    ).toBeVisible();
    await expectNoAxeViolations(column(), { theme });
  });
});
