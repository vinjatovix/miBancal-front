import type { Plant } from '../../src/types/Plants/Plant.ts';

const PAGE_TIMEOUT_MS = 30_000;
const RETRY_WAITS_MS = [2_000, 5_000];
const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR = 500;

export interface CatalogSource {
  readonly apiUrl: string;
  readonly fetch: typeof fetch;
  readonly wait: (ms: number) => Promise<unknown>;
}

export interface ListedRecord {
  readonly id: string;
  readonly slug?: string | null;
  readonly identity?: Plant['identity'];
  readonly phenology?: Plant['phenology'];
  readonly image?: { readonly url: string };
  readonly name?: string;
  readonly description?: string;
  readonly shortDescription?: string;
  readonly resources?: readonly {
    readonly type: string;
    readonly url: string;
  }[];
}

export interface ListingPage {
  readonly records: readonly ListedRecord[];
  readonly totalPages: number;
  readonly totalItems: number;
}

export class ListingReadError extends Error {
  readonly isTemporary: boolean;

  constructor(reason: string, isTemporary = false) {
    super(reason);
    this.isTemporary = isTemporary;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isListedRecord(value: unknown): value is ListedRecord {
  if (!isObject(value)) return false;
  const { id, slug } = value;
  const hasId = typeof id === 'string' && id !== '';
  return hasId && (typeof slug === 'string' || (slug ?? null) === null);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0;
}

function parseListingPage(body: string): ListingPage | undefined {
  let content: unknown;
  try {
    content = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (!isObject(content) || !isObject(content.pagination)) return undefined;
  const { data } = content;
  const { totalPages, totalItems } = content.pagination;
  const isValid =
    Array.isArray(data) &&
    data.every(isListedRecord) &&
    isCount(totalPages) &&
    isCount(totalItems);
  return isValid ? { records: data, totalPages, totalItems } : undefined;
}

function describeNetworkError(error: unknown): string {
  if (!isObject(error)) return `network failure (${String(error)})`;
  if (error.name === 'TimeoutError')
    return `no response in ${PAGE_TIMEOUT_MS / 1000} s`;
  const origin = isObject(error.cause) ? error.cause : error;
  return `network failure (${String(origin.code ?? origin.message)})`;
}

export async function requestBody(
  source: Pick<CatalogSource, 'fetch'>,
  url: string,
  options: RequestInit = {}
): Promise<{ readonly status: number; readonly body: string }> {
  try {
    const response = await source.fetch(url, {
      ...options,
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS)
    });
    return { status: response.status, body: await response.text() };
  } catch (error) {
    throw new ListingReadError(describeNetworkError(error), true);
  }
}

async function requestPage(
  source: CatalogSource,
  url: string
): Promise<ListingPage> {
  const { status, body } = await requestBody(source, url);
  if (status !== 200) {
    throw new ListingReadError(
      `the catalog answered ${status}`,
      status === TOO_MANY_REQUESTS || status >= FIRST_SERVER_ERROR
    );
  }
  const page = parseListingPage(body);
  if (!page) throw new ListingReadError('the response has an invalid format');
  return page;
}

export async function readListingPage(
  source: CatalogSource,
  url: string
): Promise<ListingPage> {
  for (const waitMs of RETRY_WAITS_MS) {
    try {
      return await requestPage(source, url);
    } catch (error) {
      const isTemporary =
        error instanceof ListingReadError && error.isTemporary;
      if (!isTemporary) throw error;
      await source.wait(waitMs);
    }
  }
  return requestPage(source, url);
}
