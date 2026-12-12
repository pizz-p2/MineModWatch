/* MineModWatch service worker (PWA)
   アプリシェルだけをキャッシュしてオフライン起動できるようにする。
   Modrinth API等の外部通信は一切キャッシュせずネットワーク優先。
   バージョンを上げたら CACHE_NAME も上げること (古いキャッシュは activate で削除)。 */
const CACHE_NAME = 'minemodwatch-v1.0-beta-261212-1';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=1.0-beta-261212-1',
  './app.js?v=1.0-beta-261212-1',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // 外部 (Modrinth API / CDN / フォント等) はキャッシュせずネットワーク優先
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // ページ遷移はネットワーク優先、オフライン時はキャッシュしたシェルを返す
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // 同一オリジンの静的ファイルはキャッシュ優先 (バージョン付きURLで更新される)
  event.respondWith(
    caches.match(request, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
