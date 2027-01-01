import { describe, expect, it } from 'vitest';

import {
  initialLogFormValues,
  type LogFormValues
} from '../../../../src/pages/cultivationLog/utils/logForm';
import { validateLogForm } from '../../../../src/pages/cultivationLog/utils/validateLogForm';

const TODAY = '2026-12-09';
const base: LogFormValues = {
  ...initialLogFormValues(TODAY),
  bedId: 'bed',
  type: 'watering'
};

function errorsOf(
  patch: Partial<LogFormValues>,
  lastKnownDay?: string,
  cropsById?: ReadonlyMap<
    string,
    {
      readonly id: string;
      readonly bedId: string;
      readonly plantId: string;
      readonly enteredAt: string;
      readonly lastKnownDay?: string;
    }
  >
) {
  return validateLogForm(
    { ...base, ...patch },
    { today: TODAY, lastKnownDay, cropsById }
  );
}

describe('validateLogForm', () => {
  it('accepts a bare watering of a bed', () => {
    expect(errorsOf({})).toEqual({});
  });

  it.each<[string, Partial<LogFormValues>, string]>([
    ['the bed', { bedId: '' }, 'bedId'],
    ['the crop', { scope: 'instance' }, 'plantInstanceId'],
    ['the type', { type: '' }, 'type'],
    ['the day', { date: '' }, 'date'],
    ['the species of a bed harvest', { type: 'harvest' }, 'plantId'],
    ['the product', { type: 'fertilization', method: 'soil' }, 'product'],
    ['the method', { type: 'fertilization', productName: 'Humus' }, 'method'],
    ['the target', { type: 'treatment', productName: 'Jabón' }, 'target'],
    ['the recovered anomaly', { type: 'recovery' }, 'anomalySlug']
  ])('requires %s', (_label, patch, field) => {
    expect(errorsOf(patch)).toEqual({ [field]: 'required' });
  });

  it.each<[string, Partial<LogFormValues>]>([
    [
      'the harvest of a crop',
      { scope: 'instance', plantInstanceId: 'crop', type: 'harvest' }
    ],
    ['the pruning of a bed', { type: 'pruning' }]
  ])('accepts %s without species', (_label, patch) => {
    expect(errorsOf(patch)).toEqual({});
  });

  it.each<[string, Partial<LogFormValues>]>([
    ['a mulching without material', { type: 'mulching', material: '' }],
    [
      'a soil preparation without method',
      { type: 'soilPreparation', soilMethod: '' }
    ]
  ])('accepts %s', (_label, patch) => {
    expect(errorsOf(patch)).toEqual({});
  });

  it.each([
    ['2026-12-10', 'futureDate'],
    ['2026-02-30', 'invalidDate'],
    ['9-12-2026', 'invalidDate']
  ])('rejects the day %s', (date, error) => {
    expect(errorsOf({ date })).toEqual({ date: error });
  });

  it('rejects a day after the last day of a retired crop', () => {
    const crop = { scope: 'instance', plantInstanceId: 'crop' } as const;

    expect(errorsOf({ ...crop, date: '2026-07-11' }, '2026-07-10')).toEqual({
      date: { cropGoneAfter: '2026-07-10' }
    });
    expect(errorsOf({ ...crop, date: '2026-07-10' }, '2026-07-10')).toEqual({});
    expect(errorsOf({ ...crop, date: '2026-12-01' })).toEqual({});
  });

  it('does not apply the last day of a crop to a whole bed', () => {
    expect(errorsOf({ date: '2026-07-11' }, '2026-07-10')).toEqual({});
  });

  it.each([
    ['productName', 120, 'productNameTooLong', 'product'],
    ['notes', 1000, 'notesTooLong', 'notes']
  ] as const)('limits %s to %i characters', (field, max, error, key) => {
    const patch = { type: 'fertilization', method: 'soil' } as const;

    expect(
      errorsOf({
        ...patch,
        productName: 'Humus',
        [field]: ` ${'a'.repeat(max)} `
      })
    ).toEqual({});
    expect(
      errorsOf({ ...patch, productName: 'Humus', [field]: 'a'.repeat(max + 1) })
    ).toEqual({ [key]: error });
  });

  it.each<[keyof LogFormValues, Partial<LogFormValues>]>([
    ['liters', { type: 'watering' }],
    ['grams', { type: 'harvest', plantId: 'plant' }],
    ['amount', { type: 'fertilization', method: 'soil', productName: 'Humus' }],
    [
      'concentration',
      { type: 'treatment', target: 'pest', productName: 'Jabón' }
    ]
  ])('checks the number of %s', (field, patch) => {
    expect(errorsOf({ ...patch, [field]: '0' })).toEqual({
      [field]: 'invalidQuantity'
    });
    expect(errorsOf({ ...patch, [field]: '1.000' })).toEqual({
      [field]: 'thousandsSeparator'
    });
  });

  it('ignores the hidden fields', () => {
    expect(
      errorsOf({ liters: 'abc', grams: '0', productName: 'a'.repeat(121) })
    ).toEqual({ liters: 'invalidQuantity' });
  });

  it('requires a crop key for a crop set', () => {
    expect(
      errorsOf({ scope: 'crops', cropKey: '', plantInstanceIds: ['crop-1'] })
    ).toEqual({ cropKey: 'required' });
  });

  it('rejects an empty crop set', () => {
    expect(
      errorsOf({ scope: 'crops', cropKey: 'crop-1', plantInstanceIds: [] })
    ).toEqual({ plantInstanceIds: 'emptyCropSet' });
  });

  it('rejects a crop set with more than 1000 plants', () => {
    const plantInstanceIds = Array.from(
      { length: 1001 },
      (_, i) => `crop-${i}`
    );
    expect(
      errorsOf({ scope: 'crops', cropKey: 'crop-1', plantInstanceIds })
    ).toEqual({ plantInstanceIds: 'cropSetTooLarge' });
  });

  it.each([
    ['that entered the bed after the date', '2026-02-01', 'crop-1'],
    ['retired before date', '2026-07-11', 'crop-2'],
    ['in a different bed', '2026-05-01', 'crop-other-bed']
  ])('rejects a crop set with a plant %s', (_case, date, cropId) => {
    const crops = new Map([
      [
        'crop-1',
        { id: 'crop-1', bedId: 'bed', plantId: 'p1', enteredAt: '2026-03-01' }
      ],
      [
        'crop-2',
        {
          id: 'crop-2',
          bedId: 'bed',
          plantId: 'p1',
          enteredAt: '2026-03-01',
          lastKnownDay: '2026-07-10'
        }
      ],
      [
        'crop-other-bed',
        {
          id: 'crop-other-bed',
          bedId: 'other',
          plantId: 'p1',
          enteredAt: '2026-03-01'
        }
      ]
    ]);

    expect(
      errorsOf(
        {
          scope: 'crops',
          cropKey: 'crop-key',
          plantInstanceIds: [cropId],
          date
        },
        undefined,
        crops
      )
    ).toEqual({ plantInstanceIds: 'cropInactiveOnDate' });
  });

  it('rejects a harvest on a crop set with mixed species', () => {
    const crops = new Map([
      [
        'crop-1',
        {
          id: 'crop-1',
          bedId: 'bed',
          plantId: 'tomato',
          enteredAt: '2026-03-01'
        }
      ],
      [
        'crop-2',
        {
          id: 'crop-2',
          bedId: 'bed',
          plantId: 'pepper',
          enteredAt: '2026-03-01'
        }
      ]
    ]);

    expect(
      errorsOf(
        {
          scope: 'crops',
          cropKey: 'crop-key',
          type: 'harvest',
          plantInstanceIds: ['crop-1', 'crop-2'],
          date: '2026-05-01'
        },
        undefined,
        crops
      )
    ).toEqual({ plantInstanceIds: 'harvestSpeciesMismatch' });
  });

  it('accepts a harvest on a crop set with identical species', () => {
    const crops = new Map([
      [
        'crop-1',
        {
          id: 'crop-1',
          bedId: 'bed',
          plantId: 'tomato',
          enteredAt: '2026-03-01'
        }
      ],
      [
        'crop-2',
        {
          id: 'crop-2',
          bedId: 'bed',
          plantId: 'tomato',
          enteredAt: '2026-03-01'
        }
      ]
    ]);

    expect(
      errorsOf(
        {
          scope: 'crops',
          cropKey: 'crop-key',
          type: 'harvest',
          plantInstanceIds: ['crop-1', 'crop-2'],
          date: '2026-05-01'
        },
        undefined,
        crops
      )
    ).toEqual({});
  });

  it('accepts non-harvest labors on a crop set with multiple plants', () => {
    const crops = new Map([
      [
        'crop-1',
        {
          id: 'crop-1',
          bedId: 'bed',
          plantId: 'tomato',
          enteredAt: '2026-03-01'
        }
      ],
      [
        'crop-2',
        {
          id: 'crop-2',
          bedId: 'bed',
          plantId: 'pepper',
          enteredAt: '2026-03-01'
        }
      ]
    ]);

    expect(
      errorsOf(
        {
          scope: 'crops',
          cropKey: 'crop-key',
          type: 'watering',
          plantInstanceIds: ['crop-1', 'crop-2'],
          date: '2026-05-01'
        },
        undefined,
        crops
      )
    ).toEqual({});
  });
});
