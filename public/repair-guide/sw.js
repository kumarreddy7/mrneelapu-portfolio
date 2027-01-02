// Keeps the repair guide for the next visit, so that it also opens without a network.
// Questions to the handbook always go to the network and are never stored.
const STORE = 'repair-guide-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || request.headers.has('range')) return;
  event.respondWith(answer(request, url));
});

async function answer(request, url) {
  const store = await caches.open(STORE);
  // Files in /assets/ carry their version in the name, so a stored one is always right
  if (url.pathname.startsWith('/assets/')) {
    const stored = await store.match(request);
    if (stored) return stored;
  }
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) await store.put(request, response.clone());
    return response;
  } catch (error) {
    const stored = await store.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (stored) return stored;
    throw error;
  }
}
