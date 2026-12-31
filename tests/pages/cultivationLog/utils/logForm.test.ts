import { describe, expect, it } from 'vitest';

import {
  changeLogForm,
  hasDetailFields,
  initialLogFormValues,
  visibleLogFields,
  type LogFormValues
} from '../../../../src/pages/cultivationLog/utils/logForm';

const TODAY = '2026-12-09';
const CATEGORIES = new Map([
  ['pulgon', 'pest'],
  ['mildiu', 'disease'],
  ['golpe-de-sol', 'disorder']
]);

function categoryOf(slug: string): string | undefined {
  return CATEGORIES.get(slug);
}

function change(
  values: LogFormValues,
  patch: Partial<LogFormValues>
): LogFormValues {
  return changeLogForm(values, patch, categoryOf);
}

const initial = initialLogFormValues(TODAY);

describe('initialLogFormValues', () => {
  it('starts on a whole bed today with grams and ml/l', () => {
    expect(initial).toMatchObject({
      scope: 'bed',
      bedId: '',
      type: '',
      date: TODAY,
      amountUnit: 'g',
      concentrationUnit: 'ml/l',
      notes: ''
    });
  });
});

describe('changeLogForm', () => {
  const placed = { ...initial, plantInstanceId: 'crop', plantId: 'plant' };

  it.each([
    ['the scope', { scope: 'instance' } as const],
    ['the bed', { bedId: 'other-bed' }]
  ])('empties the crop and the species when %s changes', (_label, patch) => {
    expect(change(placed, patch)).toMatchObject({
      ...patch,
      plantInstanceId: '',
      plantId: ''
    });
  });

  it('keeps the crop when the same bed is chosen again', () => {
    expect(change(placed, { bedId: placed.bedId }).plantInstanceId).toBe(
      'crop'
    );
  });

  it('empties the catalog product when a name is written, and back', () => {
    const named = change(
      { ...initial, gardenInputSlug: 'purin-ortiga' },
      { productName: 'Humus' }
    );

    expect(named).toMatchObject({ productName: 'Humus', gardenInputSlug: '' });
    expect(change(named, { gardenInputSlug: 'purin-ortiga' })).toMatchObject({
      productName: '',
      gardenInputSlug: 'purin-ortiga'
    });
  });

  it('keeps the catalog product while the name has only spaces', () => {
    const chosen = { ...initial, gardenInputSlug: 'purin-ortiga' };

    const typed = change(chosen, { productName: '   ' });

    expect(typed.gardenInputSlug).toBe('purin-ortiga');
  });

  it('empties an anomaly that does not fit the new target', () => {
    const treated = {
      ...initial,
      type: 'treatment',
      target: 'pest',
      anomalySlug: 'pulgon'
    } as const;

    expect(change(treated, { target: 'fungus' }).anomalySlug).toBe('');
    expect(
      change({ ...treated, anomalySlug: 'golpe-de-sol' }, { target: 'fungus' })
        .anomalySlug
    ).toBe('golpe-de-sol');
  });

  it('keeps the hidden values when the type changes and checks the anomaly', () => {
    const recovered = {
      ...initial,
      type: 'recovery',
      target: 'fungus',
      liters: '3',
      anomalySlug: 'pulgon'
    } as const;

    const watered = change(recovered, { type: 'watering' });
    expect(watered).toMatchObject({ liters: '3', anomalySlug: 'pulgon' });
    expect(change(watered, { type: 'treatment' }).anomalySlug).toBe('');
    expect(
      change(recovered, { type: 'treatment', target: 'pest' }).anomalySlug
    ).toBe('pulgon');
  });
});

describe('visibleLogFields', () => {
  it.each([
    ['watering', 'bed', ['liters']],
    ['fertilization', 'bed', ['product', 'method', 'amount', 'concentration']],
    ['pruning', 'bed', ['plantId', 'kind', 'intensity']],
    ['pruning', 'instance', ['plantInstanceId', 'kind', 'intensity']],
    ['harvest', 'bed', ['plantId', 'grams']],
    ['harvest', 'instance', ['plantInstanceId', 'grams']],
    [
      'treatment',
      'bed',
      ['product', 'amount', 'concentration', 'target', 'anomalySlug']
    ],
    ['recovery', 'instance', ['plantInstanceId', 'anomalySlug']],
    ['weeding', 'bed', []],
    ['mulching', 'bed', ['material']],
    ['staking', 'bed', []],
    ['soilPreparation', 'bed', ['soilMethod']]
  ] as const)('shows the fields of a %s of a %s', (type, scope, fields) => {
    const visible = visibleLogFields({ ...initial, type, scope });

    expect([...visible].sort((a, b) => a.localeCompare(b))).toEqual(
      ['bedId', 'type', 'date', 'notes', ...fields].sort((a, b) =>
        a.localeCompare(b)
      )
    );
  });
});

describe('hasDetailFields', () => {
  it.each([
    ['watering', true],
    ['mulching', true],
    ['soilPreparation', true],
    ['weeding', false],
    ['staking', false]
  ] as const)('tells whether a %s asks for details: %s', (type, expected) => {
    expect(hasDetailFields(type)).toBe(expected);
  });
});
