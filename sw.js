/* MineModWatch service worker (PWA)
   アプリシェルだけをキャッシュしてオフライン起動できるようにする。
   Modrinth API等の外部通信は一切キャッシュせずネットワーク優先。
   バージョンを上げたら CACHE_NAME も上げること (古いキャッシュは activate で削除)。 */
const CACHE_NAME = 'minemodwatch-v0.2-beta-26121337';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=0.2-beta-26121337',
  './app.js?v=0.2-beta-26121337',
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

// ページ側の更新バナーで「更新」が押されたら、待機中の新SWを即有効化する
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // 外部 (Modrinth API / CDN / フォント等) はキャッシュせずネットワーク優先
  if (url.origin !== self.location.origin) return;

  const isHtml = request.mode === 'navigate'
    || url.pathname.endsWith('/')
    || url.pathname.endsWith('.html');
  if (isHtml) {
    // HTMLはネットワーク優先 (HTTPキャッシュも迂回) なので、古いindex.htmlに
    // 固定されず新しいアセットURLをすぐ読みに行ける。オフライン時はシェルを返す
    event.respondWith(
      fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  if (url.searchParams.has('v')) {
    // バージョン付きアセット (style.css / app.js) は中身がURLで一意なのでキャッシュ優先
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
    return;
  }

  // バージョン無しファイル (manifest / アイコン等) はネットワーク優先で
  // 更新を取りこぼさず、オフライン時だけキャッシュにフォールバック
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: false }))
  );
});
