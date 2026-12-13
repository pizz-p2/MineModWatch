'use strict';

/* ================= 基本 ================= */
const API = 'https://api.modrinth.com/v2';
/* 旧サイト (minemod-hub) と同じオリジンでも保存データを引き継がないよう、
   MineModWatch専用の新しい名前空間を使う。旧キー (minemodhub.*) は読まない。 */
const LS_KEY = 'minemodwatch.v1.state';
const VERSION_LABEL = 'v0.3 (β) (build:26121344)';

/* iPad判定 (一括ダウンロード可否判定と同じ方式):
   iPadのSafariは Macintosh と名乗るがタッチポイントが複数ある */
const IS_IPAD = /iPad/.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
if (IS_IPAD) document.documentElement.classList.add('is-ipad');

/* PC判定 (一括ダウンロードのPCのみ判定と同じ考え方: OS/UA＋タッチポイント数)。
   スマホ・タブレットは除外し、iPadはマウス接続時も除外する。
   Windowsのタッチ対応ノートPCは、タッチポイントがあってもPCとして扱う。 */
const IS_MOBILE = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Windows Phone|Silk|Kindle|Mobile/i
  .test(navigator.userAgent)
  || !!(navigator.userAgentData && navigator.userAgentData.mobile);
const IS_PC = !IS_IPAD && !IS_MOBILE;
if (!IS_PC) document.documentElement.classList.add('is-not-pc');

const REC_CANDIDATES = [
  { slug: 'appleskin', desc: '満腹度と隠し飽和度を数値・バーで見える化する。', merit: '食料の無駄食いを減らしてサバイバルの食料管理が楽になる。' },
  { slug: 'jade', desc: '見ているブロックやモブの情報をその場で表示する。', merit: '初見のブロックやモブの正体がすぐ分かって探索が安全になる。' },
  { slug: 'xaeros-minimap', desc: '画面の隅に小さなミニマップを表示する表示系MOD。', merit: '拠点や洞窟の入口を見失いにくくなる。' },
  { slug: 'journeymap', desc: '歩いた場所を地図として記録・表示する。', merit: '遠征のルートを振り返れて、迷子対策になる。' },
  { slug: 'xaeros-world-map', desc: '全画面のワールドマップを表示する。', merit: '地形全体を把握して次の探索先を決めやすい。' },
  { slug: 'mouse-tweaks', desc: 'ドラッグでのアイテム移動などマウス操作を快適にする。', merit: 'チェスト整理やクラフトの手間が大きく減る。' },
  { slug: 'inventory-profiles-next', desc: 'インベントリの自動整理・並び替えができる。', merit: '帰宅後の荷物整理がワンクリックで終わる。' },
  { slug: 'jei', desc: 'アイテムのレシピと使い道をゲーム内で検索できる。', merit: 'クラフトのたびにWikiを開かなくて済む。' },
  { slug: 'shulkerboxtooltip', desc: 'シュルカーボックスの中身を置かずにプレビューできる。', merit: '運搬中の箱を開け直す手間がなくなる。' },
  { slug: 'clumps', desc: '経験値オーブを1つにまとめて処理を軽くする。', merit: 'トラップで経験値を集めるときのカクつきが減る。' },
  { slug: 'controlling', desc: 'キー設定を検索でき、競合も分かるようにする。', merit: 'MODが増えてもキー競合で困らなくなる。' },
  { slug: 'sodium', desc: '描画を最適化してFPSを大きく改善する軽量化MOD。', merit: '重い拠点やファームでも快適に遊べる。' },
  { slug: 'lithium', desc: 'ゲーム内部の処理を最適化してTPSを改善する。', merit: '装置が多いワールドでも処理落ちしにくい。' },
  { slug: 'ferrite-core', desc: 'メモリ使用量を削減する軽量化MOD。', merit: 'MODをたくさん入れてもメモリ不足になりにくい。' },
  { slug: 'entity-culling', desc: '見えていないエンティティの描画を省略して軽くする。', merit: '拠点周りにモブやアイテムが多くても重くなりにくい。' },
  { slug: 'immediatelyfast', desc: 'テキストやUIなどの描画を高速化する。', merit: 'インベントリや看板が多い場所での表示が軽くなる。' },
];

const LOADER_LINKS = {
  fabric: 'https://fabricmc.net/use/installer/',
  quilt: 'https://quiltmc.org/en/install/',
  neoforge: 'https://neoforged.net/',
  forge: 'https://files.minecraftforge.net/',
};

const $ = (id) => document.getElementById(id);
const els = {
  presetSwitch: $('presetSwitch'), presetSwitchBtn: $('presetSwitchBtn'),
  presetSwitchName: $('presetSwitchName'), presetSwitchIcon: $('presetSwitchIcon'),
  presetMenu: $('presetMenu'), presetMeta: $('presetMeta'),
  tabNav: $('tabNav'), tabPill: $('tabPill'), tabbarShell: $('tabbarShell'), offlineIndicator: $('offlineIndicator'),
  subPanel: $('subPanel'), subColumn: $('subColumn'), subPill: $('subPill'),
  derivWarn: $('derivWarn'),
  version: $('gameVersion'), loader: $('loader'), loaderLink: $('loaderLink'),
  floatCheck: $('floatCheckBtn'), sumCount: $('sumCount'), sumTarget: $('sumTarget'),
  xpFill: $('xpFill'), xpTicks: $('xpTicks'), sumPctOk: $('sumPctOk'), sumPctNg: $('sumPctNg'),
  checkNote: $('checkNote'), grid: $('modGrid'), listEmpty: $('listEmpty'),
  segOkCount: $('segOkCount'), segNgCount: $('segNgCount'),
  bundleBtn: $('bundleBtn'), bundleNote: $('bundleNote'), bundlePanel: $('bundlePanel'),
  addForm: $('addForm'), addInput: $('addInput'), searchResults: $('searchResults'), message: $('message'),
  manageList: $('manageList'), manageCollapse: $('manageCollapse'), manageToggle: $('manageToggle'),
  manageCount: $('manageCount'), presetList: $('presetList'), presetAddBtn: $('presetAddBtn'),
  presetExportAllBtn: $('presetExportAllBtn'), presetImportFile: $('presetImportFile'),
  presetIoMessage: $('presetIoMessage'),
  importFiles: $('importFiles'), importFolder: $('importFolder'), importReview: $('importReview'),
  importSection: $('importSection'), importNote: $('importNote'),
  themeDropdown: $('themeDropdown'), themeBtn: $('themeBtn'), themeBtnText: $('themeBtnText'),
  themeBtnIcon: $('themeBtnIcon'), themeMenu: $('themeMenu'),
  recGrid: $('recGrid'), recDateTitle: $('recDateTitle'),
  laterGrid: $('laterGrid'), laterEmpty: $('laterEmpty'),
  calGrid: $('calGrid'), calTitle: $('calTitle'), calPrev: $('calPrev'), calNext: $('calNext'),
  pastGrid: $('pastGrid'), pastDateTitle: $('pastDateTitle'),
  homeContent: $('homeContent'),
  overlayRoot: $('overlayRoot'), menuRoot: $('menuRoot'),
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
const ICON_EMOJI = {'anvil':'🔨','arrow-left':'⬅️','arrow-right':'➡️','book':'📖','branch':'🔀','calendar':'📅','check':'✅','chest':'📦','clock':'🕐','compass':'🧭','copy':'📋','crafting':'🛠️','cross':'❌','device':'📱','diamond':'💎','dots':'⋯','download':'⬇️','edit':'✏️','enderpearl':'🔮','eye':'👀','folder':'📁','gear':'⚙️','home':'🏠','info':'ℹ️','layers':'🗂️','link':'🔗','list':'📋','map':'🗺️','moon':'🌙','package':'📦','pickaxe':'⛏️','plus':'➕','potion':'🧪','redstone':'🔴','refresh':'🔄','search':'🔍','shield':'🛡️','sparkles':'✨','star':'⭐','sun':'☀️','sword':'⚔️','tag':'🏷️','trash':'❌','upload':'⬆️','warn':'⚠️','wrench':'🔧'};
function icon(name, cls) { return `<span class="ic ${cls || ''}" aria-hidden="true">${ICON_EMOJI[name] || '❓'}</span>`; }
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

/* ================= 状態 ================= */
function defaultState() {
  return {
    presets: [], // 初期プリセットは作らない。ユーザーが追加・選択するまで未選択
    activeId: null,
    version: '', loader: 'fabric',
    later: [],
    results: { target: '', checkedAt: null, bySlug: {} }, // 前回チェック結果 (localStorageに保存して次回も表示)
    tab: 'home', segment: 'unsupported', recView: 'today',
    theme: 'light', // 'light' (既定) | 'dark' | 'system' (デバイスに合わせる)
  };
}
/* 旧バージョンの保存データや欠けたフィールドでも初期化が落ちないよう正規化する */
const LOADERS = ['fabric', 'quilt', 'neoforge', 'forge'];
function normalizeState(v) {
  const s = Object.assign(defaultState(), (v && typeof v === 'object') ? v : {});
  // state.version / state.loader は「現在の対象」の鏡。プリセット未選択時の既定値も兼ねる
  s.version = typeof s.version === 'string' ? s.version : '';
  if (!LOADERS.includes(s.loader)) s.loader = 'fabric';
  const presets = Array.isArray(s.presets) ? s.presets.filter((p) => p && typeof p === 'object') : [];
  s.presets = presets.map((p) => ({
    id: typeof p.id === 'string' && p.id ? p.id : uid(),
    name: typeof p.name === 'string' && p.name ? p.name : 'プリセット',
    mods: Array.isArray(p.mods) ? [...new Set(p.mods.filter((m) => typeof m === 'string' && m))] : [],
    parentId: typeof p.parentId === 'string' ? p.parentId : null,
    notInstalled: (p.notInstalled && typeof p.notInstalled === 'object' && !Array.isArray(p.notInstalled)) ? p.notInstalled : {},
    // 対象はプリセットごと。旧データ (対象なし) は当時の全体設定を引き継ぐ
    version: typeof p.version === 'string' && p.version ? p.version : s.version,
    loader: LOADERS.includes(p.loader) ? p.loader : s.loader,
  }));
  const ids = new Set(s.presets.map((p) => p.id));
  for (const p of s.presets) if (!ids.has(p.parentId) || p.parentId === p.id) p.parentId = null;
  // 未選択は正規の状態。保存値が無効でも先頭を勝手に選ばず、選択を促す
  if (!ids.has(s.activeId)) s.activeId = null;
  const active = s.presets.find((p) => p.id === s.activeId);
  if (active) { s.version = active.version; s.loader = active.loader; }
  s.later = Array.isArray(s.later) ? s.later.filter((x) => typeof x === 'string') : [];
  const bySlug = (s.results && typeof s.results === 'object' && s.results.bySlug && typeof s.results.bySlug === 'object')
    ? s.results.bySlug : {};
  for (const k of Object.keys(bySlug)) {
    const r = bySlug[k];
    if (!r || typeof r !== 'object') { delete bySlug[k]; continue; }
    r.supported = !!r.supported;
    r.deps = Array.isArray(r.deps) ? r.deps.filter((d) => d && d.id) : [];
    if (!r.file || typeof r.file !== 'object') r.file = null;
  }
  s.results = {
    target: (s.results && typeof s.results.target === 'string') ? s.results.target : '',
    checkedAt: (s.results && typeof s.results.checkedAt === 'number' && s.results.checkedAt > 0) ? s.results.checkedAt : null,
    bySlug,
  };
  if (!['home', 'rec', 'list', 'settings'].includes(s.tab)) s.tab = 'home';
  if (!['supported', 'unsupported'].includes(s.segment)) s.segment = 'unsupported';
  if (!['today', 'later', 'past'].includes(s.recView)) s.recView = 'today';
  delete s.tabCenter; // 旧バージョンの不要な設定を掃除
  // 旧形式の 'light' / 'dark' はそのまま対応する選択肢へ移行される
  if (!['light', 'dark', 'system'].includes(s.theme)) s.theme = 'light';
  return s;
}
function loadState() {
  try {
    const v = JSON.parse(localStorage.getItem(LS_KEY));
    if (v && Array.isArray(v.presets)) return normalizeState(v); // 0件も保存済み状態として尊重
  } catch { /* fallthrough */ }
  // 保存が無ければプリセット0件の初期状態。旧サイトの保存データは移行しない
  return normalizeState(defaultState());
}
let state = loadState();
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* 保存失敗で画面を落とさない */ } }

function activePreset() { return state.presets.find((p) => p.id === state.activeId) || null; }
/* 対象 (Minecraftバージョン＋ローダー) はプリセットごとに保持する。
   state.version / state.loader は現在の対象の鏡で、未選択時は前回値を既定として保持する。 */
function presetTargetLabel(p) { return `Minecraft ${p.version || '…'} / ${p.loader}`; }
function syncTargetSelectors() {
  if (els.version && [...els.version.options].some((o) => o.value === state.version)) els.version.value = state.version;
  if (els.loader) els.loader.value = state.loader;
  if (els.loaderLink) els.loaderLink.href = LOADER_LINKS[state.loader] || LOADER_LINKS.fabric;
}
function syncTargetFromActive() {
  const p = activePreset();
  if (p && (state.version !== p.version || state.loader !== p.loader)) {
    state.version = p.version;
    state.loader = p.loader;
    recCache = {};
  }
  syncTargetSelectors();
}
function setActivePreset(id) {
  state.activeId = id;
  syncTargetFromActive();
}
/* 対象セレクタの変更を現在のプリセットにも保存する */
function applyTargetToActive() {
  const p = activePreset();
  if (p) { p.version = state.version; p.loader = state.loader; }
}
function hasPresets() { return state.presets.length > 0; }
function presetById(id) { return state.presets.find((p) => p.id === id) || null; }
function refreshPresetViews() {
  syncTargetSelectors();
  renderHome();
  renderList();
  renderSettings();
}
/* プリセット未選択/無しでも共通で使う導線ボタン */
function presetPromptButtons({ includeImport = true, includeSearch = false } = {}) {
  const btns = [];
  if (hasPresets()) {
    btns.push(`<button class="btn btn-green" data-preset-action="select">${icon('chest')}プリセットを選択</button>`);
    btns.push(`<button class="btn" data-preset-action="add">${icon('plus')}プリセットを追加</button>`);
  } else {
    btns.push(`<button class="btn btn-green" data-preset-action="add">${icon('plus')}プリセットを追加</button>`);
    if (includeImport && IS_PC) btns.push(`<button class="btn" data-preset-action="import">${icon('folder')}modsフォルダから取り込む</button>`);
  }
  if (includeSearch) btns.push(`<button class="btn" data-preset-action="search">${icon('search')}個別にMODを調べる</button>`);
  return `<div class="preset-prompt-btns">${btns.join('')}</div>`;
}
function presetPromptHtml({ includeImport = true, includeSearch = false } = {}) {
  const none = !hasPresets();
  return `<div class="preset-prompt">
    <div class="preset-prompt-title">${icon(none ? 'chest' : 'warn')}${none ? 'プリセットがまだありません' : 'プリセットが選択されていません'}</div>
    <p class="note">${none
      ? (IS_PC
        ? 'まずはプリセットを追加してください。名前を付けて空のプリセットを作るか、modsフォルダから取り込めます。'
        : 'まずはプリセットを追加してください。名前を付けて空のプリセットを作れます。')
      : '使うプリセットを選んでください。選択するまで対応状況のチェックや一括ダウンロードはできません。'}</p>
    ${presetPromptButtons({ includeImport, includeSearch })}
  </div>`;
}
async function selectPresetFlow(title = 'プリセットを選択') {
  if (!hasPresets()) return createPresetFlow();
  const items = state.presets.map((p) => ({
    label: p.name,
    icon: p.id === state.activeId ? 'check' : (p.parentId ? 'branch' : 'chest'),
    meta: (p.id === state.activeId ? '使用中 ・ ' : '') + `全 ${effectiveMods(p).length} MOD ・ ${presetTargetLabel(p)}`,
    disabled: p.id === state.activeId,
  }));
  items.push({ label: 'プリセットを追加', icon: 'plus', meta: '新しいプリセットを作る' });
  const idx = await choiceOverlay({ title, items });
  if (idx === -1) return null;
  if (idx === state.presets.length) return createPresetFlow();
  const preset = state.presets[idx];
  setActivePreset(preset.id);
  save();
  refreshPresetViews();
  return preset;
}
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-preset-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.presetAction;
  if (action === 'add') await createPresetFlow();
  else if (action === 'select') await selectPresetFlow();
  else if (action === 'import') {
    setTab('settings');
    requestAnimationFrame(() => {
      const target = $('importSection');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  } else if (action === 'search') {
    setTab('home');
    requestAnimationFrame(() => {
      const input = $('modSearchInput');
      if (input) { input.scrollIntoView({ behavior: 'smooth', block: 'center' }); input.focus(); }
    });
  }
});

/* 派生: 祖先チェーン (自分→親→…), 深さ上限5 */
function presetChain(preset) {
  const chain = [];
  let cur = preset;
  const seen = new Set();
  while (cur && !seen.has(cur.id) && chain.length < 6) {
    seen.add(cur.id);
    chain.push(cur);
    cur = cur.parentId ? presetById(cur.parentId) : null;
  }
  return chain;
}
/* 実効MOD: [{slug, owner}] 祖先側が先 */
function effectiveMods(preset) {
  const chain = presetChain(preset).slice().reverse();
  const out = [];
  const seen = new Set();
  for (const p of chain) {
    for (const slug of p.mods) {
      if (!seen.has(slug)) { seen.add(slug); out.push({ slug, owner: p }); }
    }
  }
  return out;
}
function descendantsOf(id) {
  const out = [];
  const walk = (pid) => state.presets.filter((p) => p.parentId === pid).forEach((c) => { out.push(c); walk(c.id); });
  walk(id);
  return out;
}

/* ================= Modrinth API ================= */
async function api(path, opts) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  let res;
  try {
    res = await fetch(API + path, Object.assign({ headers: { Accept: 'application/json' }, signal: ctrl.signal }, opts || {}));
  } finally { clearTimeout(timer); }
  if (!res.ok) throw new Error('Modrinth API ' + res.status + ': ' + path);
  return res.json();
}
let projects = {};      // slug -> project
let projectById = {};   // id -> project
async function fetchProject(slugOrId) {
  if (projects[slugOrId]) return projects[slugOrId];
  if (projectById[slugOrId]) return projectById[slugOrId];
  const p = await api('/project/' + encodeURIComponent(slugOrId));
  projects[p.slug] = p;
  projectById[p.id] = p;
  return p;
}
function targetKey() { return state.version + '|' + state.loader; }
/* 前回チェック結果は対象が今と違っても表示する (その旨は画面に明示する)。
   一括ダウンロードなど「現在の対象のファイル」が要る処理は resultsStale() で弾く。 */
function resultFor(slug) {
  return state.results.bySlug[slug] || null;
}
function hasResults() {
  return !!state.results.target && Object.keys(state.results.bySlug).length > 0;
}
function resultsStale() {
  return hasResults() && state.results.target !== targetKey();
}
function resultsTargetLabel() {
  const [v, l] = String(state.results.target || '').split('|');
  return `Minecraft ${v || '?'} / ${l || '?'}`;
}
function checkedAtLabel() {
  if (!state.results.checkedAt) return '日時不明';
  return new Date(state.results.checkedAt).toLocaleString('ja-JP', {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const depLoaderCache = {}; // project_id|loader -> bool (そのローダー向けビルドがあるか)
async function depAppliesToLoader(projectId) {
  const key = projectId + '|' + state.loader;
  if (key in depLoaderCache) return depLoaderCache[key];
  try {
    const vs = await api(`/project/${projectId}/version?loaders=${encodeURIComponent(JSON.stringify([state.loader]))}`);
    depLoaderCache[key] = vs.length > 0;
  } catch { depLoaderCache[key] = true; }
  return depLoaderCache[key];
}

async function checkOne(slug) {
  const q = 'loaders=' + encodeURIComponent(JSON.stringify([state.loader]))
    + '&game_versions=' + encodeURIComponent(JSON.stringify([state.version]));
  const matched = await api(`/project/${encodeURIComponent(slug)}/version?${q}`);
  let versionForDeps = matched[0] || null;
  if (!versionForDeps) {
    const all = await api(`/project/${encodeURIComponent(slug)}/version`);
    versionForDeps = all[0] || null;
  }
  const deps = [];
  if (versionForDeps && Array.isArray(versionForDeps.dependencies)) {
    for (const d of versionForDeps.dependencies) {
      if (d.dependency_type !== 'required' || !d.project_id) continue;
      // 選択中ローダー向けビルドが無い前提MODは、別ローダー専用のため対象外
      if (!(await depAppliesToLoader(d.project_id))) continue;
      let depProject = null;
      try { depProject = await fetchProject(d.project_id); } catch { /* ignore */ }
      deps.push({
        id: d.project_id,
        name: depProject ? depProject.title : d.project_id,
        slug: depProject ? depProject.slug : null,
      });
    }
  }
  const f = matched[0] ? (matched[0].files.find((x) => x.primary) || matched[0].files[0]) : null;
  return {
    supported: matched.length > 0,
    versionNumber: matched[0] ? matched[0].version_number : null,
    versionType: matched[0] ? matched[0].version_type : null,
    deps,
    file: f ? { url: f.url, filename: f.filename } : null,
  };
}

/* 前提の状態: missing (リストに無い) / blocked (リスト内だが未対応) */
function depStatus(slug, eff) {
  const r = resultFor(slug);
  if (!r || !Array.isArray(r.deps) || !r.deps.length) return { missing: [], blocked: [] };
  const ids = new Set();
  for (const e of eff) { const p = projects[e.slug]; if (p) ids.add(p.id); }
  const missing = [], blocked = [];
  for (const d of r.deps) {
    if (!ids.has(d.id)) missing.push(d);
    else {
      const depEntry = eff.find((e) => projects[e.slug] && projects[e.slug].id === d.id);
      const dr = depEntry ? resultFor(depEntry.slug) : null;
      if (dr && !dr.supported) blocked.push(d);
    }
  }
  return { missing, blocked };
}
function classify(slug, eff) {
  const r = resultFor(slug);
  if (!r) return 'unchecked';
  if (r.error) return 'unsupported';
  if (!r.supported) return 'unsupported';
  return depStatus(slug, eff).blocked.length ? 'unsupported' : 'supported';
}

let checkingAll = false;
async function checkAll() {
  const preset = activePreset();
  if (!preset) { await selectPresetFlow(); return; }
  if (!state.version) { setMessage('バージョンが選択されていません'); return; }
  // 派生先の未対応警告を出すため、派生プリセットの構成も一緒にチェックする
  const slugSet = new Set(effectiveMods(preset).map((e) => e.slug));
  for (const d of descendantsOf(preset.id)) {
    for (const e of effectiveMods(d)) slugSet.add(e.slug);
  }
  checkingAll = true;
  els.floatCheck.disabled = true;
  els.floatCheck.classList.add('checking');
  els.floatCheck.querySelector('.float-check-label').textContent = 'チェック中…';
  state.results = { target: targetKey(), checkedAt: null, bySlug: {} };
  renderList();
  await Promise.all([...slugSet].map(async (slug) => {
    try { state.results.bySlug[slug] = await checkOne(slug); }
    catch { state.results.bySlug[slug] = { supported: false, versionNumber: null, versionType: null, deps: [], file: null, error: true }; }
  }));
  checkingAll = false;
  els.floatCheck.disabled = false;
  els.floatCheck.classList.remove('checking');
  els.floatCheck.querySelector('.float-check-label').textContent = 'チェック';
  state.segment = 'unsupported';
  state.results.checkedAt = Date.now(); // 次回開いたときに「前回チェック」として表示する
  save();
  renderList();
  renderHome();
}

/* ================= ZIP (store方式, CRC32) ================= */
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(data) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function zipStore(entries) {
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
  for (const e of entries) {
    const nameBytes = enc.encode(e.name);
    const crc = crc32(e.data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true);
    lh.setUint16(8, 0, true);
    lh.setUint16(10, dosTime, true);
    lh.setUint16(12, dosDate, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, e.data.length, true);
    lh.setUint32(22, e.data.length, true);
    lh.setUint16(26, nameBytes.length, true);
    lh.setUint16(28, 0, true);
    chunks.push(new Uint8Array(lh.buffer), nameBytes, e.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, 0, true);
    ch.setUint16(12, dosTime, true);
    ch.setUint16(14, dosDate, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, e.data.length, true);
    ch.setUint32(24, e.data.length, true);
    ch.setUint16(28, nameBytes.length, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), nameBytes);
    offset += 30 + nameBytes.length + e.data.length;
  }
  let centralSize = 0;
  for (const c of central) centralSize += c.length;
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true);
  eo.setUint16(8, entries.length, true);
  eo.setUint16(10, entries.length, true);
  eo.setUint32(12, centralSize, true);
  eo.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(eo.buffer)], { type: 'application/zip' });
}

/* ================= オーバーレイ / メニュー ================= */
let overlayDismiss = null; // 背景タップ/Escで閉じたとき、待ち受けているPromiseを解決する
let overlayReturnFocus = null;
function openOverlay(html, onDismiss) {
  overlayDismiss = onDismiss || null;
  overlayReturnFocus = document.activeElement;
  els.overlayRoot.innerHTML = `<div class="overlay"><div class="overlay-panel" role="dialog" aria-modal="true">${html}</div></div>`;
  const ov = els.overlayRoot.firstElementChild;
  ov.addEventListener('click', (e) => { if (e.target === ov) dismissOverlay(); });
  return ov;
}
function closeOverlay() {
  els.overlayRoot.innerHTML = '';
  overlayDismiss = null;
  if (overlayReturnFocus && overlayReturnFocus.isConnected) overlayReturnFocus.focus();
  overlayReturnFocus = null;
}
function dismissOverlay() {
  const fn = overlayDismiss;
  closeOverlay();
  if (fn) fn();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && els.overlayRoot.firstElementChild) dismissOverlay();
});

function nameOverlay({ title, initial, okLabel, extraHtml }) {
  return new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${esc(title)}</h3>
      ${extraHtml || ''}
      <input type="text" id="ovInput" value="${esc(initial || '')}">
      <div class="overlay-btns">
        <button class="btn" id="ovCancel">${icon('cross')}やめる</button>
        <button class="btn btn-green" id="ovOk">${icon('check')}${esc(okLabel || '決定')}</button>
      </div>`, () => resolve(null));
    const input = ov.querySelector('#ovInput');
    input.focus(); input.select();
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(null); });
    const ok = () => { const v = input.value.trim(); closeOverlay(); resolve(v || null); };
    ov.querySelector('#ovOk').addEventListener('click', ok);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  });
}
function confirmOverlay({ title, body, okLabel, danger }) {
  return new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${esc(title)}</h3>
      <p class="note" style="font-size:14px;color:var(--text)">${body}</p>
      <div class="overlay-btns">
        <button class="btn" id="ovCancel">${icon('cross')}やめる</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-green'}" id="ovOk">${icon(danger ? 'trash' : 'check')}${esc(okLabel || 'OK')}</button>
      </div>`, () => resolve(false));
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(false); });
    ov.querySelector('#ovOk').addEventListener('click', () => { closeOverlay(); resolve(true); });
  });
}
function choiceOverlay({ title, items, note }) {
  return new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${esc(title)}</h3>
      ${note ? `<p class="note">${esc(note)}</p>` : ''}
      <div class="choice-list">${items.map((it, i) => `
        <button class="choice-item" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
          ${icon(it.icon || 'chest')}<span>${esc(it.label)}</span>${it.meta ? `<span class="rmeta">${esc(it.meta)}</span>` : ''}
        </button>`).join('')}
      </div>
      <div class="overlay-btns"><button class="btn" id="ovCancel">${icon('cross')}やめる</button></div>`, () => resolve(-1));
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(-1); });
    ov.querySelectorAll('.choice-item').forEach((b) => {
      b.addEventListener('click', () => { closeOverlay(); resolve(Number(b.dataset.i)); });
    });
  });
}
/* メニューを閉じるときはフェードアウトさせる。閉じている最中は
   pointer-events: none (CSS .menu-closing) で、終わったらDOMから消す。
   再度開くときは閉じかけのメニューを即座に片付けてから開くので、
   フェード中でも開き直せる。 */
const MENU_CLOSE_MS = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 140;
let popMenuEl = null;
let popMenuOutsideHandler = null;
let popMenuCloseTimer = null;
function discardMenu() {
  if (popMenuCloseTimer) { clearTimeout(popMenuCloseTimer); popMenuCloseTimer = null; }
  if (popMenuOutsideHandler) {
    document.removeEventListener('click', popMenuOutsideHandler);
    popMenuOutsideHandler = null;
  }
  popMenuEl = null;
  els.menuRoot.innerHTML = '';
}
function closeMenu() {
  const menu = popMenuEl;
  if (!menu || menu.classList.contains('menu-closing')) return;
  /* 外側クリック用ハンドラは閉じる時点で必ず外す。残しておくと、
     次に「…」を押して開いた新しいメニューを、そのクリック自体で
     閉じてしまい「もう一回押しても出てこない」になる。 */
  if (popMenuOutsideHandler) {
    document.removeEventListener('click', popMenuOutsideHandler);
    popMenuOutsideHandler = null;
  }
  menu.classList.add('menu-closing');
  popMenuCloseTimer = setTimeout(() => {
    popMenuCloseTimer = null;
    if (popMenuEl === menu) { popMenuEl = null; menu.remove(); }
  }, MENU_CLOSE_MS);
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && popMenuEl && !popMenuEl.classList.contains('menu-closing')) closeMenu();
});
/* ポップメニュー (プリセットの「…」・プリセット切り替え・テーマ選択) は
   開いた位置に固定表示されるため、ページをスクロールするとアンカーの行から
   離れて画面に残ってしまう。スクロール・リサイズ・画面回転で閉じる。
   メニュー内部のスクロール (プリセット一覧など) では閉じない。
   オーバーレイは対象外。 */
function anyPopMenuOpen() {
  return !!(popMenuEl && !popMenuEl.classList.contains('menu-closing'))
    || (els.presetMenu && !els.presetMenu.hidden && !els.presetMenu.classList.contains('menu-closing'))
    || (els.themeMenu && !els.themeMenu.hidden && !els.themeMenu.classList.contains('menu-closing'));
}
/* プリセット切り替え / テーマ選択メニュー共通のフェードアウト付き開閉。
   閉じかけ (menu-closing) の間にもう一度押されたら、タイマーを止めて開き直す。 */
const menuCloseTimers = new WeakMap();
function fadeCloseMenuEl(el, onClosed) {
  if (!el || el.hidden || el.classList.contains('menu-closing')) return;
  el.classList.add('menu-closing');
  const timer = setTimeout(() => {
    menuCloseTimers.delete(el);
    el.classList.remove('menu-closing');
    el.hidden = true;
    if (onClosed) onClosed();
  }, MENU_CLOSE_MS);
  menuCloseTimers.set(el, timer);
}
function reopenMenuEl(el) {
  const timer = menuCloseTimers.get(el);
  if (timer) { clearTimeout(timer); menuCloseTimers.delete(el); }
  el.classList.remove('menu-closing');
  el.hidden = false;
}
function closeAllPopMenus() {
  closeMenu();
  closePresetMenu();
  closeThemeMenu();
}
document.addEventListener('scroll', (e) => {
  if (!anyPopMenuOpen()) return;
  const t = e.target;
  if (t && t.nodeType === 1 && t.closest && t.closest('.pop-menu, .preset-menu, .theme-menu')) return;
  closeAllPopMenus();
}, { capture: true, passive: true });
window.addEventListener('resize', () => { if (anyPopMenuOpen()) closeAllPopMenus(); });
window.addEventListener('orientationchange', () => { if (anyPopMenuOpen()) closeAllPopMenus(); });
function openMenu(anchorEl, items) {
  discardMenu();
  const r = anchorEl.getBoundingClientRect();
  const menu = document.createElement('div');
  menu.className = 'pop-menu';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = items.map((it, i) => `<button type="button" role="menuitem" data-i="${i}" class="${it.danger ? 'danger' : ''}">${icon(it.icon || 'dots')}${esc(it.label)}</button>`).join('');
  els.menuRoot.appendChild(menu);
  popMenuEl = menu;
  const mw = Math.max(200, menu.offsetWidth);
  menu.style.left = Math.max(4, Math.min(r.right - mw, window.innerWidth - mw - 4)) + 'px';
  // 画面下端ではみ出す場合はアンカーの上に開く
  const mh = menu.offsetHeight;
  menu.style.top = (r.bottom + 4 + mh > window.innerHeight && r.top - mh - 4 >= 4
    ? r.top - mh - 4 : r.bottom + 4) + 'px';
  menu.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => { closeMenu(); items[Number(b.dataset.i)].onClick(); });
  });
  popMenuOutsideHandler = (e) => {
    if (popMenuEl === menu && !menu.contains(e.target)) closeMenu();
  };
  setTimeout(() => {
    /* 開いた直後に閉じられていたら登録しない */
    if (popMenuEl === menu && popMenuOutsideHandler) {
      document.addEventListener('click', popMenuOutsideHandler);
    }
  }, 0);
  const first = menu.querySelector('button');
  if (first) first.focus({ preventScroll: true });
}


/* ================= 変更履歴 ================= */
const CHANGELOG = [
  { version: 'v0.3 (β) (build:26121344)', items: [
    'v0.3 (β) になりました',
    'オフラインのとき「● オフライン」と背景パネル付きで表示するようになりました（スマホ・iPadは下部タブバーの下の隙間に、PCは画面下にバナーで表示）',
    'オフラインのときに見出しのフォントが変わってしまう問題を修正しました（フォントをキャッシュしてオフラインでも同じ表示になります）',
    '1日3MODのおすすめに、どのプリセットの対象（Minecraftバージョン＋ローダー）にも対応していないMODを出さないようになりました（どれかのプリセットに対応しているMODだけで最大3件を表示します）',
    '起動直後のアップデート内容を、buildごとではなくバージョンごとにまとめて表示するようになりました',
    'MITライセンスを追加しました',
  ] },
  { version: 'v0.2 (β) (build:26121343)', items: [
    'MITライセンスを追加しました',
  ] },
  { version: 'v0.2 (β) (build:26121342)', items: [
    'オフライン表示の文字の後ろに背景パネルを付けて、読みやすくしました',
  ] },
  { version: 'v0.2 (β) (build:26121341)', items: [
    '1日3MODのおすすめ（今日・過去・ホーム）に、どのプリセットの対象（Minecraftバージョン＋ローダー）にも対応していないMODを出さないようになりました。候補を日付とプリセット対象で決まる順に確認し、どれかのプリセットに対応しているMODだけで最大3件を表示します（プリセットが無いときは現在の対象で判定。対応している候補が3件未満なら、その件数だけ表示します）',
    '起動直後のアップデート内容を、buildごとではなくバージョンごとにまとめて表示するようになりました（同じバージョンの複数build分は1つの見出しの下に並びます）',
  ] },
  { version: 'v0.2 (β) (build:26121340)', items: [
    'オフラインのときに見出しのフォントが変わってしまう問題を修正しました（フォントをキャッシュしてオフラインでも同じ表示になります）',
  ] },
  { version: 'v0.2 (β) (build:26121339)', items: [
    'オフラインのとき「● オフライン」と表示するようになりました（スマホ・iPadは下部タブバーの下の隙間に、PCは画面下にバナーで表示。オンラインに戻ると消えます）',
  ] },
  { version: 'v0.2 (β) (build:26121338)', items: [
    'アプリ更新バナーの文言を分かりやすくしました（「アプリの新しいバージョンがあります」「最新版に更新」）',
  ] },
  { version: 'v0.2 (β) (build:26121337)', items: [
    'ホーム画面に追加し直したりキャッシュを消したりしなくても更新できるようになりました。新しいバージョンがあると起動時やアプリに戻ったときに確認して「新しいバージョンがあります」と表示するので、「更新」を押すだけで最新版に切り替わります',
  ] },
  { version: 'v0.2 (β) (build:26121336)', items: [
    '設定の表示設定にあったタブバーの説明文を削除しました',
  ] },
  { version: 'v0.2 (β) (build:26121335)', items: [
    'アップデートしたとき、起動直後にアップデート内容（前回見たバージョンからの変更履歴）を表示するようになりました。「OK」で閉じると次回からは表示されません',
  ] },
  { version: 'v0.2 (β) (build:26121334)', items: [
    '初めて開いたときに、アプリの紹介（スプラッシュ画面）を表示するようになりました。「はじめる」で閉じると次回からは表示されません（設定の「紹介をもう一度見る」からいつでも見直せます）',
  ] },
  { version: 'v0.2 (β) (build:26121333)', items: [
    'スクロールでメニューが閉じたあと、「…」をもう一回押してもメニューが出てこない問題を修正',
    'メニューを閉じるときにフェードアウトするよう変更（スクロールで閉じるときも含め、急に消えなくなりました）',
    'PWAアイコンとファビコンを⛏️つるはし絵文字風のデザインに変更（ホーム画面アイコンも同じ絵柄です）',
  ] },
  { version: 'v0.2 (β) (build:26121332)', items: [
    'iPhoneでステータスバー付近に靄がかかる問題への対策を変更。調査の結果、edge-to-edge表示ではiOS側の上端ぼかしを消せないことが分かったため、ステータスバーを不透明な標準表示（黒文字）に切り替えました。表示領域はステータスバーの下から始まります',
    '背景グラデーションが画面上端まで届かないよう、ヘッダーの下から始まるようにし、上端の背景色はヘッダーと同色の単色に統一しました（ライト/ダーク両方）',
  ] },
  { version: 'v0.2 (β) (build:26121331)', items: [
    '設定の表示設定にあった古いタブバーの説明文を、現在のフローティング下部タブバー（スマホ・iPad・狭いPC）と左側タブ列（広いPC）の仕様に合わせて修正',
  ] },
  { version: 'v0.2 (β) (build:26121330)', items: [
    'プリセットの「…」メニューを開いたままスクロールすると、メニューだけ画面に残って行から離れてしまう問題を修正（スクロール・画面回転・リサイズでメニューを閉じるようにしました。プリセット切り替えやテーマ選択のメニューも同じです）',
  ] },
  { version: 'v0.2 (β) (build:26121329)', items: [
    '削除ボタンが見にくかったので、ゴミ箱を❌に変えて明るい背景＋濃い枠にしました（ライト/ダーク両方で目立ちます）',
    'おすすめサブタブ列がフローティング「チェック」ボタンの後ろに隠れていたのを修正（列を前面に出し、開いている間はチェックボタンを隠して3項目すべて見えるように）',
  ] },
  { version: 'v0.2 (β) (build:26121328)', items: [
    'iPhoneでステータスバー付近に靄みたいなグラデーションがかかる問題を修正（ヘッダーを単色にして上部に固定し、テーマカラーもヘッダーと同色に統一）',
    'おすすめタブの▲がタブバーの上端に浮いて見えたのを、タブの内側右上に収まる位置に修正',
    '選択中タブのピルの余白が上下で不均一だったのを均一にし、タブバー下の二重の縁も解消',
    'フローティング「チェック」ボタンが「チェック チェック」と二重表示になる問題を修正',
    'スマホ・iPadで一括ダウンロードボタンが表示されていたのを修正（パソコンでのみ表示し、それ以外では案内文を表示）',
  ] },
  { version: 'v0.2 (β) (build:26121327)', items: [
    '背景の格子模様（透明表示みたいなチェッカー柄）をやめて、ほぼ単色＋弱い縦グラデーションにしました',
    '派生プリセットのアイコンを葉っぱから分岐を表す🔀に変更しました（前提MOD・継承表示なども同じアイコンです）',
    'iPhone / iPadのPWA（ホーム画面に追加）対応を強化しました。下部タブバーをホーム／アプリ切り替えジェスチャーにかぶらない位置に上げ、上部はステータスバーにかぶらないよう余白を調整。新しいiOSでステータスバー付近に靄がかからないよう、背景とテーマカラーを単色で統一しています',
    'ホーム画面に追加したときのアイコンがiOSでも表示されるよう、PNGアイコンを埋め込みました',
  ] },
  { version: 'v0.1 (β) (build:26121324)', items: [
    'Minecraftバージョンとローダーをプリセットごとに指定できるよう変更。プリセットを切り替えると対象も切り替わり、個別MOD検索でも対象を選んでその場で再判定できます',
    'UIの装飾をスペース版に寄せました（パネルやボタンのベベル・影、背景のピクセル質感、XPバーの艶、カードのホバーなど）。全MOD対応で対応済みタブを開くと四角い紙吹雪が散ります',
    'MOD一覧の各MODカードに、Modrinthの配布ページを開く「Modrinth」リンクを追加',
    'メインタブのおすすめ表示が、選択中のサブタブ（今日のおすすめ／あとで見る／過去のおすすめ）に合わせて変わるよう変更',
    'おすすめサブタブの幅をおすすめタブの幅に合わせました',
    'スマホでもおすすめタブに▲を表示（サブタブ展開中は▼に反転）',
    'アイコンをドット絵から絵文字に戻しました',
    'MOD一覧の対応数の横にあったチェックボタンを削除（チェックはフローティングボタンとホームから）',
    'フローティング「チェック」ボタンを押したときに一瞬右へずれる問題を修正',
    '下部タブバーの各タブを横に広くし、バーいっぱいに均等に広がるよう変更',
    'MOD一覧でタブバーの少し上に、中央ぞろえの横長フローティング「チェック」ボタンを追加',
    'MOD一覧でタブ横に出ていたチェックボタンを削除（チェックはホームのボタンから）',
    '下部タブバーを左右と下に少し隙間を空けたフローティング表示にし、タブを中央ぞろえに変更',
    'つるはしアイコンを描き直し（弧を描く刃と斜めの柄で、マイクラのダイヤのつるはしらしく）',
    'ドット絵アイコンを全体的に描き直し（つるはし・歯車・リンクなど、形が分かりやすくなりました）',
    'modsフォルダ読み込みボタンはPCでのみ表示するよう変更（スマホ・iPadでは.jarファイル選択のみ）',
    '「開発者情報」に開発者の名前・紹介文とSNS（X・YouTube・TikTok・Instagram）へのリンクを追加',
    '設定の下のほうに「開発者情報」（開発者・GitHubプロフィール・リポジトリへのリンク）を追加',
    'プリセットのエクスポート／インポート（JSON）を追加。設定のプリセット管理から全件・各プリセットのメニューから1件を書き出せて、ファイルから読み込むと上書きせずに追加されます（派生関係も復元）',
    '保存データをリセットし、初期状態ではプリセットが無い状態から始まるよう変更（旧サイトの保存データは引き継ぎません）',
    'オーバーレイを画面中央（少し上寄り）表示に変更',
    '設定に「変更履歴」を追加',
    'ダークモードの見た目をスペース版（Minecraft Launcher風のマットなチャコール）に寄せ、余白・文字まわりを調整',
    'オーバーレイをEscや背景タップで閉じられるよう修正、フォーカス表示や読み上げ用のラベルなど細かいところを改善',
  ] },
];
function changelogEntriesHtml(entries) {
  return entries.map((entry) => `
      <section class="changelog-entry">
        <h4>${esc(entry.version)}</h4>
        <ul>${entry.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
      </section>`).join('');
}
function openChangelog() {
  const ov = openOverlay(`
    <h3>${icon('book')}変更履歴</h3>
    <div class="changelog-list">${changelogEntriesHtml(CHANGELOG)}
    </div>
    <div class="overlay-btns"><button type="button" class="btn" id="ovCancel">${icon('check')}閉じる</button></div>`);
  ov.querySelector('#ovCancel').addEventListener('click', closeOverlay);
  ov.querySelector('#ovCancel').focus();
}

/* ================= 初回紹介 (スプラッシュ) =================
   本体の保存データとは別のキーで「見たかどうか」だけを持つ。
   新しいキーなので、既存ユーザーもアップデート後の初回だけ1回表示される。 */
const INTRO_SEEN_KEY = 'minemodwatch.v1.introSeen';
function introSeen() {
  try { return localStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { return false; }
}
function markIntroSeen() {
  try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* 保存できない環境では毎回出る */ }
}
function openIntro() {
  const ov = openOverlay(`
    <div class="intro-head">
      <div class="intro-icon" aria-hidden="true">⛏️</div>
      <h3 class="intro-title">MineModWatch</h3>
      <p class="intro-lead">Minecraft MODの対応状況を、Modrinthでチェック</p>
      <p class="intro-desc">使いたいMODが、選んだMinecraftバージョン＋ローダーに対応しているかをまとめて確認できるツールです。アップデートのたびにMODが揃ったか、ひと目で分かります。</p>
    </div>
    <ul class="intro-features">
      <li>${icon('chest')}<span><strong>プリセット管理・派生</strong> — MODの組み合わせをプリセットとして保存。派生プリセットで構成違いも管理できます</span></li>
      <li>${icon('check')}<span><strong>対応チェック</strong> — プリセットごとにバージョンとローダーを指定して、対応済み／未対応を一括確認</span></li>
      <li>${icon('search')}<span><strong>個別検索</strong> — プリセットが無くても、MOD名やModrinth URLから対応状況をその場で調べられます</span></li>
      <li>${icon('star')}<span><strong>おすすめ</strong> — バニラを壊さないツール系MODのうち、どれかのプリセットに対応しているものを毎日最大3件紹介。あとで見る・過去のおすすめも</span></li>
      <li>${icon('download')}<span><strong>一括ダウンロード</strong> — 対応済みMODをまとめてZIPでダウンロード（パソコンのみ）</span></li>
    </ul>
    <p class="intro-dev">開発者: ぴっつ (pizz-p2)</p>
    <div class="overlay-btns intro-btns"><button type="button" class="btn btn-green intro-start" id="introStart">${icon('pickaxe')}はじめる</button></div>`,
    markIntroSeen);
  ov.classList.add('intro-overlay');
  const panel = ov.querySelector('.overlay-panel');
  if (panel) panel.classList.add('intro-panel');
  const startBtn = ov.querySelector('#introStart');
  startBtn.addEventListener('click', () => { markIntroSeen(); closeOverlay(); });
  startBtn.focus({ preventScroll: true });
}
/* ================= アップデート内容 =================
   最後に見たbuildを本体データとは別のキーに持ち、起動時に現在のbuildと
   違えば、その間の変更履歴 (CHANGELOG) を起動直後に表示する。
   CHANGELOGは新しい順なので、複数build飛ばしても新しい順のまま出せる。 */
const LAST_SEEN_BUILD_KEY = 'minemodwatch.v1.lastSeenBuild';
function buildOfVersionLabel(label) {
  const m = /build:(\d+)/.exec(label || '');
  return m ? Number(m[1]) : null;
}
const CURRENT_BUILD = buildOfVersionLabel(VERSION_LABEL);
function lastSeenBuild() {
  try {
    const v = Number(localStorage.getItem(LAST_SEEN_BUILD_KEY));
    return Number.isInteger(v) && v > 0 ? v : null;
  } catch { return null; }
}
function markBuildSeen() {
  try { localStorage.setItem(LAST_SEEN_BUILD_KEY, String(CURRENT_BUILD)); } catch { /* 保存できない環境では毎回出る */ }
}
function updateEntriesSince(lastBuild) {
  return CHANGELOG.filter((entry) => {
    const b = buildOfVersionLabel(entry.version);
    return b !== null && b > lastBuild;
  });
}
/* 起動直後のアップデート内容だけはbuildで分けず、バージョンごとにまとめる。
   例: 「v0.2 (β) (build:26121341)」と「v0.2 (β) (build:26121340)」は
   「v0.2 (β)」の見出し1つの下に項目を並べる (新しい順は維持)。
   設定の変更履歴オーバーレイは従来どおりbuildごとの表示。 */
function groupUpdateEntriesByVersion(entries) {
  const groups = [];
  const byVersion = new Map();
  for (const entry of entries) {
    const version = entry.version.replace(/\s*\(build:\d+\)\s*$/, '');
    let group = byVersion.get(version);
    if (!group) {
      group = { version, items: [] };
      byVersion.set(version, group);
      groups.push(group);
    }
    group.items.push(...entry.items);
  }
  return groups;
}
function openUpdateNotes(entries) {
  const ov = openOverlay(`
    <h3>${icon('sparkles')}アップデート内容</h3>
    <div class="changelog-list">${changelogEntriesHtml(groupUpdateEntriesByVersion(entries))}
    </div>
    <div class="overlay-btns"><button type="button" class="btn btn-green" id="ovOk">${icon('check')}OK</button></div>`,
    markBuildSeen);
  const okBtn = ov.querySelector('#ovOk');
  okBtn.addEventListener('click', () => { markBuildSeen(); closeOverlay(); });
  okBtn.focus({ preventScroll: true });
}
function maybeShowUpdateNotes() {
  const last = lastSeenBuild();
  if (last === CURRENT_BUILD) return;
  if (last === null) {
    // この機能より前からのユーザー (紹介は見済み)。全履歴は出さず最新build分だけ表示
    const entries = CHANGELOG.filter((entry) => buildOfVersionLabel(entry.version) === CURRENT_BUILD);
    if (entries.length) openUpdateNotes(entries);
    else markBuildSeen();
    return;
  }
  if (last > CURRENT_BUILD) { markBuildSeen(); return; } // ダウングレード時は表示せず現在に合わせる
  const entries = updateEntriesSince(last);
  if (entries.length) openUpdateNotes(entries);
  else markBuildSeen();
}
function maybeShowIntroOrUpdate() {
  if (!introSeen()) {
    // 初回は紹介を優先し、アップデート内容は出さない (現在buildを見た扱いにする)
    markBuildSeen();
    openIntro();
    return;
  }
  maybeShowUpdateNotes();
}

/* ================= タブ =================
   スマホ: ピルをドラッグで滑らせる一続きジェスチャー。
   横スライドでおすすめに来たらそのまま上へサブタブへ、逆も可。
   ドラッグ追従は requestAnimationFrame で1フレーム1回だけ更新し、
   移動は transform のみ (120fps / ProMotion 対応)。 */
const TABS = ['home', 'rec', 'list', 'settings'];
const REC_IDX = TABS.indexOf('rec'); // おすすめの位置 (サブタブジェスチャーの基準)
const REC_VIEWS = ['today', 'later', 'past'];
const SUB_STEP = 56; // サブタブ1段の高さ (52 + gap 4)
const pcQuery = window.matchMedia('(min-width: 820px)');
/* iPadは画面が広くてもPC表示にせず、iPhoneとほぼ同じ下部タブバー仕様にする */
const isPcLayout = () => !IS_IPAD && pcQuery.matches;
const tabBtns = [...document.querySelectorAll('.tab-btn')];
const recTabBtn = tabBtns.find((b) => b.dataset.tab === 'rec');
/* メインタブのおすすめ表示は選択中のサブタブに合わせる (アイコンもサブタブと同じ絵文字) */
const REC_TAB_LABELS = {
  today: { icon: '⭐', label: '今日のおすすめ' },
  later: { icon: '👀', label: 'あとで見る' },
  past: { icon: '📅', label: '過去のおすすめ' },
};
function syncRecTabLabel() {
  const cur = REC_TAB_LABELS[state.recView] || REC_TAB_LABELS.today;
  $('recTabIcon').textContent = cur.icon;
  $('recTabLabel').textContent = cur.label;
  recTabBtn.title = `${cur.label}（再クリックでサブタブ開閉）`;
  recTabBtn.setAttribute('aria-label', cur.label);
}
syncRecTabLabel();
const subBtns = [...document.querySelectorAll('.sub-btn')];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function setTab(tab) {
  const prevTab = state.tab;
  state.tab = tab;
  save();
  els.tabbarShell.dataset.tab = tab;
  els.floatCheck.hidden = tab !== 'list'; // フローティングチェックはMOD一覧でのみ表示
  tabBtns.forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  for (const t of TABS) $('view-' + t).hidden = t !== tab;
  const view = $('view-' + tab);
  view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
  if (isPcLayout() && prevTab === 'settings' && tab !== 'settings') {
    /* 設定から戻るときはピルを滑らせず、行き先へ瞬時に置いてからフェードイン */
    els.tabPill.classList.add('pill-no-transition');
    movePill(true);
    void els.tabPill.offsetWidth;
    els.tabPill.classList.remove('pill-no-transition');
    requestAnimationFrame(() => els.tabPill.classList.remove('pill-faded'));
  } else {
    movePill();
  }
  closePresetMenu();
  if (tab !== 'rec') hideSubColumn(true);
  if (tab === 'home') renderHome();
  if (tab === 'rec') renderRec();
  if (tab === 'list') renderList();
  if (tab === 'settings') renderSettings();
}
/* PC左タブ列でのピルY位置は上の3タブ (ホーム/おすすめ/MOD一覧) のみ。
   設定は一番下に分離し、ピルを滑らせずフェードで選択表示する */
const PC_TOP_TABS = 3;
let lastTopIdx = 0; // 設定表示中にピルを置いておく (フェードアウトした) 上タブ位置
function pcPillPositions() {
  const pos = tabBtns.slice(0, PC_TOP_TABS).map((b) => (b.offsetTop || 0) - 10);
  const ok = pos.every((y, i) => i === 0 || y > pos[i - 1]);
  return ok ? pos : pos.map((_, i) => i * SUB_STEP);
}
function pcPillY(idxFloat) {
  const pos = pcPillPositions();
  const f = clamp(idxFloat, 0, pos.length - 1);
  const lo = Math.floor(f);
  const hi = Math.min(lo + 1, pos.length - 1);
  return pos[lo] + (pos[hi] - pos[lo]) * (f - lo);
}
function pcIdxFromY(y) {
  const pos = pcPillPositions();
  if (y <= pos[0]) return 0;
  for (let i = 1; i < pos.length; i++) {
    if (y <= pos[i]) return (i - 1) + (y - pos[i - 1]) / Math.max(1, pos[i] - pos[i - 1]);
  }
  return pos.length - 1;
}
function movePill(deferFadeIn = false) {
  const idx = TABS.indexOf(state.tab);
  if (isPcLayout()) {
    const onSettings = state.tab === 'settings';
    if (!onSettings) lastTopIdx = idx;
    // 設定中はピルを直前の上タブ位置に置いたままフェードアウト (一番下へ滑らせない)
    els.tabPill.style.transform = `translate3d(0, ${pcPillY(onSettings ? lastTopIdx : idx)}px, 0)`;
    els.tabPill.classList.toggle('pill-faded', onSettings || deferFadeIn);
  } else {
    els.tabPill.classList.remove('pill-faded');
    const w = tabBtns[0].offsetWidth || 80;
    els.tabPill.style.transform = `translate3d(${idx * w}px, 0, 0)`;
  }
}
window.addEventListener('resize', movePill);
if (pcQuery.addEventListener) pcQuery.addEventListener('change', () => { hideSubColumn(false); movePill(); });

/* --- サブタブカラムの表示 / 退出アニメーション --- */
let subHideTimer = 0;
let subCloseTimer = 0; // PCホバー: 斜め移動で閉じないよう閉じるまで少し待つ
let subMode = null; // 'hover' | 'pinned' | 'drag'
let subHoverSuppressed = false;
const subShown = () => els.subColumn.classList.contains('show')
  && !els.subColumn.classList.contains('leaving');
function syncSubUi() {
  const open = subShown();
  recTabBtn.classList.toggle('sub-open', open);
  document.body.classList.toggle('sub-open', open); // 開いている間はチェックボタンを隠す (CSS側)
  recTabBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  els.subColumn.setAttribute('aria-hidden', open ? 'false' : 'true');
  subBtns.forEach((b) => { b.tabIndex = open ? 0 : -1; });
}
function showSubColumn(mode) {
  clearTimeout(subHideTimer);
  clearTimeout(subCloseTimer);
  if (mode) subMode = mode;
  els.subPanel.classList.remove('leaving');
  els.subColumn.classList.remove('leaving');
  els.subPanel.classList.add('show');
  els.subColumn.classList.add('show');
  syncSubUi();
}
function hideSubColumn(animate) {
  subMode = null;
  clearTimeout(subCloseTimer);
  subBtns.forEach((b) => b.classList.remove('hot'));
  if (!els.subColumn.classList.contains('show')) { syncSubUi(); return; }
  if (!animate) {
    els.subPanel.classList.remove('show', 'leaving');
    els.subColumn.classList.remove('show', 'leaving');
    syncSubUi();
    return;
  }
  els.subPanel.classList.add('leaving');
  els.subColumn.classList.add('leaving');
  syncSubUi();
  clearTimeout(subHideTimer);
  subHideTimer = setTimeout(() => {
    els.subPanel.classList.remove('show', 'leaving');
    els.subColumn.classList.remove('show', 'leaving');
    syncSubUi();
  }, 260);
}
function selectRecView(view) {
  state.recView = view;
  save();
  syncRecTabLabel();
  if (state.tab !== 'rec') setTab('rec');
  else renderRec();
}

/* おすすめ再タップ: 循環切り替えはせず、縦サブタブ列を開閉する (Space v4.7) */
function toggleSubColumn() {
  if (subShown() && subMode === 'pinned') {
    hideSubColumn(true);
    if (isPcLayout()) subHoverSuppressed = true; // 閉じた直後にホバーで再表示しない
    return;
  }
  if (isPcLayout()) moveSubPill(Math.max(0, REC_VIEWS.indexOf(state.recView)));
  showSubColumn('pinned');
}

/* --- タブのタップ (再タップ動作含む) --- */
let suppressClickUntil = 0;
let suppressSubClickUntil = 0;
/* タブのタップ動作。実ブラウザでは pointer capture や preventDefault の
   影響で click がボタンに届かないことがあるため、pointerup 時点の
   移動量でタップを判定してここで切り替える (click はキーボード操作用)。 */
async function handleTabTap(tab) {
  if (tab !== state.tab) { setTab(tab); return; }
  if (tab === 'rec') {
    // 再タップで縦サブタブ列を表示 / 非表示 (勝手に循環切り替えしない)
    toggleSubColumn();
  } else if (tab === 'list') {
    // 再タップでプリセット選択/切り替え。0件なら追加、未選択なら選択を促す
    await selectPresetFlow(activePreset() ? 'プリセットを切り替える' : 'プリセットを選択');
  }
}
tabBtns.forEach((b) => b.addEventListener('click', (e) => {
  // ポインタ由来の click は pointerup で処理済み。キーボード (detail=0) のみ受ける
  if (e.detail !== 0 && Date.now() < suppressClickUntil) return;
  handleTabTap(b.dataset.tab);
}));
subBtns.forEach((b) => b.addEventListener('click', (e) => {
  // ドラッグ確定直後の合成clickだけ抑制する。再タップで開いてすぐ選ぶ操作は通す
  if (e.detail !== 0 && Date.now() < suppressSubClickUntil) return;
  hideSubColumn(true);
  selectRecView(b.dataset.recview);
}));

/* --- PC: おすすめタブへのホバーでサブタブ展開、ホバーでピルが滑る --- */
function moveSubPill(idx) {
  els.subPill.style.transform = `translate3d(0, ${idx * SUB_STEP}px, 0)`;
}
function openSubHover() {
  if (!isPcLayout() || subHoverSuppressed) return;
  clearTimeout(subCloseTimer); // 戻ってきたら閉じる予約を取り消す
  moveSubPill(Math.max(0, REC_VIEWS.indexOf(state.recView)));
  if (!subShown()) showSubColumn('hover');
}
function scheduleSubClose() {
  if (!isPcLayout() || subMode !== 'hover') return;
  clearTimeout(subCloseTimer);
  // 斜めにサブタブへ移動する途中で閉じないよう、少し待ってから閉じる
  subCloseTimer = setTimeout(() => {
    if (subMode === 'hover') hideSubColumn(true);
  }, 350);
}
recTabBtn.addEventListener('mouseenter', openSubHover);
recTabBtn.addEventListener('mouseleave', scheduleSubClose);
els.subColumn.addEventListener('mouseenter', () => clearTimeout(subCloseTimer));
els.subColumn.addEventListener('mouseleave', scheduleSubClose);
els.tabNav.addEventListener('mouseleave', () => {
  subHoverSuppressed = false;
  scheduleSubClose();
});
subBtns.forEach((b, i) => b.addEventListener('mouseenter', () => {
  if (!isPcLayout()) return;
  clearTimeout(subCloseTimer);
  moveSubPill(i);
  subBtns.forEach((x) => x.classList.toggle('hot', x === b));
}));
/* キーボード: おすすめにフォーカスで展開、サブタブ内は上下キーで移動、Escで閉じる */
recTabBtn.addEventListener('focus', openSubHover);
tabBtns.filter((b) => b !== recTabBtn).forEach((b) => b.addEventListener('focus', () => {
  if (isPcLayout() && subMode === 'hover') hideSubColumn(true);
}));
els.tabNav.addEventListener('focusout', (e) => {
  if (!els.tabNav.contains(e.relatedTarget) && subMode === 'hover') hideSubColumn(true);
});
subBtns.forEach((b, i) => {
  b.addEventListener('focus', () => {
    if (!isPcLayout()) return;
    clearTimeout(subCloseTimer);
    moveSubPill(i);
    subBtns.forEach((x) => x.classList.toggle('hot', x === b));
  });
  b.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (i + (e.key === 'ArrowDown' ? 1 : subBtns.length - 1)) % subBtns.length;
      subBtns[next].focus();
    } else if (e.key === 'Escape') {
      hideSubColumn(true);
      recTabBtn.focus();
    }
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && subShown()) hideSubColumn(true);
});
/* 固定表示 (pinned) は外側クリックでも閉じられるようにする */
document.addEventListener('pointerdown', (e) => {
  if (!isPcLayout() || subMode !== 'pinned') return;
  if (!els.tabNav.contains(e.target)) hideSubColumn(true);
});
syncSubUi();

/* --- ドラッグジェスチャー (スマホ: 横+サブへの一続き / PC: 縦ドラッグ) --- */
let drag = null;
let dragRaf = 0;
let dragPending = null;
let lastDragKey = '';

function renderDrag() {
  dragRaf = 0;
  if (!drag || !dragPending) return;
  const { dx, dy } = dragPending;
  dragPending = null;
  if (drag.pc) {
    // PC: 縦タブ列に沿ってピルが指 (マウス) に追従する。
    // 設定が一番下に分離しているので、位置はボタンの実位置で補間する
    const pos = pcPillPositions();
    const y = clamp(pcPillY(drag.baseIdx) + dy, pos[0], pos[pos.length - 1]);
    const mainY = pcIdxFromY(y);
    drag.mainY = mainY;
    const key = 'pc,' + y.toFixed(1);
    if (key === lastDragKey) return;
    lastDragKey = key;
    els.tabPill.style.transform = `translate3d(0, ${y}px, 0)`;
    tabBtns.forEach((b, i) => b.classList.toggle('active', i === Math.round(mainY)));
    return;
  }
  const xFloat = clamp(drag.baseIdx + dx / drag.itemW, 0, TABS.length - 1);
  const yFloat = clamp(-dy / SUB_STEP, 0, 3);
  // モード遷移 (ヒステリシス付き): おすすめ付近で上へ入るとサブ、下へ戻って横へ抜けるとメイン
  const nearRec = Math.abs(xFloat - REC_IDX) < 0.45;
  if (drag.mode === 'main' && nearRec && yFloat > 0.45) {
    drag.mode = 'sub';
    showSubColumn('drag');
  } else if (drag.mode === 'sub' && yFloat < 0.35 && !nearRec) {
    drag.mode = 'main';
    hideSubColumn(true);
  }
  const px = drag.mode === 'sub' ? REC_IDX : xFloat;
  const py = drag.mode === 'sub' ? yFloat : 0;
  drag.px = px; drag.py = py;
  const key = px.toFixed(3) + ',' + py.toFixed(3);
  if (key === lastDragKey) return; // 値が変わらないフレームは再描画しない
  lastDragKey = key;
  els.tabPill.style.transform = `translate3d(${px * drag.itemW}px, ${-py * SUB_STEP}px, 0)`;
  const hotTab = drag.mode === 'sub' ? REC_IDX : Math.round(px);
  tabBtns.forEach((b, i) => b.classList.toggle('active', i === hotTab));
  const hotSub = drag.mode === 'sub' ? clamp(Math.round(py), 1, 3) - 1 : -1;
  subBtns.forEach((b, i) => b.classList.toggle('hot', i === hotSub));
}
function scheduleDragRender(dx, dy) {
  dragPending = { dx, dy };
  if (!dragRaf) dragRaf = requestAnimationFrame(renderDrag);
}

els.tabNav.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  const baseIdx = TABS.indexOf(btn.dataset.tab);
  drag = {
    id: e.pointerId, startX: e.clientX, startY: e.clientY, btn,
    baseIdx, mode: 'main', active: false, pc: isPcLayout(),
    itemW: btn.offsetWidth || 80, // 計測はジェスチャー開始時の1回だけ
    px: baseIdx, py: 0, mainY: baseIdx,
  };
  lastDragKey = '';
  /* ここでは setPointerCapture しない。pointerdown 直後にキャプチャすると
     ブラウザが後続の click をキャプチャ先 (tabNav) へ付け替えてしまい、
     タブボタンの click が発火せず PC でタブ切り替えできなくなる。
     キャプチャはドラッグが確定した時点 (pointermove) で行う。 */
  // 触れたタブへピルを寄せる (スクラブ開始)。
  // PCの設定はクリック専用でフェード表示なので、ピルも選択表示も動かさない
  if (!(drag.pc && btn.dataset.tab === 'settings')) {
    els.tabPill.style.transform = drag.pc
      ? `translate3d(0, ${pcPillY(baseIdx)}px, 0)`
      : `translate3d(${baseIdx * drag.itemW}px, 0, 0)`;
    tabBtns.forEach((b, i) => b.classList.toggle('active', i === baseIdx));
  }
});
els.tabNav.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;
  if (!drag.active) {
    if (Math.hypot(dx, dy) < 7) return;
    if (drag.pc && drag.btn.dataset.tab === 'settings') return; // PCの設定はドラッグ不可
    drag.active = true;
    // ドラッグ確定後にキャプチャして、バーの外へ出ても追従できるようにする
    try { els.tabNav.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    els.tabPill.classList.add('is-dragging'); // 追従中は遷移を切る
    els.tabPill.classList.remove('pill-faded'); // 設定表示中から上タブをドラッグしたらピルを出す
  }
  e.preventDefault();
  scheduleDragRender(dx, dy);
});
function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const wasActive = drag.active;
  if (wasActive && !cancelled) {
    // 最終位置を同期フラッシュしてから確定判定
    dragPending = { dx: e.clientX - drag.startX, dy: e.clientY - drag.startY };
    if (dragRaf) cancelAnimationFrame(dragRaf);
    renderDrag();
  }
  const { mode, px, py, pc, mainY, btn, startX: dragStartX, startY: dragStartY } = drag;
  drag = null;
  dragPending = null;
  els.tabPill.classList.remove('is-dragging');
  subBtns.forEach((b) => b.classList.remove('hot'));
  if (!wasActive) {
    if (cancelled) {
      movePill();
      tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
      return;
    }
    // PCの設定からドラッグして離した場合は切り替えない (クリック専用)
    if (pc && btn.dataset.tab === 'settings'
      && Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) >= 7) {
      movePill();
      tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
      return;
    }
    // タップ確定: click イベントに頼らずここで切り替える。
    // 後続の click は suppressClickUntil で二重処理を防ぐ。
    // 離した位置が押したタブと違う場合は、離した側のタブを優先する。
    const releasedBtn = e.target && e.target.closest ? e.target.closest('.tab-btn') : null;
    suppressClickUntil = Date.now() + 600;
    handleTabTap((releasedBtn || btn).dataset.tab);
    return;
  }
  suppressClickUntil = Date.now() + 400;
  suppressSubClickUntil = Date.now() + 400;
  hideSubColumn(true); // 選んだ後のカラム退出アニメーション
  if (cancelled) { setTab(state.tab); return; }
  if (pc) {
    setTab(TABS[clamp(Math.round(mainY), 0, PC_TOP_TABS - 1)]); // 離した位置の上タブへ (設定はドラッグ対象外)
  } else if (mode === 'sub' && py >= 0.5) {
    selectRecView(REC_VIEWS[clamp(Math.round(py), 1, 3) - 1]);
    movePill(); // ピルはメインタブ位置へ戻る
  } else if (mode === 'sub') {
    setTab('rec'); // 下へ戻して離したらおすすめのまま (キャンセル)
  } else {
    setTab(TABS[clamp(Math.round(px), 0, TABS.length - 1)]);
  }
}
els.tabNav.addEventListener('pointerup', (e) => endDrag(e, false));
els.tabNav.addEventListener('pointercancel', (e) => endDrag(e, true));
/* キャプチャ前 (タップ判定中) にバーの外で離した場合も後始末する */
window.addEventListener('pointerup', (e) => endDrag(e, false));
window.addEventListener('pointercancel', (e) => endDrag(e, true));


/* ================= 個別MOD検索 =================
   プリセット未選択 (0件含む) でも、名前・スラッグ・Modrinth URLから
   選択中のバージョン＋ローダーへの対応をその場で調べられる */
let modSearch = { query: '', target: '', items: [], message: '', searching: false, searched: false };
function parseModrinthSlug(input) {
  const text = String(input || '').trim();
  if (!/modrinth\.com\//i.test(text)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
    if (!/(^|\.)modrinth\.com$/i.test(url.hostname)) return { invalid: true };
    const parts = url.pathname.split('/').filter(Boolean).map((x) => decodeURIComponent(x));
    if ((parts[0] === 'mod' || parts[0] === 'project') && parts[1]) return { slug: parts[1].toLowerCase() };
    return { invalid: true };
  } catch {
    return { invalid: true };
  }
}
async function searchIndividualMods(rawQuery) {
  const query = String(rawQuery || '').trim();
  modSearch.query = query;
  modSearch.message = '';
  modSearch.items = [];
  modSearch.searched = false;
  if (!query) {
    modSearch.message = 'MOD名、スラッグ、またはModrinthのURLを入力してください。';
    renderHome();
    return;
  }
  modSearch.searching = true;
  renderHome();
  try {
    let candidates = [];
    const parsed = parseModrinthSlug(query);
    if (parsed && parsed.invalid) {
      modSearch.message = 'ModrinthのMODページURLを入力してください（例: https://modrinth.com/mod/sodium）。';
      return;
    }
    const directSlug = parsed ? parsed.slug
      : (/^[a-z0-9][a-z0-9._-]*$/i.test(query) ? query.toLowerCase() : null);
    if (directSlug) {
      try {
        const project = await fetchProject(directSlug);
        if (project.project_type && project.project_type !== 'mod') {
          modSearch.message = `「${project.title || directSlug}」はMODではありません。`;
          return;
        }
        candidates = [project];
      } catch {
        if (parsed) {
          modSearch.message = 'そのURLのMODがModrinthで見つかりませんでした。';
          return;
        }
        // スラッグで見つからなければ名前検索へフォールバック
      }
    }
    if (!candidates.length) {
      const facets = encodeURIComponent('[["project_type:mod"]]');
      const data = await api(`/search?query=${encodeURIComponent(query)}&facets=${facets}&limit=8`);
      candidates = (data.hits || []).map((h) => {
        const project = {
          id: h.project_id, slug: h.slug, title: h.title,
          icon_url: h.icon_url || '', project_type: 'mod',
        };
        projects[project.slug] = project;
        if (project.id) projectById[project.id] = project;
        return project;
      });
    }
    if (!candidates.length) {
      modSearch.message = '該当するMODが見つかりませんでした。名前やURLを確認してください。';
      return;
    }
    modSearch.target = targetKey();
    modSearch.items = await Promise.all(candidates.map(async (project) => {
      let result = null;
      let error = false;
      if (state.version) {
        try { result = await checkOne(project.slug); } catch { error = true; }
      }
      return { project, result, error };
    }));
    modSearch.searched = true;
    if (!state.version) modSearch.message = 'Minecraftバージョンがまだ選択されていないため、対応状況は確認できていません。';
  } catch (err) {
    modSearch.message = '検索に失敗しました: ' + err.message;
  } finally {
    modSearch.searching = false;
    renderHome();
  }
}
function modSearchBadge(item, stale) {
  if (stale) return '<span class="badge unknown">' + icon('clock') + '対象が変わりました</span>';
  if (!state.version) return '<span class="badge unknown">' + icon('clock') + 'バージョン未選択</span>';
  if (item.error || !item.result) return '<span class="badge unknown">' + icon('warn') + '確認できませんでした</span>';
  return item.result.supported
    ? '<span class="badge ok">' + icon('shield') + `${esc(state.version)} / ${esc(state.loader)} 対応済み</span>`
    : '<span class="badge ng">' + icon('cross') + `${esc(state.version)} / ${esc(state.loader)} 未対応</span>`;
}
let gameVersions = []; // Modrinthのリリース一覧 (個別検索のセレクタ用)
function targetSelectsHtml(idPrefix) {
  const versions = gameVersions.length ? gameVersions : (state.version ? [state.version] : []);
  const versionOptions = versions.includes(state.version) || !state.version ? versions : [state.version, ...versions];
  return `<div class="target-selects">
    <label>${icon('tag', 'ic ic-sm')}Minecraft
      <select id="${idPrefix}Version" aria-label="Minecraftバージョン">${versionOptions.map((v) => `<option value="${esc(v)}"${v === state.version ? ' selected' : ''}>${esc(v)}</option>`).join('') || '<option value="">読み込み中…</option>'}</select>
    </label>
    <label>${icon('wrench', 'ic ic-sm')}ローダー
      <select id="${idPrefix}Loader" aria-label="ローダー">${LOADERS.map((l) => `<option value="${l}"${l === state.loader ? ' selected' : ''}>${l[0].toUpperCase() + l.slice(1)}</option>`).join('')}</select>
    </label>
  </div>`;
}
/* 対象が変わったら、個別検索の結果をその場で再判定する */
async function recheckModSearch() {
  if (!modSearch.searched || !modSearch.items.length) return;
  modSearch.searching = true;
  renderHome();
  try {
    modSearch.target = targetKey();
    modSearch.items = await Promise.all(modSearch.items.map(async (item) => {
      let result = null;
      let error = false;
      if (state.version) {
        try { result = await checkOne(item.project.slug); } catch { error = true; }
      }
      return { project: item.project, result, error };
    }));
    modSearch.message = state.version ? '' : 'Minecraftバージョンがまだ選択されていないため、対応状況は確認できていません。';
  } finally {
    modSearch.searching = false;
    renderHome();
  }
}
function onTargetChanged() {
  applyTargetToActive();
  recCache = {};
  save();
  syncTargetSelectors();
  renderList();
  renderHome();
  recheckModSearch();
}
function modSearchPanelHtml() {
  const stale = modSearch.searched && modSearch.target !== targetKey();
  const results = modSearch.items.map((item, idx) => {
    const project = item.project;
    const r = item.result;
    const detail = !stale && r && r.supported
      ? `<div class="detail">最新対応バージョン: ${esc(r.versionNumber)}（${esc(r.versionType)}）</div>`
      : (!stale && r && !r.supported ? '<div class="detail">この対象に対応するバージョンはありません。</div>' : '');
    const deps = !stale && r && Array.isArray(r.deps) && r.deps.length
      ? `<div class="deps">${icon('branch')}前提: ${r.deps.map((d) => esc(d.name)).join('、')}</div>` : '';
    return `<article class="card mod-search-card" style="animation-delay:${Math.min(idx * 30, 240)}ms">
      <div class="card-head">
        ${project.icon_url ? `<img src="${esc(project.icon_url)}" alt="">` : '<img alt="">'}
        <div><div class="name">${esc(project.title || project.slug)}</div><div class="slug">${esc(project.slug)}</div></div>
      </div>
      ${modSearchBadge(item, stale)}
      ${detail}${deps}
      <div class="card-btns">
        <a class="btn btn-small" href="https://modrinth.com/mod/${esc(project.slug)}" target="_blank" rel="noopener">${icon('link')}Modrinth</a>
        <button class="btn btn-small" data-search-add="${esc(project.slug)}">${icon('chest')}${hasPresets() ? 'プリセットに追加' : 'プリセットを作って追加'}</button>
      </div>
    </article>`;
  }).join('');
  return `<section class="panel mod-search-panel">
    <h2 class="section-title">${icon('search', 'ic ic-title')}個別にMODを調べる</h2>
    <p class="note">プリセットが未選択でも、MOD名・スラッグ・ModrinthのURLから、選んだ対象に対応しているか調べられます。対象を変えると結果もその場で再判定します。</p>
    ${targetSelectsHtml('modSearch')}
    <form id="modSearchForm" class="mod-search-form">
      <input id="modSearchInput" type="text" value="${esc(modSearch.query)}" placeholder="例: Sodium / sodium / https://modrinth.com/mod/sodium" autocomplete="off">
      <button type="submit" class="btn btn-green" ${modSearch.searching ? 'disabled' : ''}>${icon('search')}${modSearch.searching ? '検索中…' : '調べる'}</button>
    </form>
    ${modSearch.message ? `<p class="note mod-search-message">${esc(modSearch.message)}</p>` : ''}
    ${stale ? '<p class="note check-stale">対象が変わりました。再判定中です…</p>' : ''}
    ${results ? `<div class="grid mod-search-results">${results}</div>` : ''}
  </section>`;
}

/* ================= ホーム =================
   現在のプリセットと対応状況、今日のおすすめ、各タブへのショートカットをまとめた入口 */
function renderHome() {
  if (!els.homeContent) return;
  const preset = activePreset();
  const t = jstToday();
  const recEntry = ensureRecSelection(dayNumOf(t.y, t.m, t.d));
  if (!recEntry.result) recEntry.promise.then(() => refreshHomeRecList(recEntry));
  const recSection = `
    <section class="panel">
      <h2 class="section-title">${icon('sparkles', 'ic ic-title')}今日のおすすめ<span class="home-rec-date">${esc(fmtDate(t.y, t.m, t.d))}</span></h2>
      <div class="home-rec-list" data-home-rec-list="1" data-rec-key="${esc(recEntry.key)}">
        ${recEntry.result ? homeRecListHtml(recEntry.result) : recLoadingHtml()}
      </div>
    </section>`;
  const shortcuts = `
    <div class="home-shortcuts">
      <button class="home-shortcut" data-home-go="rec">${icon('sparkles')}<span class="home-shortcut-name">おすすめ</span><span class="home-shortcut-desc">対応済みMODを1日最大3件</span></button>
      <button class="home-shortcut" data-home-go="list">${icon('sword')}<span class="home-shortcut-name">MOD一覧</span><span class="home-shortcut-desc">対応状況の確認</span></button>
      <button class="home-shortcut" data-home-go="settings">${icon('gear')}<span class="home-shortcut-name">設定</span><span class="home-shortcut-desc">プリセット・表示設定</span></button>
    </div>`;
  if (!preset) {
    els.homeContent.innerHTML = `
    <section class="panel home-hero">
      <div class="home-hero-head">
        <span class="home-hero-icon">${icon('home')}</span>
        <div class="home-hero-text">
          <span class="preset-switch-label">プリセット</span>
          <span class="home-preset-name">${hasPresets() ? '未選択' : 'まだありません'}</span>
          <span class="home-hero-meta">対象: Minecraft ${esc(state.version || '…')} / ${esc(state.loader)}</span>
        </div>
      </div>
      ${presetPromptHtml()}
    </section>
    ${modSearchPanelHtml()}
    ${recSection}
    ${shortcuts}`;
    return;
  }
  const eff = effectiveMods(preset);
  const chain = presetChain(preset);
  const total = eff.length;
  const okCount = eff.filter((e) => classify(e.slug, eff) === 'supported').length;
  const checked = hasResults() && eff.some((e) => resultFor(e.slug));
  const stale = checked && resultsStale();
  const pct = total ? Math.round((okCount / total) * 100) : 0;
  const note = !checked
    ? 'まだ一度もチェックしていません。「チェックする」を押すと、各MODの対応状況がここに表示されます。'
    : stale
      ? `前回チェック（${checkedAtLabel()}・対象: ${resultsTargetLabel()}）の結果です。現在の対象とは違うので、「チェックする」で最新に更新してください。`
      : `前回チェック: ${checkedAtLabel()}（対象: ${resultsTargetLabel()}）の結果を表示しています。`;
  const warns = derivWarnings(preset);
  els.homeContent.innerHTML = `
    <section class="panel home-hero">
      <div class="home-hero-head">
        <span class="home-hero-icon">${icon('home')}</span>
        <div class="home-hero-text">
          <span class="preset-switch-label">プリセット</span>
          <span class="home-preset-name">${esc(preset.name)}</span>
          <span class="home-hero-meta">${chain.length > 1 ? esc(chain[1].name) + ' の派生 ・ ' : ''}全 ${total} MOD ・ 対象: Minecraft ${esc(state.version || '…')} / ${esc(state.loader)}</span>
        </div>
      </div>
      <div class="summary-count">${icon('diamond', 'ic ic-big')}<span>${checked ? `${okCount} / ${total}` : `– / ${total}`}</span></div>
      <div class="xpbar"><div class="xpbar-fill" style="transform:scaleX(${checked ? pct / 100 : 0})"></div><div class="xpbar-ticks">${Array.from({ length: Math.max(total, 1) }, () => '<i></i>').join('')}</div></div>
      <div class="summary-pcts"><span>${checked ? `対応済み ${pct}%` : ''}</span><span>${checked ? `未対応 ${total - okCount} 件` : 'まだチェックしていません'}</span></div>
      <p class="note${stale ? ' check-stale' : ''}">${esc(note)}</p>
      <div class="home-hero-btns">
        <button class="btn btn-green" data-home-check="1">${icon('refresh')}チェックする</button>
        <button class="btn" data-home-go="list">${icon('sword')}MOD一覧を見る</button>
      </div>
    </section>
    ${warns.map((d) => `<button class="deriv-warn" data-home-deriv="${esc(d.id)}">${icon('redstone')}<span>派生先の構成で未対応あり: ${esc(d.name)}</span></button>`).join('')}
    ${modSearchPanelHtml()}
    ${recSection}
    ${shortcuts}`;
}
els.homeContent.addEventListener('submit', async (e) => {
  if (e.target.id !== 'modSearchForm') return;
  e.preventDefault();
  const input = $('modSearchInput');
  await searchIndividualMods(input ? input.value : '');
});
els.homeContent.addEventListener('input', (e) => {
  if (e.target.id === 'modSearchInput') modSearch.query = e.target.value;
});
els.homeContent.addEventListener('change', (e) => {
  if (e.target.id === 'modSearchVersion') { state.version = e.target.value; onTargetChanged(); }
  else if (e.target.id === 'modSearchLoader') { state.loader = e.target.value; onTargetChanged(); }
});
els.homeContent.addEventListener('click', async (e) => {
  const searchAdd = e.target.closest('[data-search-add]');
  if (searchAdd) { await addToPresetFlow(searchAdd.dataset.searchAdd, false); return; }
  const deriv = e.target.closest('[data-home-deriv]');
  if (deriv) {
    const target = presetById(deriv.dataset.homeDeriv);
    if (!target) return;
    setActivePreset(target.id);
    state.segment = 'unsupported';
    save();
    setTab('list');
    renderSettings();
    return;
  }
  if (e.target.closest('[data-home-rec]')) { selectRecView('today'); return; }
  const go = e.target.closest('[data-home-go]');
  if (go) { setTab(go.dataset.homeGo); return; }
  const check = e.target.closest('[data-home-check]');
  if (check && !check.disabled) {
    check.disabled = true;
    check.innerHTML = icon('potion') + 'チェック中…';
    await checkAll();
    renderHome();
  }
});

/* ================= MOD一覧 ================= */
function setMessage(t) { els.message.textContent = t || ''; }

function statusBadge(slug, eff) {
  const r = resultFor(slug);
  const cls = classify(slug, eff);
  if (!r) return '<span class="badge unknown">' + icon('clock') + '未チェック</span>';
  if (r.error) return '<span class="badge unknown">' + icon('warn') + '取得エラー</span>';
  if (cls === 'supported') return '<span class="badge ok">' + icon('shield') + '対応済み</span>';
  if (r.supported && depStatus(slug, eff).blocked.length) return '<span class="badge ng">' + icon('warn') + '前提未対応で使えません</span>';
  return '<span class="badge ng">' + icon('cross') + '未対応</span>';
}
function depHtml(slug, eff) {
  const r = resultFor(slug);
  if (!r || !Array.isArray(r.deps) || !r.deps.length) return '';
  let h = `<div class="deps">${icon('branch')}前提: ${r.deps.map((d) => esc(d.name)).join('、')}</div>`;
  const w = depStatus(slug, eff);
  if (w.missing.length) h += `<div class="warn">${icon('warn')}<span>前提MOD不足: ${w.missing.map((d) => esc(d.name)).join('、')}</span></div>`;
  if (w.blocked.length) h += `<div class="warn blocked">${icon('redstone')}<span>前提MOD（${w.blocked.map((d) => esc(d.name)).join('、')}）が未対応のため、このMODはまだ使えません</span></div>`;
  return h;
}
function modCard(e, eff, idx) {
  const slug = e.slug;
  const p = projects[slug];
  const r = resultFor(slug);
  const name = p ? p.title : slug;
  const iconUrl = p && p.icon_url ? `<img src="${esc(p.icon_url)}" alt="">` : '<img alt="">';
  const inherited = e.owner.id !== activePreset().id;
  const fresh = !!(e.owner.notInstalled && e.owner.notInstalled[slug]);
  const detail = r && r.supported
    ? `<div class="detail">最新: ${esc(r.versionNumber)}（${esc(r.versionType)}）</div>` : '';
  return `<article class="card" style="animation-delay:${Math.min(idx * 30, 240)}ms">
    <div class="card-head">${iconUrl}
      <div><div class="name">${esc(name)}</div><div class="slug">${esc(slug)}</div></div>
      <div class="card-actions">
        ${fresh ? `<button class="btn btn-small" data-install="${esc(slug)}">${icon('check')}導入した</button>` : ''}
        ${inherited ? '' : `<button class="icon-btn icon-btn-danger" data-remove="${esc(slug)}" title="削除" aria-label="削除">${icon('trash')}</button>`}
      </div>
    </div>
    ${statusBadge(slug, eff)}
    ${fresh ? '<span class="badge fresh">' + icon('tag') + '未導入</span>' : ''}
    ${inherited ? `<span class="badge unknown">${icon('branch')}${esc(e.owner.name)} から継承</span>` : ''}
    ${detail}${depHtml(slug, eff)}
    <div class="card-btns">
      <a class="btn btn-small" href="https://modrinth.com/mod/${esc(slug)}" target="_blank" rel="noopener">${icon('link')}Modrinth</a>
    </div>
  </article>`;
}
/* 派生先プリセットのうち、チェック結果で未対応MODを含むもの */
function derivWarnings(preset) {
  if (state.results.target !== targetKey()) return [];
  return descendantsOf(preset.id).filter((d) => {
    const deff = effectiveMods(d);
    return deff.some((e) => classify(e.slug, deff) === 'unsupported');
  });
}
/* --- プリセット切り替え (MOD一覧上部の大きなカスタムドロップダウン) --- */
function closePresetMenu() {
  if (!els.presetMenu) return;
  els.presetSwitchBtn.setAttribute('aria-expanded', 'false');
  els.presetSwitch.classList.remove('open');
  fadeCloseMenuEl(els.presetMenu);
}
function renderPresetMenu() {
  els.presetMenu.innerHTML = state.presets.map((p) => {
    const chain = presetChain(p);
    const isActive = p.id === state.activeId;
    const sub = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '') + `全 ${effectiveMods(p).length} MOD ・ ${presetTargetLabel(p)}`;
    const warn = derivWarnings(p).length
      ? `<span class="preset-menu-warn" title="派生先の構成で未対応あり">${icon('redstone')}</span>` : '';
    return `<button class="preset-menu-item${isActive ? ' active' : ''}" role="option" aria-selected="${isActive}" data-preset-id="${esc(p.id)}">
      <span class="preset-menu-icon">${icon(p.parentId ? 'branch' : 'chest')}</span>
      <span class="preset-menu-text"><span class="preset-menu-name">${esc(p.name)}</span><span class="preset-menu-sub">${esc(sub)}</span></span>
      ${warn}${isActive ? `<span class="preset-menu-check">${icon('check')}</span>` : ''}
    </button>`;
  }).join('') + `<button class="preset-menu-item preset-menu-add" data-add-preset="1">
      <span class="preset-menu-icon">${icon('plus')}</span>
      <span class="preset-menu-text"><span class="preset-menu-name">プリセットを追加</span></span>
    </button>`;
}
function togglePresetMenu() {
  if (els.presetMenu.hidden || els.presetMenu.classList.contains('menu-closing')) {
    renderPresetMenu();
    reopenMenuEl(els.presetMenu);
    els.presetSwitchBtn.setAttribute('aria-expanded', 'true');
    els.presetSwitch.classList.add('open');
  } else {
    closePresetMenu();
  }
}
els.presetSwitchBtn.addEventListener('click', togglePresetMenu);
els.presetMenu.addEventListener('click', async (e) => {
  const add = e.target.closest('[data-add-preset]');
  if (add) { closePresetMenu(); await createPresetFlow(); return; }
  const item = e.target.closest('[data-preset-id]');
  if (!item) return;
  closePresetMenu();
  if (item.dataset.presetId !== state.activeId) {
    setActivePreset(item.dataset.presetId);
    save();
    refreshPresetViews();
  }
});
document.addEventListener('click', (e) => {
  if (!els.presetMenu.hidden && !els.presetSwitch.contains(e.target)) closePresetMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePresetMenu();
});

function renderList() {
  const preset = activePreset();
  if (!preset) {
    els.presetSwitchName.textContent = hasPresets() ? 'プリセット未選択' : 'プリセットがありません';
    els.presetSwitchIcon.innerHTML = icon('chest');
    els.presetMeta.textContent = hasPresets() ? '選択してください' : '追加してください';
    if (!els.presetMenu.hidden && !els.presetMenu.classList.contains('menu-closing')) renderPresetMenu();
    els.sumCount.textContent = '– / –';
    els.sumTarget.textContent = `対象: Minecraft ${state.version || '…'} / ${state.loader} ・ プリセット: 未選択`;
    els.xpFill.style.transform = 'scaleX(0)';
    els.xpTicks.innerHTML = '<i></i>';
    els.sumPctOk.textContent = '';
    els.sumPctNg.textContent = hasPresets() ? 'プリセットを選択してください' : 'プリセットを追加してください';
    els.checkNote.classList.remove('check-stale');
    els.checkNote.textContent = hasPresets()
      ? 'プリセットが選択されていません。上のプリセット欄から選択してください。'
      : 'プリセットがまだありません。上のプリセット欄から追加してください。';
    els.segOkCount.textContent = '';
    els.segNgCount.textContent = '';
    document.querySelectorAll('.seg-btn').forEach((b) => {
      b.className = 'seg-btn' + (state.segment === b.dataset.seg ? ' sel-' + b.dataset.seg : '');
    b.setAttribute('aria-pressed', String(state.segment === b.dataset.seg));
      b.setAttribute('aria-pressed', String(state.segment === b.dataset.seg));
      b.disabled = true;
    });
    els.derivWarn.innerHTML = '';
    els.grid.innerHTML = '';
    els.listEmpty.hidden = false;
    els.listEmpty.innerHTML = presetPromptHtml({ includeSearch: true });
    els.bundleNote.textContent = '';
    if (els.bundlePanel) els.bundlePanel.hidden = true;
    els.floatCheck.disabled = true;
    els.bundleBtn.disabled = true;
    return;
  }
  const eff = effectiveMods(preset);
  // プリセット切り替えボタン (現在のプリセット名を大きく表示)
  els.presetSwitchName.textContent = preset.name;
  els.presetSwitchIcon.innerHTML = icon(preset.parentId ? 'branch' : 'chest');
  const chain = presetChain(preset);
  els.presetMeta.textContent = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '') + `全 ${eff.length} MOD`;
  if (!els.presetMenu.hidden && !els.presetMenu.classList.contains('menu-closing')) renderPresetMenu();
  // サマリー
  const total = eff.length;
  const okCount = eff.filter((e) => classify(e.slug, eff) === 'supported').length;
  // 前回チェック結果があれば、未チェックの今もそれを表示する
  const checked = hasResults() && eff.some((e) => resultFor(e.slug));
  const stale = checked && resultsStale();
  els.sumCount.textContent = checked ? `${okCount} / ${total}` : `– / ${total}`;
  els.sumTarget.textContent = `対象: Minecraft ${state.version || '…'} / ${state.loader} ・ プリセット: ${preset.name}`;
  const pct = total ? Math.round((okCount / total) * 100) : 0;
  els.xpFill.style.transform = `scaleX(${checked ? pct / 100 : 0})`;
  els.xpTicks.innerHTML = Array.from({ length: Math.max(total, 1) }, () => '<i></i>').join('');
  els.sumPctOk.textContent = checked ? `対応済み ${pct}%` : '';
  els.sumPctNg.textContent = checked ? `未対応 ${total - okCount} 件` : 'まだチェックしていません';
  els.checkNote.classList.toggle('check-stale', stale);
  els.checkNote.textContent = !checked
    ? 'まだ一度もチェックしていません。「チェック」ボタンを押すと、各MODの対応状況がここに表示されます。'
    : stale
      ? `前回チェック（${checkedAtLabel()}・対象: ${resultsTargetLabel()}）の結果を表示しています。現在の対象（Minecraft ${state.version || '…'} / ${state.loader}）とは違うので、「チェック」で最新に更新してください。`
      : `前回チェック: ${checkedAtLabel()}（対象: ${resultsTargetLabel()}）の結果を表示しています。「チェック」で最新に更新できます。`;
  els.segOkCount.textContent = checked ? `(${okCount})` : '';
  els.segNgCount.textContent = checked ? `(${total - okCount})` : '';
  document.querySelectorAll('.seg-btn').forEach((b) => {
    b.className = 'seg-btn' + (state.segment === b.dataset.seg ? ' sel-' + b.dataset.seg : '');
    b.disabled = false;
  });
  if (els.bundlePanel) els.bundlePanel.hidden = false;
  els.floatCheck.disabled = checkingAll;
  els.bundleBtn.hidden = !IS_PC;
  els.bundleBtn.disabled = !IS_PC;
  // 派生先の構成で未対応がある場合の警告リンク
  const warns = derivWarnings(preset);
  els.derivWarn.innerHTML = warns.map((d) =>
    `<button class="deriv-warn" data-deriv="${esc(d.id)}">${icon('redstone')}<span>派生先の構成で未対応あり: ${esc(d.name)}</span></button>`
  ).join('');
  // カード
  // 未チェックの間はセグメントに関わらず全MODを表示する (空表示防止)
  const shown = !checked ? eff : eff.filter((e) => {
    const c = classify(e.slug, eff);
    return state.segment === 'supported' ? c === 'supported' : c !== 'supported';
  });
  els.grid.innerHTML = shown.map((e, i) => modCard(e, eff, i)).join('');
  els.listEmpty.hidden = shown.length > 0;
  els.listEmpty.innerHTML = icon('compass','ic ic-sm') + (total === 0
    ? 'このプリセットにはMODがありません。設定タブから追加してください。'
    : (state.segment === 'supported' ? '対応済みのMODはありません。' : '未対応のMODはありません。'));
  els.bundleBtn.hidden = !IS_PC;
  els.bundleBtn.disabled = !IS_PC;
  els.bundleNote.textContent = IS_PC ? '' : '一括ダウンロードはパソコンでのみ行えます。';
}
/* 全MOD対応のとき、対応済みタブを開くと四角い紙吹雪が散る (スペース版と同じ演出) */
function squareConfetti() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#7ee95a', '#3c8527', '#e8b93a', '#5ee6d8', '#e0654f', '#f2f2f2'];
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    const size = 6 + Math.floor(Math.random() * 6);
    p.style.left = (Math.random() * 100) + 'vw';
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--drift', Math.round((Math.random() - 0.5) * 220) + 'px');
    p.style.setProperty('--spin', Math.round(360 + Math.random() * 540) + 'deg');
    p.style.animationDuration = (1.6 + Math.random() * 1.4).toFixed(2) + 's';
    p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3600);
}
document.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
  state.segment = b.dataset.seg; save(); renderList();
  if (b.dataset.seg === 'supported') {
    const preset = activePreset();
    if (preset) {
      const eff = effectiveMods(preset);
      if (eff.length > 0 && hasResults() && eff.every((e) => classify(e.slug, eff) === 'supported')) {
        squareConfetti();
      }
    }
  }
}));
/* 派生先の警告から、その派生プリセットの未対応一覧へジャンプ */
els.derivWarn.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-deriv]');
  if (!btn) return;
  const target = presetById(btn.dataset.deriv);
  if (!target) return;
  setActivePreset(target.id);
  state.segment = 'unsupported';
  save();
  setTab('list');
  renderSettings();
  const seg = $('segment');
  seg.scrollIntoView({ behavior: 'smooth', block: 'center' });
  for (const el of [seg, els.grid]) {
    el.classList.remove('flash-highlight');
    void el.offsetWidth;
    el.classList.add('flash-highlight');
    setTimeout(() => el.classList.remove('flash-highlight'), 1300);
  }
});
els.grid.addEventListener('click', async (e) => {
  const rm = e.target.closest('[data-remove]');
  if (rm) {
    const slug = rm.dataset.remove;
    const preset = activePreset();
    if (!preset) return;
    const ok = await confirmOverlay({
      title: '削除の確認',
      body: `「${esc(projects[slug] ? projects[slug].title : slug)}」をプリセット「${esc(preset.name)}」から削除しますか？`,
      okLabel: '削除する', danger: true,
    });
    if (ok) {
      preset.mods = preset.mods.filter((s) => s !== slug);
      if (preset.notInstalled) delete preset.notInstalled[slug];
      save(); refreshPresetViews();
    }
    return;
  }
  const ins = e.target.closest('[data-install]');
  if (ins) {
    const slug = ins.dataset.install;
    const preset = activePreset();
    if (!preset) return;
    const eff = effectiveMods(preset);
    const entry = eff.find((x) => x.slug === slug);
    if (entry) { if (entry.owner.notInstalled) delete entry.owner.notInstalled[slug]; save(); refreshPresetViews(); }
  }
});
els.floatCheck.addEventListener('click', checkAll);

/* 一括ダウンロード (クライアント側ZIP) */
els.bundleBtn.addEventListener('click', async () => {
  if (!IS_PC) { els.bundleNote.textContent = '一括ダウンロードはパソコンでのみ行えます。'; return; }
  const preset = activePreset();
  if (!preset) { await selectPresetFlow(); return; }
  if (resultsStale()) {
    els.bundleNote.textContent = `表示中は前回（${resultsTargetLabel()}）の結果です。現在の対象で「チェック」してからダウンロードしてください。`;
    return;
  }
  const eff = effectiveMods(preset);
  const targets = eff.filter((e) => classify(e.slug, eff) === 'supported' && resultFor(e.slug) && resultFor(e.slug).file);
  if (!targets.length) { els.bundleNote.textContent = 'ダウンロードできる対応済みMODがありません（先にチェックしてください）。'; return; }
  els.bundleBtn.disabled = true;
  const entries = [];
  const failed = [];
  const enc = new TextEncoder();
  for (const e of targets) {
    const f = resultFor(e.slug).file;
    els.bundleNote.textContent = `取得中: ${f.filename}`;
    try {
      const res = await fetch(f.url);
      if (!res.ok) throw new Error(String(res.status));
      entries.push({ name: f.filename, data: new Uint8Array(await res.arrayBuffer()) });
    } catch { failed.push(e.slug); }
  }
  const readme = [
    'MineModWatch 一括ダウンロード',
    `プリセット: ${preset.name}`,
    `対象: Minecraft ${state.version} / ${state.loader}`,
    `作成日時: ${new Date().toLocaleString('ja-JP')}`,
    '',
    '含まれるMOD:',
    ...entries.map((x) => '- ' + x.name),
    ...(failed.length ? ['', '取得に失敗したMOD:', ...failed.map((s) => '- ' + s)] : []),
  ].join('\n');
  entries.push({ name: 'README.txt', data: enc.encode(readme) });
  const blob = zipStore(entries);
  const safeName = preset.name.replace(/[\\/:*?"<>|]/g, '_');
  downloadBlob(blob, `${safeName}_mods_MC${state.version}_${state.loader}.zip`);
  els.bundleNote.textContent = `${entries.length - 1} 件をZIPにまとめました。` + (failed.length ? ` 失敗: ${failed.join(', ')}` : '');
  els.bundleBtn.disabled = false;
});

/* ================= おすすめ ================= */
function jstToday() {
  const now = new Date();
  const jst = new Date(now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000);
  return { y: jst.getFullYear(), m: jst.getMonth() + 1, d: jst.getDate() };
}
function dayNumOf(y, m, d) { return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
/* おすすめの表示条件: 存在するプリセットのどれか1つの対象
   (Minecraftバージョン＋ローダー) に対応していれば出してよい。
   プリセットが無い (または対象を持つプリセットが無い) ときは現在の対象で判定する。
   カードの対応バッジは従来どおり現在の対象基準。 */
function recTargetKey(target) { return target.version + '|' + target.loader; }
function recSelectionTargets() {
  const byKey = new Map();
  for (const preset of state.presets) {
    if (!preset.version) continue;
    const target = { version: preset.version, loader: preset.loader };
    byKey.set(recTargetKey(target), target);
  }
  if (byKey.size) {
    return {
      targets: [...byKey.values()].sort((a, b) => recTargetKey(a).localeCompare(recTargetKey(b))),
      source: 'presets',
    };
  }
  if (state.version) return { targets: [{ version: state.version, loader: state.loader }], source: 'current' };
  return { targets: [], source: 'none' };
}
/* 候補の確認順は日付と対象の組み合わせで決まる決定的な順序。
   日付で3件ずつ進む従来のローテーションに、対象ごとの位相を足す。 */
function recCandidateOrder(dayNum, targetKeys) {
  const n = REC_CANDIDATES.length;
  let hash = 2166136261;
  const seed = targetKeys.join(',');
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const start = (((dayNum * 3) + (hash >>> 0)) % n + n) % n;
  return Array.from({ length: n }, (_, i) => REC_CANDIDATES[(start + i) % n]);
}
/* 決定的な順序で候補を確認し、対応しているものだけを最大limit件集める。
   未対応は飛ばして次の候補で補い、候補が尽きたら3件未満のまま返す。 */
async function resolveSupportedRecs(order, isEligible, limit = 3) {
  const selected = [];
  let checked = 0;
  let errors = 0;
  for (const cand of order) {
    if (selected.length >= limit) break;
    checked++;
    try {
      if (await isEligible(cand)) selected.push(cand);
    } catch { errors++; }
  }
  return { selected, checked, errors };
}
const recSupportCache = {}; // slug|version|loader -> Promise<boolean>
function checkRecSupport(slug, target) {
  const key = slug + '|' + recTargetKey(target);
  if (!recSupportCache[key]) {
    recSupportCache[key] = (async () => {
      const q = 'loaders=' + encodeURIComponent(JSON.stringify([target.loader]))
        + '&game_versions=' + encodeURIComponent(JSON.stringify([target.version]));
      const matched = await api(`/project/${encodeURIComponent(slug)}/version?${q}`);
      return matched.length > 0;
    })().catch((err) => {
      delete recSupportCache[key]; // 通信エラーは次回開いたときに再確認できるよう残さない
      throw err;
    });
  }
  return recSupportCache[key];
}
async function recEligibleForTargets(cand, targets) {
  let errors = 0;
  const results = await Promise.all(targets.map(async (target) => {
    try { return await checkRecSupport(cand.slug, target); }
    catch { errors++; return false; }
  }));
  if (results.some(Boolean)) return true;
  if (errors) throw new Error('おすすめの対応状況を確認できませんでした');
  return false;
}
const recSelectionCache = {}; // dayNum|対象一覧 -> {key, promise, result}
function ensureRecSelection(dayNum) {
  const { targets, source } = recSelectionTargets();
  const targetKeys = targets.map(recTargetKey);
  const key = dayNum + '|' + targetKeys.join(',');
  if (recSelectionCache[key]) return recSelectionCache[key];
  const entry = { key, promise: null, result: null };
  recSelectionCache[key] = entry;
  entry.promise = (async () => {
    let result;
    if (!targets.length) {
      result = { selected: [], checked: 0, errors: 0, targets, targetSource: source, noTarget: true };
    } else {
      const order = recCandidateOrder(dayNum, targetKeys);
      const resolved = await resolveSupportedRecs(order, (cand) => recEligibleForTargets(cand, targets));
      result = { ...resolved, targets, targetSource: source, noTarget: false };
      // ホーム／カードで正式名を出せるよう、選ばれた分だけプロジェクト情報を取る
      await Promise.all(result.selected.map(async (cand) => {
        try { await fetchProject(cand.slug); } catch { /* 名前が取れなくてもスラッグで表示する */ }
      }));
    }
    entry.result = result;
    return result;
  })();
  return entry;
}
function recSelectionNote(result) {
  if (result.noTarget) return 'Minecraftバージョンが選択されていないため、おすすめの対応状況を確認できません。';
  if (result.selected.length >= 3) return '';
  const scope = result.targetSource === 'presets' ? 'どれかのプリセットの対象' : '現在の対象';
  if (!result.selected.length && result.errors) {
    return 'おすすめの対応状況を確認できませんでした。通信状態を確認して、もう一度開いてください。';
  }
  if (!result.selected.length) return `${scope}に対応しているおすすめ候補がありません。`;
  return `${scope}に対応しているおすすめ候補が${result.selected.length}件のため、この日は${result.selected.length}件だけ表示しています。`
    + (result.errors ? '一部の候補は対応状況を確認できませんでした。' : '');
}
function recLoadingHtml() {
  return `<p class="note rec-loading" role="status" aria-live="polite">${icon('clock')}対応しているおすすめを確認中…</p>`;
}
function homeRecListHtml(result) {
  const note = recSelectionNote(result);
  const items = result.selected.map((c) => `<button class="home-rec-item" data-home-rec="1">
          <span class="home-rec-icon">${icon('star')}</span>
          <span class="home-rec-text"><span class="home-rec-name">${esc(projects[c.slug] ? projects[c.slug].title : c.slug)}</span><span class="home-rec-desc">${esc(c.desc)}</span></span>
          <span class="home-rec-arrow" aria-hidden="true">▶</span>
        </button>`).join('');
  return items + (note ? `<p class="note rec-selection-note">${icon('info')}${esc(note)}</p>` : '');
}
function refreshHomeRecList(entry) {
  const list = document.querySelector('[data-home-rec-list]');
  if (list && entry.result && list.dataset.recKey === entry.key) {
    list.innerHTML = homeRecListHtml(entry.result);
  }
}
function fmtDate(y, m, d) {
  const dow = ['日', '月', '火', '水', '木', '金', '土'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}月${d}日（${dow}）`;
}
let recCache = {}; // slug -> {project, result|null, error}
async function ensureRecData(slug) {
  const key = slug + '|' + targetKey();
  if (recCache[key]) return recCache[key];
  recCache[key] = { project: null, result: null, loading: true };
  try {
    const project = await fetchProject(slug);
    let result = null;
    try { result = await checkOne(slug); } catch { result = null; }
    recCache[key] = { project, result, loading: false };
  } catch {
    recCache[key] = { project: null, result: null, loading: false, error: true };
  }
  return recCache[key];
}
function recBadge(data) {
  if (!data || data.loading) return '<span class="badge unknown">' + icon('clock') + '確認中</span>';
  if (!data.result) return '<span class="badge unknown">' + icon('warn') + '確認できませんでした</span>';
  return data.result.supported
    ? '<span class="badge ok">' + icon('shield') + `${esc(state.version)} / ${esc(state.loader)} 対応済み</span>`
    : '<span class="badge ng">' + icon('cross') + `${esc(state.version)} / ${esc(state.loader)} 未対応</span>`;
}
function recCard(cand, data, idx) {
  const p = data && data.project;
  const name = p ? p.title : cand.slug;
  const iconUrl = p && p.icon_url ? `<img src="${esc(p.icon_url)}" alt="">` : '<img alt="">';
  const inLater = state.later.includes(cand.slug);
  return `<article class="card" style="animation-delay:${idx * 40}ms">
    <div class="card-head">${iconUrl}
      <div><div class="name">${esc(name)}</div><div class="slug">${esc(cand.slug)}</div></div>
    </div>
    ${recBadge(data)}
    <p class="desc">${esc(cand.desc)}<br>${esc(cand.merit)}</p>
    <div class="card-btns">
      <a class="btn btn-small" href="https://modrinth.com/mod/${esc(cand.slug)}" target="_blank" rel="noopener">${icon('link')}Modrinth</a>
      <button class="btn btn-small ${inLater ? 'active-toggle' : ''}" data-later="${esc(cand.slug)}">${icon('eye')}${inLater ? 'あとで見る済み' : 'あとで見る'}</button>
      <button class="btn btn-small" data-addrec="${esc(cand.slug)}">${icon('chest')}プリセットに追加</button>
    </div>
  </article>`;
}
async function renderRecInto(gridEl, cands) {
  delete gridEl.dataset.recKey;
  gridEl.innerHTML = cands.map((c, i) => recCard(c, recCache[c.slug + '|' + targetKey()], i)).join('');
  await Promise.all(cands.map((c) => ensureRecData(c.slug)));
  gridEl.innerHTML = cands.map((c, i) => recCard(c, recCache[c.slug + '|' + targetKey()], i)).join('');
}
/* 今日／過去のおすすめ: 対応している候補だけを最大3件表示する。
   確認中はローディングを出し、未対応MODは一切カードにしない。 */
async function renderRecSelectionInto(gridEl, dayNum) {
  const entry = ensureRecSelection(dayNum);
  gridEl.dataset.recKey = entry.key;
  if (!entry.result) gridEl.innerHTML = recLoadingHtml();
  const result = await entry.promise;
  if (gridEl.dataset.recKey !== entry.key) return; // 日付や対象が変わっていたら古い結果を描かない
  const note = recSelectionNote(result);
  const noteHtml = note ? `<p class="note rec-selection-note">${icon('info')}${esc(note)}</p>` : '';
  if (!result.selected.length) {
    gridEl.innerHTML = noteHtml;
    return;
  }
  gridEl.innerHTML = result.selected
    .map((c, i) => recCard(c, recCache[c.slug + '|' + targetKey()], i)).join('') + noteHtml;
  await Promise.all(result.selected.map((c) => ensureRecData(c.slug)));
  if (gridEl.dataset.recKey !== entry.key) return;
  gridEl.innerHTML = result.selected
    .map((c, i) => recCard(c, recCache[c.slug + '|' + targetKey()], i)).join('') + noteHtml;
}
let pastSel = null;   // {y,m,d}
let pastMonth = null; // {y,m}
async function renderRec() {
  syncRecTabLabel();
  document.querySelectorAll('.sub-btn').forEach((b) => {
    const on = b.dataset.recview === state.recView;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
  });
  $('recToday').hidden = state.recView !== 'today';
  $('recLater').hidden = state.recView !== 'later';
  $('recPast').hidden = state.recView !== 'past';
  const t = jstToday();
  if (state.recView === 'today') {
    els.recDateTitle.textContent = `1日3MOD ${fmtDate(t.y, t.m, t.d)}`;
    await renderRecSelectionInto(els.recGrid, dayNumOf(t.y, t.m, t.d));
  } else if (state.recView === 'later') {
    const cands = state.later.map((slug) => REC_CANDIDATES.find((c) => c.slug === slug) || { slug, desc: '', merit: '' });
    els.laterEmpty.hidden = cands.length > 0;
    await renderRecInto(els.laterGrid, cands);
  } else {
    if (!pastSel) pastSel = { ...t };
    if (!pastMonth) pastMonth = { y: t.y, m: t.m };
    renderCalendar();
    els.pastDateTitle.textContent = fmtDate(pastSel.y, pastSel.m, pastSel.d) + ' のおすすめ';
    await renderRecSelectionInto(els.pastGrid, dayNumOf(pastSel.y, pastSel.m, pastSel.d));
  }
}
function renderCalendar() {
  const t = jstToday();
  const todayNum = dayNumOf(t.y, t.m, t.d);
  const { y, m } = pastMonth;
  els.calTitle.textContent = `${y}年${m}月`;
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let html = ['日', '月', '火', '水', '木', '金', '土'].map((d) => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < firstDow; i++) html += '<button type="button" class="cal-day empty" disabled aria-hidden="true" tabindex="-1"></button>';
  for (let d = 1; d <= daysInMonth; d++) {
    const num = dayNumOf(y, m, d);
    const allowed = num <= todayNum && num >= todayNum - 13;
    const cls = ['cal-day', num === todayNum ? 'today' : '', pastSel && dayNumOf(pastSel.y, pastSel.m, pastSel.d) === num ? 'sel' : ''].join(' ');
    html += `<button type="button" class="${cls}" data-day="${d}" aria-label="${y}年${m}月${d}日${num === todayNum ? '（今日）' : ''}" ${pastSel && dayNumOf(pastSel.y, pastSel.m, pastSel.d) === num ? 'aria-pressed="true"' : 'aria-pressed="false"'} ${allowed ? '' : 'disabled'}>${d}</button>`;
  }
  els.calGrid.innerHTML = html;
  const minMonth = (() => { const dt = new Date(Date.UTC(t.y, t.m - 1, t.d) - 13 * 86400000); return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1 }; })();
  els.calPrev.disabled = y < minMonth.y || (y === minMonth.y && m <= minMonth.m);
  els.calNext.disabled = y > t.y || (y === t.y && m >= t.m);
}
els.calGrid.addEventListener('click', (e) => {
  const b = e.target.closest('[data-day]');
  if (!b || b.disabled) return;
  pastSel = { y: pastMonth.y, m: pastMonth.m, d: Number(b.dataset.day) };
  renderRec();
});
els.calPrev.addEventListener('click', () => {
  pastMonth = pastMonth.m === 1 ? { y: pastMonth.y - 1, m: 12 } : { y: pastMonth.y, m: pastMonth.m - 1 };
  renderRec();
});
els.calNext.addEventListener('click', () => {
  pastMonth = pastMonth.m === 12 ? { y: pastMonth.y + 1, m: 1 } : { y: pastMonth.y, m: pastMonth.m + 1 };
  renderRec();
});

/* おすすめ・あとで見る・過去 共通のカード操作 */
async function onRecCardClick(e) {
  const laterBtn = e.target.closest('[data-later]');
  if (laterBtn) {
    const slug = laterBtn.dataset.later;
    if (state.later.includes(slug)) state.later = state.later.filter((s) => s !== slug);
    else state.later.push(slug);
    save(); renderRec();
    return;
  }
  const addBtn = e.target.closest('[data-addrec]');
  if (addBtn) await addToPresetFlow(addBtn.dataset.addrec, true);
}
els.recGrid.addEventListener('click', onRecCardClick);
els.laterGrid.addEventListener('click', onRecCardClick);
els.pastGrid.addEventListener('click', onRecCardClick);

/* ================= MOD追加フロー（前提確認つき） ================= */
async function missingDepsFor(slug, preset) {
  // 対象バージョンでの前提MODのうち、実効リストに無いものを返す
  let deps = [];
  try {
    const r = await checkOne(slug);
    deps = r.deps;
  } catch { return []; }
  const eff = effectiveMods(preset);
  const ids = new Set();
  for (const e of eff) { const p = projects[e.slug]; if (p) ids.add(p.id); }
  return deps.filter((d) => !ids.has(d.id) && d.slug && d.slug !== slug);
}
async function addModToPreset(preset, slug, { fromRec } = {}) {
  if (effectiveMods(preset).some((e) => e.slug === slug)) return 'exists';
  try { await fetchProject(slug); } catch { return 'notfound'; }
  const missing = await missingDepsFor(slug, preset);
  if (missing.length) {
    const idx = await choiceOverlay({
      title: '前提MODの確認',
      note: `「${slug}」には前提MODが必要です: ${missing.map((d) => d.name).join('、')}`,
      items: [
        { label: '前提MODも追加する', icon: 'branch', meta: missing.map((d) => d.slug).join(', ') },
        { label: 'このMODだけ追加する', icon: 'plus', meta: '前提不足の警告が表示されます' },
      ],
    });
    if (idx === -1) return 'cancelled';
    if (idx === 0) {
      for (const d of missing) {
        if (!preset.mods.includes(d.slug)) { preset.mods.push(d.slug); try { await fetchProject(d.slug); } catch { /* ignore */ } }
      }
    }
  }
  preset.mods.push(slug);
  if (fromRec) { preset.notInstalled = preset.notInstalled || {}; preset.notInstalled[slug] = true; }
  save();
  return 'added';
}
async function addToPresetFlow(slug, fromRec) {
  let preset = null;
  if (!hasPresets()) {
    const idx = await choiceOverlay({
      title: 'プリセットがありません',
      note: 'このMODを追加するには、まずプリセットを作成してください。',
      items: [{ label: 'プリセットを作って追加', icon: 'plus', meta: '名前を付けて作成' }],
    });
    if (idx === -1) return;
    preset = await createPresetFlow();
    if (!preset) return;
  } else {
    const items = state.presets.map((p) => {
      const exists = effectiveMods(p).some((e) => e.slug === slug);
      return { label: p.name, icon: exists ? 'check' : 'chest', meta: exists ? '追加済み' : `全 ${effectiveMods(p).length} MOD`, disabled: exists };
    });
    items.push({ label: '新しいプリセットを作って追加', icon: 'plus', meta: '' });
    const idx = await choiceOverlay({
      title: activePreset() ? 'どのプリセットに追加しますか？' : '追加先のプリセットを選択',
      note: activePreset() ? '' : 'プリセットが未選択です。追加先を選んでください。',
      items,
    });
    if (idx === -1) return;
    preset = idx === state.presets.length ? await createPresetFlow() : state.presets[idx];
    if (!preset) return;
  }
  const res = await addModToPreset(preset, slug, { fromRec });
  if (res === 'added') {
    // 前回チェック結果は消さずに表示し続ける (追加分だけ未チェックになる)
    save(); refreshPresetViews();
    await confirmOverlay({ title: '追加しました', body: `「${esc(slug)}」をプリセット「${esc(preset.name)}」に追加しました。`, okLabel: '閉じる' });
  }
}

/* ================= 設定: MOD追加・管理 ================= */
async function onAdd(e) {
  e.preventDefault();
  const q = els.addInput.value.trim();
  if (!q) return;
  setMessage('');
  els.searchResults.innerHTML = '';
  let preset = activePreset();
  if (!preset) {
    preset = await selectPresetFlow();
    if (!preset) { setMessage('プリセットを選択または追加してください。'); return; }
  }
  const lower = q.toLowerCase();
  let isSlug = false;
  try { await fetchProject(lower); isSlug = true; } catch { /* 検索へ */ }
  if (isSlug) {
    const res = await addModToPreset(preset, lower, {});
    if (res === 'added') { els.addInput.value = ''; save(); refreshPresetViews(); }
    else if (res === 'exists') setMessage('すでに追加されています: ' + lower);
    else if (res === 'notfound') setMessage('Modrinthで見つかりませんでした: ' + lower);
    return;
  }
  try {
    const facets = encodeURIComponent('[["project_type:mod"]]');
    const data = await api(`/search?query=${encodeURIComponent(q)}&facets=${facets}&limit=8`);
    if (!data.hits.length) { setMessage('検索結果がありませんでした'); return; }
    els.searchResults.innerHTML = data.hits.map((h) =>
      `<button type="button" class="btn search-hit" data-add="${esc(h.slug)}">${icon('search')} ${esc(h.title)}（${esc(h.slug)}）</button>`
    ).join('');
    els.searchResults.querySelectorAll('[data-add]').forEach((b) => {
      b.addEventListener('click', async () => {
        let target = activePreset();
        if (!target) target = await selectPresetFlow();
        if (!target) { setMessage('プリセットを選択または追加してください。'); return; }
        const res = await addModToPreset(target, b.dataset.add, {});
        if (res === 'added') { els.addInput.value = ''; els.searchResults.innerHTML = ''; save(); refreshPresetViews(); }
        else if (res === 'exists') setMessage('すでに追加されています');
      });
    });
  } catch (err) {
    setMessage('検索に失敗しました: ' + err.message);
  }
}
els.addForm.addEventListener('submit', onAdd);

/* 設定のMOD一覧は折りたたみ可能。初期表示は5件以下なら開く、それより多いと閉じる */
let manageOpen = null;
let manageOpenFor = null;
function applyManageCollapse() {
  els.manageCollapse.classList.toggle('open', !!manageOpen);
  els.manageToggle.setAttribute('aria-expanded', String(!!manageOpen));
}
els.manageToggle.addEventListener('click', () => {
  manageOpen = !manageOpen;
  applyManageCollapse();
});

function renderSettings() {
  const preset = activePreset();
  if (els.presetExportAllBtn) els.presetExportAllBtn.disabled = !hasPresets();
  const addSubmit = els.addForm.querySelector('button[type="submit"]');
  els.addInput.disabled = !preset;
  if (addSubmit) addSubmit.disabled = !preset;
  els.addInput.placeholder = preset
    ? 'Modrinthのスラッグを入力、または名前で検索'
    : (hasPresets() ? 'プリセットを選択するとMODを追加できます' : 'プリセットを追加するとMODを追加できます');
  if (!preset) {
    manageOpen = true;
    manageOpenFor = null;
    els.manageCount.textContent = '未選択';
    applyManageCollapse();
    els.manageToggle.disabled = true;
    els.manageList.innerHTML = presetPromptHtml({ includeSearch: true });
    els.presetList.innerHTML = (hasPresets()
      ? '<p class="note check-stale">プリセットが選択されていません。下のプリセットから選択してください。</p>'
      : presetPromptHtml())
      + state.presets.map((p) => {
        const effP = effectiveMods(p);
        const chain = presetChain(p);
        const meta = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '') + `全 ${effP.length} MOD ・ ${presetTargetLabel(p)}`;
        return `<div class="preset-row">
          ${icon(p.parentId ? 'branch' : 'chest', 'ic ic-row')}<div class="grow"><div class="rname">${esc(p.name)}</div><div class="rmeta">${esc(meta)}</div></div>
          <button class="btn btn-small" data-pselect="${esc(p.id)}">${icon('check')}選択</button>
          <button class="icon-btn" data-pmenu="${esc(p.id)}" title="メニュー" aria-label="メニュー" aria-haspopup="menu">${icon('dots')}</button>
        </div>`;
      }).join('');
    return;
  }
  els.manageToggle.disabled = false;
  const eff = effectiveMods(preset);
  if (manageOpenFor !== preset.id) {
    manageOpen = eff.length <= 5;
    manageOpenFor = preset.id;
  }
  els.manageCount.textContent = `全 ${eff.length} MOD`;
  applyManageCollapse();
  els.manageList.innerHTML = eff.map((e) => {
    const p = projects[e.slug];
    const name = p ? p.title : e.slug;
    const img = p && p.icon_url ? `<img src="${esc(p.icon_url)}" alt="">` : '<img alt="">';
    const inherited = e.owner.id !== preset.id;
    const fresh = !!(e.owner.notInstalled && e.owner.notInstalled[e.slug]);
    return `<div class="manage-row">${img}
      <div class="grow"><div class="rname">${esc(name)}</div><div class="rmeta">${esc(e.slug)}</div></div>
      ${inherited ? `<span class="tag">${icon('branch','ic ic-sm')}${esc(e.owner.name)} から継承</span>` : ''}
      ${fresh ? '<span class="tag fresh">' + icon('tag','ic ic-sm') + '未導入</span>' : ''}
      ${fresh ? `<button class="btn btn-small" data-minstall="${esc(e.slug)}">${icon('check')}導入した</button>` : ''}
      ${inherited ? '' : `<button class="icon-btn icon-btn-danger" data-mremove="${esc(e.slug)}" title="削除" aria-label="削除">${icon('trash')}</button>`}
    </div>`;
  }).join('') || '<p class="note">' + icon('compass','ic ic-sm') + 'MODがありません。</p>';

  els.presetList.innerHTML = state.presets.map((p) => {
    const effP = effectiveMods(p);
    const chain = presetChain(p);
    const meta = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '') + `全 ${effP.length} MOD ・ ${presetTargetLabel(p)}`;
    return `<div class="preset-row">
      ${icon(p.parentId ? 'branch' : 'chest', 'ic ic-row')}<div class="grow"><div class="rname">${esc(p.name)}${p.id === state.activeId ? ' （使用中）' : ''}</div><div class="rmeta">${esc(meta)}</div></div>
      ${derivWarnings(p).length ? '<span class="tag fresh">' + icon('redstone','ic ic-sm') + '派生先で未対応あり</span>' : ''}
      <button class="icon-btn" data-pmenu="${esc(p.id)}" title="メニュー" aria-label="メニュー" aria-haspopup="menu">${icon('dots')}</button>
    </div>`;
  }).join('');
}
els.manageList.addEventListener('click', async (e) => {
  const rm = e.target.closest('[data-mremove]');
  if (rm) {
    const slug = rm.dataset.mremove;
    const preset = activePreset();
    if (!preset) return;
    const ok = await confirmOverlay({
      title: '削除の確認',
      body: `「${esc(projects[slug] ? projects[slug].title : slug)}」をプリセット「${esc(preset.name)}」から削除しますか？`,
      okLabel: '削除する', danger: true,
    });
    if (ok) {
      preset.mods = preset.mods.filter((s) => s !== slug);
      if (preset.notInstalled) delete preset.notInstalled[slug];
      save(); refreshPresetViews();
    }
    return;
  }
  const ins = e.target.closest('[data-minstall]');
  if (ins) {
    const slug = ins.dataset.minstall;
    const preset = activePreset();
    if (!preset) return;
    const entry = effectiveMods(preset).find((x) => x.slug === slug);
    if (entry) { if (entry.owner.notInstalled) delete entry.owner.notInstalled[slug]; save(); refreshPresetViews(); }
  }
});

/* ================= プリセット管理 ================= */
async function pickBasePreset({ title, excludeIds, currentId }) {
  const items = [{ label: 'なし（通常のプリセット）', icon: 'chest', meta: '' }];
  const candidates = state.presets.filter((p) => !excludeIds.includes(p.id));
  for (const p of candidates) items.push({ label: p.name, icon: 'branch', meta: `全 ${effectiveMods(p).length} MOD` });
  const idx = await choiceOverlay({ title, items });
  if (idx === -1) return undefined;
  if (idx === 0) return null;
  return candidates[idx - 1].id === currentId ? currentId : candidates[idx - 1].id;
}
async function createPresetFlow() {
  const name = await nameOverlay({ title: 'プリセットを追加', initial: '', okLabel: hasPresets() ? '次へ' : '追加する' });
  if (!name) return null;
  let baseId = null;
  if (hasPresets()) {
    baseId = await pickBasePreset({ title: '派生元を選ぶ（任意）', excludeIds: [] });
    if (baseId === undefined) return null;
  }
  if (baseId && presetChain(presetById(baseId)).length >= 6) {
    await confirmOverlay({ title: '派生の上限', body: '派生は5段階までです。', okLabel: '閉じる' });
    return null;
  }
  const base = baseId ? presetById(baseId) : null;
  const p = { id: uid(), name, mods: [], parentId: baseId || null, notInstalled: {},
    version: base ? base.version : state.version, loader: base ? base.loader : state.loader };
  state.presets.push(p);
  setActivePreset(p.id);
  save(); refreshPresetViews();
  return p;
}
async function renamePresetFlow(p) {
  const name = await nameOverlay({ title: '名前を変更', initial: p.name, okLabel: '変更する' });
  if (!name) return;
  p.name = name;
  save(); refreshPresetViews();
}
async function duplicatePresetFlow(p) {
  const name = await nameOverlay({ title: 'プリセットを複製', initial: p.name + 'のコピー', okLabel: '複製する' });
  if (!name) return;
  const np = { id: uid(), name, mods: p.mods.slice(), parentId: p.parentId, notInstalled: Object.assign({}, p.notInstalled), version: p.version, loader: p.loader };
  state.presets.push(np);
  save(); refreshPresetViews();
}
async function changeBaseFlow(p) {
  const exclude = [p.id, ...descendantsOf(p.id).map((d) => d.id)];
  const baseId = await pickBasePreset({ title: '派生元を変更', excludeIds: exclude, currentId: p.parentId });
  if (baseId === undefined || baseId === p.parentId) return;
  if (baseId && presetChain(presetById(baseId)).length + presetChain(p).length - 1 > 6) {
    await confirmOverlay({ title: '派生の上限', body: '派生は5段階までです。', okLabel: '閉じる' });
    return;
  }
  p.parentId = baseId;
  save(); refreshPresetViews();
}
async function materializeFlow(p) {
  const ok = await confirmOverlay({
    title: '派生を解除',
    body: `継承している構成をすべて「${esc(p.name)}」自身のMODとして実体化し、通常のプリセットにしますか？`,
    okLabel: '解除する',
  });
  if (!ok) return;
  const eff = effectiveMods(p);
  const merged = {};
  for (const e of eff) if (e.owner.notInstalled && e.owner.notInstalled[e.slug]) merged[e.slug] = true;
  p.mods = eff.map((e) => e.slug);
  p.notInstalled = merged;
  p.parentId = null;
  save(); refreshPresetViews();
}
async function deletePresetFlow(p) {
  const children = state.presets.filter((c) => c.parentId === p.id);
  const note = children.length
    ? `<br>派生プリセット（${children.map((c) => esc(c.name)).join('、')}）は、派生元が一段上に付け替わります。` : '';
  const ok = await confirmOverlay({
    title: '削除の確認',
    body: `プリセット「${esc(p.name)}」と追加MOD（${p.mods.length}個）を削除しますか？${note}`,
    okLabel: '削除する', danger: true,
  });
  if (!ok) return;
  for (const c of children) c.parentId = p.parentId;
  state.presets = state.presets.filter((x) => x.id !== p.id);
  if (state.activeId === p.id) setActivePreset(null); // 勝手に次を選ばず、選択を促す (対象は前回値を保持)
  save(); refreshPresetViews();
}
els.presetList.addEventListener('click', (e) => {
  const selectBtn = e.target.closest('[data-pselect]');
  if (selectBtn) {
    setActivePreset(selectBtn.dataset.pselect);
    save(); refreshPresetViews();
    return;
  }
  const btn = e.target.closest('[data-pmenu]');
  if (!btn) return;
  const p = presetById(btn.dataset.pmenu);
  if (!p) return;
  const items = [
    { label: '名前を変更', icon: 'edit', onClick: () => renamePresetFlow(p) },
    { label: '複製', icon: 'copy', onClick: () => duplicatePresetFlow(p) },
    { label: '派生元を変更', icon: 'branch', onClick: () => changeBaseFlow(p) },
  ];
  if (p.parentId) items.push({ label: '派生を解除', icon: 'layers', onClick: () => materializeFlow(p) });
  items.push({ label: 'エクスポート', icon: 'download', onClick: () => exportPresetFlow(p) });
  items.push({ label: 'このプリセットに切り替え', icon: 'refresh', onClick: () => { setActivePreset(p.id); save(); refreshPresetViews(); } });
  items.push({ label: '削除', icon: 'trash', danger: true, onClick: () => deletePresetFlow(p) });
  openMenu(btn, items);
});
els.presetAddBtn.addEventListener('click', createPresetFlow);

/* ================= プリセットのエクスポート / インポート (JSON) =================
   形式 (スペース版と共通):
   { "app": "MineModWatch", "format": "preset-export", "formatVersion": 1,
     "exportedAt": ISO文字列,
     "presets": [ { "name": プリセット名, "base": 派生元プリセット名 or null,
                    "mods": [ { "slug": "...", "name": "..." } ] } ] }
   インポートは既存プリセットを上書きせず、名前が重なったら「名前 (2)」等に変えて追加する。
   派生元は、ファイル内に同名プリセットがあればそれに、無ければ既存の同名プリセットに紐付ける。 */
const PRESET_EXPORT_FORMAT = 'preset-export';
const PRESET_EXPORT_VERSION = 1;

function presetExportEntry(p) {
  const parent = p.parentId ? presetById(p.parentId) : null;
  return {
    name: p.name,
    base: parent ? parent.name : null,
    version: p.version || '',
    loader: p.loader || 'fabric',
    mods: p.mods.map((slug) => ({ slug, name: projects[slug] ? projects[slug].title : slug })),
  };
}
function buildPresetExport(presets) {
  return {
    app: 'MineModWatch',
    format: PRESET_EXPORT_FORMAT,
    formatVersion: PRESET_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    presets: presets.map(presetExportEntry),
  };
}
function safeFileName(name) {
  const cleaned = String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 80);
  return cleaned || 'preset';
}
function exportStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}
function downloadPresetJson(presets, filename) {
  const text = JSON.stringify(buildPresetExport(presets), null, 2);
  downloadBlob(new Blob([text], { type: 'application/json' }), filename);
}
function setPresetIoMessage(text) {
  if (els.presetIoMessage) els.presetIoMessage.textContent = text || '';
}
/* 1件エクスポート: 派生プリセットは派生元チェーンも一緒に書き出し、読み戻しで構成を復元できるようにする */
function exportPresetFlow(p) {
  const chain = presetChain(p).slice().reverse(); // 祖先が先
  downloadPresetJson(chain, `${safeFileName(p.name)}.json`);
  setPresetIoMessage(chain.length > 1
    ? `「${p.name}」を派生元（${chain.slice(0, -1).map((x) => x.name).join('、')}）と一緒にエクスポートしました。`
    : `「${p.name}」をエクスポートしました。`);
}
function exportAllPresetsFlow() {
  if (!hasPresets()) return;
  downloadPresetJson(state.presets, `minemodwatch-presets-${exportStamp()}.json`);
  setPresetIoMessage(`全 ${state.presets.length} プリセットをエクスポートしました。`);
}
if (els.presetExportAllBtn) els.presetExportAllBtn.addEventListener('click', exportAllPresetsFlow);

/* --- インポート: 解析と検証 --- */
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
function parsePresetImportData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('JSONの形式が違います。MineModWatchでエクスポートしたファイルを選んでください。');
  }
  if (data.format !== undefined && data.format !== PRESET_EXPORT_FORMAT) {
    throw new Error('MineModWatchのプリセットファイルではありません。');
  }
  if (typeof data.formatVersion === 'number' && data.formatVersion > PRESET_EXPORT_VERSION) {
    throw new Error('このファイルは新しい形式（formatVersion ' + data.formatVersion + '）のため、このバージョンでは読み込めません。');
  }
  if (!Array.isArray(data.presets) || !data.presets.length) {
    throw new Error('ファイルにプリセットが含まれていません。');
  }
  if (data.presets.length > 200) throw new Error('プリセットが多すぎます（上限200件）。');
  return data.presets.map((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`${i + 1}件目のプリセットの形式が違います。`);
    }
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `インポートしたプリセット${i + 1}`;
    const base = typeof raw.base === 'string' && raw.base.trim() ? raw.base.trim() : null;
    const rawMods = Array.isArray(raw.mods) ? raw.mods : [];
    if (rawMods.length > 1000) throw new Error(`「${name}」のMODが多すぎます（上限1000件）。`);
    const mods = [];
    const seen = new Set();
    for (const m of rawMods) {
      const slug = typeof m === 'string' ? m.trim()
        : (m && typeof m === 'object' && typeof m.slug === 'string' ? m.slug.trim() : '');
      if (!slug) continue; // 欠けは許容して飛ばす
      if (!SLUG_RE.test(slug)) throw new Error(`「${name}」に不正なスラッグ「${slug}」が含まれています。`);
      if (!seen.has(slug)) { seen.add(slug); mods.push(slug); }
    }
    const version = typeof raw.version === 'string' ? raw.version.trim() : '';
    const loader = LOADERS.includes(raw.loader) ? raw.loader : null;
    return { name, base, mods, version, loader };
  });
}
function parsePresetImportText(text) {
  let data;
  try { data = JSON.parse(String(text).replace(/^\uFEFF/, '')); }
  catch { throw new Error('JSONとして読み取れませんでした。ファイルが壊れていないか確認してください。'); }
  return parsePresetImportData(data);
}

/* 取り込み計画: 名前衝突の付け替え、派生元の解決、循環・深さ上限・継承重複の調整を行う */
function planPresetImport(entries) {
  const usedNames = new Set(state.presets.map((p) => p.name));
  const planned = entries.map((entry) => {
    let finalName = entry.name;
    if (usedNames.has(finalName)) {
      let n = 2;
      while (usedNames.has(`${entry.name} (${n})`)) n++;
      finalName = `${entry.name} (${n})`;
    }
    usedNames.add(finalName);
    return {
      name: entry.name, finalName, base: entry.base, mods: entry.mods.slice(),
      parent: null, parentLabel: null, warnings: [],
      preset: { id: uid(), name: finalName, mods: entry.mods.slice(), parentId: null, notInstalled: {}, version: entry.version || '', loader: entry.loader || '' },
    };
  });
  // 派生元の解決: ファイル内の同名 (最初の一致) を優先し、無ければ既存プリセットを探す
  for (const item of planned) {
    if (!item.base) continue;
    const inFile = planned.find((x) => x !== item && x.name === item.base);
    if (inFile) {
      item.parent = inFile;
      item.parentLabel = inFile.finalName;
    } else {
      const existing = state.presets.find((p) => p.name === item.base);
      if (existing) {
        item.parent = existing;
        item.parentLabel = existing.name;
      } else {
        item.warnings.push(`派生元「${item.base}」が見つからないため、通常のプリセットとして取り込みます`);
      }
    }
  }
  // 深さ (派生は5段階まで = チェーン長6以下) と循環のチェック。
  // 既存プリセットに紐付く場合はそのチェーン長を土台にする。
  const depthOf = (item, seen) => {
    if (!item.parent) return 1;
    if (seen.has(item)) return Infinity; // 循環
    seen.add(item);
    if (planned.includes(item.parent)) return depthOf(item.parent, seen) + 1;
    return presetChain(item.parent).length + 1;
  };
  for (const item of planned) {
    if (item.parent && depthOf(item, new Set()) > 6) {
      item.warnings.push('派生の上限（5段階）を超えるか循環しているため、派生元なしで取り込みます');
      item.parent = null;
      item.parentLabel = null;
    }
  }
  for (const item of planned) {
    item.preset.parentId = item.parent ? item.parent.id || item.parent.preset.id : null;
    // 対象がファイルに無ければ派生元、それも無ければ現在の対象を引き継ぐ
    const parentPreset = item.parent ? (planned.includes(item.parent) ? item.parent.preset : item.parent) : null;
    if (!item.preset.version) item.preset.version = parentPreset ? parentPreset.version : state.version;
    if (!item.preset.loader) item.preset.loader = parentPreset ? parentPreset.loader : state.loader;
  }
  // 祖先から継承するMODと重複する自前MODは取り除く (既存の不変条件に合わせる)
  const ancestorSlugs = (item, seen) => {
    const out = new Set();
    let cur = item.parent;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const mods = planned.includes(cur) ? cur.preset.mods : cur.mods;
      for (const slug of mods) out.add(slug);
      cur = planned.includes(cur) ? cur.parent : (cur.parentId ? presetById(cur.parentId) : null);
    }
    return out;
  };
  for (const item of planned) {
    if (!item.parent) continue;
    const inherited = ancestorSlugs(item, new Set());
    const before = item.preset.mods.length;
    item.preset.mods = item.preset.mods.filter((slug) => !inherited.has(slug));
    const removed = before - item.preset.mods.length;
    if (removed > 0) item.warnings.push(`派生元から継承するMODと重複する ${removed} 件を除きます`);
  }
  return planned;
}
function applyPresetImport(planned) {
  for (const item of planned) state.presets.push(item.preset);
  if (!state.activeId && planned.length) setActivePreset(planned[0].preset.id);
  save();
  refreshPresetViews();
  setPresetIoMessage(`${planned.length} プリセットをインポートしました。`);
  // MOD名表示のためプロジェクト情報を裏で取得して再描画 (失敗しても取り込み自体は完了)
  const slugs = [...new Set(planned.flatMap((item) => item.preset.mods))];
  if (slugs.length && typeof fetch === 'function') {
    Promise.all(slugs.map((slug) => fetchProject(slug).catch(() => null)))
      .then(() => refreshPresetViews()).catch(() => { /* ignore */ });
  }
}
function importPreviewOverlay(planned) {
  return new Promise((resolve) => {
    const rows = planned.map((item) => {
      const renamed = item.finalName !== item.name;
      const meta = [
        `MOD ${item.preset.mods.length} 件`,
        `対象: Minecraft ${item.preset.version || '…'} / ${item.preset.loader}`,
        item.parentLabel ? `派生元: ${item.parentLabel}` : '派生元: なし',
      ].join(' ・ ');
      return `<div class="preset-import-row">
        <div class="rname">${icon(item.parentLabel ? 'branch' : 'chest', 'ic ic-sm')} ${esc(item.finalName)}${renamed ? ` <span class="rmeta">（元の名前: ${esc(item.name)}）</span>` : ''}</div>
        <div class="rmeta">${esc(meta)}</div>
        ${item.warnings.map((w) => `<div class="rmeta warn">${icon('warn', 'ic ic-sm')} ${esc(w)}</div>`).join('')}
      </div>`;
    }).join('');
    const ov = openOverlay(`
      <h3>${icon('upload')}プリセットのインポート</h3>
      <p class="note">次の ${planned.length} プリセットを追加します。既存のプリセットは上書きされません。</p>
      <div class="preset-import-list">${rows}</div>
      <div class="overlay-btns">
        <button type="button" class="btn" id="ovCancel">${icon('cross')}やめる</button>
        <button type="button" class="btn btn-green" id="ovOk">${icon('check')}インポートする</button>
      </div>`, () => resolve(false));
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(false); });
    const okBtn = ov.querySelector('#ovOk');
    okBtn.addEventListener('click', () => { closeOverlay(); resolve(true); });
    okBtn.focus();
  });
}
async function handlePresetImportFile(file) {
  setPresetIoMessage('');
  try {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) throw new Error('ファイルが大きすぎます（上限10MB）。');
    const text = await file.text();
    const entries = parsePresetImportText(text);
    const planned = planPresetImport(entries);
    if (await importPreviewOverlay(planned)) applyPresetImport(planned);
  } catch (err) {
    const message = err && err.message ? err.message : 'インポートに失敗しました。';
    setPresetIoMessage(message);
    await confirmOverlay({ title: 'インポートできません', body: esc(message), okLabel: '閉じる' });
  }
}
if (els.presetImportFile) {
  els.presetImportFile.addEventListener('change', () => {
    const file = els.presetImportFile.files && els.presetImportFile.files[0];
    els.presetImportFile.value = '';
    handlePresetImportFile(file);
  });
}

/* ================= modsフォルダ取り込み ================= */
let importFound = []; // [{slug, title, file}]
async function sha1Hex(buf) {
  const h = await crypto.subtle.digest('SHA-1', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function handleImportFiles(fileList) {
  const files = [...fileList].filter((f) => f.name.toLowerCase().endsWith('.jar'));
  if (!files.length) { els.importReview.innerHTML = '<p class="note">.jar ファイルが見つかりませんでした。</p>'; return; }
  if (!crypto.subtle) {
    els.importReview.innerHTML = '<p class="note">この環境ではハッシュ計算（crypto.subtle）が使えません。https または localhost で開いてください。</p>';
    return;
  }
  els.importReview.innerHTML = '<p class="note">照合中…</p>';
  const byHash = {};
  for (const f of files) {
    try { byHash[await sha1Hex(await f.arrayBuffer())] = f.name; } catch { /* skip */ }
  }
  const hashes = Object.keys(byHash);
  let versionMap = {};
  try {
    versionMap = await api('/version_files', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ hashes, algorithm: 'sha1' }),
    });
  } catch (e) {
    els.importReview.innerHTML = `<p class="note">Modrinthへの照合に失敗しました: ${esc(e.message)}</p>`;
    return;
  }
  const projectIds = [...new Set(Object.values(versionMap).map((v) => v.project_id))];
  if (projectIds.length) {
    try {
      const ps = await api('/projects?ids=' + encodeURIComponent(JSON.stringify(projectIds)));
      for (const p of ps) { projects[p.slug] = p; projectById[p.id] = p; }
    } catch { /* ignore */ }
  }
  importFound = [];
  const rows = hashes.map((h) => {
    const v = versionMap[h];
    const file = byHash[h];
    if (v && projectById[v.project_id]) {
      const p = projectById[v.project_id];
      if (!importFound.some((x) => x.slug === p.slug)) importFound.push({ slug: p.slug, title: p.title, file });
      return `<div class="import-item">${icon('check')} ${esc(file)} → <b>${esc(p.title)}</b>（${esc(v.version_number)}）</div>`;
    }
    return `<div class="import-item"><span class="miss">${esc(file)} → 特定できませんでした</span></div>`;
  });
  els.importReview.innerHTML = rows.join('') + (importFound.length
    ? `<div class="overlay-btns" style="justify-content:flex-start"><button class="btn btn-green" id="importSave">${icon('chest')}特定できた ${importFound.length} 件をプリセットとして保存</button></div>`
    : '');
  const saveBtn = $('importSave');
  if (saveBtn) saveBtn.addEventListener('click', async () => {
    const name = await nameOverlay({ title: '取り込んだMODをプリセットとして保存', initial: 'インポートしたMOD', okLabel: '保存する' });
    if (!name) return;
    const p = { id: uid(), name, mods: importFound.map((x) => x.slug), parentId: null, notInstalled: {}, version: state.version, loader: state.loader };
    state.presets.push(p);
    setActivePreset(p.id);
    save(); refreshPresetViews();
    els.importReview.innerHTML = `<p class="note">プリセット「${esc(name)}」として保存しました。</p>`;
  });
}
els.importFiles.addEventListener('change', () => { handleImportFiles(els.importFiles.files); els.importFiles.value = ''; });
els.importFolder.addEventListener('change', () => { handleImportFiles(els.importFolder.files); els.importFolder.value = ''; });

/* ================= 表示設定: ダークモード =================
   設定タブのドロップダウンで ライト / ダーク / デバイスに合わせる を選択。
   既定はライト。選択はlocalStorageに保存され、旧形式の 'light' / 'dark' もそのまま引き継ぐ。
   「デバイスに合わせる」は prefers-color-scheme に追従し、OS設定の変更にも即時反応する。 */
const THEME_CHOICES = {
  light: { label: 'ライト', icon: 'sun' },
  dark: { label: 'ダーク', icon: 'moon' },
  system: { label: 'デバイスに合わせる', icon: 'device' },
};
const darkSchemeQuery = window.matchMedia
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;
function themeIsLight() {
  if (state.theme === 'system') return !(darkSchemeQuery && darkSchemeQuery.matches);
  return state.theme !== 'dark';
}
function applyTheme() {
  document.documentElement.classList.toggle('light', themeIsLight());
  /* ステータスバー付近の色をヘッダー上端と揃えて単色にし、靄っぽくならないようにする */
  const themeMeta = document.getElementById('themeColorMeta');
  if (themeMeta) themeMeta.setAttribute('content', themeIsLight() ? '#7a5230' : '#1f1f1f');
  const choice = THEME_CHOICES[state.theme] || THEME_CHOICES.light;
  if (els.themeBtnText) els.themeBtnText.textContent = choice.label;
  if (els.themeBtnIcon) els.themeBtnIcon.innerHTML = icon(choice.icon);
  if (els.themeMenu) {
    for (const item of els.themeMenu.querySelectorAll('[data-theme-choice]')) {
      const active = item.dataset.themeChoice === state.theme;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    }
  }
}
function closeThemeMenu() {
  if (!els.themeMenu) return;
  if (els.themeBtn) els.themeBtn.setAttribute('aria-expanded', 'false');
  if (els.themeDropdown) els.themeDropdown.classList.remove('open');
  fadeCloseMenuEl(els.themeMenu);
}
if (els.themeBtn && els.themeMenu) {
  els.themeBtn.addEventListener('click', () => {
    if (els.themeMenu.hidden || els.themeMenu.classList.contains('menu-closing')) {
      reopenMenuEl(els.themeMenu);
      els.themeBtn.setAttribute('aria-expanded', 'true');
      els.themeDropdown.classList.add('open');
    } else {
      closeThemeMenu();
    }
  });
  els.themeMenu.addEventListener('click', (e) => {
    const item = e.target.closest('[data-theme-choice]');
    if (!item) return;
    state.theme = item.dataset.themeChoice;
    save();
    applyTheme();
    closeThemeMenu();
  });
  document.addEventListener('click', (e) => {
    if (!els.themeMenu.hidden && !els.themeDropdown.contains(e.target)) closeThemeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeThemeMenu();
  });
}
if (darkSchemeQuery) {
  const onSchemeChange = () => { if (state.theme === 'system') applyTheme(); };
  if (darkSchemeQuery.addEventListener) darkSchemeQuery.addEventListener('change', onSchemeChange);
  else if (darkSchemeQuery.addListener) darkSchemeQuery.addListener(onSchemeChange);
}
applyTheme();
const changelogBtn = $('changelogBtn');
if (changelogBtn) changelogBtn.addEventListener('click', openChangelog);
const introBtn = $('introBtn');
if (introBtn) introBtn.addEventListener('click', openIntro);
maybeShowIntroOrUpdate();


/* ================= PWA更新 (ホーム画面に追加し直さなくても更新できるように) =================
   起動時とフォアグラウンド復帰時に新しいservice workerを確認し、
   見つかったら更新バナーを出す。「更新」を押すと新SWを有効化して再読み込みする。
   HTML自体はSW側でネットワーク優先にしてあるので古い画面に固定されない。 */
let swRegistration = null;
let swUpdateRequested = false;
let swReloading = false;
function reloadForUpdate() {
  if (swReloading) return;
  swReloading = true;
  location.reload();
}
function showUpdateBanner(worker) {
  if (document.querySelector('.update-banner')) return;
  const banner = document.createElement('div');
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status');
  banner.innerHTML = `<span class="update-banner-text"><span class="ic" aria-hidden="true">✨</span>アプリの新しいバージョンがあります</span>`
    + `<button type="button" class="btn btn-green btn-small update-banner-btn">最新版に更新</button>`
    + `<button type="button" class="update-banner-close" aria-label="閉じる">✕</button>`;
  document.body.appendChild(banner);
  banner.querySelector('.update-banner-close').addEventListener('click', () => banner.remove());
  banner.querySelector('.update-banner-btn').addEventListener('click', (e) => {
    e.currentTarget.disabled = true;
    swUpdateRequested = true;
    if (worker && worker.state === 'installed') {
      // 待機中の新SWを有効化。controllerchangeで再読み込みするが、
      // 万一発火しなくても止まらないよう少し待ってから再読み込みする
      worker.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(reloadForUpdate, 1500);
    } else {
      // すでに有効化済み (skipWaiting) なら再読み込みだけで新アセットになる
      reloadForUpdate();
    }
  });
}
function watchInstallingWorker(worker) {
  if (!worker) return;
  worker.addEventListener('statechange', () => {
    // 既存SWが制御中のページで新SWが入り終わったら更新あり。
    // 初回インストール (controllerなし) ではバナーを出さない
    if ((worker.state === 'installed' || worker.state === 'activated')
      && navigator.serviceWorker.controller) {
      showUpdateBanner(worker);
    }
  });
}
function setupServiceWorkerUpdates() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // ユーザーが「更新」を押したときだけ再読み込みする (勝手に再読み込みしない)
    if (swUpdateRequested) reloadForUpdate();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      swRegistration = registration;
      if (registration.waiting && navigator.serviceWorker.controller) {
        showUpdateBanner(registration.waiting);
      }
      registration.addEventListener('updatefound', () => watchInstallingWorker(registration.installing));
      // 起動直後に確認する (ブラウザ任せだと最大24時間遅れることがある)
      registration.update().catch(() => { /* オフライン等は無視 */ });
    })
    .catch(() => { /* 登録失敗でも通常表示は続く */ });
  // アプリに戻ってきたタイミングでも確認する (ホーム画面PWAは再読み込みされにくいため)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && swRegistration) {
      swRegistration.update().catch(() => { /* オフライン等は無視 */ });
    }
  });
}
setupServiceWorkerUpdates();

/* ================= オフライン表示 ================= */
/* オフラインのとき「● オフライン」と出す。スマホ・iPadはタブバーの下の隙間に、
   PCは画面下にバナーで表示する (表示位置はCSS側で制御) */
function syncOfflineIndicator() {
  if (els.offlineIndicator) els.offlineIndicator.hidden = navigator.onLine;
}
window.addEventListener('online', syncOfflineIndicator);
window.addEventListener('offline', syncOfflineIndicator);
syncOfflineIndicator();

/* ================= 初期化 ================= */
async function populateVersions() {
  try {
    const data = await api('/tag/game_version');
    const releases = data.filter((v) => v.version_type === 'release').map((v) => v.version);
    gameVersions = releases;
    // プリセットの対象バージョンが一覧に無くても勝手に変えず、選択肢に足して保持する
    const options = releases.includes(state.version) || !state.version ? releases : [state.version, ...releases];
    els.version.innerHTML = options.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    if (!state.version) { state.version = releases[0] || ''; applyTargetToActive(); }
    els.version.value = state.version;
    save();
    renderHome();
  } catch (e) {
    // 取得失敗でも保存済みバージョンで表示・チェックできるようにする
    els.version.innerHTML = state.version
      ? `<option value="${esc(state.version)}">${esc(state.version)}</option>`
      : '<option value="">取得失敗</option>';
    els.version.value = state.version || '';
  }
}
async function init() {
  // modsフォルダ読み込みはPCのみ。スマホ・iPadでは.jarファイル選択だけ残す
  if (!IS_PC) {
    if (els.importSection) els.importSection.innerHTML = `${icon('folder')} .jarファイルから取り込む`;
    if (els.importNote) els.importNote.textContent = '.jar ファイルを選ぶと、ハッシュで Modrinth と照合してMODを特定し、新しいプリセットとして保存できます。jar自体は送信されません（ハッシュのみ送信）。';
  }
  // 静的HTML側の装飾アイコンも読み上げ対象から外す
  document.querySelectorAll('svg.ic, svg.brand-icon').forEach((svg) => {
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
  });
  els.loader.value = state.loader || 'fabric';
  els.loaderLink.href = LOADER_LINKS[state.loader] || LOADER_LINKS.fabric;
  els.loader.addEventListener('change', () => { state.loader = els.loader.value; onTargetChanged(); });
  els.version.addEventListener('change', () => { state.version = els.version.value; onTargetChanged(); });
  // ネットワーク待ちの前にまず現在状態で描画する (空表示・タブ不一致防止)。
  // どれか1つの描画が失敗しても他は続行する。
  for (const fn of [() => setTab(state.tab || 'home'), renderList, renderSettings]) {
    try { fn(); } catch (err) { console.error(err); }
  }
  await populateVersions();
  const preset = activePreset();
  const eff = preset ? effectiveMods(preset) : [];
  await Promise.all(eff.map(async (e) => { try { await fetchProject(e.slug); } catch { /* ignore */ } }));
  for (const fn of [renderHome, renderList, renderSettings]) {
    try { fn(); } catch (err) { console.error(err); }
  }
  if (state.tab === 'rec') { try { await renderRec(); } catch (err) { console.error(err); } }
}
init().catch((err) => {
  console.error(err);
  try { setTab(state.tab || 'home'); } catch { /* ignore */ }
  try { renderList(); } catch { /* ignore */ }
});
