import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'yaml';

import source from '../../contracts/openapi.yaml?raw';
import { exportPersonalData } from '../../src/services/users.service';
import {
  buildFallbackExportFileName,
  parseExportFileName
} from '../../src/shared/utils/personalDataExportFileName';
import {
  buildPersonalDataExport,
  buildPersonalDataExportWithOneOfEach
} from '../fixtures/users/personalDataExport';
import { assertContractRequest, validateSchema } from './openApiContract';

interface HeaderSchema {
  readonly schema: { readonly pattern: string; readonly example: string };
}

interface ContractWithHeaders {
  readonly components: {
    readonly headers: Readonly<Record<string, HeaderSchema>>;
  };
}

const dispositionHeader = (parse(source) as ContractWithHeaders).components
  .headers.PersonalDataExportDisposition;

function stubExportFetch() {
  const fetchMock = vi.fn<
    (url: string, init?: RequestInit) => Promise<Response>
  >(() =>
    Promise.resolve(
      new Response(JSON.stringify(buildPersonalDataExport()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    )
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('OpenAPI personal data export contract', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['empty lists', buildPersonalDataExport()],
    ['one item in each list', buildPersonalDataExportWithOneOfEach()]
  ])('the fixture with %s conforms to PersonalDataExport', (_, fixture) => {
    expect(validateSchema('PersonalDataExport', fixture)).toEqual([]);
  });

  it.each(
    Object.entries(buildPersonalDataExportWithOneOfEach()).filter(([, value]) =>
      Array.isArray(value)
    )
  )('the one-of-each fixture has items in %s', (_, items) => {
    expect(items).not.toHaveLength(0);
  });

  it('the one-of-each fixture lists an active and a deleted greenhouse', () => {
    const fixture = buildPersonalDataExportWithOneOfEach();

    expect(fixture.greenhouses).toHaveLength(2);
    expect(
      fixture.greenhouses.filter((item) => item.status === 'deleted')
    ).toHaveLength(1);
    expect(validateSchema('PersonalDataExport', fixture)).toEqual([]);
  });

  it('exportPersonalData sends a request declared by exportPersonalData', async () => {
    const fetchMock = stubExportFetch();

    await exportPersonalData();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    await expect(
      assertContractRequest({
        req: { url, method: init?.method, headers: init?.headers }
      })
    ).resolves.toBeUndefined();
  });

  it('the fallback file name fits the declared Content-Disposition pattern', () => {
    const header = `attachment; filename="${buildFallbackExportFileName(new Date())}"`;

    expect(header).toMatch(new RegExp(dispositionHeader.schema.pattern));
  });

  it('accepts the Content-Disposition example of the contract', () => {
    expect(parseExportFileName(dispositionHeader.schema.example)).toMatch(
      /^agro-data-export-\d{4}-\d{2}-\d{2}\.json$/
    );
  });
});
