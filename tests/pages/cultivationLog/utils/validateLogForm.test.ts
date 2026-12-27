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

function errorsOf(patch: Partial<LogFormValues>, lastKnownDay?: string) {
  return validateLogForm({ ...base, ...patch }, { today: TODAY, lastKnownDay });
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
});
