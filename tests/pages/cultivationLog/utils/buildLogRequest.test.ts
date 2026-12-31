import { describe, expect, it } from 'vitest';

import { buildLogRequest } from '../../../../src/pages/cultivationLog/utils/buildLogRequest';
import {
  initialLogFormValues,
  type LogFormValues
} from '../../../../src/pages/cultivationLog/utils/logForm';
import { validateSchema } from '../../../contract/openApiContract';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_CROP_ID,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';

const ID = logEntryId(1);
const base: LogFormValues = {
  ...initialLogFormValues('2026-12-09'),
  bedId: LOG_BED_ID,
  plantInstanceId: LOG_CROP_ID,
  plantId: LOG_BEAN_ID,
  liters: '12,5',
  grams: '800',
  gardenInputSlug: 'purin-ortiga',
  method: 'soil',
  amount: '2',
  amountUnit: 'kg',
  concentration: '',
  kind: 'formation',
  intensity: '',
  target: 'fungus',
  material: 'straw',
  soilMethod: 'loosening',
  anomalySlug: 'mildiu',
  notes: '  Por la tarde  '
};

function requestOf(patch: Partial<LogFormValues>) {
  const request = buildLogRequest({ ...base, ...patch }, ID);
  expect(validateSchema('RecordCultivationLogEntryRequest', request)).toEqual(
    []
  );
  return request;
}

describe('buildLogRequest', () => {
  it('sends the bed of a bed entry and the crop of a crop entry', () => {
    expect(requestOf({ type: 'watering' })).toEqual({
      id: ID,
      date: '2026-12-09',
      notes: 'Por la tarde',
      scope: 'bed',
      bedId: LOG_BED_ID,
      type: 'watering',
      details: { amountLiters: 12.5 }
    });
    expect(
      requestOf({ type: 'harvest', scope: 'instance', notes: '   ' })
    ).toEqual({
      id: ID,
      date: '2026-12-09',
      scope: 'instance',
      plantInstanceId: LOG_CROP_ID,
      type: 'harvest',
      details: { yieldGrams: 800 }
    });
    expect(
      requestOf({
        type: 'pruning',
        scope: 'crops',
        plantInstanceIds: [LOG_CROP_ID, logEntryId(2)]
      })
    ).toEqual({
      id: ID,
      date: '2026-12-09',
      notes: 'Por la tarde',
      scope: 'crops',
      bedId: LOG_BED_ID,
      plantInstanceIds: [LOG_CROP_ID, logEntryId(2)],
      type: 'pruning',
      details: { kind: 'formation' }
    });
  });

  it.each(['harvest', 'pruning'] as const)(
    'sends the species of the %s of a bed only',
    (type) => {
      expect(requestOf({ type })).toHaveProperty('plantId', LOG_BEAN_ID);
      expect(requestOf({ type, scope: 'instance' })).not.toHaveProperty(
        'plantId'
      );
      expect(
        requestOf({
          type,
          scope: 'crops',
          plantInstanceIds: [LOG_CROP_ID]
        })
      ).not.toHaveProperty('plantId');
    }
  );

  it.each([
    ['watering', { liters: '14,2' }, { details: { amountLiters: 14.2 } }],
    ['harvest', { grams: '2400' }, { details: { yieldGrams: 2400 } }]
  ] as const)(
    'records the total amount of the crop set for %s',
    (type, patch, expected) => {
      const request = requestOf({
        type,
        scope: 'crops',
        plantInstanceIds: [LOG_CROP_ID, logEntryId(2)],
        ...patch
      });

      expect(request).toMatchObject(expected);
    }
  );
  it('leaves out empty details and never sends a 0', () => {
    const watering = requestOf({ type: 'watering', liters: ' ' });
    const pruning = requestOf({ type: 'pruning', kind: '' });

    expect(watering).not.toHaveProperty('details');
    expect(pruning).not.toHaveProperty('details');
    expect(JSON.stringify([watering, pruning])).not.toMatch(/:0/);
  });

  it('sends the catalog product or the name, never both', () => {
    const catalog = requestOf({ type: 'fertilization' });
    const named = requestOf({
      type: 'fertilization',
      gardenInputSlug: '',
      productName: ' Humus '
    });

    expect(catalog).toMatchObject({
      details: { product: { gardenInputSlug: 'purin-ortiga' } }
    });
    expect(named).toMatchObject({ details: { product: { name: 'Humus' } } });
  });

  it('sends a measure with its unit and leaves out a unit without value', () => {
    expect(requestOf({ type: 'fertilization' })).toEqual(
      expect.objectContaining({
        details: {
          product: { gardenInputSlug: 'purin-ortiga' },
          method: 'soil',
          amount: { value: 2, unit: 'kg' }
        }
      })
    );
  });

  it('sends the kind and the intensity of a pruning', () => {
    expect(
      requestOf({ type: 'pruning', scope: 'instance', intensity: 'high' })
    ).toEqual(
      expect.objectContaining({
        details: { kind: 'formation', intensity: 'high' }
      })
    );
  });

  it('sends the concentration with its unit', () => {
    expect(
      requestOf({
        type: 'fertilization',
        concentration: '0,5',
        concentrationUnit: 'g/l'
      })
    ).toHaveProperty('details', {
      product: { gardenInputSlug: 'purin-ortiga' },
      method: 'soil',
      amount: { value: 2, unit: 'kg' },
      concentration: { value: 0.5, unit: 'g/l' }
    });
  });

  it('sends only the fields of the chosen type', () => {
    expect(requestOf({ type: 'treatment' })).toEqual(
      expect.objectContaining({
        details: {
          target: 'fungus',
          product: { gardenInputSlug: 'purin-ortiga' },
          amount: { value: 2, unit: 'kg' },
          anomalySlug: 'mildiu'
        }
      })
    );
    expect(requestOf({ type: 'recovery' })).toEqual(
      expect.objectContaining({ details: { anomalySlug: 'mildiu' } })
    );
    expect(requestOf({ type: 'treatment', anomalySlug: '' })).toHaveProperty(
      'details',
      {
        target: 'fungus',
        product: { gardenInputSlug: 'purin-ortiga' },
        amount: { value: 2, unit: 'kg' }
      }
    );
  });

  it.each([
    ['mulching', { material: 'straw' }, { material: '' }],
    ['soilPreparation', { method: 'loosening' }, { soilMethod: '' }]
  ] as const)(
    'sends the detail of a %s only when chosen',
    (type, details, unchosen) => {
      expect(requestOf({ type })).toHaveProperty('details', details);
      expect(requestOf({ type, ...unchosen })).not.toHaveProperty('details');
    }
  );

  it.each(['weeding', 'staking'] as const)(
    'sends a %s without details',
    (type) => {
      const request = requestOf({ type });

      expect(request.type).toBe(type);
      expect(request).not.toHaveProperty('details');
    }
  );
});
