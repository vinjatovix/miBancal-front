import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestAccountDeletion } from '../../src/services/users.service';
import { assertContractRequest } from './openApiContract';

function stubDeleteFetch() {
  const fetchMock = vi.fn<
    (url: string, init?: RequestInit) => Promise<Response>
  >(() => Promise.resolve(new Response(null, { status: 202 })));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('OpenAPI account deletion contract', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requestAccountDeletion sends a request declared by requestAccountDeletion', async () => {
    const fetchMock = stubDeleteFetch();

    await requestAccountDeletion();

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    await expect(
      assertContractRequest({
        req: {
          url,
          method: init?.method,
          headers: init?.headers,
          body: init?.body
        },
        strictParameters: true
      })
    ).resolves.toBeUndefined();
  });
});
