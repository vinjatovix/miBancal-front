export const DEFAULT_TIMEOUT_MS = 15_000;
export const MUTATION_TIMEOUT_MS = 45_000;

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function defaultTimeoutFor(method?: string): number {
  return method && MUTATION_METHODS.has(method.toUpperCase())
    ? MUTATION_TIMEOUT_MS
    : DEFAULT_TIMEOUT_MS;
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'AbortError'
  );
}

function combineSignals(
  timeoutSignal: AbortSignal,
  customSignal?: AbortSignal | null
): { signal: AbortSignal; cleanup: () => void } {
  if (!customSignal) {
    return { signal: timeoutSignal, cleanup: () => {} };
  }
  if (typeof AbortSignal.any === 'function') {
    return {
      signal: AbortSignal.any([customSignal, timeoutSignal]),
      cleanup: () => {}
    };
  }
  const controller = new AbortController();
  const onAbort = () => {
    const reason = customSignal.aborted
      ? customSignal.reason
      : timeoutSignal.reason;
    controller.abort(reason);
  };
  if (customSignal.aborted || timeoutSignal.aborted) {
    onAbort();
    return { signal: controller.signal, cleanup: () => {} };
  }
  customSignal.addEventListener('abort', onAbort, { once: true });
  timeoutSignal.addEventListener('abort', onAbort, { once: true });
  return {
    signal: controller.signal,
    cleanup: () => {
      customSignal.removeEventListener('abort', onAbort);
      timeoutSignal.removeEventListener('abort', onAbort);
    }
  };
}

export function resolveSignal(
  timeoutMs: number,
  customSignal?: AbortSignal | null
): { signal?: AbortSignal; cleanup: () => void } {
  if (timeoutMs <= 0) {
    return { signal: customSignal ?? undefined, cleanup: () => {} };
  }
  if (typeof AbortSignal.timeout === 'function') {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    return combineSignals(timeoutSignal, customSignal);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(
      new DOMException(
        'The operation was aborted due to timeout',
        'TimeoutError'
      )
    );
  }, timeoutMs);
  const combined = combineSignals(controller.signal, customSignal);
  return {
    signal: combined.signal,
    cleanup: () => {
      clearTimeout(timer);
      combined.cleanup();
    }
  };
}
