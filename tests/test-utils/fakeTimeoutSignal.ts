export function stubTimeoutSignalWithFakeTimers() {
  return vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms: number) => {
    const controller = new AbortController();
    setTimeout(() => {
      controller.abort(
        new DOMException(
          'The operation was aborted due to timeout',
          'TimeoutError'
        )
      );
    }, ms);
    return controller.signal;
  });
}

export function stubFetchPendingUntilAbort() {
  const fetchMock = vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(
            init.signal?.reason ?? new DOMException('aborted', 'AbortError')
          );
        });
      })
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
