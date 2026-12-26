import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ActivationWork = Promise<unknown>;
type Listener = (event: { waitUntil: (work: ActivationWork) => void }) => void;

const [loadServiceWorker] = Object.values(
  import.meta.glob('../../public/bareDomainServiceWorker.js')
);

const TAB_URLS = [
  'https://mibancal.app/plants?page=2',
  'https://mibancal.app/legal'
];

async function startServiceWorker() {
  const steps: string[] = [];
  const record =
    (step: string) =>
    async (detail = '') => {
      const name = `${step} ${detail}`.trim();
      steps.push(name);
      await new Promise((resolve) => setTimeout(resolve));
      steps.push(`${name} finished`);
    };
  const listeners = new Map<string, Listener>();
  const matchAll = vi.fn(() =>
    Promise.resolve(
      TAB_URLS.map((url) => ({ url, navigate: record('navigate') }))
    )
  );
  vi.stubGlobal('addEventListener', (type: string, listener: Listener) =>
    listeners.set(type, listener)
  );
  vi.stubGlobal('skipWaiting', record('skipWaiting'));
  vi.stubGlobal('caches', {
    keys: () => Promise.resolve(['workbox-precache', 'api-public-plants']),
    delete: record('delete')
  });
  vi.stubGlobal('registration', { unregister: record('unregister') });
  vi.stubGlobal('clients', { matchAll });
  await loadServiceWorker();

  async function dispatch(type: string): Promise<void> {
    const pending: ActivationWork[] = [];
    listeners.get(type)?.({ waitUntil: (work) => pending.push(work) });
    await Promise.all(pending);
  }

  return { dispatch, matchAll, steps };
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('bare domain service worker', () => {
  it('takes over without waiting for the open tabs to close', async () => {
    const { dispatch, steps } = await startServiceWorker();

    await dispatch('install');

    expect(steps).toEqual(['skipWaiting']);
  });

  it('waits for each step: deletes the caches, unregisters itself and reloads the open tabs', async () => {
    const { dispatch, matchAll, steps } = await startServiceWorker();

    await dispatch('activate');

    expect(steps).toEqual([
      'delete workbox-precache',
      'delete api-public-plants',
      'delete workbox-precache finished',
      'delete api-public-plants finished',
      'unregister',
      'unregister finished',
      `navigate ${TAB_URLS[0]}`,
      `navigate ${TAB_URLS[1]}`,
      `navigate ${TAB_URLS[0]} finished`,
      `navigate ${TAB_URLS[1]} finished`
    ]);
    expect(matchAll).toHaveBeenCalledExactlyOnceWith({ type: 'window' });
  });
});
