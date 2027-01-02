import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createReminder,
  deleteReminder,
  getReminder,
  getReminderPage,
  updateReminder
} from '../../src/services/reminders.service';
import {
  completeReminder,
  correctReminderCompletion,
  getReminderCompletion,
  undoReminderCompletion
} from '../../src/services/reminderCompletion.service';
import {
  REMINDER_TYPES,
  type ReminderResolutionCode
} from '../../src/types/Reminder/Reminder';
import type { CompleteReminderRequest } from '../../src/types/Reminder/ReminderCompletion';
import {
  buildWateringEntry,
  LOG_TOMATO_ID
} from '../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildCreateCropReminderRequest,
  buildCreateReminderRequest
} from '../fixtures/reminders/buildCreateReminderRequest';
import {
  buildCompletedReminder,
  buildCropReminder,
  buildDismissedReminder,
  buildReminder,
  REMINDER_BED_ID,
  REMINDER_CROP_ID,
  REMINDER_ID
} from '../fixtures/reminders/buildReminder';
import { SECOND_TOMATO_CROP_ID } from '../fixtures/reminders/buildGardenBed';
import { buildReminderPage } from '../fixtures/reminders/buildReminderPage';
import {
  buildSystemReminder,
  type SystemCauseVariant
} from '../fixtures/reminders/buildSystemReminder';
import {
  lastRequest,
  stubFetchOk,
  type FetchMock
} from '../test-utils/stubFetch';
import {
  assertContractRequest,
  validateRequest,
  validateSchema
} from './openApiContract';

const RESOLUTION_CODES: readonly ReminderResolutionCode[] = [
  'actionLogged',
  'anomalyRecovered',
  'instanceRemoved',
  'bedRemoved',
  'bedEmptied',
  'riskSubsided'
];

const CROP_SET = [REMINDER_CROP_ID, SECOND_TOMATO_CROP_ID];

const NEW_TYPES = [
  REMINDER_TYPES.weeding,
  REMINDER_TYPES.mulching,
  REMINDER_TYPES.staking,
  REMINDER_TYPES.soilPreparation,
  REMINDER_TYPES.sowing,
  REMINDER_TYPES.thinning,
  REMINDER_TYPES.prickingOut
];

const CAUSE_VARIANTS: readonly SystemCauseVariant[] = [
  'emergenceWindow',
  'weatherRisk',
  'followUp'
];

function asJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

function checkLastRequestAgainstContract(fetchMock: FetchMock): Promise<void> {
  const { url, init } = lastRequest(fetchMock);
  return assertContractRequest({
    req: {
      url,
      method: init?.method ?? 'GET',
      headers: init?.headers,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
    }
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Reminder schema', () => {
  it.each([
    ['a bed reminder', buildReminder()],
    ['a one-plant reminder', buildCropReminder()],
    [
      'a reminder for a set of plants',
      buildCropReminder({ plantInstanceIds: CROP_SET })
    ],
    ['a completed reminder', buildCompletedReminder()],
    ['a dismissed reminder with a reason', buildDismissedReminder()],
    ['a reminder with notes', buildReminder({ notes: 'Regar por la mañana' })]
  ])('accepts %s', (_label, reminder) => {
    expect(validateSchema('Reminder', asJson(reminder))).toEqual([]);
  });

  it.each(NEW_TYPES)('accepts a bed reminder of %s', (type) => {
    expect(validateSchema('Reminder', asJson(buildReminder({ type })))).toEqual(
      []
    );
  });

  it.each(CAUSE_VARIANTS)('accepts a system reminder caused by %s', (cause) => {
    expect(
      validateSchema('Reminder', asJson(buildSystemReminder(cause)))
    ).toEqual([]);
  });

  it('accepts a system reminder moved by rain', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      deferral: { originalDate: '2026-12-08', reason: 'rain' }
    });

    expect(validateSchema('Reminder', asJson(reminder))).toEqual([]);
  });

  it.each(RESOLUTION_CODES)(
    'accepts a system reminder closed with %s',
    (resolutionCode) => {
      const reminder = buildSystemReminder('weatherRisk', { resolutionCode });

      expect(validateSchema('Reminder', asJson(reminder))).toEqual([]);
    }
  );

  it('accepts a list page of reminders', () => {
    const page = buildReminderPage([buildReminder(), buildCropReminder()]);

    expect(validateSchema('Reminder', asJson(page.data[0]))).toEqual([]);
    expect(validateSchema('PaginationResponse', page.pagination)).toEqual([]);
  });

  it.each([
    [
      'an owned reminder with locationId',
      {
        permission: 'owner' as const,
        locationId: 'a0000000-0000-0000-0000-000000000001'
      }
    ],
    [
      'a shared reminder with locationId',
      {
        permission: 'editor' as const,
        locationId: 'a0000000-0000-0000-0000-000000000002'
      }
    ],
    ['a legacy reminder without permission nor locationId', {}]
  ])('accepts %s in a list page', (_label, overrides) => {
    const reminder = buildReminder(overrides);

    expect(validateSchema('Reminder', asJson(reminder))).toEqual([]);
  });
});

describe('CreateReminder schema', () => {
  it.each([
    ['a bed reminder without notes', buildCreateReminderRequest()],
    ['a one-plant reminder with notes', buildCreateCropReminderRequest()],
    [
      'a reminder for a set of plants',
      buildCreateCropReminderRequest({ plantInstanceIds: CROP_SET })
    ]
  ])('accepts %s', (_label, request) => {
    expect(validateSchema('CreateReminder', request)).toEqual([]);
  });

  it('rejects the retired single-crop shape', () => {
    const request = {
      ...buildCreateReminderRequest(),
      scope: 'instance',
      plantInstanceId: REMINDER_CROP_ID
    };

    expect(validateSchema('CreateReminder', request)).not.toEqual([]);
  });
});

describe('UpdateReminder schema', () => {
  it.each([
    ['complete', { status: 'completed' }],
    ['dismiss without a reason', { status: 'dismissed' }],
    [
      'dismiss with a reason',
      { status: 'dismissed', dismissedReason: 'Ha llovido' }
    ],
    ['reopen', { status: 'pending' }],
    [
      'edit with cleared notes',
      { scheduledDate: '2026-12-12', type: 'pruning', notes: null }
    ]
  ])('accepts the %s body', (_label, body) => {
    expect(validateSchema('UpdateReminder', body)).toEqual([]);
  });
});

describe('reminders service requests', () => {
  it('lists the default agenda with declared parameters only', async () => {
    const fetchMock = stubFetchOk(buildReminderPage([buildReminder()]));

    await getReminderPage({ status: 'pending', page: 1, limit: 50 });

    const { url } = lastRequest(fetchMock);
    expect(validateRequest('get', url)).toEqual([]);
    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it('lists a filtered agenda with declared parameters only', async () => {
    const fetchMock = stubFetchOk(buildReminderPage([]));

    await getReminderPage({
      type: 'watering',
      bedId: REMINDER_BED_ID,
      permission: 'editor',
      scheduledFrom: '2026-12-01',
      scheduledTo: '2026-12-31',
      page: 2,
      limit: 50
    });

    const { url } = lastRequest(fetchMock);
    expect(url).toContain('filter[permission][eq]=editor');
    expect(validateRequest('get', url)).toEqual([]);
    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it('reads one reminder', async () => {
    const fetchMock = stubFetchOk(buildReminder());

    await getReminder(REMINDER_ID);

    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it('creates a reminder for a set of plants', async () => {
    const fetchMock = stubFetchOk(
      buildCropReminder({ plantInstanceIds: CROP_SET })
    );

    await createReminder(
      buildCreateCropReminderRequest({ plantInstanceIds: CROP_SET })
    );

    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it.each(NEW_TYPES)('creates a bed reminder of %s', async (type) => {
    const fetchMock = stubFetchOk(buildReminder({ type }));

    await createReminder(buildCreateReminderRequest({ type }));

    const { init } = lastRequest(fetchMock);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      type,
      scope: 'bed'
    });
    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it('updates a reminder with If-Match', async () => {
    const fetchMock = stubFetchOk(buildCompletedReminder());

    await updateReminder(buildReminder({ version: 3 }), {
      status: 'completed'
    });

    const { init } = lastRequest(fetchMock);
    expect(new Headers(init?.headers).get('If-Match')).toBe('"3"');

    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it('deletes a reminder with If-Match', async () => {
    const fetchMock = stubFetchOk(undefined, { 'content-length': '0' });

    await deleteReminder(buildReminder({ version: 2 }));

    const { init } = lastRequest(fetchMock);
    expect(new Headers(init?.headers).get('If-Match')).toBe('"2"');

    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });
});

const COMPLETED_DAY = { date: '2026-12-09' } as const;

const COMPLETIONS: readonly CompleteReminderRequest[] = [
  { type: 'watering', ...COMPLETED_DAY, notes: 'Por la tarde' },
  { type: 'pruning', ...COMPLETED_DAY },
  { type: 'weeding', ...COMPLETED_DAY },
  { type: 'staking', ...COMPLETED_DAY },
  { type: 'mulching', ...COMPLETED_DAY, details: { material: 'straw' } },
  { type: 'soilPreparation', ...COMPLETED_DAY },
  {
    type: 'fertilization',
    ...COMPLETED_DAY,
    details: { product: { name: 'Humus' }, method: 'soil' }
  },
  {
    type: 'treatment',
    ...COMPLETED_DAY,
    details: { target: 'pest', product: { name: 'Jabón potásico' } }
  },
  {
    type: 'harvest',
    ...COMPLETED_DAY,
    harvests: [{ plantId: LOG_TOMATO_ID, yieldGrams: 2000 }]
  }
];

describe('completion of a reminder', () => {
  it.each(COMPLETIONS)(
    'completes and corrects a reminder of $type with its work',
    async (request) => {
      const fetchMock = stubFetchOk({});

      await completeReminder(buildReminder({ type: request.type }), request);

      await expect(
        checkLastRequestAgainstContract(fetchMock)
      ).resolves.toBeUndefined();

      await correctReminderCompletion(
        buildCompletedReminder({ type: request.type }),
        request
      );

      await expect(
        checkLastRequestAgainstContract(fetchMock)
      ).resolves.toBeUndefined();
    }
  );

  it('reads and undoes a completion', async () => {
    const fetchMock = stubFetchOk({});

    await getReminderCompletion(REMINDER_ID);
    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();

    await undoReminderCompletion(buildCompletedReminder());
    await expect(
      checkLastRequestAgainstContract(fetchMock)
    ).resolves.toBeUndefined();
  });

  it('accepts the answers that the tests use', () => {
    expect(
      validateSchema(
        'ReminderCompletion',
        asJson({ undo: 'undoable', entries: [buildWateringEntry()] })
      )
    ).toEqual([]);
  });
});
