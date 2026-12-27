const scope = globalThis;

async function retire() {
  const cacheNames = await scope.caches.keys();
  await Promise.all(cacheNames.map((name) => scope.caches.delete(name)));
  await scope.registration.unregister();
  const tabs = await scope.clients.matchAll({ type: 'window' });
  await Promise.all(tabs.map((tab) => tab.navigate(tab.url)));
}

scope.addEventListener('install', () => scope.skipWaiting());
scope.addEventListener('activate', (event) => event.waitUntil(retire()));
