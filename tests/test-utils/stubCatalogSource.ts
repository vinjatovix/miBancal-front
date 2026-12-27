import { vi } from 'vitest';

export const CATALOG_API_URL = 'http://api.test';

const ONE_RECORD_LISTINGS: Readonly<Record<string, readonly unknown[]>> = {
  '/api/v1/plants': [{ id: 'plant-1', slug: 'tomate' }],
  '/api/v1/families': [{ id: 'family-1', slug: 'Solanaceae' }],
  '/api/v1/anomalies': [{ id: 'anomaly-1', slug: 'pulgon' }],
  '/api/v1/garden-inputs': [{ id: 'input-1', slug: 'purin' }]
};

export type CatalogResponder = (page: number) => Response | Promise<Response>;

export function catalogPage(
  data: readonly unknown[],
  { totalPages = 1, totalItems = data.length } = {}
): Response {
  return Response.json({ data, pagination: { totalPages, totalItems } });
}

export function stubCatalogSource(
  responders: Readonly<Record<string, CatalogResponder>> = {}
) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const page = Number(url.searchParams.get('pagination[page]'));
    const respond = responders[url.pathname];
    return respond
      ? respond(page)
      : catalogPage(ONE_RECORD_LISTINGS[url.pathname]);
  });
  const wait = vi.fn<(ms: number) => Promise<void>>(() => Promise.resolve());
  const requestsTo = (path: string) =>
    fetch.mock.calls.filter(([input]) =>
      String(input).startsWith(`${CATALOG_API_URL}${path}?`)
    );
  return { apiUrl: CATALOG_API_URL, fetch, wait, requestsTo };
}
