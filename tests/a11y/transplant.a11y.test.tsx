import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/seeds';
import '../../src/i18n/messages/transplant';
import SowingHolePanel from '../../src/components/beds/layout/SowingHolePanel';
import TransplantDialog, {
  type TransplantDialogProps
} from '../../src/components/beds/layout/TransplantDialog/TransplantDialog';
import TransplantPendingDialog from '../../src/components/beds/layout/TransplantDialog/TransplantPendingDialog';
import LayoutBrushPatternBar from '../../src/components/beds/layout/LayoutBrushPatternBar';
import TransplantPlacementBar from '../../src/components/beds/layout/TransplantPlacementBar';
import UnplacedCropsPanel from '../../src/components/beds/layout/UnplacedCropsPanel';
import {
  DESTINATION_KINDS,
  DESTINATION_PLACEMENTS
} from '../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import type { TransplantPlan } from '../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import { useSeedLot } from '../../src/shared/hooks/useSeedLots';
import { BRUSH_PATTERNS } from '../../src/types/PlantInstance/brushSelectionTypes';
import { omitKeys } from '../fixtures/omitKeys';
import { buildCropPlacementItem } from '../fixtures/plantInstances/buildPlantInstance';
import {
  buildTransplantDestination,
  buildTransplantDestinationGroup
} from '../fixtures/transplantDestinationFixtures';
import { expectNoAxeViolations } from '../test-utils/axe';

vi.mock('../../src/shared/hooks/useSeedLots', () => ({
  useSeedLot: vi.fn(() => ({
    data: undefined,
    isLoading: false,
    isError: false
  })) as unknown as typeof useSeedLot
}));

const THEMES = ['light', 'dark'] as const;

function buildPlan(): TransplantPlan {
  const crop = omitKeys(buildCropPlacementItem({ id: 'c1' }), ['position']);
  return {
    items: [crop, { ...crop, id: 'c2' }],
    sourceBedIds: new Set(['bed-1']),
    selectionBedIds: new Set(['bed-1']),
    excluded: { notLiving: 1, entersLater: 0 },
    minDay: '2026-12-01',
    maxDay: '2026-12-21',
    tooMany: false
  };
}

function dialogProps(): TransplantDialogProps {
  return {
    isOpen: true,
    plan: buildPlan(),
    day: '2026-12-21',
    dayError: null,
    destinationPlacement: DESTINATION_PLACEMENTS.here,
    destinationList: {
      groups: [
        buildTransplantDestinationGroup({
          kinds: [
            {
              kind: DESTINATION_KINDS.beds,
              beds: [buildTransplantDestination()]
            },
            {
              kind: DESTINATION_KINDS.containers,
              beds: [
                buildTransplantDestination({
                  id: 'pot',
                  name: 'Albahaca',
                  bedType: 'container'
                })
              ]
            }
          ]
        })
      ],
      hasMatches: true,
      isLoading: false,
      error: null,
      onRetry: vi.fn(),
      search: '',
      onSearchChange: vi.fn(),
      selectedId: 'bed-2',
      onSelect: vi.fn()
    },
    onDayChange: vi.fn(),
    onCancel: vi.fn(),
    onPlace: vi.fn(),
    onLeaveUnplaced: vi.fn()
  };
}

function renderDialog(overrides: Partial<TransplantDialogProps> = {}): void {
  render(
    <MemoryRouter>
      <TransplantDialog {...dialogProps()} {...overrides} />
    </MemoryRouter>
  );
}

describe.each(THEMES)('transplant accessibility (%s theme)', (theme) => {
  it('has no violations in the dialog while choosing', async () => {
    renderDialog({
      dayError: 'required',
      failureMessage: 'Un cultivo queda fuera del bancal.'
    });

    expect(
      screen.getByRole('radiogroup', { name: 'Bancal de destino' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations in the question about the crops left', async () => {
    render(
      <TransplantPendingDialog
        placed={14}
        pending={6}
        origin="Semillero 1"
        onLeave={vi.fn()}
        onBring={vi.fn()}
        onKeepPlacing={vi.fn()}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Dejarlas en «Semillero 1»' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations in the result of the dialog', async () => {
    renderDialog({
      result: {
        outcome: {
          count: 2,
          bedName: 'Maceta lejana',
          locationId: 'loc-2',
          locationName: 'Azotea',
          isElsewhere: true
        },
        onClose: vi.fn()
      }
    });

    expect(
      screen.getByRole('link', { name: 'Ir al plano de Azotea' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations in the placement bar with its patterns', async () => {
    const { container } = render(
      <main>
        <LayoutBrushPatternBar
          activePattern={BRUSH_PATTERNS.singleRow}
          onSelectPattern={vi.fn()}
        />
        <TransplantPlacementBar
          bedName="Bancal grande"
          bedType="raised_bed"
          pattern={BRUSH_PATTERNS.singleRow}
          placedCount={1}
          pending={[{ id: 'c1', plantId: 'lettuce', name: 'Lechuga' }]}
          conflicts={[{ id: 'c2', name: 'Cebolla', kind: 'collision' }]}
          failureMessage="Un cultivo choca con otro cultivo."
          onChangeDestination={vi.fn()}
          onCancel={vi.fn()}
          onConfirm={vi.fn()}
        />
      </main>
    );

    expect(
      screen.getByRole('toolbar', {
        name: 'Colocar el trasplante en Bancal grande'
      })
    ).toBeInTheDocument();
    await expectNoAxeViolations(container, { theme });
  });

  it('has no violations in the list of unplaced crops', async () => {
    const { container } = render(
      <main>
        <UnplacedCropsPanel
          groups={[
            {
              bedId: 'bed-1',
              bedName: 'Bancal 1',
              crops: [{ id: 'c1', plantName: 'Tomate' }]
            }
          ]}
          selectedIds={new Set(['c1'])}
          onToggle={vi.fn()}
        />
      </main>
    );

    expect(
      screen.getByRole('region', { name: 'Cultivos sin sitio' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(container, { theme });
  });

  it('has no violations in the list with marked crops and its hint', async () => {
    const { container } = render(
      <main>
        <UnplacedCropsPanel
          groups={[
            {
              bedId: 'bed-1',
              bedName: 'Bancal 1',
              crops: [
                { id: 'c1', plantName: 'Tomate' },
                { id: 'c2', plantName: 'Lechuga' }
              ]
            }
          ]}
          selectedIds={new Set(['c1', 'c2'])}
          onToggle={vi.fn()}
          showsHint
        />
      </main>
    );

    expect(
      screen.getByText('Traza en Bancal 1 para colocar 2 cultivos')
    ).toBeInTheDocument();
    await expectNoAxeViolations(container, { theme });
  });

  it('has no violations in the hole card with marks', async () => {
    const { container } = render(
      <main>
        <SowingHolePanel
          count={2}
          seeds={[
            { id: 's1', number: 1, isSaved: true, isLiving: true },
            { id: 's2', number: 2, isSaved: true, isLiving: true }
          ]}
          markedSeedIds={new Set(['s1'])}
          onToggleSeed={vi.fn()}
          onRemoveSeed={vi.fn()}
          onThinSeed={vi.fn()}
        />
      </main>
    );

    expect(
      screen.getByRole('group', { name: 'Semillas para trasplantar' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(container, { theme });
  });
});
