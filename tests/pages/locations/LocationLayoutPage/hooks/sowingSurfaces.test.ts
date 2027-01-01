import { describe, expect, it } from 'vitest';

import {
  resolveActiveBed,
  resolveSowingSurfaces,
  sowingSurfaceInputFor,
  sowingSurfacesFor,
  type SowingSurfaceInput,
  type SowingSurfaces,
  type SowingSurfaceSources
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sowingSurfaces';
import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { SEEDBED_TYPE, type BedType } from '../../../../../src/types/Bed/Bed';
import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import type { TransplantStage } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { TRANSPLANT_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { buildTransplantState } from '../../../../fixtures/layoutInteractionFixtures';
import {
  buildTransplantSession,
  TRANSPLANT_STAGES
} from '../../../../fixtures/transplantStageFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const bed: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const seedbed: ResolvedBed = {
  ...bed,
  id: 'seedbed-a',
  name: 'Semillero A',
  bedType: SEEDBED_TYPE
};

const NONE: SowingSurfaces = {
  selectionBar: false,
  patternBar: false,
  holeCard: false,
  sowingControls: false,
  sowingDay: false
};

const baseInput: SowingSurfaceInput = {
  isPlanting: true,
  toolMode: PLANTING_TOOLS.brush,
  activeBedType: null,
  hasActivePlant: false,
  hasHoleSelection: false,
  isSingleCropWithLot: false,
  offersSowingDay: false,
  placingDestination: null
};

describe('resolveActiveBed', () => {
  it('returns the selected bed when its id matches', () => {
    expect(resolveActiveBed([bed, seedbed], 'seedbed-a')).toBe(seedbed);
  });

  it('falls back to the only placed bed when nothing is selected', () => {
    expect(resolveActiveBed([seedbed], null)).toBe(seedbed);
  });

  it('returns null with several beds and nothing selected', () => {
    expect(resolveActiveBed([bed, seedbed], null)).toBeNull();
  });

  it('returns null when the selected id does not exist, even with a single bed', () => {
    expect(resolveActiveBed([seedbed], 'missing')).toBeNull();
  });
});

interface MatrixRow {
  readonly name: string;
  readonly input: Partial<SowingSurfaceInput>;
  readonly expected: SowingSurfaces;
}

const withAndWithoutPlant = (row: MatrixRow): readonly MatrixRow[] =>
  [true, false].map((hasActivePlant) => ({
    ...row,
    name: `${row.name}, plant ${hasActivePlant ? 'chosen' : 'not chosen'}`,
    input: { ...row.input, hasActivePlant }
  }));

const selectRows = (bedType: BedType | null): readonly MatrixRow[] => {
  const rows: readonly MatrixRow[] = [
    {
      name: `select on ${bedType ?? 'no bed'}, empty selection`,
      input: { toolMode: PLANTING_TOOLS.select, activeBedType: bedType },
      expected: { ...NONE, selectionBar: true }
    },
    {
      name: `select on ${bedType ?? 'no bed'}, a hole`,
      input: {
        toolMode: PLANTING_TOOLS.select,
        activeBedType: bedType,
        hasHoleSelection: true
      },
      expected: { ...NONE, selectionBar: true, holeCard: true }
    },
    {
      name: `select on ${bedType ?? 'no bed'}, a single crop with a lot`,
      input: {
        toolMode: PLANTING_TOOLS.select,
        activeBedType: bedType,
        isSingleCropWithLot: true
      },
      expected: { ...NONE, selectionBar: true, holeCard: true }
    }
  ];
  return rows.flatMap(withAndWithoutPlant);
};

const MATRIX: readonly MatrixRow[] = [
  ...withAndWithoutPlant({
    name: 'brush on a bed in the ground',
    input: { activeBedType: 'in_ground' },
    expected: { ...NONE, patternBar: true }
  }),
  ...withAndWithoutPlant({
    name: 'brush with no active bed',
    input: { activeBedType: null },
    expected: { ...NONE, patternBar: true }
  }),
  {
    name: 'brush on a seedbed, plant not chosen',
    input: { activeBedType: SEEDBED_TYPE, hasActivePlant: false },
    expected: NONE
  },
  {
    name: 'brush on a seedbed, plant chosen',
    input: { activeBedType: SEEDBED_TYPE, hasActivePlant: true },
    expected: { ...NONE, sowingControls: true }
  },
  ...selectRows(SEEDBED_TYPE),
  ...selectRows('in_ground'),
  ...selectRows(null)
];

describe('resolveSowingSurfaces', () => {
  it.each(MATRIX)('$name', ({ input, expected }) => {
    expect(resolveSowingSurfaces({ ...baseInput, ...input })).toEqual(expected);
  });

  const toolModes = Object.values(PLANTING_TOOLS);
  const bedTypes: readonly (BedType | null)[] = [
    null,
    'in_ground',
    'raised_bed',
    'container',
    SEEDBED_TYPE
  ];
  const flags = [true, false];
  const expand = <K extends keyof SowingSurfaceInput>(
    partials: readonly Partial<SowingSurfaceInput>[],
    key: K,
    values: readonly SowingSurfaceInput[K][]
  ): readonly Partial<SowingSurfaceInput>[] =>
    partials.flatMap((partial) =>
      values.map((value) => ({ ...partial, [key]: value }))
    );
  const allInputs = [
    ['isPlanting', flags],
    ['toolMode', toolModes],
    ['activeBedType', bedTypes],
    ['hasActivePlant', flags],
    ['hasHoleSelection', flags],
    ['isSingleCropWithLot', flags]
  ].reduce<readonly Partial<SowingSurfaceInput>[]>(
    (partials, [key, values]) =>
      expand(
        partials,
        key as keyof SowingSurfaceInput,
        values as readonly SowingSurfaceInput[keyof SowingSurfaceInput][]
      ),
    [{}]
  ) as readonly SowingSurfaceInput[];

  it('shows nothing outside the planting mode', () => {
    const outside = allInputs.filter((input) => !input.isPlanting);
    expect(outside).toHaveLength(80);
    expect(outside.map(resolveSowingSurfaces)).toEqual(outside.map(() => NONE));
  });

  it('never shows the hole card and the sowing controls together', () => {
    const both = allInputs
      .map(resolveSowingSurfaces)
      .filter((surfaces) => surfaces.holeCard && surfaces.sowingControls);
    expect(both).toEqual([]);
  });

  it('never shows the pattern bar and the sowing controls together', () => {
    const both = allInputs
      .map(resolveSowingSurfaces)
      .filter((surfaces) => surfaces.patternBar && surfaces.sowingControls);
    expect(both).toEqual([]);
  });
});

function sources(
  overrides: {
    readonly editor?: Partial<SowingSurfaceSources['editor']>;
    readonly placement?: Partial<SowingSurfaceSources['placement']>;
    readonly selectedBed?: ResolvedBed;
  } = {}
): SowingSurfaceSources {
  return {
    editor: {
      mode: LAYOUT_MODES.plants,
      placedBeds: [seedbed],
      ...overrides.editor
    },
    placement: {
      toolMode: PLANTING_TOOLS.brush,
      activePlant: buildPlantListItem(),
      holeSelection: null,
      selectedCrops: [],
      ...overrides.placement
    },
    selectedBed: overrides.selectedBed
  };
}

describe('sowingSurfaceInputFor', () => {
  it('derives every input from the editor, the placement and the selected bed', () => {
    expect(sowingSurfaceInputFor(sources())).toEqual({
      isPlanting: true,
      toolMode: PLANTING_TOOLS.brush,
      activeBedType: SEEDBED_TYPE,
      hasActivePlant: true,
      hasHoleSelection: false,
      isSingleCropWithLot: false,
      offersSowingDay: false,
      placingDestination: null
    });
  });

  it('reads the type of the selected bed among several beds', () => {
    const input = sowingSurfaceInputFor(
      sources({
        editor: { placedBeds: [{ ...bed, bedType: 'in_ground' }, seedbed] },
        selectedBed: seedbed
      })
    );
    expect(input.activeBedType).toBe(SEEDBED_TYPE);
  });

  it('has no active bed type with several beds and nothing selected', () => {
    const input = sowingSurfaceInputFor(
      sources({
        editor: { placedBeds: [{ ...bed, bedType: 'in_ground' }, seedbed] }
      })
    );
    expect(input.activeBedType).toBeNull();
  });

  it('marks a hole selection and the absence of a plant', () => {
    const crop = buildCropPlacementItem({ id: 'crop-1', bedId: 'seedbed-a' });
    const input = sowingSurfaceInputFor(
      sources({
        editor: { mode: LAYOUT_MODES.read },
        placement: {
          toolMode: PLANTING_TOOLS.select,
          activePlant: null,
          holeSelection: { holeId: 'hole-1', bedId: 'seedbed-a', crops: [crop] }
        }
      })
    );
    expect(input).toMatchObject({
      isPlanting: false,
      toolMode: PLANTING_TOOLS.select,
      hasActivePlant: false,
      hasHoleSelection: true
    });
  });

  it.each([
    { name: 'one crop with a lot', lots: ['lot-1'], expected: true },
    { name: 'one crop without a lot', lots: [null], expected: false },
    { name: 'two crops with a lot', lots: ['lot-1', 'lot-1'], expected: false }
  ])('marks a single crop with a lot only for $name', ({ lots, expected }) => {
    const selectedCrops = lots.map((seedLotId) => ({ seedLotId }));
    const input = sowingSurfaceInputFor(
      sources({ placement: { selectedCrops } })
    );
    expect(input.isSingleCropWithLot).toBe(expected);
  });
});

describe('sowingSurfacesFor', () => {
  it('shows the sowing controls with the brush, a plant and the only seedbed', () => {
    expect(sowingSurfacesFor(sources())).toEqual({
      ...NONE,
      sowingControls: true
    });
  });
});

describe('pattern bar while placing a transplant', () => {
  const patternBarOf = (
    stage: TransplantStage,
    selectedBed: ResolvedBed
  ): boolean =>
    sowingSurfacesFor(
      sources({
        editor: { placedBeds: [bed, seedbed] },
        placement: {
          toolMode: PLANTING_TOOLS.select,
          interaction: { state: buildTransplantState({ stage }) }
        },
        selectedBed
      })
    ).patternBar;
  const towards = (bedType: BedType | null) =>
    buildTransplantSession('destination', bedType);

  it.each(['in_ground', 'raised_bed', 'container', null] as const)(
    'offers the patterns in a destination of type %s with a seedbed selected',
    (bedType) => {
      const session = towards(bedType);

      expect(patternBarOf(TRANSPLANT_STAGES.placing(session), seedbed)).toBe(
        true
      );
      expect(
        patternBarOf(
          TRANSPLANT_STAGES.submitting(TRANSPLANT_PHASES.placing, session),
          seedbed
        )
      ).toBe(true);
    }
  );

  it('offers no patterns in a seedbed with another bed selected', () => {
    expect(
      patternBarOf(TRANSPLANT_STAGES.placing(towards(SEEDBED_TYPE)), bed)
    ).toBe(false);
  });

  it('offers no patterns while the destination is being chosen', () => {
    expect(
      patternBarOf(TRANSPLANT_STAGES.choosing(towards('in_ground')), bed)
    ).toBe(false);
  });
});
