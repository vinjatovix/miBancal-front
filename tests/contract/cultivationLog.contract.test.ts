import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  getCultivationLogPage,
  getLogDeletionPreview,
  recordCultivationLogEntry
} from '../../src/services/cultivationLog.service';
import {
  LOG_MULCH_MATERIALS,
  LOG_SCOPES,
  LOG_SOIL_METHODS,
  LOG_TYPES
} from '../../src/types/CultivationLog/cultivationLogValues';
import {
  buildBedHarvestEntry,
  buildCropHandoverEntry,
  buildEntryOfEachType,
  buildHandoverEntry,
  buildPrickingOutEntry,
  buildSeedlingPlantingEntry,
  buildSowingEntry,
  buildThinningEntry,
  buildTransplantEntry,
  buildTransplantSetEntry,
  LOG_BED_ID,
  LOG_CROP_ID,
  logEntryId
} from '../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildFertilizationRequest,
  buildHarvestRequest,
  buildMulchingRequest,
  buildPruningRequest,
  buildRecoveryRequest,
  buildSoilPreparationRequest,
  buildStakingRequest,
  buildTreatmentRequest,
  buildWateringRequest,
  buildWeedingRequest,
  withoutDetails
} from '../fixtures/cultivationLog/buildCultivationLogRequest';
import {
  buildEntryOfEachTypeWithRecordedNames,
  LOG_LOCATION_ID,
  RECORDED_CROPS
} from '../fixtures/cultivationLog/recordedNames';
import { omitKeys } from '../fixtures/omitKeys';
import {
  lastRequest,
  stubFetchOk,
  type FetchMock
} from '../test-utils/stubFetch';
import { assertContractRequest, validateSchema } from './openApiContract';

const REQUEST_BUILDERS = [
  ['watering', buildWateringRequest],
  ['fertilization', buildFertilizationRequest],
  ['pruning', buildPruningRequest],
  ['harvest', buildHarvestRequest],
  ['treatment', buildTreatmentRequest],
  ['recovery', buildRecoveryRequest],
  ['weeding', buildWeedingRequest],
  ['mulching', buildMulchingRequest],
  ['staking', buildStakingRequest],
  ['soil preparation', buildSoilPreparationRequest]
] as const;

const REQUESTS = REQUEST_BUILDERS.flatMap(([type, build]) => [
  { label: `${type} of a bed`, request: build('bed') },
  { label: `${type} of a crop`, request: build('instance') },
  { label: `${type} of a set of crops`, request: build(LOG_SCOPES.crops) }
]);

describe('CultivationLogEntry schema', () => {
  it.each(buildEntryOfEachType())('accepts a $type entry', (entry) => {
    expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
  });

  it.each(buildEntryOfEachTypeWithRecordedNames())(
    'accepts a $type entry with the names it recorded',
    (entry) => {
      expect(entry).toMatchObject({
        bedName: 'Bancal norte',
        locationId: LOG_LOCATION_ID,
        locationName: 'Huerto de casa',
        cropsSnapshot: RECORDED_CROPS
      });
      expect('originBedName' in entry && entry.originBedName).toBe(
        entry.type === LOG_TYPES.handover ? false : 'Semillero'
      );
      expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
    }
  );

  it('accepts the harvest of a whole bed with its species', () => {
    expect(
      validateSchema('CultivationLogEntry', buildBedHarvestEntry())
    ).toEqual([]);
  });

  it.each([
    ['departure', 'bed', buildHandoverEntry()],
    [
      'arrival',
      'instance',
      buildCropHandoverEntry({ details: { direction: 'arrival' } })
    ]
  ])(
    'accepts the %s of a handover with scope %s',
    (_direction, _scope, entry) => {
      expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
    }
  );

  it('accepts a transplant entry with only fromBedId', () => {
    const entry = buildTransplantEntry({
      details: { fromBedId: LOG_BED_ID }
    });

    expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
  });

  it('accepts a transplant entry with only toBedId', () => {
    const entry = buildTransplantEntry({
      details: { toBedId: LOG_BED_ID }
    });

    expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
  });

  it.each([
    ['sowing', buildSowingEntry],
    ['thinning', buildThinningEntry],
    ['pricking out', buildPrickingOutEntry],
    ['transplant', buildTransplantSetEntry]
  ])(
    'accepts a %s with and without the species of its plants',
    (_type, build) => {
      const named = build();
      const bare = omitKeys(named, ['cropsSnapshot']);

      expect(named.cropsSnapshot).toHaveLength(2);
      expect(validateSchema('CultivationLogEntry', named)).toEqual([]);
      expect(validateSchema('CultivationLogEntry', bare)).toEqual([]);
    }
  );

  it.each([
    ['origin', { fromBedId: LOG_BED_ID }],
    ['destination', { toBedId: LOG_BED_ID }]
  ])('accepts a pricking out that only shows its %s', (_side, details) => {
    const entry = buildPrickingOutEntry({ details });

    expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
  });

  it.each([
    ['origin', { fromBedId: LOG_BED_ID }],
    ['destination', { toBedId: LOG_BED_ID }]
  ])(
    'accepts a transplant of several plants that only shows its %s',
    (_side, details) => {
      const entry = buildTransplantSetEntry({ details });

      expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
    }
  );

  it.each([
    ['with its nursery', { nursery: 'Vivero del barrio' }],
    ['without a nursery', undefined]
  ])('accepts a planting of bought seedlings %s', (_label, details) => {
    const entry = buildSeedlingPlantingEntry({ details });

    expect(validateSchema('CultivationLogEntry', entry)).toEqual([]);
  });

  it.each([
    ['with a cursor for the next page', 'cursor-2'],
    ['without a cursor', undefined]
  ])('accepts a page %s', (_label, nextCursor) => {
    const page = buildCultivationLogPage(buildEntryOfEachType(), nextCursor);

    expect(page.pagination.nextCursor).toBe(nextCursor);
    expect(validateSchema('CultivationLogPage', page)).toEqual([]);
  });
});

describe('RecordCultivationLogEntryRequest schema', () => {
  it.each(REQUESTS)('accepts the $label', ({ request }) => {
    expect(validateSchema('RecordCultivationLogEntryRequest', request)).toEqual(
      []
    );
  });

  it.each([
    ['watering', buildWateringRequest()],
    ['pruning', buildPruningRequest()],
    ['harvest', buildHarvestRequest()],
    ['mulching', buildMulchingRequest()],
    ['soil preparation', buildSoilPreparationRequest()]
  ])('accepts a %s without details', (_label, request) => {
    const bare = withoutDetails(request);

    expect(bare).not.toHaveProperty('details');
    expect(validateSchema('RecordCultivationLogEntryRequest', bare)).toEqual(
      []
    );
  });

  it.each(LOG_MULCH_MATERIALS)('accepts a mulching with %s', (material) => {
    const request = { ...buildMulchingRequest(), details: { material } };

    expect(validateSchema('RecordCultivationLogEntryRequest', request)).toEqual(
      []
    );
  });

  it.each(LOG_SOIL_METHODS)('accepts a soil preparation by %s', (method) => {
    const request = { ...buildSoilPreparationRequest(), details: { method } };

    expect(validateSchema('RecordCultivationLogEntryRequest', request)).toEqual(
      []
    );
  });

  it('rejects a planting of bought seedlings', () => {
    const recordable = buildWeedingRequest(LOG_SCOPES.crops);
    const planting = { ...recordable, type: LOG_TYPES.seedlingPlanting };

    expect(
      validateSchema('RecordCultivationLogEntryRequest', recordable)
    ).toEqual([]);
    expect(
      validateSchema('RecordCultivationLogEntryRequest', planting)
    ).not.toEqual([]);
  });

  it('rejects empty details', () => {
    const request = { ...buildWateringRequest(), details: {} };

    expect(
      validateSchema('RecordCultivationLogEntryRequest', request)
    ).not.toEqual([]);
  });
});

describe('cultivation log service requests', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function checkLastRequest(fetchMock: FetchMock): Promise<void> {
    const { url, init } = lastRequest(fetchMock);
    return assertContractRequest({
      url,
      method: init?.method ?? 'GET',
      headers: Object.fromEntries(new Headers(init?.headers)),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      strictParameters: true
    });
  }

  it('lists with every filter and a cursor', async () => {
    const fetchMock = stubFetchOk(buildCultivationLogPage([]));

    await getCultivationLogPage({
      type: 'harvest',
      scope: 'instance',
      bedId: LOG_BED_ID,
      plantInstanceId: LOG_CROP_ID,
      permission: 'editor',
      sort: 'asc',
      cursor: 'cursor-2'
    });

    expect(lastRequest(fetchMock).url).toContain(
      'filter[permission][eq]=editor'
    );
    expect(lastRequest(fetchMock).url).toContain('pagination[cursor]=cursor-2');
    await expect(checkLastRequest(fetchMock)).resolves.toBeUndefined();
  });

  it('lists only the plantings of bought seedlings', async () => {
    const fetchMock = stubFetchOk(buildCultivationLogPage([]));

    await getCultivationLogPage({ type: LOG_TYPES.seedlingPlanting });

    expect(lastRequest(fetchMock).url).toContain(
      'filter[type][eq]=seedlingPlanting'
    );
    await expect(checkLastRequest(fetchMock)).resolves.toBeUndefined();
  });

  it.each([
    ['reads', 'GET', () => getCultivationLogEntry(logEntryId(1))],
    ['records', 'POST', () => recordCultivationLogEntry(buildHarvestRequest())]
  ])('%s one entry', async (_label, method, call) => {
    const fetchMock = stubFetchOk(buildBedHarvestEntry());

    await call();

    expect(lastRequest(fetchMock).init?.method ?? 'GET').toBe(method);
    await expect(checkLastRequest(fetchMock)).resolves.toBeUndefined();
  });

  it('deletes one entry without If-Match', async () => {
    const fetchMock = stubFetchOk(undefined);

    await deleteCultivationLogEntry(logEntryId(1));

    const { init } = lastRequest(fetchMock);
    expect(init?.method).toBe('DELETE');
    expect(new Headers(init?.headers).has('If-Match')).toBe(false);
    await expect(checkLastRequest(fetchMock)).resolves.toBeUndefined();
  });

  it('asks what a deletion can reopen and deletes reopening it', async () => {
    const fetchMock = stubFetchOk(undefined);

    await getLogDeletionPreview(logEntryId(1));
    await expect(checkLastRequest(fetchMock)).resolves.toBeUndefined();

    await deleteCultivationLogEntry(logEntryId(1), { reopensReminders: true });
    await expect(checkLastRequest(fetchMock)).resolves.toBeUndefined();
  });
});
