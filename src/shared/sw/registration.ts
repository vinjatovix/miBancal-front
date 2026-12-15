import { useRegisterSW } from 'virtual:pwa-register/react';

export const SW_UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export interface SWUpdateState {
  needRefresh: boolean;
  updateServiceWorker: (reloadPage?: boolean) => Promise<void>;
}

const watchedRegistrations = new WeakSet<ServiceWorkerRegistration>();

function checkForUpdate(registration: ServiceWorkerRegistration): void {
  if (!navigator.onLine) return;
  registration.update().catch(() => undefined);
}

export function watchForServiceWorkerUpdates(
  registration: ServiceWorkerRegistration | undefined
): void {
  if (!registration || watchedRegistrations.has(registration)) return;
  watchedRegistrations.add(registration);

  setInterval(() => checkForUpdate(registration), SW_UPDATE_CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate(registration);
  });
}

export function useSWUpdate(): SWUpdateState {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker
  } = useRegisterSW({
    onRegisteredSW: (_swUrl, registration) =>
      watchForServiceWorkerUpdates(registration)
  });

  return {
    needRefresh,
    updateServiceWorker
  };
}
