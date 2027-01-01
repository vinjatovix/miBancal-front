import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { t } from '../../../../src/i18n/core/t';
import type { LogFormField } from '../../../../src/pages/cultivationLog/utils/logForm';
import { mapCultivationLogWriteError } from '../../../../src/pages/cultivationLog/utils/cultivationLogWriteErrors';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import {
  LOG_SCOPES,
  LOG_TYPES
} from '../../../../src/types/CultivationLog/cultivationLogValues';

const SERVER_TEXT = 'must be a valid value from the server';

function rejected(errors: Record<string, string>): ApiError {
  return new ApiError(SERVER_TEXT, 400, errors);
}

function status(code: number): ApiError {
  return new ApiError(SERVER_TEXT, code);
}

const BED_WATERING = {
  scope: LOG_SCOPES.bed,
  type: LOG_TYPES.watering
} as const;

const QUANTITY = t('cultivationLog.form.serverErrors.quantity');

describe('mapCultivationLogWriteError', () => {
  it.each<[string, LogFormField, string]>([
    ['scope', 'bedId', t('cultivationLog.form.serverErrors.bedId')],
    ['bedId', 'bedId', t('cultivationLog.form.serverErrors.bedId')],
    [
      'plantInstanceId',
      'plantInstanceId',
      t('cultivationLog.form.serverErrors.plantInstanceId')
    ],
    ['plantId', 'plantId', t('cultivationLog.form.serverErrors.plantId')],
    ['type', 'type', t('cultivationLog.form.serverErrors.type')],
    ['date', 'date', t('cultivationLog.form.serverErrors.date')],
    ['notes', 'notes', t('cultivationLog.form.serverErrors.notes')],
    ['details.amountLiters', 'liters', QUANTITY],
    ['details.yieldGrams', 'grams', QUANTITY],
    [
      'details.product',
      'product',
      t('cultivationLog.form.serverErrors.product')
    ],
    ['details.method', 'method', t('cultivationLog.form.serverErrors.method')],
    ['details.amount', 'amount', QUANTITY],
    ['details.concentration', 'concentration', QUANTITY],
    ['details.kind', 'kind', t('cultivationLog.form.serverErrors.kind')],
    [
      'details.intensity',
      'intensity',
      t('cultivationLog.form.serverErrors.intensity')
    ],
    [
      'details.material',
      'material',
      t('cultivationLog.form.serverErrors.material')
    ],
    ['details.target', 'target', t('cultivationLog.form.serverErrors.target')],
    [
      'details.anomalySlug',
      'anomalySlug',
      t('cultivationLog.form.serverErrors.anomalySlug')
    ],
    [
      'plantInstanceIds',
      'cropKey',
      t('cultivationLog.form.serverErrors.plantInstanceIds')
    ],
    [
      'plantInstanceIds.0',
      'cropKey',
      t('cultivationLog.form.serverErrors.plantInstanceIds')
    ]
  ])('sends the key %s to the field %s', (key, field, text) => {
    expect(
      mapCultivationLogWriteError(
        rejected({ [key]: SERVER_TEXT }),
        BED_WATERING
      )
    ).toEqual({
      kind: 'invalid',
      errors: { [field]: { server: text } }
    });
  });

  it.each<[string, LogFormField]>([
    ['details.product.gardenInputSlug', 'product'],
    ['details.product.name', 'product'],
    ['details.amount.value', 'amount'],
    ['details.amount.unit', 'amount'],
    ['details.concentration.value', 'concentration'],
    ['details.concentration.unit', 'concentration']
  ])('sends the child key %s to the field %s', (key, field) => {
    const failure = mapCultivationLogWriteError(
      rejected({ [key]: SERVER_TEXT }),
      BED_WATERING
    );

    expect(failure.kind === 'invalid' && Object.keys(failure.errors)).toEqual([
      field
    ]);
  });

  it.each([
    [LOG_TYPES.fertilization, 'method'],
    [LOG_TYPES.soilPreparation, 'soilMethod']
  ] as const)(
    'sends a rejected method of a %s to the field %s',
    (type, field) => {
      expect(
        mapCultivationLogWriteError(
          rejected({ 'details.method': SERVER_TEXT }),
          { ...BED_WATERING, type }
        )
      ).toEqual({
        kind: 'invalid',
        errors: {
          [field]: { server: t(`cultivationLog.form.serverErrors.${field}`) }
        }
      });
    }
  );

  it('keeps the litres apart from the amount', () => {
    const failure = mapCultivationLogWriteError(
      rejected({
        'details.amountLiters': SERVER_TEXT,
        'details.amountX': SERVER_TEXT
      }),
      BED_WATERING
    );

    expect(failure).toEqual({
      kind: 'invalid',
      errors: { liters: { server: QUANTITY } }
    });
  });

  it('gives the general warning for an unknown key', () => {
    expect(
      mapCultivationLogWriteError(
        rejected({ 'details.colour': SERVER_TEXT }),
        BED_WATERING
      )
    ).toEqual({ kind: 'invalid', errors: {} });
    expect(mapCultivationLogWriteError(status(400), BED_WATERING)).toEqual({
      kind: 'invalid',
      errors: {}
    });
  });

  it('asks to check whether the crop was in a bed on that day', () => {
    expect(
      mapCultivationLogWriteError(rejected({ date: SERVER_TEXT }), {
        ...BED_WATERING,
        scope: LOG_SCOPES.instance
      })
    ).toEqual({
      kind: 'invalid',
      errors: {
        date: { server: t('cultivationLog.form.serverErrors.cropDate') }
      }
    });
  });

  it.each([
    ['bed', 'bedId'],
    ['crops', 'cropKey'],
    ['instance', 'plantInstanceId']
  ] as const)('tells a missing %s apart by its scope', (scope, field) => {
    expect(
      mapCultivationLogWriteError(status(404), { ...BED_WATERING, scope })
    ).toEqual({
      kind: 'missing',
      field
    });
  });

  it.each([
    ['a conflict', status(409), 'conflict'],
    ['an expired session', status(401), 'session'],
    ['a server failure', status(503), 'unconfirmed'],
    [
      'a lost connection',
      new NetworkError(new TypeError('offline')),
      'unconfirmed'
    ],
    ['another refusal', status(403), 'failed'],
    ['an unexpected error', new Error(SERVER_TEXT), 'failed']
  ])('classifies %s', (_case, error, kind) => {
    expect(mapCultivationLogWriteError(error, BED_WATERING)).toEqual({ kind });
  });

  it('never shows a text of the server', () => {
    const failure = mapCultivationLogWriteError(
      rejected({
        scope: SERVER_TEXT,
        date: SERVER_TEXT,
        'details.product.name': SERVER_TEXT,
        'details.colour': SERVER_TEXT
      }),
      { ...BED_WATERING, scope: LOG_SCOPES.instance }
    );

    expect(JSON.stringify(failure)).not.toContain(SERVER_TEXT);
  });
});
