/* MineModWatch service worker (PWA)
   アプリシェルだけをキャッシュしてオフライン起動できるようにする。
   Modrinth API等の外部通信は一切キャッシュせずネットワーク優先。
   バージョンを上げたら CACHE_NAME も上げること (古いキャッシュは activate で削除)。 */
const CACHE_NAME = 'minemodwatch-v0.10-beta-26122411';
// フォント専用キャッシュ。アプリ更新で消えないよう CACHE_NAME とは別に保持する
const FONT_CACHE = 'minemodwatch-fonts-v1';
const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=DotGothic16&display=swap';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=0.10-beta-26122411',
  './app.js?v=0.10-beta-26122411',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
      precacheFonts(),
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // Cache Storageはオリジン単位のため、同じドメインの他アプリの
        // キャッシュを消さないよう自前の接頭辞のものだけを対象にする
        keys.filter((key) => key.startsWith('minemodwatch-') && key !== CACHE_NAME && key !== FONT_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// ページ側の更新バナーで「更新」が押されたら、待機中の新SWを即有効化する
self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') self.skipWaiting();
  // ページ側が「このSWは今開いている画面より新しいか」を判定できるようbuildを返す。
  // HTMLはネットワーク優先で最新が開くため、SWだけ新しくなった初回起動で
  // 「新しいバージョンがあります」と誤って出さないための確認用
  if (event.data.type === 'GET_BUILD' && event.ports && event.ports[0]) {
    const m = /(\d+)$/.exec(CACHE_NAME);
    event.ports[0].postMessage({ build: m ? Number(m[1]) : null });
  }
});


// Google Fonts のCSSとフォントファイル (woff2) を先読みしてキャッシュする。
// 失敗してもインストール自体は止めない (初回オンライン表示時にランタイムキャッシュされる)
async function precacheFonts() {
  try {
    const cache = await caches.open(FONT_CACHE);
    const response = await fetch(FONT_CSS_URL);
    if (!response.ok) return;
    const css = await response.clone().text();
    await cache.put(FONT_CSS_URL, response);
    const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(urls.map(async (u) => {
      if (!(await cache.match(u))) await cache.add(u).catch(() => {});
    }));
  } catch (e) { /* オフライン等では無視 */ }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // フォント: CSSは stale-while-revalidate、フォントファイルはキャッシュ優先。
  // これでオフラインでも見出しフォント (DotGothic16) が変わらない
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request).then((response) => {
          if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
          return response;
        }).catch(() => cached);
        if (url.hostname === 'fonts.gstatic.com') return cached || network;
        return cached || network;
      })
    );
    return;
  }
  // 外部 (Modrinth API等) はキャッシュせずネットワーク優先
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
