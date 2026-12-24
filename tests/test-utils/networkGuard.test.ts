import { render } from '@testing-library/react';
import { createElement, useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { assertNoBlockedRequests } from './networkGuard';
import { unmountAndRestoreGlobals } from './restoreGlobals';
import { API_URL, stubFetchOk } from './stubFetch';

const URL_WITHOUT_STUB = `${API_URL}/api/v1/beds`;

afterEach(unmountAndRestoreGlobals);

describe('network guard', () => {
  it.each([
    ['a path', URL_WITHOUT_STUB, undefined, `GET ${URL_WITHOUT_STUB}`],
    ['a URL', new URL(URL_WITHOUT_STUB), undefined, `GET ${URL_WITHOUT_STUB}`],
    [
      'a method',
      URL_WITHOUT_STUB,
      { method: 'delete' },
      `DELETE ${URL_WITHOUT_STUB}`
    ],
    [
      'a request',
      new Request(URL_WITHOUT_STUB, { method: 'POST' }),
      undefined,
      `POST ${URL_WITHOUT_STUB}`
    ]
  ])('rejects and reports %s', async (_name, input, init, request) => {
    await expect(fetch(input, init)).rejects.toThrow(request);

    expect(assertNoBlockedRequests).toThrow(request);
  });

  it('reports each request only once', async () => {
    await expect(fetch(URL_WITHOUT_STUB)).rejects.toThrow(TypeError);
    expect(assertNoBlockedRequests).toThrow(URL_WITHOUT_STUB);

    expect(assertNoBlockedRequests).not.toThrow();
  });

  it('ignores stubbed requests and blocks again once they are restored', async () => {
    stubFetchOk({});
    await fetch(URL_WITHOUT_STUB);
    expect(assertNoBlockedRequests).not.toThrow();

    vi.unstubAllGlobals();

    await expect(fetch(URL_WITHOUT_STUB)).rejects.toThrow(TypeError);
    expect(assertNoBlockedRequests).toThrow(URL_WITHOUT_STUB);
  });

  it('unmounts the page while its requests are still stubbed', () => {
    const fetchMock = stubFetchOk({});
    function RequestOnUnmount() {
      useEffect(
        () => () => {
          void fetch(URL_WITHOUT_STUB);
        },
        []
      );
      return null;
    }
    render(createElement(RequestOnUnmount));

    unmountAndRestoreGlobals();

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(assertNoBlockedRequests).not.toThrow();
  });
});
