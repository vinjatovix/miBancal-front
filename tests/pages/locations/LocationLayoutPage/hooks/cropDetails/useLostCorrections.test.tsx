import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { useLostCorrections } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useLostCorrections';
import type {
  CorrectedValues,
  CropCorrections
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { useCropCorrectionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useCropCorrectionState';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../../src/shared/toast/toastStore';
import type { CropRemoval } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildCropCorrection,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const OTHER_DAY = '2026-12-10';
const CORRECTIONS: CropCorrections = new Map([
  ['tomato', buildCropCorrection({ cropName: 'Tomate' })],
  ['lettuce', buildCropCorrection({ cropName: 'Lechuga' })]
]);
const PLAN = new Map(
  ['tomato', 'lettuce'].map((id) => [id, buildCropPlacementItem({ id })])
);

interface Props {
  readonly isSettled: boolean;
  readonly days?: Readonly<Record<string, string>>;
  readonly details?: Readonly<Record<string, CropDetails>>;
  readonly plan?: typeof PLAN;
  readonly removals?: ReadonlyMap<string, CropRemoval>;
}

const NO_REMOVALS: ReadonlyMap<string, CropRemoval> = new Map();

function detailsOf({
  days = {},
  details = {}
}: Props): ReadonlyMap<string, CropDetails> {
  return new Map([
    ...Object.entries(days).map(
      ([id, sownAt]) => [id, buildCropDetails({ sownAt })] as const
    ),
    ...Object.entries(details)
  ]);
}

function renderCorrections(
  initialProps: Props,
  corrections: CropCorrections = CORRECTIONS
) {
  const view = renderHook(
    (props: Props) => {
      const { isSettled, plan = PLAN, removals = NO_REMOVALS } = props;
      const correctionState = useCropCorrectionState();
      useLostCorrections({
        isSettled,
        correctionState,
        removals,
        detailsById: detailsOf(props),
        serverById: plan,
        today: '2026-12-25'
      });
      return correctionState;
    },
    { initialProps }
  );
  act(() => view.result.current.setCorrections(corrections));
  return view;
}

function seedlingCorrection(
  base: CorrectedValues = {},
  changes: CorrectedValues = {}
) {
  return buildCropCorrection({
    base: { boughtSeedling: null, ...base },
    changes: {
      boughtSeedling: { plantedAt: CORRECTED_SOWING_DAY },
      ...changes
    }
  });
}

function messages() {
  return toastStore
    .getSnapshot()
    .map(({ message, variant }) => ({ message, variant }));
}

beforeEach(() => {
  toastStore.clearToasts();
});

describe('useLostCorrections', () => {
  it('deletes a lost correction and names the crop and the data once', () => {
    const { result } = renderCorrections({
      isSettled: true,
      days: { tomato: OTHER_DAY, lettuce: SAVED_SOWING_DAY }
    });

    expect(messages()).toEqual([
      {
        message:
          'Se ha descartado tu corrección porque el dato cambió en otro sitio. Tomate: Día de siembra',
        variant: TOAST_VARIANTS.warning
      }
    ]);
    expect([...result.current.corrections.keys()]).toEqual(['lettuce']);
  });

  it.each([
    [{ variety: 'Raf' }, { variety: 'Rosa' }, 'Variedad'],
    [{ notes: 'Junto al muro' }, { notes: null }, 'Notas'],
    [{ seedLotId: 'lot-1' }, { seedLotId: 'lot-2' }, 'Lote de semillas']
  ])('names the lost data of %o', (changes, server, label) => {
    const { result } = renderCorrections(
      { isSettled: true, details: { tomato: buildCropDetails(server) } },
      new Map([
        [
          'tomato',
          buildCropCorrection({
            cropName: 'Tomate',
            changes,
            base: { variety: null, notes: 'Antes', seedLotId: null }
          })
        ]
      ])
    );

    expect(messages().map(({ message }) => message)).toEqual([
      expect.stringMatching(new RegExp(`Tomate: ${label}$`))
    ]);
    expect(result.current.corrections.size).toBe(0);
  });

  it.each([
    [
      'the mark and the lot that it removes',
      { boughtSeedling: null, seedLotId: 'lot-2' },
      'Tomate: Origen; Tomate: Lote de semillas'
    ],
    [
      'only the mark when the lot was already removed',
      { boughtSeedling: { plantedAt: OTHER_DAY }, seedLotId: null },
      'Tomate: Origen'
    ]
  ])('names %s', (_, server, items) => {
    const { result } = renderCorrections(
      { isSettled: true, details: { tomato: buildCropDetails(server) } },
      new Map([
        [
          'tomato',
          buildCropCorrection({
            base: { boughtSeedling: null, seedLotId: 'lot-1' },
            changes: {
              boughtSeedling: { plantedAt: CORRECTED_SOWING_DAY },
              seedLotId: null
            }
          })
        ]
      ])
    );

    expect(messages().map(({ message }) => message)).toEqual([
      `Se ha descartado tu corrección porque el dato cambió en otro sitio. ${items}`
    ]);
    expect(result.current.corrections.size).toBe(0);
  });

  it('names the origin once when the seedling and the sowing are lost', () => {
    const { result } = renderCorrections(
      {
        isSettled: true,
        details: {
          tomato: buildCropDetails({
            boughtSeedling: null,
            sownHere: true,
            seedLotId: 'lot-2'
          })
        }
      },
      new Map([
        [
          'tomato',
          buildCropCorrection({
            base: { boughtSeedling: null, sownHere: true, seedLotId: 'lot-1' },
            changes: {
              boughtSeedling: { plantedAt: CORRECTED_SOWING_DAY },
              sownHere: false,
              seedLotId: null
            }
          })
        ]
      ])
    );

    expect(messages().map(({ message }) => message)).toEqual([
      'Se ha descartado tu corrección porque el dato cambió en otro sitio. Tomate: Origen; Tomate: Lote de semillas'
    ]);
    expect(result.current.corrections.size).toBe(0);
  });

  it('loses the sowing when the seedling that it replaces changed', () => {
    const { result } = renderCorrections(
      {
        isSettled: true,
        details: {
          tomato: buildCropDetails({
            boughtSeedling: { plantedAt: OTHER_DAY }
          })
        }
      },
      new Map([
        [
          'tomato',
          buildCropCorrection({
            base: {
              boughtSeedling: { plantedAt: CORRECTED_SOWING_DAY },
              sownHere: false,
              seedLotId: null
            },
            changes: {
              boughtSeedling: null,
              sownHere: true,
              seedLotId: 'lot-1'
            }
          })
        ]
      ])
    );

    expect(messages().map(({ message }) => message)).toEqual([
      'Se ha descartado tu corrección porque el dato cambió en otro sitio. Tomate: Origen; Tomate: Lote de semillas'
    ]);
    expect(result.current.corrections.size).toBe(0);
  });

  it.each<[string, CorrectedValues, CorrectedValues]>([
    ['without a saved origin', {}, {}],
    ['that had left its own sowing', { sownHere: false }, { sownHere: false }]
  ])(
    'loses the seedling %s when the sowing is confirmed elsewhere',
    (_, base, changes) => {
      const { result } = renderCorrections(
        {
          isSettled: true,
          details: { tomato: buildCropDetails({ sownHere: true }) }
        },
        new Map([['tomato', seedlingCorrection(base, changes)]])
      );

      expect(messages().map(({ message }) => message)).toEqual([
        'Se ha descartado tu corrección porque el dato cambió en otro sitio. Tomate: Origen'
      ]);
      expect(result.current.corrections.size).toBe(0);
    }
  );

  it('keeps the seedling of a crop whose sowing was already confirmed', () => {
    const correction = seedlingCorrection(
      { sownHere: true },
      { sownHere: false }
    );
    const { result } = renderCorrections(
      {
        isSettled: true,
        details: { tomato: buildCropDetails({ sownHere: true }) }
      },
      new Map([['tomato', correction]])
    );

    expect(messages()).toEqual([]);
    expect(result.current.corrections.get('tomato')).toEqual(correction);
  });

  it('keeps the seedling when only the sowing day changed elsewhere', () => {
    const { result } = renderCorrections(
      { isSettled: true, days: { tomato: OTHER_DAY } },
      new Map([['tomato', seedlingCorrection()]])
    );

    expect(messages()).toEqual([]);
    expect(result.current.corrections.get('tomato')?.changes).toEqual({
      boughtSeedling: { plantedAt: CORRECTED_SOWING_DAY }
    });
  });

  it('names the origin of each crop that loses it', () => {
    const seedling = { boughtSeedling: { plantedAt: OTHER_DAY } };
    const confirmation = buildCropCorrection({
      base: { sownHere: false },
      changes: { sownHere: true }
    });

    renderCorrections(
      {
        isSettled: true,
        details: {
          tomato: buildCropDetails(seedling),
          lettuce: buildCropDetails(seedling)
        }
      },
      new Map([
        ['tomato', confirmation],
        ['lettuce', confirmation]
      ])
    );

    expect(messages()[0].message).toContain('Tomate: Origen; Tomate: Origen');
  });

  it('keeps the confirmed sowing when only the lot changed', () => {
    const { result } = renderCorrections(
      {
        isSettled: true,
        details: { tomato: buildCropDetails({ seedLotId: 'lot-2' }) }
      },
      new Map([
        [
          'tomato',
          buildCropCorrection({
            base: { sownHere: false, seedLotId: null },
            changes: { sownHere: true, seedLotId: 'lot-1' }
          })
        ]
      ])
    );

    expect(messages().map(({ message }) => message)).toEqual([
      expect.stringMatching(/ Tomate: Lote de semillas$/)
    ]);
    expect(result.current.corrections.get('tomato')?.changes).toEqual({
      sownHere: true
    });
  });

  it('joins several losses in one notice', () => {
    renderCorrections({
      isSettled: true,
      days: { tomato: OTHER_DAY, lettuce: OTHER_DAY }
    });

    expect(messages()).toHaveLength(1);
    expect(messages()[0].message).toContain(
      'Tomate: Día de siembra; Lechuga: Día de siembra'
    );
  });

  it('forgets without notice a correction that the server already has', () => {
    const { result } = renderCorrections({
      isSettled: true,
      days: { tomato: CORRECTED_SOWING_DAY }
    });

    expect(messages()).toEqual([]);
    expect([...result.current.corrections.keys()]).toEqual(['lettuce']);
  });

  it('also gives notice for a crop that waits to be retired', () => {
    const removals = new Map<string, CropRemoval>([
      ['tomato', { reason: 'harvested', endedAt: SAVED_SOWING_DAY }]
    ]);
    const { result } = renderCorrections({
      isSettled: true,
      days: { tomato: OTHER_DAY },
      removals
    });

    expect(messages()).toHaveLength(1);
    expect(result.current.corrections.has('tomato')).toBe(false);
  });

  it('waits while the plan is saved, so a retired crop gives no notice', () => {
    const { result, rerender } = renderCorrections({ isSettled: true });

    rerender({
      isSettled: false,
      plan: new Map([['lettuce', buildCropPlacementItem({ id: 'lettuce' })]])
    });
    expect(result.current.corrections.size).toBe(2);
    act(() => result.current.setCorrections(new Map()));
    rerender({ isSettled: true, plan: new Map() });

    expect(messages()).toEqual([]);
  });
});
