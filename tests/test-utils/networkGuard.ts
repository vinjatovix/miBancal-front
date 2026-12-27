const blockedRequests: string[] = [];

function describeRequest(
  input: string | URL | Request,
  init?: RequestInit
): string {
  const isRequest = input instanceof Request;
  const method = init?.method ?? (isRequest ? input.method : 'GET');
  return `${method.toUpperCase()} ${isRequest ? input.url : input}`;
}

export function blockNetwork(): void {
  globalThis.fetch = (input, init) => {
    const request = describeRequest(input, init);
    blockedRequests.push(request);
    return Promise.reject(new TypeError(`Blocked network request: ${request}`));
  };
}

export function assertNoBlockedRequests(): void {
  const requests = blockedRequests.splice(0);
  if (requests.length === 0) return;
  throw new Error(
    `The test made requests without a stubbed fetch:\n${requests.join('\n')}`
  );
}
