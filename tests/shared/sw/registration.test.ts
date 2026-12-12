import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  SW_UPDATE_CHECK_INTERVAL_MS,
  useSWUpdate,
  watchForServiceWorkerUpdates
} from '../../../src/shared/sw/registration';

const mockUpdateServiceWorker = vi.fn();
const mockUseRegisterSW = vi.fn();

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options: unknown) => mockUseRegisterSW(options)
}));

function createRegistration(): ServiceWorkerRegistration {
  return {
    update: vi.fn().mockResolvedValue(undefined)
  } as unknown as ServiceWorkerRegistration;
}

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('registration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockUseRegisterSW.mockReturnValue({
      needRefresh: [true, vi.fn()],
      updateServiceWorker: mockUpdateServiceWorker
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('provides SW update state through useSWUpdate hook', () => {
    const { result } = renderHook(() => useSWUpdate());

    expect(result.current).toEqual({
      needRefresh: true,
      updateServiceWorker: mockUpdateServiceWorker
    });
  });

  it('watches the registration once the service worker is registered', () => {
    renderHook(() => useSWUpdate());
    const registration = createRegistration();

    const { onRegisteredSW } = mockUseRegisterSW.mock.calls[0][0] as {
      onRegisteredSW: (url: string, r: ServiceWorkerRegistration) => void;
    };
    onRegisteredSW('/sw.js', registration);
    vi.advanceTimersByTime(SW_UPDATE_CHECK_INTERVAL_MS);

    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it('checks for updates periodically', () => {
    const registration = createRegistration();

    watchForServiceWorkerUpdates(registration);
    vi.advanceTimersByTime(SW_UPDATE_CHECK_INTERVAL_MS * 2);

    expect(registration.update).toHaveBeenCalledTimes(2);
  });

  it('checks for updates when the page becomes visible again', () => {
    const registration = createRegistration();

    watchForServiceWorkerUpdates(registration);
    setVisibility('hidden');
    setVisibility('visible');

    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it('skips update checks while offline', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const registration = createRegistration();

    watchForServiceWorkerUpdates(registration);
    vi.advanceTimersByTime(SW_UPDATE_CHECK_INTERVAL_MS);

    expect(registration.update).not.toHaveBeenCalled();
  });

  it('does not watch the same registration twice', () => {
    const registration = createRegistration();

    watchForServiceWorkerUpdates(registration);
    watchForServiceWorkerUpdates(registration);
    vi.advanceTimersByTime(SW_UPDATE_CHECK_INTERVAL_MS);

    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it('ignores a missing registration', () => {
    expect(() => watchForServiceWorkerUpdates(undefined)).not.toThrow();
  });
});
