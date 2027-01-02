import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  getCultivationLogPage,
  getEveryCultivationLogPage,
  getLogDeletionPreview,
  recordCultivationLogEntry
} from '../../src/services/cultivationLog.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import {
  buildHarvestEntry,
  buildSeedlingPlantingEntry,
  logEntryId
} from '../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
import { buildHarvestRequest } from '../fixtures/cultivationLog/buildCultivationLogRequest';
import {
  API_URL,
  errorResponse,
  JSON_HEADERS,
  lastRequest,
  okResponse,
  requestUrls,
  stubFetchError,
  stubFetchOk,
  stubFetchSequence
} from '../test-utils/stubFetch';

const LOG_URL = `${API_URL}/api/v1/cultivation-log-entries`;
const ENTRY_ID = logEntryId(1);

afterEach(() => {
  vi.unstubAllGlobals();
});

async function caught(promise: Promise<unknown>): Promise<unknown> {
  return promise.catch((error: unknown) => error);
}

describe('cultivation log service', () => {
  it('lists the entries of the exact URL', async () => {
    const page = buildCultivationLogPage([buildHarvestEntry()], 'cursor-2');
    const fetchMock = stubFetchOk(page);

    const result = await getCultivationLogPage({
      type: 'harvest',
      cursor: 'cursor-1'
    });

    expect(lastRequest(fetchMock)).toEqual({
      url: `${LOG_URL}?filter[type][eq]=harvest&sort[date]=desc&pagination[limit]=25&pagination[cursor]=cursor-1`,
      init: { headers: JSON_HEADERS }
    });
    expect(result).toEqual(page);
  });

  it('follows the cursor until the last page', async () => {
    const first = buildCultivationLogPage(
      [buildSeedlingPlantingEntry()],
      'cursor-2'
    );
    const last = buildCultivationLogPage([
      buildSeedlingPlantingEntry({ id: logEntryId(2) })
    ]);
    const fetchMock = stubFetchSequence(okResponse(first), okResponse(last));

    const pages = await getEveryCultivationLogPage({
      type: 'seedlingPlanting',
      limit: 100
    });

    const firstUrl = `${LOG_URL}?filter[type][eq]=seedlingPlanting&sort[date]=desc&pagination[limit]=100`;
    expect(requestUrls(fetchMock)).toEqual([
      firstUrl,
      `${firstUrl}&pagination[cursor]=cursor-2`
    ]);
    expect(pages).toEqual([first, last]);
  });

  it('gives no page when one of them fails', async () => {
    const fetchMock = stubFetchSequence(
      okResponse(buildCultivationLogPage([buildHarvestEntry()], 'cursor-2')),
      errorResponse(500, { message: 'Server error' })
    );

    const error = await caught(getEveryCultivationLogPage({}));

    expect(error).toMatchObject({ status: 500 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('reads one entry without If-None-Match', async () => {
    const entry = buildHarvestEntry();
    const fetchMock = stubFetchOk(entry);

    const result = await getCultivationLogEntry(ENTRY_ID);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${LOG_URL}/${ENTRY_ID}`);
    expect(new Headers(init?.headers).has('If-None-Match')).toBe(false);
    expect(result).toEqual(entry);
  });

  it('records an entry with the given body', async () => {
    const request = buildHarvestRequest();
    const entry = buildHarvestEntry();
    const fetchMock = stubFetchOk(entry);

    const result = await recordCultivationLogEntry(request);

    expect(lastRequest(fetchMock)).toEqual({
      url: LOG_URL,
      init: {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(request)
      }
    });
    expect(result).toEqual(entry);
  });

  it('deletes an entry without If-Match nor body', async () => {
    const fetchMock = stubFetchOk(undefined);

    await deleteCultivationLogEntry(ENTRY_ID);

    const { url, init } = lastRequest(fetchMock);
    expect(url).toBe(`${LOG_URL}/${ENTRY_ID}`);
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBeUndefined();
    expect(new Headers(init?.headers).has('If-Match')).toBe(false);
  });

  it('deletes an entry and reopens what it closed', async () => {
    const fetchMock = stubFetchOk(undefined);

    await deleteCultivationLogEntry(ENTRY_ID, { reopensReminders: true });

    expect(lastRequest(fetchMock).url).toBe(
      `${LOG_URL}/${ENTRY_ID}?reopenReminders=true`
    );
  });

  it('asks which reminders a deletion can reopen', async () => {
    const preview = { reopenableReminders: [] };
    const fetchMock = stubFetchOk(preview);

    await expect(getLogDeletionPreview(ENTRY_ID)).resolves.toEqual(preview);

    expect(lastRequest(fetchMock).url).toBe(
      `${LOG_URL}/${ENTRY_ID}/deletion-preview`
    );
  });

  it.each([
    ['listing', 400, () => getCultivationLogPage({})],
    ['reading', 404, () => getCultivationLogEntry(ENTRY_ID)],
    ['recording', 400, () => recordCultivationLogEntry(buildHarvestRequest())],
    ['recording', 404, () => recordCultivationLogEntry(buildHarvestRequest())],
    ['recording', 409, () => recordCultivationLogEntry(buildHarvestRequest())],
    ['deleting', 404, () => deleteCultivationLogEntry(ENTRY_ID)]
  ])('rejects %s with the ApiError of a %i', async (_label, status, call) => {
    stubFetchError(status, { errors: { date: 'invalid' } });

    const error = await caught(call());

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status, errors: { date: 'invalid' } });
  });
});
