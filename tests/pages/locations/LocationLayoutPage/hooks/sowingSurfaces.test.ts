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
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { BedType } from '../../../../../src/types/Bed/Bed';
import type { PlantingToolMode } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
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
  bedType: 'seedbed'
};

const NONE: SowingSurfaces = {
  selectionBar: false,
  patternBar: false,
  holeCard: false,
  sowingControls: false
};

const baseInput: SowingSurfaceInput = {
  isPlanting: true,
  toolMode: 'brush',
  activeBedType: null,
  hasActivePlant: false,
  hasHoleSelection: false,
  isSingleCropWithLot: false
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
      input: { toolMode: 'select', activeBedType: bedType },
      expected: { ...NONE, selectionBar: true }
    },
    {
      name: `select on ${bedType ?? 'no bed'}, a hole`,
      input: {
        toolMode: 'select',
        activeBedType: bedType,
        hasHoleSelection: true
      },
      expected: { ...NONE, selectionBar: true, holeCard: true }
    },
    {
      name: `select on ${bedType ?? 'no bed'}, a single crop with a lot`,
      input: {
        toolMode: 'select',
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
    input: { activeBedType: 'seedbed', hasActivePlant: false },
    expected: NONE
  },
  {
    name: 'brush on a seedbed, plant chosen',
    input: { activeBedType: 'seedbed', hasActivePlant: true },
    expected: { ...NONE, sowingControls: true }
  },
  ...withAndWithoutPlant({
    name: 'single plant tool on a bed in the ground',
    input: { toolMode: 'plant-single', activeBedType: 'in_ground' },
    expected: NONE
  }),
  {
    name: 'single plant tool on a seedbed, plant not chosen',
    input: {
      toolMode: 'plant-single',
      activeBedType: 'seedbed',
      hasActivePlant: false
    },
    expected: NONE
  },
  {
    name: 'single plant tool on a seedbed, plant chosen',
    input: {
      toolMode: 'plant-single',
      activeBedType: 'seedbed',
      hasActivePlant: true
    },
    expected: { ...NONE, sowingControls: true }
  },
  ...selectRows('seedbed'),
  ...selectRows('in_ground'),
  ...selectRows(null)
];

describe('resolveSowingSurfaces', () => {
  it.each(MATRIX)('$name', ({ input, expected }) => {
    expect(resolveSowingSurfaces({ ...baseInput, ...input })).toEqual(expected);
  });

  const toolModes: readonly PlantingToolMode[] = [
    'select',
    'plant-single',
    'brush'
  ];
  const bedTypes: readonly (BedType | null)[] = [
    null,
    'in_ground',
    'raised_bed',
    'container',
    'seedbed'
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
    expect(outside).toHaveLength(120);
    expect(outside.map(resolveSowingSurfaces)).toEqual(outside.map(() => NONE));
  });

  it('shows only the sowing controls with the single plant tool', () => {
    const single = allInputs.filter(
      (input) => input.toolMode === 'plant-single'
    );
    expect(
      single
        .map(resolveSowingSurfaces)
        .filter(
          (surfaces) =>
            surfaces.selectionBar || surfaces.patternBar || surfaces.holeCard
        )
    ).toEqual([]);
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
    editor: { mode: 'plants', placedBeds: [seedbed], ...overrides.editor },
    placement: {
      toolMode: 'brush',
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
      toolMode: 'brush',
      activeBedType: 'seedbed',
      hasActivePlant: true,
      hasHoleSelection: false,
      isSingleCropWithLot: false
    });
  });

  it('reads the type of the selected bed among several beds', () => {
    const input = sowingSurfaceInputFor(
      sources({
        editor: { placedBeds: [{ ...bed, bedType: 'in_ground' }, seedbed] },
        selectedBed: seedbed
      })
    );
    expect(input.activeBedType).toBe('seedbed');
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
        editor: { mode: 'read' },
        placement: {
          toolMode: 'select',
          activePlant: null,
          holeSelection: { holeId: 'hole-1', bedId: 'seedbed-a', crops: [crop] }
        }
      })
    );
    expect(input).toMatchObject({
      isPlanting: false,
      toolMode: 'select',
      hasActivePlant: false,
      hasHoleSelection: true
    });
  });

  it.each([
    {
      name: 'one crop with a lot',
      crops: [{ seedLotId: 'lot-1' }],
      expected: true
    },
    {
      name: 'one crop without a lot',
      crops: [{ seedLotId: null }],
      expected: false
    },
    {
      name: 'two crops with a lot',
      crops: [{ seedLotId: 'lot-1' }, { seedLotId: 'lot-1' }],
      expected: false
    }
  ])('marks a single crop with a lot only for $name', ({ crops, expected }) => {
    const input = sowingSurfaceInputFor(
      sources({ placement: { selectedCrops: crops } })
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
