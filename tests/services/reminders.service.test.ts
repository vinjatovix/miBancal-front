import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createReminder,
  deleteReminder,
  getReminder,
  getReminderPage,
  reminderEntityTag,
  updateReminder
} from '../../src/services/reminders.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../src/shared/errors/PreconditionFailedError';
import { buildCreateCropReminderRequest } from '../fixtures/reminders/buildCreateReminderRequest';
import {
  buildCompletedReminder,
  buildCropReminder,
  buildReminder,
  REMINDER_ID
} from '../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../fixtures/reminders/buildReminderPage';
import {
  API_URL,
  JSON_HEADERS,
  lastRequest,
  stubFetchError,
  stubFetchOk
} from '../test-utils/stubFetch';

const REMINDERS_URL = `${API_URL}/api/v1/reminders`;

afterEach(() => {
  vi.unstubAllGlobals();
});

async function caught(promise: Promise<unknown>): Promise<unknown> {
  return promise.catch((error: unknown) => error);
}

describe('reminderEntityTag', () => {
  it('quotes the reminder version', () => {
    expect(reminderEntityTag(buildReminder({ version: 7 }))).toBe('"7"');
  });
});

describe('getReminderPage', () => {
  it('requests the exact list URL', async () => {
    const page = buildReminderPage([buildReminder()]);
    const fetchMock = stubFetchOk(page);

    const result = await getReminderPage({
      status: 'pending',
      page: 1,
      limit: 50
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(
      `${REMINDERS_URL}?filter[status][eq]=pending&sort[scheduledDate]=asc&pagination[page]=1&pagination[limit]=50`
    );
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(result).toEqual(page);
  });

  it('rejects with ApiError on a 400', async () => {
    stubFetchError(400, { errors: { filter: 'invalid' } });

    const error = await caught(getReminderPage({ page: 1, limit: 50 }));

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).errors).toEqual({ filter: 'invalid' });
  });
});

describe('getReminder', () => {
  it('reads the full reminder without fields or include', async () => {
    const reminder = buildReminder();
    const fetchMock = stubFetchOk(reminder);

    const result = await getReminder(REMINDER_ID);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${REMINDERS_URL}/${REMINDER_ID}`);
    expect(init).toEqual({ headers: JSON_HEADERS });
    expect(result).toEqual(reminder);
  });

  it('rejects with ApiError on a 404', async () => {
    stubFetchError(404, { message: 'Not found' });

    const error = await caught(getReminder(REMINDER_ID));

    expect((error as ApiError).status).toBe(404);
  });
});

describe('createReminder', () => {
  it('posts the request body as given', async () => {
    const input = buildCreateCropReminderRequest();
    const created = buildCropReminder();
    const fetchMock = stubFetchOk(created);

    const result = await createReminder(input);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(REMINDERS_URL);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(init?.body as string)).toEqual(input);
    expect(result).toEqual(created);
  });

  it.each([
    [400, { errors: { 'plantInstanceIds.0': 'other bed' } }],
    [404, { message: 'Bed not found' }],
    [409, { message: 'Conflict' }]
  ])('rejects with ApiError on a %s', async (status, body) => {
    stubFetchError(status, body);

    const error = await caught(
      createReminder(buildCreateCropReminderRequest())
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(status);
  });
});

describe('updateReminder', () => {
  it('patches the reminder with If-Match from its version', async () => {
    const updated = buildCompletedReminder({ version: 4 });
    const fetchMock = stubFetchOk(updated);

    const result = await updateReminder(buildReminder({ version: 3 }), {
      status: 'completed'
    });

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${REMINDERS_URL}/${REMINDER_ID}`);
    expect(init?.method).toBe('PATCH');
    expect(init?.headers).toEqual({ ...JSON_HEADERS, 'If-Match': '"3"' });
    expect(JSON.parse(init?.body as string)).toEqual({ status: 'completed' });
    expect(result).toEqual(updated);
  });

  it('rejects with PreconditionFailedError on a 412', async () => {
    stubFetchError(412, { message: 'Precondition failed' });

    const error = await caught(
      updateReminder(buildReminder(), { status: 'completed' })
    );

    expect(error).toBeInstanceOf(PreconditionFailedError);
  });

  it('rejects with ApiError on a 409', async () => {
    stubFetchError(409, { message: 'Type locked' });

    const error = await caught(
      updateReminder(buildReminder(), { type: 'pruning' })
    );

    expect((error as ApiError).status).toBe(409);
  });
});

describe('deleteReminder', () => {
  it('deletes the reminder with If-Match from its version', async () => {
    const fetchMock = stubFetchOk(undefined, { 'content-length': '0' });

    await deleteReminder(buildReminder({ version: 2 }));

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${REMINDERS_URL}/${REMINDER_ID}`);
    expect(init?.method).toBe('DELETE');
    expect(init?.headers).toEqual({ ...JSON_HEADERS, 'If-Match': '"2"' });
    expect(init?.body).toBeUndefined();
  });

  it.each([
    [404, ApiError],
    [412, PreconditionFailedError]
  ])('rejects on a %s', async (status, errorClass) => {
    stubFetchError(status, { message: 'error' });

    const error = await caught(deleteReminder(buildReminder()));

    expect(error).toBeInstanceOf(errorClass);
  });
});
