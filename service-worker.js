/* CAE-HOA offline app shell. This worker stores app code, never HOA records. */
const CACHE_VERSION = 'caehoa-commercial-cache-v1';
const SCOPE = self.registration.scope;
const CACHE_NAME = `${CACHE_VERSION}:${SCOPE}`;
const APP_URL = new URL('index.html', SCOPE).href;
const SCOPE_URL = new URL(SCOPE);
const DEMO_PATH = new URL('demo.html', SCOPE).pathname;
const INDEX_PATH = new URL(APP_URL).pathname;
const ASSETS = [
  {url:'https://cdn.tailwindcss.com/', mode:'no-cors'},
  {url:'https://unpkg.com/react@18/umd/react.production.min.js', mode:'cors'},
  {url:'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js', mode:'cors'},
  {url:'https://unpkg.com/@babel/standalone/babel.min.js', mode:'no-cors'},
  {url:'https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js', mode:'no-cors'}
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const app = await fetch(new Request(APP_URL, {cache:'reload'}));
      if (!app.ok || !(app.headers.get('content-type') || '').includes('text/html')) throw new Error('App shell unavailable');
      await cache.put(APP_URL, app);
      for (const asset of ASSETS) {
        const req = new Request(asset.url, {mode: asset.mode, cache:'reload'});
        const response = await fetch(req);
        if (!response.ok && response.type !== 'opaque') throw new Error(`Asset unavailable: ${asset.url}`);
        await cache.put(req, response);
      }
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => (name.startsWith('talahoa-shell-') || name.startsWith('talahoa-commercial-cache-') || name.startsWith('caehoa-commercial-cache-')) && name.endsWith(`:${SCOPE}`) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'CAEHOA_OFFLINE_STATUS' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const checks = await Promise.all([APP_URL, ...ASSETS.map(a => a.url)].map(url => cache.match(url)));
    event.ports[0].postMessage({ready: checks.every(Boolean)});
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // The sales preview is network-only and never enters the commercial cache.
  if (url.origin === SCOPE_URL.origin && url.pathname === DEMO_PATH) return;
  const commercialPage = url.origin === SCOPE_URL.origin &&
    (url.pathname === SCOPE_URL.pathname || url.pathname === INDEX_PATH);
  if (event.request.mode === 'navigate' && commercialPage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(event.request);
        if (response.ok && (response.headers.get('content-type') || '').includes('text/html')) await cache.put(APP_URL, response.clone());
        return response;
      } catch (error) {
        return (await cache.match(APP_URL)) || Response.error();
      }
    })());
    return;
  }
  if (ASSETS.some(asset => asset.url === url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(event.request)) || fetch(event.request);
    })());
  }
});
