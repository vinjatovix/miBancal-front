import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  completeReminder,
  correctReminderCompletion,
  getReminderCompletion,
  undoReminderCompletion
} from '../../src/services/reminderCompletion.service';
import {
  buildCompletedReminder,
  buildReminder,
  REMINDER_ID
} from '../fixtures/reminders/buildReminder';
import { API_URL, lastRequest, stubFetchOk } from '../test-utils/stubFetch';

const COMPLETION_URL = `${API_URL}/api/v1/reminders/${REMINDER_ID}/completion`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('reminder completion service', () => {
  it('sends the work with the version of the reminder', async () => {
    const fetchMock = stubFetchOk({});
    const request = { type: 'watering', date: '2026-12-09' } as const;

    await completeReminder(buildReminder({ version: 3 }), request);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(COMPLETION_URL);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({ 'If-Match': '"3"' });
    expect(JSON.parse(init?.body as string)).toEqual(request);
  });

  it('corrects the whole work with the version of the reminder', async () => {
    const fetchMock = stubFetchOk({});
    const request = { type: 'watering', date: '2026-12-08' } as const;

    await correctReminderCompletion(
      buildCompletedReminder({ version: 5 }),
      request
    );

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(COMPLETION_URL);
    expect(init?.method).toBe('PUT');
    expect(init?.headers).toMatchObject({ 'If-Match': '"5"' });
    expect(JSON.parse(init?.body as string)).toEqual(request);
  });

  it('reads what was recorded', async () => {
    const completion = { undo: 'notRecorded', entries: [] };
    const fetchMock = stubFetchOk(completion);

    await expect(getReminderCompletion(REMINDER_ID)).resolves.toEqual(
      completion
    );
    expect(lastRequest(fetchMock).url).toBe(COMPLETION_URL);
  });

  it('undoes with the version of the reminder', async () => {
    const fetchMock = stubFetchOk(buildReminder());

    await undoReminderCompletion(buildCompletedReminder({ version: 5 }));

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(COMPLETION_URL);
    expect(init?.method).toBe('DELETE');
    expect(init?.headers).toMatchObject({ 'If-Match': '"5"' });
  });
});
