/* MineModWatch service worker (PWA)
   アプリシェルだけをキャッシュしてオフライン起動できるようにする。
   Modrinth API等の外部通信は一切キャッシュせずネットワーク優先。
   バージョンを上げたら CACHE_NAME も上げること (古いキャッシュは activate で削除)。 */
const CACHE_NAME = 'minemodwatch-v2.0-2612315';
// フォント専用キャッシュ。アプリ更新で消えないよう CACHE_NAME とは別に保持する
const FONT_CACHE = 'minemodwatch-fonts-v1';
const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=DotGothic16&display=swap';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=2.0-2612315',
  './app.js?v=2.0-2612315',
];
// 無くてもアプリ自体は動くもの。1つでも取得に失敗すると addAll 全体が
// 失敗してオフライン起動も更新もできなくなるため、個別に保存して失敗を許す
const APP_SHELL_OPTIONAL = [
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then(async (cache) => {
        await cache.addAll(APP_SHELL);
        await Promise.all(APP_SHELL_OPTIONAL.map((u) => cache.add(u).catch(() => {})));
      }),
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
    // 応答が返らない接続でSWのインストール自体が止まらないよう
    // タイムアウトを付ける (installのwaitUntilに入っているため)
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let response;
    try { response = await fetch(FONT_CSS_URL, { signal: controller.signal }); }
    finally { clearTimeout(timer); }
    if (!response.ok) return;
    const css = await response.clone().text();
    await cache.put(FONT_CSS_URL, response);
    const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(urls.map(async (u) => {
      if (await cache.match(u)) return;
      const c = new AbortController();
      const t2 = setTimeout(() => c.abort(), 8000);
      try {
        const r = await fetch(u, { signal: c.signal });
        if (r.ok) await cache.put(u, r);
      } catch (e) { /* 無視 */ } finally { clearTimeout(t2); }
    }));
  } catch (e) { /* オフライン等では無視 */ }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // キャッシュへの保存が終わる前にSWが止められると、古いindex.htmlだけが
  // 残ってオフラインで開けなくなることがある。保存の完了まで生かしておく
  let keepAliveDone;
  let manualKeepAlive = false;
  event.waitUntil(new Promise((resolve) => { keepAliveDone = resolve; }));
  const respond = (promise) => {
    event.respondWith(promise);
    // 保存を伴わない経路でも waitUntil を残さない。保存する経路は
    // 各所で put の完了を待ってから返すので、ここで閉じても保存は終わっている
    // (応答の裏で保存が続く経路だけ manualKeepAlive で閉じるのを遅らせる)
    promise.then(() => { if (!manualKeepAlive) keepAliveDone(); },
      () => { if (!manualKeepAlive) keepAliveDone(); });
  };
  // フォント: CSSは stale-while-revalidate、フォントファイルはキャッシュ優先。
  // これでオフラインでも見出しフォント (DotGothic16) が変わらない
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    respond((async () => {
      const cache = await caches.open(FONT_CACHE);
      const cached = await cache.match(request);
      // フォントファイルの中身はURLで一意なので、保存済みなら通信しない
      if (cached && url.hostname === 'fonts.gstatic.com') return cached;
      const network = fetch(request).then(async (response) => {
        if (response.ok || response.type === 'opaque') {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      }).catch(() => cached);
      if (cached) {
        // CSSの裏側更新が終わるまでSWを生かす (応答自体は保存済みをすぐ返す)
        manualKeepAlive = true;
        network.then(keepAliveDone, keepAliveDone);
        return cached;
      }
      return network;
    })());
    return;
  }
  // 外部 (Modrinth API等) はキャッシュせずネットワーク優先
  if (url.origin !== self.location.origin) { keepAliveDone(); return; }

  const isHtml = request.mode === 'navigate'
    || url.pathname.endsWith('/')
    || url.pathname.endsWith('.html');
  if (isHtml) {
    // HTMLはネットワーク優先 (HTTPキャッシュも迂回) なので、古いindex.htmlに
    // 固定されず新しいアセットURLをすぐ読みに行ける。オフライン時や
    // サーバーがエラーを返したときは、保存済みのシェルを返す
    respond((async () => {
      try {
        const response = await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' });
        if (response.ok) {
          const copy = response.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', copy).catch(() => {});
          return response;
        }
        const cached = await caches.match('./index.html', { ignoreSearch: true });
        return cached || response;
      } catch (e) {
        const cached = await caches.match('./index.html', { ignoreSearch: true });
        if (cached) return cached;
        throw e;
      }
    })());
    return;
  }

  if (url.searchParams.has('v')) {
    // バージョン付きアセット (style.css / app.js) は中身がURLで一意なのでキャッシュ優先
    respond((async () => {
      const cached = await caches.match(request, { ignoreSearch: false });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const copy = response.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, copy).catch(() => {});
      }
      return response;
    })());
    return;
  }

  // バージョン無しファイル (manifest / アイコン等) はネットワーク優先で
  // 更新を取りこぼさず、オフライン時だけキャッシュにフォールバック
  respond((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        const copy = response.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, copy).catch(() => {});
      }
      return response;
    } catch (e) {
      const cached = await caches.match(request, { ignoreSearch: false });
      if (cached) return cached;
      throw e;
    }
  })());
});
