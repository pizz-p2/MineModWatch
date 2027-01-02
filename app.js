'use strict';

/* ================= 基本 ================= */
const API = 'https://api.modrinth.com/v2';
/* 旧サイト (minemod-hub) と同じオリジンでも保存データを引き継がないよう、
   MineModWatch専用の新しい名前空間を使う。旧キー (minemodhub.*) は読まない。 */
const LS_KEY = 'minemodwatch.v1.state';
const VERSION_LABEL = 'v2.0 (build:2701041)';
/* 「動きを減らす」設定のときは、滑らかなスクロールを即時移動にする */
function scrollBehavior() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/* iPad判定 (一括ダウンロード可否判定と同じ方式):
   iPadのSafariは Macintosh と名乗るがタッチポイントが複数ある。
   iPhone Duoを開いた状態 (内側画面669×951pt) もiPadと同じ扱いにする。
   通常のiPhoneは短辺440pt以下、Duoを閉じた外側画面は466ptなので、
   短辺600pt以上で開いたDuoだけを拾える。開閉で画面が変わるため
   リサイズのたびに判定し直す */
const IS_IPAD_UA = /iPad/.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let IS_IPAD = false;
function updateIpadClass() {
  const duoOpen = /iPhone/.test(navigator.userAgent)
    && Math.min(window.screen.width, window.screen.height) >= 600;
  IS_IPAD = IS_IPAD_UA || duoOpen;
  document.documentElement.classList.toggle('is-ipad', IS_IPAD);
}
updateIpadClass();
window.addEventListener('resize', updateIpadClass);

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
  { slug: 'modmenu', desc: '入っているMODの一覧と設定画面への入口を表示する。', merit: 'どのMODが入っているか、設定はどこかで迷わなくなる。' },
  { slug: 'zoomify', desc: 'キー操作で視野をズームできるようにする。', merit: '遠くの地形や建築をその場で確認できる。' },
  { slug: 'iris', desc: 'シェーダーパックを使えるようにする描画MOD。', merit: '影や水面の表現で景色がぐっと綺麗になる。' },
  { slug: 'continuity', desc: 'ガラスなどのテクスチャをつなげて表示する。', merit: '大きな窓や壁が継ぎ目なく綺麗に見える。' },
  { slug: 'entitytexturefeatures', desc: 'モブのテクスチャにランダム・発光などの表現を足す。', merit: 'モブの見た目に個性が出て世界が賑やかになる。' },
  { slug: 'entity-model-features', desc: 'モブのモデルをカスタムできるようにする。', merit: 'リソースパックのモブ表現が豊かになる。' },
  { slug: 'not-enough-animations', desc: 'プレイヤーのアニメーションを自然にする。', merit: '三人称視点でも動きが生き生きして見える。' },
  { slug: 'presence-footsteps', desc: '地面の材質ごとに足音を変える。', merit: '歩いている場所の質感が音で伝わる。' },
  { slug: 'sound-physics-remastered', desc: '洞窟や室内で音の反響を再現する。', merit: '空間の広さが音で分かって没入感が増す。' },
  { slug: 'first-person-model', desc: '一人称視点でも自分の体が見えるようにする。', merit: '足元や装備の見た目を確認しながら遊べる。' },
  { slug: 'eating-animation', desc: '食べ物や飲み物に食べるアニメーションを付ける。', merit: '食事の動作が見た目にも分かりやすくなる。' },
  { slug: 'notenoughcrashes', desc: 'クラッシュしてもタイトル画面に戻れるようにする。', merit: '落ちてもゲームを起動し直す手間が減る。' },
  { slug: 'betterf3', desc: 'F3デバッグ画面を見やすく整理する。', merit: '座標やFPSなどの情報が読み取りやすくなる。' },
  { slug: 'minihud', desc: '座標やスポーン範囲などを小さく表示する。', merit: '装置作りや湧き潰しの確認がしやすくなる。' },
  { slug: 'tweakeroo', desc: '設置や操作を助ける便利機能をまとめたMOD。', merit: '建築や整地の細かい作業が楽になる。' },
  { slug: 'litematica', desc: '建築の設計図（投影）を表示して建てられる。', merit: '大きな建築でも設計どおりに進めやすい。' },
  { slug: 'item-scroller', desc: 'アイテム移動のマウス操作を拡張する。', merit: 'チェストとインベントリ間の移動が速くなる。' },
  { slug: 'carpet', desc: '技術系の検証や便利なルール変更ができる。', merit: '装置の動作確認や検証がしやすくなる。' },
  { slug: 'modernfix', desc: '起動やメモリ周りを最適化する軽量化MOD。', merit: 'MODが多い環境でも起動と動作が安定しやすい。' },
  { slug: 'memoryleakfix', desc: 'メモリリークを直して長時間プレイを安定させる。', merit: '長く遊んでも重くなりにくくなる。' },
  { slug: 'indium', desc: '描画APIの互換性を補う軽量化系の土台MOD。', merit: 'Sodiumと描画系MODを一緒に使いやすくなる。' },
  { slug: 'sodium-extra', desc: 'Sodiumに細かい描画設定を追加する。', merit: 'パーティクルなど細部まで軽さと見た目を調整できる。' },
  { slug: 'reeses-sodium-options', desc: 'Sodiumの設定画面を見やすくする。', merit: '描画設定を探しやすくなる。' },
  { slug: 'better-stats', desc: '統計画面を見やすく拡張する。', merit: 'プレイ記録を振り返りやすくなる。' },
  { slug: 'advancements-reloaded', desc: '進捗画面を見やすく改良する。', merit: '進捗の達成状況を追いやすくなる。' },
  { slug: 'craftpresence', desc: 'Discordに今のプレイ状況を表示する。', merit: '友達に今何をしているか伝えやすくなる。' },
  { slug: 'dynamic-fps', desc: '非アクティブ時に描画を落として省電力化する。', merit: '裏で開いたままでもPCの負荷が下がる。' },
  { slug: 'wthit', desc: '見ているブロックやモブの情報を表示する（Jadeの仲間）。', merit: '探索中に相手の正体や状態がすぐ分かる。' },
  { slug: 'emi', desc: 'レシピ検索とクラフト補助をまとめた画面を表示する。', merit: '材料集めからクラフトまでの流れが画面内で完結しやすい。' },
  { slug: 'better-clouds', desc: '雲を立体的に描画して空の見た目を良くする。', merit: '遠景の空がぐっと雰囲気のある景色になる。' },
  { slug: 'distanthorizons', desc: '遠くの地形を簡易表示して描画距離を大きく伸ばす。', merit: '山や海の広がりが見えて探索の計画が立てやすい。' },
  { slug: 'create', desc: '歯車やベルトで機械・工場を作れる大型MOD。', merit: '自動化の幅が大きく広がって拠点作りが楽しくなる。' },
  { slug: 'sophisticated-backpacks', desc: '機能を足していける高性能なバックパックを追加する。', merit: '探索の持ち運びと整理が一気に楽になる。' },
  { slug: 'waystones', desc: 'ワープできる石碑を置いて移動できるようにする。', merit: '遠い拠点や村への往復が楽になる。' },
  { slug: 'polymorph', desc: '同じ材料で複数のレシピがあるとき選べるようにする。', merit: '意図しないアイテムがクラフトされる事故がなくなる。' },
  { slug: 'krypton', desc: 'ネットワーク処理を最適化して通信を軽くする。', merit: 'マルチプレイでの遅延や負荷が下がりやすい。' },
  { slug: 'c2me-fabric', desc: 'チャンク生成を並列化して高速化する。', merit: '新しい土地の探索で地形生成が追いつきやすくなる。' },
  { slug: 'visuality', desc: 'クリティカルやスライムなどに小さな粒子演出を足す。', merit: '戦闘や移動の手応えが見た目にも伝わる。' },
  { slug: 'fallingleaves', desc: '木の葉が舞い落ちる演出を追加する。', merit: '森や拠点周りの景色が生き生きする。' },
  { slug: 'lighty', desc: '湧き潰しの範囲や明るさの目安を表示する。', merit: '拠点周りのモブ湧き対策がしやすくなる。' },
  { slug: 'chat-heads', desc: 'チャットの名前の横にプレイヤーの顔を表示する。', merit: 'マルチで誰の発言かひと目で分かる。' },
  { slug: 'spark', desc: '重さの原因を調べる性能プロファイラー。', merit: 'カクつくときに何が重いのか特定しやすくなる。' },
  { slug: 'chunky', desc: '指定範囲の地形をあらかじめ生成しておける。', merit: '探索中の地形生成待ちが減って移動が快適になる。' },
  { slug: 'exordium', desc: '画面表示の描画負荷を下げて軽くする。', merit: 'メニューやインベントリ表示でもFPSが安定しやすい。' },
  { slug: '3dskinlayers', desc: 'スキンの上着レイヤーを立体的に表示する。', merit: '自分のスキンの見た目がぐっと立体的になる。' },
  { slug: 'lambdynamiclights', desc: '松明などを手に持つと周りが明るくなる動的ライト。', merit: '洞窟探索で明かりを持ち歩けるようになる。' },
  { slug: 'extrasounds', desc: 'アイテム操作などに細かい効果音を足す。', merit: 'インベントリ操作の手応えが音でも伝わる。' },
  { slug: 'trade-cycling', desc: '村人の取引内容をボタンで切り替え直せる。', merit: '目当ての取引が出るまで村人を置き直す手間が減る。' },
  { slug: 'carry-on', desc: 'チェストやモブを持ち上げて運べるようにする。', merit: '中身入りのまま引っ越しや配置換えができる。' },
  { slug: 'durability-tooltip', desc: '道具の残り耐久値をツールチップに表示する。', merit: '大事な道具が壊れる前に気付ける。' },
  { slug: 'ambient-sounds', desc: '森や洞窟など場所ごとの環境音を追加する。', merit: '景色に合わせた音で没入感が増す。' },
  { slug: 'rei', desc: 'レシピとアイテムをゲーム内で検索できる表示MOD。', merit: 'クラフト材料を調べるために画面を切り替えなくて済む。' },
  { slug: 'yacl', desc: '多くのMODの設定画面で使われる設定ライブラリ。', merit: '設定画面のあるMODをまとめて使いやすくなる。' },
  { slug: 'chatpatches', desc: 'チャット履歴を長く残し、検索やコピーもできるようにする。', merit: 'マルチで大事な発言を見失いにくくなる。' },
  { slug: 'ears', desc: 'スキンに耳やしっぽなどの立体パーツを付けられる。', merit: '自分のスキンの個性をぐっと出せる。' },
  { slug: 'modelfix', desc: 'ブロックモデルの隙間から見える線を直す。', merit: '建築の継ぎ目が綺麗に見えるようになる。' },
  { slug: 'particle-rain', desc: '雨や雪の粒子表現を豊かにする。', merit: '天気が変わったときの景色の雰囲気が増す。' },
  { slug: 'ok-zoomer', desc: 'キー操作でなめらかに視野をズームできる。', merit: '遠くの地形や建築をその場で確認できる。' },
  { slug: 'shoulder-surfing-reloaded', desc: '三人称視点を肩越しの位置に調整できる。', merit: '自分の姿を見ながらでも前方が見やすくなる。' },
  { slug: 'better-mount-hud', desc: '馬などに乗ったときのHUD表示を見やすくする。', merit: '乗り物の体力や自分の状態を同時に確認できる。' },
  { slug: 'inventory-sorting', desc: 'インベントリやチェストの中身を自動で並び替える。', merit: '荷物整理の手間が減って探索に戻りやすくなる。' },
  { slug: 'wavey-capes', desc: 'マントが風になびくように動く演出を付ける。', merit: '移動中の見た目が生き生きして見える。' },
  { slug: 'custom-crosshair-mod', desc: '照準（クロスヘア）の形や色を自由に変えられる。', merit: '自分の見やすい照準で狙いやすくなる。' },
  { slug: 'better-advancements', desc: '進捗画面を全画面で見やすく改良する。', merit: '進捗の達成状況や残りを追いやすくなる。' },
  { slug: 'advancement-plaques', desc: '進捗達成の通知を大きなプラーク表示にする。', merit: '進捗を達成したときの達成感が増す。' },
  { slug: 'toast-control', desc: '右上の通知（トースト）の表示を細かく調整できる。', merit: '通知が邪魔な場面でも画面が見やすくなる。' },
  { slug: 'no-telemetry', desc: 'Minecraftのテレメトリ送信を止める。', merit: '余計なデータ送信を気にせず遊べる。' },
  { slug: 'moreculling', desc: '見えていない部分の描画をさらに省略して軽くする。', merit: '重い場所でもFPSが安定しやすくなる。' },
  { slug: 'cull-less-leaves', desc: '葉ブロックの描画を軽くしつつ見た目を保つ。', merit: '森の中でも軽さと見た目のバランスが良くなる。' },
  { slug: 'do-a-barrel-roll', desc: 'エリトラ飛行でバレルロールなどの動きができる。', merit: '空を飛ぶのがぐっと楽しくなる。' },
  { slug: 'better-third-person', desc: '三人称視点のカメラの動きをなめらかにする。', merit: '自分の姿を見ながらでも操作しやすくなる。' },
  { slug: 'itemphysic', desc: '落ちているアイテムに物理っぽい動きを付ける。', merit: 'アイテムが地面で自然に見えるようになる。' },
  { slug: 'elytra-trims', desc: 'エリトラに装飾（トリム）を付けられる。', merit: '自分のエリトラの見た目を個性的にできる。' },
  { slug: 'controlify', desc: 'コントローラーでMinecraftを操作できるようにする。', merit: 'ゲームパッドでくつろいで遊べる。' },
  { slug: 'language-reload', desc: '言語を変更したときの再読み込みを速くする。', merit: '言語を切り替えても待ち時間が短くなる。' },  { slug: 'no-chat-reports', desc: 'チャットの通報機能を無効化して、発言の署名を止める。', merit: 'マルチプレイでチャットを気にせず話しやすくなる。' },
  { slug: 'debugify', desc: 'Minecraft本体の細かい不具合をまとめて直す。', merit: '地味なバグに悩まされずに遊べる。' },
  { slug: 'alternate-current', desc: 'レッドストーン信号の処理を効率化する。', merit: '大きな回路でも処理が重くなりにくい。' },
  { slug: 'vmp-fabric', desc: 'プレイヤーやエンティティの処理を並列化して軽くする。', merit: 'マルチプレイやモブが多い場所でも安定しやすい。' },
  { slug: 'smooth-swapping', desc: 'インベントリでアイテムを持ち替える動きをなめらかにする。', merit: '荷物整理の操作が気持ちよくなる。' },
  { slug: 'ping-wheel', desc: 'マルチプレイで場所を指して仲間に知らせられる。', merit: '「あそこ」と伝えたいときに言葉より早く伝わる。' },
  { slug: 'simple-voice-chat', desc: 'ゲーム内で近くのプレイヤーとボイスチャットできる。', merit: 'マルチプレイで距離感のある会話が楽しめる。' },
  { slug: 'terralith', desc: 'バイオームや地形を大幅に増やす生成系MOD。', merit: '探索するたびに新しい景色に出会える。' },
  { slug: 'tectonic', desc: '山や谷など地形の起伏を大きく作り替える。', merit: '景色の迫力が増して拠点探しが楽しくなる。' },
  { slug: 'supplementaries', desc: '看板や壺など、建築と暮らしの小物をたくさん追加する。', merit: '拠点の装飾や便利な仕掛けの幅が広がる。' },
  { slug: 'better-combat', desc: '武器を振るアニメーションや攻撃の当たり判定を改良する。', merit: '戦闘の手応えが見た目にも伝わる。' },
  { slug: 'universal-graves', desc: '倒れた場所に墓石ができて、アイテムを回収できる。', merit: '全ロスの心配が減って探索に挑みやすくなる。' },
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
  version: $('gameVersion'), versionFilter: $('versionFilter'), loader: $('loader'), loaderLink: $('loaderLink'),
  listCheckBtn: $('listCheckBtn'), settingsAddModBtn: $('settingsAddModBtn'), sumCount: $('sumCount'), sumTarget: $('sumTarget'),
  xpBar: $('xpBar'), xpFill: $('xpFill'), xpTicks: $('xpTicks'), sumPctOk: $('sumPctOk'), sumPctNg: $('sumPctNg'),
  checkNote: $('checkNote'), grid: $('modGrid'), listEmpty: $('listEmpty'),
  segOkCount: $('segOkCount'), segBetaCount: $('segBetaCount'), segNgCount: $('segNgCount'), segBetaLabel: $('segBetaLabel'),
  bundleBtn: $('bundleBtn'), bundleNote: $('bundleNote'), bundlePanel: $('bundlePanel'),
  bundleCancelBtn: $('bundleCancelBtn'), bundleIncludeDeps: $('bundleIncludeDeps'),
  bundleOnlyNotInstalled: $('bundleOnlyNotInstalled'),
  listSearch: $('listSearch'), listSort: $('listSort'),
  copyResultsBtn: $('copyResultsBtn'), trialCheckBtn: $('trialCheckBtn'),
  recheckErrorsBtn: $('recheckErrorsBtn'), backupNote: $('backupNote'),
  notifyHistoryBtn: $('notifyHistoryBtn'),
  addForm: $('addForm'), addInput: $('addInput'), searchResults: $('searchResults'), message: $('message'),
  manageList: $('manageList'), manageCollapse: $('manageCollapse'), manageToggle: $('manageToggle'),
  manageCount: $('manageCount'), presetList: $('presetList'), presetAddBtn: $('presetAddBtn'),
  presetExportAllBtn: $('presetExportAllBtn'), presetImportFile: $('presetImportFile'),
  presetImportText: $('presetImportText'), presetImportTextBtn: $('presetImportTextBtn'),
  presetIoMessage: $('presetIoMessage'), presetManageNote: $('presetManageNote'), presetReorderNote: $('presetReorderNote'),
  importFiles: $('importFiles'), importFolder: $('importFolder'), importReview: $('importReview'),
  importSection: $('importSection'), importNote: $('importNote'),
  themeLabelIcon: $('themeLabelIcon'),
  notifyEnabled: $('notifyEnabled'), notifySupported: $('notifySupported'), notifyUpdated: $('notifyUpdated'),
  notifyModList: $('notifyModList'), notifyAllOn: $('notifyAllOn'), notifyAllOff: $('notifyAllOff'),
  recGrid: $('recGrid'), recDateTitle: $('recDateTitle'),
  laterGrid: $('laterGrid'), laterEmpty: $('laterEmpty'),
  notInterestedWrap: $('notInterestedWrap'), notInterestedGrid: $('notInterestedGrid'),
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
const NAME_EMOJI = {'anvil':'🔨','arrow-left':'⬅️','arrow_left':'⬅️','bell':'🔔','arrow-right':'➡️','arrow_right':'➡️','book':'📖','memo':'📝','branch':'🔀','derived':'🌿','sprout':'🌿','magnifier':'🔍','calendar':'📅','check':'✅','chest':'📦','box':'📦','clock':'🕐','compass':'🧭','copy':'📋','clipboard':'📋','crafting':'🛠️','tools':'🛠️','cross':'❌','device':'📱','phone':'📱','diamond':'💎','download':'⬇️','arrow_down':'⬇️','edit':'✏️','enderpearl':'🔮','eye':'👀','eyes':'👀','folder':'📁','gear':'⚙️','home':'🏠','info':'ℹ️','layers':'🗂️','dividers':'🗂️','link':'🔗','list':'📋','map':'🗺️','moon':'🌙','package':'📦','party':'🎉','pickaxe':'⛏️','plus':'➕','potion':'🧪','redstone':'🔴','refresh':'🔄','search':'🔍','shield':'🛡️','shuffle':'🔀','sparkles':'✨','star':'⭐','status_dot':'●','sun':'☀️','sword':'⚔️','tag':'🏷️','trash':'🗑️','upload':'⬆️','arrow_up':'⬆️','warn':'⚠️','wrench':'🔧','hammer':'🔨'};
/* アイコンは絵文字で表示する */
function icon(name, cls) {
  if (name === 'dots') return `<span class="ic ${cls || ''}" aria-hidden="true">⋯</span>`;
  return `<span class="ic ${cls || ''}" aria-hidden="true">${NAME_EMOJI[name] || '❓'}</span>`;
}

function iconGlyph(name) { return NAME_EMOJI[name] || '❓'; }
/* MODアイコン: 読み込み中・取得失敗でも灰色四角にせず、頭文字＋箱アイコンを見せる */
function modIconHtml(url, name, cls) {
  const initial = esc(String(name || '?').trim().charAt(0).toUpperCase() || '?');
  const box = `<span class="mod-icon-placeholder" aria-hidden="true"><span class="mod-icon-initial">${initial}</span>${iconGlyph('box')}</span>`;
  if (!url) return `<span class="mod-icon-wrap ${cls || ''}">${box}</span>`;
  return `<span class="mod-icon-wrap ${cls || ''}">${box}<img loading="lazy" decoding="async" src="${esc(url)}" alt="" onload="this.classList.add('icon-loaded')"></span>`;
}
/* MODアイコンのURLが切れているとき、壊れた画像マークではなく空き枠として見せる */
document.addEventListener('error', (e) => {
  if (e.target && e.target.tagName === 'IMG') e.target.classList.add('icon-broken');
}, true);
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  // ダウンロード確認で待たされても失効しないよう長めに保つ
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
}

/* ================= 状態 ================= */
function defaultState() {
  return {
    presets: [], // 初期プリセットは作らない。ユーザーが追加・選択するまで未選択
    activeId: null,
    version: '', loader: 'fabric',
    later: [],
    results: { target: '', checkedAt: null, bySlug: {}, presetId: null }, // 前回チェック結果 (localStorageに保存して次回も表示)
    tab: 'home', segment: 'unsupported', recView: 'today',
    dismissedLatestPrompt: '', // 最新版へのバージョン上げ提案を断った対象バージョン (同じ版では再表示しない)
    glassPill: false, // Liquid Glass風ピル (ドラッグ時の浮き上がり) のオンオフ (既定オフ)
    tabGreenLine: false, // 選択中タブの下の緑の線 (アクセシビリティ。既定はタブバーに合った暗い色)
    subHorizontal: true, // おすすめサブタブを横向きに表示 (スマホ・iPad。既定は横)
    tabletTabLayout: 'bottom', // タブレットのタブバー配置 'bottom' (下・既定) | 'header' (ヘッダー内)。スマホは下、PCはヘッダー固定
    floatSyncDevice: true, // 半透明＋ぼかしを端末の視差効果/透明度設定に連動 (既定オン)
    floatBlur: true, // 連動オフのときの手動設定: 半透明＋ぼかしを使うか (既定は透ける)
    lightMode: 'auto', // 軽量モード 'auto' (端末性能で自動判定・既定) | 'on' | 'off'
    showUpdateNotes: true, // アップデート後の更新内容を表示 (既定オン。「今後は表示しない」でオフ)
    // MOD更新の通知: 全体・種類 (対応したとき / 新バージョン)・MOD個別 (mutedに入れたslugだけOFF、既定はON)
    notify: { enabled: true, supported: true, updated: true, muted: {} },
    notInterested: [], // おすすめの「興味なし」にしたMODのslug
    notifyHistory: [], // お知らせ履歴 [{at, text}] 新しい順、上限50件
    lastExportAt: null, // 最後にJSONエクスポート/共有した時刻 (バックアップの促し用)
    backupBaseAt: null, // エクスポート記録が無い場合の基準時刻
    listSort: 'added', // MOD一覧の並び替え 'added' | 'name' | 'name-desc' | 'updated' | 'updated-asc' | 'support' | 'support-rev'
    listView: 'card', // MOD一覧の表示形式 (PCのみ) 'card' (カード・既定) | 'row' (1行リスト)。スマホ・タブレットは常にカード
    bundleIncludeDeps: false, // 一括ダウンロードに前提MODも含める
    bundleOnlyNotInstalled: false, // 一括ダウンロードを「未導入」だけにする
    allCheck: null, // 全プリセット一括チェックの前回結果 {checkedAt, presets, lines, errors}
    allCheckSnapshot: {}, // 一括チェックの前回分類 (対象|slug -> {cls, version})
    lang: 'auto', // 表示言語 'auto' (端末に合わせる) | 'ja' | 'en'
    biomeTheme: 'default', // バイオーム風テーマ
    customColors: { accent: '#3c8527', bg: '#1a1a1a', panel: '#262626' }, // カスタムテーマの色
    checkHistory: [], // 統計用チェック履歴 [{at, presetName, target, counts, mods:{slug:cls}}] 新しい順・上限100
    serverPack: null, // サーバー用MODリスト {name, version, loader, mods, checkedAt, results}
    appIcon: 'default', // アプリアイコンの選択 (プリセットID | 'custom')
    appIconCustom: '', // 自作画像のアイコン (512x512に縮小したdata URI)
    appIconData: '', // 適用中のアイコン画像 (data URI。既定のときは空で元のアイコンを使う)
  };
}
/* 旧バージョンの保存データや欠けたフィールドでも初期化が落ちないよう正規化する */
const LOADERS = ['fabric', 'quilt', 'neoforge', 'forge'];
/* ローダーの表示名 (neoforge→NeoForge 等)。値そのものは小文字のまま使う */
const LOADER_LABELS = { fabric: 'Fabric', quilt: 'Quilt', neoforge: 'NeoForge', forge: 'Forge' };
function loaderLabel(l) { return LOADER_LABELS[l] || l || '?'; }
function normalizeState(v) {
  const s = Object.assign(defaultState(), (v && typeof v === 'object') ? v : {});
  // state.version / state.loader は「現在の対象」の鏡。プリセット未選択時の既定値も兼ねる
  s.version = typeof s.version === 'string' ? s.version : '';
  if (!LOADERS.includes(s.loader)) s.loader = 'fabric';
  delete s.iconStyle; // 削除したドット絵アイコン表示の設定が残っていても読み捨てる
  if (typeof s.dismissedLatestPrompt !== 'string') s.dismissedLatestPrompt = '';
  s.glassPill = s.glassPill === undefined ? false : s.glassPill !== false;
  delete s.liquidGlass; // 撤回したベータ機能の設定が残っていても読み捨てる
  s.tabGreenLine = s.tabGreenLine === true;
  s.subHorizontal = s.subHorizontal === undefined ? true : s.subHorizontal === true;
  if (!['bottom', 'header'].includes(s.tabletTabLayout)) s.tabletTabLayout = 'bottom';
  s.floatSyncDevice = s.floatSyncDevice !== false;
  s.floatBlur = s.floatBlur !== false;
  if (!['auto', 'on', 'off'].includes(s.lightMode)) s.lightMode = 'auto';
  s.showUpdateNotes = s.showUpdateNotes !== false;
  const presets = Array.isArray(s.presets) ? s.presets.filter((p) => p && typeof p === 'object') : [];
  s.presets = presets.map((p) => ({
    id: typeof p.id === 'string' && p.id ? p.id : uid(),
    name: typeof p.name === 'string' && p.name ? p.name : 'プリセット',
    mods: Array.isArray(p.mods) ? [...new Set(p.mods.filter((m) => typeof m === 'string' && m).map((m) => normalizeSlugOrId(m)))] : [],
    parentId: typeof p.parentId === 'string' ? p.parentId : null,
    memo: typeof p.memo === 'string' ? Array.from(p.memo).slice(0, 1000).join('') : '',
    notInstalled: (() => { const o = Object.create(null); if (p.notInstalled && typeof p.notInstalled === 'object' && !Array.isArray(p.notInstalled)) for (const [k, v] of Object.entries(p.notInstalled)) if (v) o[k] = true; return o; })(),
    // 対象はプリセットごと。旧データ (対象なし) は当時の全体設定を引き継ぐ
    version: typeof p.version === 'string' && p.version ? p.version : s.version,
    loader: LOADERS.includes(p.loader) ? p.loader : s.loader,
  }));
  // 同名プリセットやID重複がある旧データは、選択や派生元指定で
  // 見分けが付かなくなるため、読み込み時に番号を付けて一意にする
  const seenIds = new Set();
  const seenNames = new Set();
  for (const p of s.presets) {
    if (seenIds.has(p.id)) p.id = uid();
    seenIds.add(p.id);
    if (seenNames.has(p.name)) {
      let n = 2;
      const withSuffix = (k) => Array.from(p.name).slice(0, 100 - ` (${k})`.length).join('') + ` (${k})`;
      while (seenNames.has(withSuffix(n))) n++;
      p.name = withSuffix(n);
    }
    seenNames.add(p.name);
  }
  const ids = new Set(s.presets.map((p) => p.id));
  for (const p of s.presets) if (!ids.has(p.parentId) || p.parentId === p.id) p.parentId = null;
  // 派生関係が循環していたら、そのつながりを切って通常のプリセットに戻す
  const byId0 = new Map(s.presets.map((p) => [p.id, p]));
  for (const p of s.presets) {
    const seen = new Set();
    let cur = p;
    while (cur && cur.parentId) {
      if (seen.has(cur.id)) { p.parentId = null; break; }
      seen.add(cur.id);
      cur = byId0.get(cur.parentId);
    }
  }
  syncFamilyTargets(s.presets); // 派生先の対象 (バージョン/ローダー) は派生元チェーンと連動させる
  // 未選択は正規の状態。保存値が無効でも先頭を勝手に選ばず、選択を促す
  if (!ids.has(s.activeId)) s.activeId = null;
  const active = s.presets.find((p) => p.id === s.activeId);
  if (active) { s.version = active.version; s.loader = active.loader; }
  s.later = Array.isArray(s.later) ? [...new Set(s.later.filter((x) => typeof x === 'string' && x))] : [];
  const bySlug = (s.results && typeof s.results === 'object' && s.results.bySlug && typeof s.results.bySlug === 'object')
    ? s.results.bySlug : {};
  for (const k of Object.keys(bySlug)) {
    const r = bySlug[k];
    if (!r || typeof r !== 'object') { delete bySlug[k]; continue; }
    r.supported = !!r.supported;
    r.error = r.error === true;
    r.stale = r.stale === true;
    r.deps = Array.isArray(r.deps) ? r.deps.filter((d) => d && d.id) : [];
    if (!r.file || typeof r.file !== 'object') r.file = null;
  }
  s.results = {
    target: (s.results && typeof s.results.target === 'string') ? s.results.target : '',
    checkedAt: (s.results && typeof s.results.checkedAt === 'number' && s.results.checkedAt > 0) ? s.results.checkedAt : null,
    bySlug,
    // どのプリセットでチェックした結果か (旧データは不明=null)
    presetId: (s.results && typeof s.results.presetId === 'string' && ids.has(s.results.presetId)) ? s.results.presetId : null,
  };
  if (!['home', 'rec', 'list', 'settings'].includes(s.tab)) s.tab = 'home';
  if (!['supported', 'beta', 'unsupported'].includes(s.segment)) s.segment = 'unsupported';
  if (!['today', 'later', 'past'].includes(s.recView)) s.recView = 'today';
  delete s.tabCenter; // 旧バージョンの不要な設定を掃除
  delete s.theme; // ライトモードは廃止。旧設定 (light/dark/system) が残っていても読み捨ててダーク表示にする
  const notify = (s.notify && typeof s.notify === 'object' && !Array.isArray(s.notify)) ? s.notify : {};
  const muted = Object.create(null); // 'constructor'等のslugで継承プロパティを誤認しない
  if (notify.muted && typeof notify.muted === 'object' && !Array.isArray(notify.muted)) {
    for (const [slug, off] of Object.entries(notify.muted)) if (off) muted[slug] = true;
  }
  s.notify = {
    enabled: notify.enabled !== false,
    supported: notify.supported !== false,
    updated: notify.updated !== false,
    muted,
  };
  s.notInterested = Array.isArray(s.notInterested)
    ? [...new Set(s.notInterested.filter((x) => typeof x === 'string' && x))] : [];
  s.notifyHistory = Array.isArray(s.notifyHistory)
    ? s.notifyHistory.filter((h) => h && typeof h.text === 'string' && h.text)
      .map((h) => ({ at: typeof h.at === 'number' && h.at > 0 ? h.at : Date.now(), text: h.text.slice(0, 500) }))
      .slice(0, 50)
    : [];
  s.lastExportAt = typeof s.lastExportAt === 'number' && s.lastExportAt > 0 ? s.lastExportAt : null;
  // 記録が無い既存データは、アップデート直後にいきなり促さないよう今を基準にする
  s.backupBaseAt = typeof s.backupBaseAt === 'number' && s.backupBaseAt > 0 ? s.backupBaseAt : Date.now();
  if (!['added', 'name', 'name-desc', 'updated', 'updated-asc', 'support', 'support-rev'].includes(s.listSort)) s.listSort = 'added';
  if (!['card', 'row'].includes(s.listView)) s.listView = 'card';
  s.bundleIncludeDeps = s.bundleIncludeDeps === true;
  s.bundleOnlyNotInstalled = s.bundleOnlyNotInstalled === true;
  s.allCheck = (s.allCheck && typeof s.allCheck === 'object' && !Array.isArray(s.allCheck)) ? s.allCheck : null;
  if (s.allCheck) {
    s.allCheck.checkedAt = typeof s.allCheck.checkedAt === 'number' ? Math.min(s.allCheck.checkedAt, Date.now()) : null;
    const countOf = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    s.allCheck.presets = Array.isArray(s.allCheck.presets) ? s.allCheck.presets.filter((p) => p && typeof p.name === 'string')
      .map((p) => ({ name: p.name.slice(0, 100), target: typeof p.target === 'string' ? p.target.slice(0, 100) : '',
        supported: countOf(p.supported), beta: countOf(p.beta), unsupported: countOf(p.unsupported), total: countOf(p.total) })) : [];
    s.allCheck.lines = Array.isArray(s.allCheck.lines) ? s.allCheck.lines.filter((l) => typeof l === 'string').slice(0, 20) : [];
    s.allCheck.errors = typeof s.allCheck.errors === 'number' ? s.allCheck.errors : 0;
  }
  s.allCheckSnapshot = Object.assign(Object.create(null),
    (s.allCheckSnapshot && typeof s.allCheckSnapshot === 'object' && !Array.isArray(s.allCheckSnapshot)) ? s.allCheckSnapshot : {});
  s.allCheckLastAttemptAt = typeof s.allCheckLastAttemptAt === 'number' && s.allCheckLastAttemptAt > 0 ? s.allCheckLastAttemptAt : null;
  if (!['auto', 'ja', 'en'].includes(s.lang)) s.lang = 'auto';
  delete s.seEnabled; // 削除したボタン音の設定が残っていても読み捨てる
  if (!['default', 'plains', 'desert', 'ocean', 'nether', 'end', 'snow', 'cherry', 'mushroom', 'dayplains', 'beach', 'snowday', 'custom'].includes(s.biomeTheme)) s.biomeTheme = 'default';
  const cc = (s.customColors && typeof s.customColors === 'object') ? s.customColors : {};
  const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) ? v : d;
  s.customColors = { accent: hex(cc.accent, '#3c8527'), bg: hex(cc.bg, '#1a1a1a'), panel: hex(cc.panel, '#262626') };
  const nonNegInt = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  s.checkHistory = Array.isArray(s.checkHistory)
    ? s.checkHistory.filter((h) => h && typeof h.at === 'number' && Number.isFinite(h.at) && h.mods && typeof h.mods === 'object' && !Array.isArray(h.mods))
      .map((h) => ({
        at: h.at,
        presetId: typeof h.presetId === 'string' ? h.presetId : '',
        presetName: typeof h.presetName === 'string' ? h.presetName.slice(0, 100) : '',
        target: typeof h.target === 'string' ? h.target : '',
        counts: {
          supported: nonNegInt(h.counts && h.counts.supported),
          beta: nonNegInt(h.counts && h.counts.beta),
          unsupported: nonNegInt(h.counts && h.counts.unsupported),
          unknown: nonNegInt(h.counts && h.counts.unknown),
          total: nonNegInt(h.counts && h.counts.total),
        },
        mods: Object.fromEntries(Object.entries(h.mods)
          .filter(([k, v]) => typeof k === 'string' && k.length <= 128 && ['supported', 'beta', 'unsupported'].includes(v))
          .slice(0, 500)),
      })).slice(0, 100)
    : [];
  s.serverPack = (s.serverPack && typeof s.serverPack === 'object' && Array.isArray(s.serverPack.mods))
    ? {
      name: typeof s.serverPack.name === 'string' ? s.serverPack.name.slice(0, 100) : 'サーバー用リスト',
      version: typeof s.serverPack.version === 'string' ? s.serverPack.version : '',
      loader: typeof s.serverPack.loader === 'string' ? s.serverPack.loader : '',
      mods: [...new Set(s.serverPack.mods.filter((m) => typeof m === 'string' && m && m.length <= 128).map((m) => normalizeSlugOrId(m)))].slice(0, 500),
      checkedAt: typeof s.serverPack.checkedAt === 'number' ? s.serverPack.checkedAt : null,
      checkedVersion: typeof s.serverPack.checkedVersion === 'string' ? s.serverPack.checkedVersion : '',
      checkedLoader: typeof s.serverPack.checkedLoader === 'string' ? s.serverPack.checkedLoader : '',
      unknownCount: typeof s.serverPack.unknownCount === 'number' && s.serverPack.unknownCount > 0 ? Math.floor(s.serverPack.unknownCount) : 0,
      truncated: s.serverPack.truncated === true,
      results: (s.serverPack.results && typeof s.serverPack.results === 'object' && !Array.isArray(s.serverPack.results)) ? s.serverPack.results : null,
    } : null;
  if (s.serverPack && !s.serverPack.mods.length) s.serverPack = null;
  const iconData = (v) => (typeof v === 'string' && v.length <= 1200000
    && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v)) ? v : '';
  s.appIconCustom = iconData(s.appIconCustom);
  s.appIconData = iconData(s.appIconData);
  if (typeof s.appIcon !== 'string' || !s.appIcon) s.appIcon = 'default';
  if (s.appIcon === 'custom' && !s.appIconCustom) { s.appIcon = 'default'; s.appIconData = ''; }
  return s;
}
let corruptStateRecovered = false;
let corruptBackupSaved = false;
function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(LS_KEY); } catch { /* 読めない環境は初期状態 */ }
  if (raw) {
    try {
      const v = JSON.parse(raw);
      if (v && Array.isArray(v.presets)) {
        // 一部だけ壊れた保存データ (要素がnull等) を正規化で黙って捨てて
        // 起動直後の保存で上書きしないよう、元の内容を退避して知らせる
        if (v.presets.some((x) => !x || typeof x !== 'object' || Array.isArray(x))) {
          corruptStateRecovered = true;
          try {
            if (localStorage.getItem(LS_KEY + '.corrupt-backup') !== raw) {
              localStorage.setItem(LS_KEY + '.corrupt-backup', raw);
            }
            corruptBackupSaved = true;
          } catch { /* 退避できなくても開くことは優先する */ }
        }
        return normalizeState(v); // 0件も保存済み状態として尊重
      }
      throw new Error('unexpected shape');
    } catch {
      // 読めない保存データを黙って初期状態で上書きすると、復旧の手がかりまで
      // 消えてしまう。元のデータを別キーに退避してから初期状態で開き、
      // 起動時にそのことを知らせる
      corruptStateRecovered = true;
      try {
        if (localStorage.getItem(LS_KEY + '.corrupt-backup') !== raw) {
          localStorage.setItem(LS_KEY + '.corrupt-backup', raw);
        }
        corruptBackupSaved = true;
      } catch { /* 退避できなくても開くことは優先する */ }
    }
  }
  // 保存が無ければプリセット0件の初期状態。旧サイトの保存データは移行しない
  return normalizeState(defaultState());
}
let state = loadState();
let saveFailed = false;
let slimSaveNotified = false;
let lastSavedJson = null; // 自分が最後に書いた保存内容 (別タブの変更と見分ける)
function save() {
  const json = JSON.stringify(state);
  try {
    localStorage.setItem(LS_KEY, json);
    lastSavedJson = json;
    saveFailed = false;
    slimSaveNotified = false;
    return true;
  } catch { /* 下の縮小保存を試す */ }
  // 容量不足のときは、再チェックすれば取り直せるものから順に除いて保存し、
  // プリセットや設定だけでも失わないようにする
  const slimStages = [
    { results: { target: '', checkedAt: null, bySlug: {} } },
    // サーバー用リストの結果・一括チェックの比較基準・チェック履歴も落とす
    { serverPack: state.serverPack ? { ...state.serverPack, results: null } : null,
      allCheckSnapshot: null, checkHistory: [] },
    // 適用中アイコン画像は自作画像・プリセット画像から作り直せるため落とす
    { appIconData: '' },
  ];
  let slim = Object.assign({}, state);
  for (const stage of slimStages) {
    slim = Object.assign({}, slim, stage);
    try {
      const slimJson = JSON.stringify(slim);
      localStorage.setItem(LS_KEY, slimJson);
      lastSavedJson = slimJson;
      saveFailed = false;
      if (!slimSaveNotified) {
        slimSaveNotified = true;
        showModUpdateToast(['保存容量が足りないため、チェック結果などを除いて保存しました。プリセットや設定は保存されています。ブラウザの空き容量を確認してください']);
      }
      return 'slim';
    } catch { /* 次の段階を試す */ }
  }
  // 保存できないまま使い続けると、閉じたときに変更が消えてしまう。
  // 画面は落とさず、失敗が続く間は1回だけ知らせる
  if (!saveFailed) {
    saveFailed = true;
    showModUpdateToast(['保存できませんでした。このまま閉じると変更が消えるかもしれません。ブラウザの空き容量やプライベートモードを確認してください']);
  }
  return false;
}

function activePreset() { return state.presets.find((p) => p.id === state.activeId) || null; }
/* 対象 (Minecraftバージョン＋ローダー) はプリセットごとに保持する。
   state.version / state.loader は現在の対象の鏡で、未選択時は前回値を既定として保持する。 */
function presetTargetLabel(p) { return `Minecraft ${p.version || '…'} / ${loaderLabel(p.loader)}`; }
function syncTargetSelectors() {
  if (els.version && state.version) {
    // インポートしたプリセットの対象が一覧 (リリース版のみ) に無い場合
    // (スナップショット版など) は、選択肢に足して表示と実際の対象を合わせる。
    // 足さないと選択欄だけ前のバージョンを表示したままチェック対象と食い違う
    if (![...els.version.options].some((o) => o.value === state.version)) {
      const opt = document.createElement('option');
      opt.value = state.version;
      opt.textContent = state.version;
      els.version.prepend(opt);
    }
    els.version.value = state.version;
  }
  if (els.loader) els.loader.value = state.loader;
  if (els.loaderLink) {
    els.loaderLink.href = LOADER_LINKS[state.loader] || LOADER_LINKS.fabric;
    const loaderName = loaderLabel(state.loader || 'fabric');
    els.loaderLink.innerHTML = icon('link') + loaderName + 'の公式配布ページ';
  }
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
  // チェック中はプリセット切替を止める (結果がどのプリセットのものか分からなくなるため)
  if (typeof checkingAll !== 'undefined' && checkingAll && id !== state.activeId) {
    showModUpdateToast(['チェック中はプリセットを切り替えられません。終わってからもう一度お試しください（結果は開始時点のプリセット・対象のものです）']);
    return false;
  }
  state.activeId = id;
  syncTargetFromActive();
  return true;
}
/* 派生チェーンの対象連動: バージョン/ローダーは派生元 (ルート) と派生先すべてで共通。
   どこで変えてもチェーン全体に反映され、派生先だけが違う対象になることはない。 */
function compareGameVersions(a, b) {
  const pa = String(a || '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '').split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}
/* 保存データ読み込み時の連動: チェーン内で一番新しいバージョンに揃える
   (旧データで派生先だけ進んでいても、派生先を戻すことにならないように) */
function syncFamilyTargets(presets) {
  const byId = new Map(presets.map((p) => [p.id, p]));
  const rootOf = (p) => {
    let cur = p;
    const seen = new Set();
    while (cur.parentId && byId.has(cur.parentId) && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = byId.get(cur.parentId);
    }
    return cur;
  };
  const families = new Map();
  for (const p of presets) {
    const root = rootOf(p);
    if (!families.has(root.id)) families.set(root.id, []);
    families.get(root.id).push(p);
  }
  for (const members of families.values()) {
    if (members.length < 2) continue;
    let best = members.find((m) => rootOf(m) === m) || members[0];
    for (const m of members) if (compareGameVersions(m.version, best.version) > 0) best = m;
    for (const m of members) { m.version = best.version; m.loader = best.loader; }
  }
}
function rootPreset(preset) {
  const chain = presetChain(preset);
  return chain[chain.length - 1] || preset;
}
/* 対象セレクタの変更を現在のプリセットと、その派生チェーン全体に保存する */
function applyTargetToActive() {
  const p = activePreset();
  if (!p) return;
  const root = rootPreset(p);
  for (const member of [root, ...descendantsOf(root.id)]) {
    member.version = state.version;
    member.loader = state.loader;
  }
}
function hasPresets() { return state.presets.length > 0; }
function presetById(id) { return state.presets.find((p) => p.id === id) || null; }
function refreshPresetViews() {
  syncTargetSelectors();
  renderHome();
  renderList();
  renderSettings();
  // おすすめ表示中にプリセット作成・MOD追加・取り込みが起きたら、
  // 対応バッジとおすすめの選び直しもその場で反映する
  if (state.tab === 'rec') renderRec().catch((err) => console.error(err));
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
    icon: p.id === state.activeId ? 'check' : (p.parentId ? 'derived' : 'chest'),
    meta: (p.id === state.activeId ? '使用中 ・ ' : '') + `全 ${effectiveMods(p).length} MOD ・ ${presetSupportSummary(p)} ・ ${presetTargetLabel(p)}`,
    disabled: p.id === state.activeId,
  }));
  items.push({ label: 'プリセットを追加', icon: 'plus', meta: '新しいプリセットを作る' });
  const idx = await choiceOverlay({ title, items, note: 'チェックしたいMODの組み合わせを選んでください。' });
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
    openSettingsPage('settingsMod', { noFocus: true });
    requestAnimationFrame(() => {
      const target = $('importSection');
      if (target) target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
  } else if (action === 'search') {
    setTab('home');
    requestAnimationFrame(() => {
      const input = $('modSearchInput');
      if (input) { input.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }); input.focus(); }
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
  const seen = new Set([id]);
  const walk = (pid) => state.presets.filter((p) => p.parentId === pid).forEach((c) => {
    if (seen.has(c.id)) return; // 循環していても止まらないようにする
    seen.add(c.id);
    out.push(c);
    walk(c.id);
  });
  walk(id);
  return out;
}
/* 自分を1段目とした、派生先方向の最大段数 (派生元を付け替えたときの深さ判定用) */
function presetSubtreeHeight(preset) {
  let max = 1;
  const seen = new Set([preset.id]);
  const walk = (p, depth) => {
    if (depth > max) max = depth;
    for (const c of state.presets.filter((x) => x.parentId === p.id)) {
      if (seen.has(c.id)) continue; // 循環していても止まらないようにする
      seen.add(c.id);
      walk(c, depth + 1);
    }
  };
  walk(preset, 1);
  return max;
}

/* ================= Modrinth API ================= */
/* 同時通信数の上限。並行チェック等で一斉に投げても、古い端末や
   低速回線で詰まらないようキューで絞る (軽量モードではさらに少なく)。
   429/503の再試行は従来通り api() 内で行う */
let apiActive = 0;
const apiQueue = [];
function apiLimit() { return lightModeEnabled() ? 3 : 6; }
function apiAcquire() {
  return new Promise((resolve) => {
    const tryRun = () => {
      if (apiActive < apiLimit()) { apiActive++; resolve(); }
      else apiQueue.push(tryRun);
    };
    tryRun();
  });
}
function apiRelease() {
  apiActive = Math.max(0, apiActive - 1);
  const next = apiQueue.shift();
  if (next) next();
}
/* Minecraftバージョン一覧は頻繁に変わらないので、短時間キャッシュして
   起動時や対象変更のたびの通信を減らす */
const apiCache = {}; // path -> {at, data}
const API_CACHE_TTL = 10 * 60 * 1000;
async function api(path, opts, retried) {
  const cacheable = !opts && path === '/tag/game_version';
  if (cacheable && !retried) {
    const hit = apiCache[path];
    if (hit && Date.now() - hit.at < API_CACHE_TTL) return hit.data;
  }
  await apiAcquire();
  try {
    const data = await apiInner(path, opts, retried);
    if (cacheable) apiCache[path] = { at: Date.now(), data };
    return data;
  } finally { apiRelease(); }
}
async function apiInner(path, opts, retried) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const request = Object.assign({}, opts || {}, { signal: ctrl.signal });
    request.headers = Object.assign({ Accept: 'application/json' }, (opts && opts.headers) || {});
    const res = await fetch(API + path, request);
    if (!res.ok) {
      // 一時的な混雑・サーバーエラー (429/5xx) は少し待って1回だけ再試行する
      if (!retried && (res.status === 429 || res.status >= 500)) {
        clearTimeout(timer);
        // Retry-Afterがあれば尊重し、無ければ少しばらして再試行する
        // (並行チェック全員が同じ瞬間に再試行して混雑を長引かせないため)
        const ra = Number(res.headers.get('Retry-After'));
        const wait = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 5000) : 900 + Math.random() * 600;
        await new Promise((r) => setTimeout(r, wait));
        return apiInner(path, opts, true);
      }
      throw new Error('Modrinth API ' + res.status + ': ' + path);
    }
    // 応答本文の受信が止まっても、タイムアウトで必ず終わらせる
    return await res.json();
  } catch (err) {
    // 通信断・タイムアウトも1回だけ再試行する (取得エラーで未対応扱いにしないため)。
    // ただし再試行で作ったエラー (APIのステータス) はそのまま投げる
    if (!retried && !(err && /^Modrinth API /.test(err.message || ''))) {
      clearTimeout(timer);
      await new Promise((r) => setTimeout(r, 900 + Math.random() * 600));
      return apiInner(path, opts, true);
    }
    throw err;
  } finally { clearTimeout(timer); }
}
// slugが constructor 等でも継承プロパティを実データと誤認しないよう、
// プロトタイプ無しの辞書にする
let projects = Object.create(null);      // slug -> project
let projectById = Object.create(null);   // id -> project
const projectInFlight = Object.create(null); // 取得中のプロジェクト情報 (同じMODへの重複リクエストをまとめる)
async function fetchProject(slugOrId) {
  // 検索候補から入った部分情報 (_partial) は完全な情報として返さず取り直す
  if (projects[slugOrId] && !projects[slugOrId]._partial) return projects[slugOrId];
  if (projectById[slugOrId] && !projectById[slugOrId]._partial) return projectById[slugOrId];
  if (projectInFlight[slugOrId]) return projectInFlight[slugOrId];
  const fetching = (async () => {
    const p = await api('/project/' + encodeURIComponent(slugOrId));
    projects[p.slug] = p;
    projectById[p.id] = p;
    return p;
  })();
  projectInFlight[slugOrId] = fetching;
  try { return await fetching; } finally { delete projectInFlight[slugOrId]; }
}
function targetKey() { return state.version + '|' + state.loader; }
/* 前回チェック結果は対象が今と違っても表示する (その旨は画面に明示する)。
   一括ダウンロードなど「現在の対象のファイル」が要る処理は resultsStale() で弾く。 */
function resultFor(slug) {
  const bySlug = state.results.bySlug;
  return Object.prototype.hasOwnProperty.call(bySlug, slug) ? bySlug[slug] : null;
}
function hasResults() {
  return !!state.results.target && Object.keys(state.results.bySlug).length > 0;
}
/* 表示中の結果が別のプリセットでチェックしたものか。
   同じMODが入っていると件数だけ出て、このプリセットを
   チェック済みに見えてしまうため、案内文で区別する */
function resultsFromOtherPreset(preset) {
  return !!(preset && state.results.presetId && state.results.presetId !== preset.id);
}
function resultsStale() {
  return hasResults() && state.results.target !== targetKey();
}
function resultsTargetLabel() {
  const [v, l] = String(state.results.target || '').split('|');
  return `Minecraft ${v || '?'} / ${loaderLabel(l)}`;
}
function checkedAtLabel() {
  if (!state.results.checkedAt) return '日時不明';
  const abs = new Date(state.results.checkedAt).toLocaleString('ja-JP', {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  return `${abs}（${relativeTimeLabel(state.results.checkedAt)}）`;
}
/* チェック結果の鮮度: 相対表示と「古い」判定 (24時間超で再チェックを促す) */
const CHECK_OLD_MS = 24 * 60 * 60 * 1000;
function relativeTimeLabel(ts, now = Date.now()) {
  const diff = Math.max(0, now - ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'たった今';
  if (min < 60) return `${min}分前`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}時間前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}日前`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}か月前`;
  return `${Math.floor(months / 12)}年前`;
}
function checkResultsOld(now = Date.now()) {
  return !!(state.results.checkedAt && now - state.results.checkedAt > CHECK_OLD_MS);
}
/* チェック結果の注意書き (取得エラー・前回結果のまま・未チェックの内訳)。
   未チェック分や取得エラー分は未対応数に含まれているので、その旨を明示する */
function checkIssueNote(eff) {
  if (!hasResults() || !eff.some((e) => resultFor(e.slug))) return '';
  const staleCount = eff.filter((e) => { const r = resultFor(e.slug); return r && r.stale; }).length;
  const errorCount = eff.filter((e) => { const r = resultFor(e.slug); return r && r.error; }).length;
  const uncheckedCount = eff.filter((e) => !resultFor(e.slug)).length;
  let text = '';
  if (staleCount) text += `うち ${staleCount} 件は今回取得エラーで再確認できなかったため、前回チェックの結果を表示しています。`;
  if (errorCount) text += `うち ${errorCount} 件は取得エラーで確認できていません（「未対応」に含めています）。`;
  if (staleCount || errorCount) text += '通信環境を確認して、もう一度チェックしてください。';
  if (uncheckedCount) text += `うち ${uncheckedCount} 件はまだチェックされていません（「未対応」に含めています）。「チェック」で確認できます。`;
  return text;
}
/* おすすめから追加してまだ入れていないMODの件数。カードの「未導入」表示だけでは
   何件残っているか分からないため、ホームとMOD一覧の注意書きにも出す */
function notInstalledNote(eff) {
  const n = eff.filter((e) => e.owner.notInstalled && e.owner.notInstalled[e.slug]).length;
  return n ? `「未導入」のMODが ${n} 件あります。実際に導入したら、MOD一覧のカードの「導入した」を押してください。` : '';
}

const depLoaderCache = Object.create(null); // project_id|loader -> bool (そのローダー向けビルドがあるか)
const depLoaderInFlight = Object.create(null);
async function depAppliesToLoader(projectId, loader = state.loader) {
  const key = projectId + '|' + loader;
  if (key in depLoaderCache) return depLoaderCache[key];
  if (depLoaderInFlight[key]) return depLoaderInFlight[key];
  depLoaderInFlight[key] = (async () => {
    try {
      const vs = await api(`/project/${projectId}/version?loaders=${encodeURIComponent(JSON.stringify([loader]))}`);
      depLoaderCache[key] = vs.length > 0;
      return depLoaderCache[key];
    } catch {
      // 取得エラー時は「対象」とみなすが、キャッシュには残さない (次回取り直す)
      return true;
    } finally { delete depLoaderInFlight[key]; }
  })();
  return depLoaderInFlight[key];
}

/* パッチバージョンの親バージョン (26.4.1 -> 26.4、1.21.4 -> 1.21)。
   数字3つ以上のバージョンだけが対象で、それ以外は親なし。 */
function parentGameVersion(version) {
  const parts = String(version || '').split('.');
  if (parts.length < 3 || !parts.every((x) => /^\d+$/.test(x))) return null;
  return parts.slice(0, -1).join('.');
}
/* 真ん中タブの表示名: ベータ版のみ対応と親バージョン対応をまとめて「備考あり」 */
function betaSegmentLabel() {
  return '備考あり';
}

/* 代表バージョンの選び方 (MMCと同じ): 一覧は新しい順が前提で、
   正式版 > ベータ版 > アルファ版 の優先順位で最初に見つかったものを代表にする。
   正式版があるのに新しいベータ版が出ただけで「備考あり」に落ちたり、
   一括ダウンロードにベータ版が入ったりしないようにする */
function pickBestVersion(versions) {
  return versions.find((v) => v.version_type === 'release')
    || versions.find((v) => v.version_type === 'beta')
    || versions.find((v) => v.version_type === 'alpha')
    || versions[0]
    || null;
}
async function checkOne(slug, target = { version: state.version, loader: state.loader }) {
  const q = 'loaders=' + encodeURIComponent(JSON.stringify([target.loader]))
    + '&game_versions=' + encodeURIComponent(JSON.stringify([target.version]));
  let matched = await api(`/project/${encodeURIComponent(slug)}/version?${q}`);
  // 対象パッチ (26.4.1等) の情報が無くても、親バージョン (26.4) 対応なら
  // 「親バージョン対応」として真ん中タブに入れる (未対応にはしない)
  let parentOnly = false;
  const parentVersion = parentGameVersion(target.version);
  if (!matched.length && parentVersion) {
    const pq = 'loaders=' + encodeURIComponent(JSON.stringify([target.loader]))
      + '&game_versions=' + encodeURIComponent(JSON.stringify([parentVersion]));
    const parentMatched = await api(`/project/${encodeURIComponent(slug)}/version?${pq}`);
    if (parentMatched.length) { matched = parentMatched; parentOnly = true; }
  }
  const best = pickBestVersion(matched);
  let versionForDeps = best;
  if (!versionForDeps) {
    const all = await api(`/project/${encodeURIComponent(slug)}/version`);
    versionForDeps = all[0] || null;
  }
  const deps = [];
  if (versionForDeps && Array.isArray(versionForDeps.dependencies)) {
    const required = [];
    const seenDepIds = new Set();
    for (const d of versionForDeps.dependencies) {
      if (d.dependency_type !== 'required' || !d.project_id || seenDepIds.has(d.project_id)) continue;
      seenDepIds.add(d.project_id);
      required.push(d);
    }
    const resolved = new Array(required.length).fill(null);
    await runLimited(required.map((d, i) => ({ d, i })), 6, async ({ d, i }) => {
      // 選択中ローダー向けビルドが無い前提MODは、別ローダー専用のため対象外
      if (!(await depAppliesToLoader(d.project_id, target.loader))) return;
      let depProject = null;
      try { depProject = await fetchProject(d.project_id); } catch { /* ignore */ }
      resolved[i] = {
        id: d.project_id,
        name: depProject ? depProject.title : d.project_id,
        slug: depProject ? depProject.slug : null,
      };
    });
    deps.push(...resolved.filter(Boolean));
  }
  const bestFiles = best && Array.isArray(best.files) ? best.files : [];
  const f = bestFiles.find((x) => x.primary) || bestFiles[0] || null;
  return {
    supported: matched.length > 0,
    parentOnly,
    parentVersion: parentOnly ? parentVersion : null,
    versionNumber: best ? best.version_number : null,
    versionType: best ? best.version_type : null,
    datePublished: best && best.date_published ? best.date_published : null,
    deps,
    file: f ? { url: f.url, filename: f.filename } : null,
  };
}

/* 前提MODが実効リストのどのslugに当たるか。
   プロジェクト情報 (projects) が未取得でも判定が変わらないよう、
   依存情報に保存してあるslugでの照合を優先し、ID照合は補助にする
   (プリセット切替直後やオフライン再読み込みでprojectsが空でも、
   入っている前提を「不足」と誤判定したり、前提未対応を見逃したりしない) */
function depEntrySlug(d, eff) {
  if (d.slug && eff.some((e) => e.slug === d.slug)) return d.slug;
  const entry = eff.find((e) => projects[e.slug] && projects[e.slug].id === d.id);
  return entry ? entry.slug : null;
}
/* 前提の状態: missing (リストに無い) / blocked (リスト内だが未対応。
   前提の前提が未対応で使えない場合もblockedに含める) */
function depStatus(slug, eff) {
  const r = resultFor(slug);
  if (!r || !Array.isArray(r.deps) || !r.deps.length) return { missing: [], blocked: [] };
  const missing = [], blocked = [];
  for (const d of r.deps) {
    const depSlug = depEntrySlug(d, eff);
    if (!depSlug) missing.push(d);
    else if (depBlocked(depSlug, eff, new Set([slug]))) blocked.push(d);
  }
  return { missing, blocked };
}
/* そのMODが「未対応、または前提が未対応で使えない」か (循環ガード付き) */
function depBlocked(slug, eff, seen) {
  const r = resultFor(slug);
  if (!r) return false; // 未チェックは未対応とは言い切れない
  if (r.error || !r.supported) return true;
  if (seen.has(slug)) return false;
  seen.add(slug);
  for (const d of (Array.isArray(r.deps) ? r.deps : [])) {
    const depSlug = depEntrySlug(d, eff);
    if (depSlug && depBlocked(depSlug, eff, seen)) return true;
  }
  return false;
}
/* 対応状況の分類: supported (正式版で対応) / beta (ベータ版・アルファ版のみ対応、
   または親バージョン対応で対象パッチは未確認) /
   unsupported (未対応・前提未対応で使えない) / unchecked (未チェック)。
   ベータ版対応・親バージョン対応は使える見込みとして未対応とは分けて数え、
   派生先警告や一括ダウンロードでは対応済みと同じ扱いにする。 */
function isParentOnlyResult(r) {
  return !!(r && r.supported && r.parentOnly);
}
function isBetaResult(r) {
  return !!(r && r.supported && (r.parentOnly || r.versionType === 'beta' || r.versionType === 'alpha'));
}
function versionTypeLabel(versionType) {
  return { release: '正式版', beta: 'ベータ版', alpha: 'アルファ版' }[versionType] || versionType || '';
}
/* バッジ表示用: 正式版は「対応済み」、ベータ/アルファのみは「対応（ベータ版）」、
   親バージョン対応のみは「対応（親バージョン）」等 */
function supportStatusLabel(r) {
  if (!r || !r.supported) return '未対応';
  if (r.parentOnly) {
    if (r.versionType === 'beta') return '対応（親バージョン・ベータ版）';
    if (r.versionType === 'alpha') return '対応（親バージョン・アルファ版）';
    return '対応（親バージョン）';
  }
  if (r.versionType === 'beta') return '対応（ベータ版）';
  if (r.versionType === 'alpha') return '対応（アルファ版）';
  return '対応済み';
}
/* 対応通知の接尾辞: 親バージョン対応とベータ版対応を区別する */
function supportNotifySuffix(r) {
  if (isParentOnlyResult(r)) return '（親バージョン対応）';
  return isBetaResult(r) ? `（${versionTypeLabel(r.versionType)}）` : '';
}
function classify(slug, eff) {
  const r = resultFor(slug);
  if (!r) return 'unchecked';
  if (r.error) return 'unsupported';
  if (!r.supported) return 'unsupported';
  if (depStatus(slug, eff).blocked.length) return 'unsupported';
  return isBetaResult(r) ? 'beta' : 'supported';
}
/* サマリー用の内訳: 対応済み / 対応（ベータ版） / 未対応 (未チェック含む) */
function supportCounts(eff) {
  const counts = { supported: 0, beta: 0, unsupported: 0 };
  for (const e of eff) {
    const c = classify(e.slug, eff);
    if (c === 'supported') counts.supported++;
    else if (c === 'beta') counts.beta++;
    else counts.unsupported++;
  }
  counts.usable = counts.supported + counts.beta; // 分数・ゲージはベータ含む「使える」数
  return counts;
}
function summaryBreakdownText(counts, pct) {
  return counts.beta
    ? `対応済み ${counts.supported} 件・${betaSegmentLabel()} ${counts.beta} 件（計 ${pct}%）`
    : `対応済み ${pct}%`;
}

/* プリセットの環境になっている前提MOD (Fabric APIやMaLiLibなど、プリセット内MODが
   必須とする依存MOD) を、チェック結果の依存関係から辿って集める。
   プリセットに入っているMOD自体は除く (そちらは通常のMODとして通知される)。
   前提MODの前提MODも辿る。循環と暴走を避けるため上限50件。 */
function prerequisiteMods(eff, bySlug = state.results.bySlug) {
  const seen = new Set(eff.map((e) => e.slug));
  const out = [];
  const queue = eff.map((e) => e.slug);
  while (queue.length && out.length < 50) {
    const r = bySlug[queue.shift()] || null;
    if (!r || !Array.isArray(r.deps)) continue;
    for (const d of r.deps) {
      if (!d.slug || seen.has(d.slug)) continue;
      seen.add(d.slug);
      out.push({ slug: d.slug, name: d.name || d.slug });
      queue.push(d.slug);
      if (out.length >= 50) break;
    }
  }
  return out;
}
/* 前提MOD自体の対応分類 (その前提MODの前提が未対応かどうかは別途そのMODで通知する) */
function resultClass(r) {
  if (!r) return 'unchecked';
  if (r.error || !r.supported) return 'unsupported';
  return isBetaResult(r) ? 'beta' : 'supported';
}

/* 前回未対応 → 今回対応 (ベータ含む) に変わったMODを拾う。
   未チェック (追加直後など) は対象外。 */
function newlySupportedSlugs(prevClass, nextClass) {
  return Object.keys(nextClass).filter((slug) =>
    prevClass[slug] === 'unsupported'
    && (nextClass[slug] === 'supported' || nextClass[slug] === 'beta'));
}
/* 前回「備考あり」(ベータ版のみ・親バージョン対応のみ) → 今回「対応済み」に
   変わったMODを拾う。バージョン番号が同じまま正式版になった場合も含む */
function promotedToSupportedSlugs(prevClass, nextClass) {
  return Object.keys(nextClass).filter((slug) =>
    prevClass[slug] === 'beta' && nextClass[slug] === 'supported');
}
/* 前回も対応していたMODで、最新対応バージョンが変わったものを拾う (MODの更新) */
function updatedVersionSlugs(prevClass, prevVersion, nextClass) {
  return Object.keys(nextClass).filter((slug) => {
    if (!['supported', 'beta'].includes(prevClass[slug])) return false;
    if (!['supported', 'beta'].includes(nextClass[slug])) return false;
    const r = resultFor(slug);
    return !!(prevVersion[slug] && r && r.versionNumber && r.versionNumber !== prevVersion[slug]);
  });
}
/* 通知設定: 全体OFF・種類OFF・MOD個別OFF (muted) のどれかなら通知しない */
function modNotifyEnabled(slug) {
  return !!(state.notify.enabled && !state.notify.muted[slug]);
}
/* お知らせ履歴: チェック時の通知を見逃しても見返せるよう、プレーンテキストで残す */
function recordNotifyHistory(texts) {
  const clean = texts.map((t) => String(t || '').trim()).filter(Boolean);
  if (!clean.length) return;
  const at = Date.now();
  state.notifyHistory = [
    ...clean.map((text) => ({ at, text })),
    ...(state.notifyHistory || []),
  ].slice(0, 50);
}
function openNotifyHistory() {
  const rows = (state.notifyHistory || []).map((h) => {
    const when = new Date(h.at).toLocaleString('ja-JP', {
      year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    return `<div class="preset-import-row"><div class="rmeta">${esc(when)}（${esc(relativeTimeLabel(h.at))}）</div><div>${esc(h.text)}</div></div>`;
  }).join('');
  const ov = openOverlay(`
    <h3>${icon('bell')}お知らせ履歴</h3>
    <p class="note">チェックしたときにお知らせした内容です（新しい順、最大50件）。</p>
    <div class="preset-import-list">${rows || '<p class="note">まだお知らせはありません。チェックしてMODが対応・更新されると、ここに残ります。</p>'}</div>
    <div class="overlay-btns">
      ${rows ? `<button type="button" class="btn" id="ovClear">${icon('trash')}履歴を消す</button>` : ''}
      <button type="button" class="btn btn-green" id="ovOk">${icon('check')}閉じる</button>
    </div>`);
  ov.querySelector('#ovOk').addEventListener('click', closeOverlay);
  const clearBtn = ov.querySelector('#ovClear');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    state.notifyHistory = [];
    save();
    closeOverlay();
    showModUpdateToast(['お知らせ履歴を消しました']);
  });
  ov.querySelector('#ovOk').focus({ preventScroll: true });
}
const toastQueue = [];
let toastShowing = false;
function showModUpdateToast(lines) {
  if (!lines.length) return;
  // 続けて来た通知で表示中のものが消えないよう、順番に表示する
  toastQueue.push(lines);
  if (!toastShowing) showNextToast();
}
function showNextToast() {
  const lines = toastQueue.shift();
  if (!lines) { toastShowing = false; return; }
  toastShowing = true;
  const toast = document.createElement('div');
  toast.className = 'supported-toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span class="supported-toast-text">${lines.join('<br>')}</span>`
    + '<button type="button" class="supported-toast-close" aria-label="閉じる">×</button>';
  document.body.appendChild(toast);
  let timer = null;
  let remaining = 0;
  let startedAt = 0;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    if (timer) clearTimeout(timer);
    toast.remove();
    showNextToast();
  };
  toast.querySelector('.supported-toast-close').addEventListener('click', close);
  // 行数だけでなく文字数でも表示時間を延ばし、読み終わる前に消えないようにする
  const textLen = lines.join('').replace(/<[^>]*>/g, '').length;
  remaining = Math.min(30000, 8000 + Math.max(0, lines.length - 1) * 3000 + textLen * 60);
  const startTimer = () => {
    startedAt = Date.now();
    timer = setTimeout(close, remaining);
  };
  const pauseTimer = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    remaining = Math.max(1000, remaining - (Date.now() - startedAt));
  };
  startTimer();
  // 触れている間・閉じるボタンに操作位置がある間は消さず、離れたら再開する
  let pointerDown = false;
  toast.addEventListener('pointerdown', () => { pointerDown = true; pauseTimer(); });
  toast.addEventListener('pointerup', () => { pointerDown = false; if (!timer) startTimer(); });
  toast.addEventListener('pointercancel', () => { pointerDown = false; if (!timer) startTimer(); });
  toast.addEventListener('pointerleave', () => { if (!pointerDown && !timer) startTimer(); });
  toast.addEventListener('focusin', pauseTimer);
  toast.addEventListener('focusout', () => { if (!timer) startTimer(); });
}

/* 同時実行数を絞って順に処理する。MODが多いプリセットでModrinthへ
   一斉にリクエストすると、取得エラーになりやすいため */
async function runLimited(items, limit, fn) {
  if (lightModeEnabled()) limit = Math.min(limit, 3);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      await fn(item);
    }
  });
  await Promise.all(workers);
}

let checkingAll = false;
function syncListCheckButton() {
  if (!els.listCheckBtn) return;
  els.listCheckBtn.disabled = checkingAll;
  els.listCheckBtn.setAttribute('aria-busy', String(checkingAll));
  const label = els.listCheckBtn.querySelector('.list-check-label');
  if (label) label.textContent = checkingAll ? 'チェック中…' : '更新';
}
async function checkAll() {
  // 各画面のボタン等からの二重実行で結果が競合しないようにする。
  // 別のプリセットに切り替えたあとに押した場合も、無言で終わったように
  // 見えないよう理由を表示する
  if (checkingAll || checkingAllPresets || recheckingErrors) { showModUpdateToast(['チェック中です。終わってからもう一度押してください']); return; }
  const preset = activePreset();
  if (!preset) { showModUpdateToast(['プリセットを選択してください']); return; }
  if (!state.version) { showModUpdateToast(['Minecraftバージョンがまだ選択されていません。設定タブの「プリセットとチェック」で選んでください']); return; }
  if (!navigator.onLine) { showModUpdateToast(['オフラインのためチェックできません。通信できる状態でもう一度押してください（前回の結果はそのまま表示しています）']); return; }
  // 派生先の未対応警告を出すため、派生プリセットの構成も一緒にチェックする
  const slugSet = new Set(effectiveMods(preset).map((e) => e.slug));
  for (const d of descendantsOf(preset.id)) {
    for (const e of effectiveMods(d)) slugSet.add(e.slug);
  }
  if (!slugSet.size) {
    // 空のままチェックすると前回結果が空で上書きされて消えるため止める
    showModUpdateToast(['このプリセットにはMODがありません。設定タブの「MODの追加・管理」から追加してください']);
    return;
  }
  // 対応したMODの通知用に、前回結果 (同じ対象のときだけ) の分類を控えておく。
  // 派生先だけに入っているMODも一緒にチェックしているので通知対象に含める
  // (含めないと、派生先に切り替えて再チェックしても前回結果が上書き済みで通知できない)
  const effBefore = effectiveMods(preset);
  const descendantPresets = descendantsOf(preset.id);
  // チェック中にMODを編集・削除されても、完了件数・通知・統計は開始時点の構成で集計する
  const notifyPresetsBefore = [{ id: preset.id, name: preset.name, eff: effBefore },
    ...descendantPresets.map((p) => ({ id: p.id, name: p.name, eff: effectiveMods(p) }))];
  const notifyEffsBefore = notifyPresetsBefore.map((p) => p.eff);
  const notifyEffSlugs = new Set(notifyEffsBefore.flatMap((eff) => eff.map((e) => e.slug)));
  const allPrereqs = (effs, bySlug) => {
    const seen = new Set();
    const out = [];
    for (const eff of effs) {
      for (const pre of prerequisiteMods(eff, bySlug)) {
        if (notifyEffSlugs.has(pre.slug) || seen.has(pre.slug)) continue;
        seen.add(pre.slug);
        out.push(pre);
      }
    }
    return out;
  };
  const prevClass = {};
  const prevVersion = {};
  const prevPrereqSlugs = new Set();
  if (hasResults() && state.results.target === targetKey()) {
    for (const np of notifyPresetsBefore) {
      for (const e of np.eff) {
        const key = np.id + '|' + e.slug;
        const r0 = resultFor(e.slug);
        // 取得エラーは「未対応」ではないので、次回対応しても新規対応として通知しない。
        // 派生先だけ前提が未対応な場合も拾えるよう、分類はプリセットごとに持つ
        prevClass[key] = r0 && r0.error ? 'unchecked' : classify(e.slug, np.eff);
        prevVersion[key] = r0 ? r0.versionNumber : null;
      }
    }
    // 前提MODも前回結果があれば通知の比較対象にする (無ければ今回は基準作りで通知しない)
    for (const pre of allPrereqs(notifyEffsBefore)) {
      const r = resultFor(pre.slug);
      if (!r) continue;
      prevPrereqSlugs.add(pre.slug);
      prevClass['prereq|' + pre.slug] = r.error ? 'unchecked' : resultClass(r);
      prevVersion['prereq|' + pre.slug] = r.versionNumber;
    }
  }
  const target = { version: state.version, loader: state.loader };
  const startPresetId = preset.id;
  // 結果はためてから最後に反映する。チェック中は前回結果をそのまま表示し、
  // 取得エラーになったMODは前回結果 (同じ対象のとき) を残して
  // 「再確認できていない」ことが分かるようにする (stale)
  const prevResults = state.results;
  const nextBySlug = {};
  let successCount = 0;
  const checkInto = async (slug) => {
    try {
      nextBySlug[slug] = await checkOne(slug, target);
      if (slugSet.has(slug)) successCount++;
    } catch {
      const prev = prevResults.target === target.version + '|' + target.loader
        ? prevResults.bySlug[slug] : null;
      nextBySlug[slug] = prev && !prev.error
        ? Object.assign({}, prev, { stale: true })
        : { supported: false, versionNumber: null, versionType: null, deps: [], file: null, error: true };
    }
  };
  checkingAll = true;
  // 設定・おすすめ画面ではチェック中表示が見えないため、開始をトーストで知らせる
  if (state.tab !== 'home' && state.tab !== 'list') showModUpdateToast(['チェック中です…終わったら結果をお知らせします']);
  try {
  syncListCheckButton();
  renderList();
  await runLimited([...slugSet], 6, checkInto);
  // 前提MOD (Fabric APIなど) も一緒にチェックして、更新・対応を通知できるようにする。
  // 前提MODの前提MODが見つかればそれも辿る (prerequisiteMods側で上限50件)
  for (;;) {
    const missing = allPrereqs(notifyEffsBefore, nextBySlug).filter((pre) => !nextBySlug[pre.slug]);
    if (!missing.length) break;
    await runLimited(missing, 6, (pre) => checkInto(pre.slug));
  }
  // 通知・設定一覧で名前とアイコンを出すため、前提MODのプロジェクト情報も取っておく。
  // 派生先だけのMODも通知で名前を出すため、未取得ならここで取っておく
  await Promise.all(allPrereqs(notifyEffsBefore, nextBySlug).map(async (pre) => {
    try { await fetchProject(pre.slug); } catch { /* ignore */ }
  }));
  await Promise.all([...notifyEffSlugs].filter((slug) => !projects[slug]).map(async (slug) => {
    try { await fetchProject(slug); } catch { /* ignore */ }
  }));
  checkingAll = false;
  syncListCheckButton();
  state.results = {
    presetId: startPresetId,
    target: target.version + '|' + target.loader,
    // 1件も取得できなかったときは「たった今チェックした」ことにせず、前回の日時を残す
    checkedAt: successCount ? Date.now() : (prevResults.checkedAt || Date.now()),
    bySlug: nextBySlug,
  };
  if (successCount && typeof recordCheckHistory === 'function') recordCheckHistory(startPresetId, target, nextBySlug, effBefore);
  // 一括チェック側の比較基準も進め、同じ変化を二重に通知しない
  if (successCount) {
    const snap = Object.assign(Object.create(null), state.allCheckSnapshot || {});
    for (const np of notifyPresetsBefore) {
      for (const e of np.eff) {
        const r = nextBySlug[e.slug];
        if (r && !r.error) snap[np.id + '|' + target.version + '|' + target.loader + '|' + e.slug] = { cls: classifyWith(e.slug, np.eff, nextBySlug), version: r.versionNumber || null };
      }
    }
    state.allCheckSnapshot = snap;
  }
  // チェック後は未対応を先に見せる。ただし未対応が0件のときに空の一覧を
  // 見せないよう、その場合は中身のあるカテゴリへ切り替える。
  // チェック中にプリセットや対象を切り替えていたら、表示中のセグメントは動かさない
  if (state.activeId === startPresetId && targetKey() === target.version + '|' + target.loader) {
    const preset = activePreset();
    if (preset) {
      const counts = supportCounts(effectiveMods(preset));
      state.segment = counts.unsupported ? 'unsupported' : counts.beta ? 'beta' : 'supported';
    }
  }
  save();
  renderList();
  renderHome();
  renderSettings(); // 前提MODが通知設定の個別一覧にも出るようにする
  const lines = [];
  if (targetKey() !== state.results.target) {
    lines.push(`チェック結果は開始時点の対象（Minecraft ${esc(target.version)} / ${esc(loaderLabel(target.loader))}）のものです。現在の対象で確認するには、もう一度チェックしてください`);
  }
  // MOD更新の通知 (設定の全体・種類・MOD個別のON/OFFに従う。前提MOD・派生先だけのMODも対象)。
  // チェック中にプリセットが削除されていたら通知は出さない
  if (Object.keys(prevClass).length && state.notify.enabled && presetById(startPresetId)) {
    const effAfter = effBefore;
    const notifyEffsAfter = notifyEffsBefore;
    const nextClass = {};
    for (const np of notifyPresetsBefore) {
      for (const e of np.eff) nextClass[np.id + '|' + e.slug] = classify(e.slug, np.eff);
    }
    for (const pre of allPrereqs(notifyEffsAfter)) {
      if (prevPrereqSlugs.has(pre.slug)) nextClass['prereq|' + pre.slug] = resultClass(resultFor(pre.slug));
    }
    const labelOf = (slug) => {
      const name = projects[slug] ? projects[slug].title : slug;
      if (prevPrereqSlugs.has(slug)) return name + '（前提MOD）';
      // 派生先だけに入っているMODは、どの派生先のものか分かるようにする
      if (!effAfter.some((e) => e.slug === slug)) {
        const owner = notifyPresetsBefore.slice(1).find((p) => p.eff.some((e) => e.slug === slug));
        if (owner) return `${name}（派生先「${owner.name}」）`;
      }
      return name;
    };
    const slugOfKey = (key) => key.slice(key.indexOf('|') + 1);
    const promoted = [...new Set(promotedToSupportedSlugs(prevClass, nextClass).map(slugOfKey))].filter(modNotifyEnabled);
    const historyTexts = [];
    if (state.notify.supported) {
      const plainNames = [...new Set(newlySupportedSlugs(prevClass, nextClass).map(slugOfKey))]
        .filter(modNotifyEnabled)
        .map((slug) => labelOf(slug) + supportNotifySuffix(resultFor(slug)));
      if (plainNames.length) {
        lines.push(`${icon('party')} ${plainNames.map(esc).join('、')} が対応しました！`);
        historyTexts.push(`🎉 ${plainNames.join('、')} が対応しました！`);
      }
      const promotedNames = promoted.map((slug) => labelOf(slug));
      if (promotedNames.length) {
        lines.push(`${icon('party')} ${promotedNames.map(esc).join('、')} が対応済みになりました！（備考あり → 対応済み）`);
        historyTexts.push(`🎉 ${promotedNames.join('、')} が対応済みになりました！（備考あり → 対応済み）`);
      }
    }
    if (state.notify.updated) {
      // 「対応済みになりました」と重なるMODは更新の行を出さない
      const promotedSet = new Set(promoted);
      const updatedKeys = updatedVersionSlugs(prevClass, prevVersion, nextClass);
      const updatedSeen = new Set();
      for (const key of updatedKeys) {
        const slug = slugOfKey(key);
        if (!modNotifyEnabled(slug) || updatedSeen.has(slug)) continue;
        updatedSeen.add(slug);
        if (promotedSet.has(slug) && state.notify.supported) continue;
        lines.push(`${icon('refresh')} ${esc(labelOf(slug))} が更新されました（${esc(prevVersion[key])} → ${esc(resultFor(slug).versionNumber)}）`);
        historyTexts.push(`🔄 ${labelOf(slug)} が更新されました（${prevVersion[key]} → ${resultFor(slug).versionNumber}）`);
      }
    }
    if (historyTexts.length) { recordNotifyHistory(historyTexts); save(); }
  }
  if (!lines.length) {
    // ホーム／MOD一覧でも完了が分かるようトーストで知らせる
    const donePreset = presetById(startPresetId);
    const doneCounts = donePreset ? supportCounts(effBefore) : null;
    lines.push(doneCounts
      ? `チェックが終わりました（対応済み ${doneCounts.supported}件・備考あり ${doneCounts.beta}件・未対応 ${doneCounts.unsupported}件）`
      : 'チェックが終わりました。結果はホーム／MOD一覧で確認できます');
  }
  showModUpdateToast(lines);
  } catch {
    showModUpdateToast(['チェックを完了できませんでした。もう一度お試しください']);
  } finally {
    // 描画などで失敗しても「チェック中…」のまま固まらないようにする
    checkingAll = false;
    syncListCheckButton();
    if (typeof maybeRunPendingAutoRecheck === 'function') maybeRunPendingAutoRecheck();
  }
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
  // ZIP形式の上限 (件数u16・サイズ/オフセットu32) を超えると黙って壊れた
  // ZIPになるため、超える場合はエラーにして知らせる
  if (entries.length > 65535) throw new Error('zip too many entries');
  let totalSize = 0;
  for (const e of entries) {
    if (new TextEncoder().encode(e.name).length > 65535) throw new Error('zip name too long');
    totalSize += e.data.length + 1024;
    if (e.data.length > 0xFFFFFFFF || totalSize > 0xFFFFFFFF) throw new Error('zip too large');
  }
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
  // 開いたままのメニューがオーバーレイの上に残って操作できてしまわないよう閉じる
  // (閉じたあとのフォーカス位置を、オーバーレイを閉じたときの戻り先にする)
  closeAllPopMenus();
  // 前のオーバーレイが残ったまま開く場合は、先に「閉じた」扱いにして
  // 待ち受けている処理が止まったままにならないようにする
  if (els.overlayRoot.firstElementChild && overlayDismiss) overlayDismiss();
  overlayDismiss = onDismiss || null;
  if (!els.overlayRoot.firstElementChild) overlayReturnFocus = document.activeElement;
  els.overlayRoot.innerHTML = `<div class="overlay"><div class="overlay-panel" role="dialog" aria-modal="true">${html}</div></div>`;
  const ov = els.overlayRoot.firstElementChild;
  const heading = ov.querySelector('h3');
  if (heading) {
    heading.id = 'ovTitle';
    ov.querySelector('.overlay-panel').setAttribute('aria-labelledby', 'ovTitle');
  }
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
  const ov = els.overlayRoot.firstElementChild;
  if (!ov) return;
  if (e.key === 'Escape') { dismissOverlay(); return; }
  if (e.key === 'Enter' && !e.isComposing) {
    // 入力欄・ボタン等にフォーカスがあるときはその要素の既定動作に任せる。
    // それ以外では緑の確定ボタンを押す (削除など危険な確定はEnterでは押さない)
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'
      || t.tagName === 'BUTTON' || t.tagName === 'A' || t.isContentEditable)) return;
    const ok = ov.querySelector('#ovOk.btn-green');
    if (ok && !ok.disabled) { e.preventDefault(); ok.click(); }
    return;
  }
  if (e.key !== 'Tab') return;
  // Tabでオーバーレイの外（後ろの画面）へフォーカスが移らないようにする
  const focusables = [...ov.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary')]
    .filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || !ov.contains(document.activeElement))) {
    e.preventDefault(); last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !ov.contains(document.activeElement))) {
    e.preventDefault(); first.focus();
  }
});

function nameOverlay({ title, initial, okLabel, extraHtml, label, placeholder, note, validate }) {
  return new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${esc(title)}</h3>
      ${note ? `<p class="note" style="font-size:13px;margin-bottom:12px">${esc(note)}</p>` : ''}
      ${extraHtml || ''}
      ${label ? `<label class="overlay-label" for="ovInput">${esc(label)}</label>` : ''}
      <input type="text" id="ovInput" value="${esc(initial || '')}" placeholder="${esc(placeholder || '')}">
      <p class="note check-stale" id="ovError" role="alert" style="margin:0" hidden>名前を入力してください。空のままでは進めません。</p>
      <div class="overlay-btns">
        <button class="btn" id="ovCancel">${icon('cross')}やめる</button>
        <button class="btn btn-green" id="ovOk">${icon('check')}${esc(okLabel || '決定')}</button>
      </div>`, () => resolve(null));
    const input = ov.querySelector('#ovInput');
    input.focus(); input.select();
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(null); });
    const ok = () => {
      const v = input.value.trim();
      const errEl = ov.querySelector('#ovError');
      if (!v) { errEl.textContent = '名前を入力してください。空のままでは進めません。'; errEl.hidden = false; input.focus(); return; }
      const message = validate ? validate(v) : null;
      if (message) { errEl.textContent = message; errEl.hidden = false; input.focus(); input.select(); return; }
      closeOverlay(); resolve(v);
    };
    ov.querySelector('#ovOk').addEventListener('click', ok);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  });
}
function confirmOverlay({ title, body, okLabel, cancelLabel, danger, hideCancel }) {
  return new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${esc(title)}</h3>
      <p class="note" style="font-size:14px;color:var(--text)">${body}</p>
      <div class="overlay-btns">
        ${hideCancel ? '' : `<button class="btn" id="ovCancel">${icon('cross')}${esc(cancelLabel || 'やめる')}</button>`}
        <button class="btn ${danger ? 'btn-danger' : 'btn-green'}" id="ovOk">${icon(danger ? 'trash' : 'check')}${esc(okLabel || 'OK')}</button>
      </div>`, () => resolve(false));
    const cancelBtn = ov.querySelector('#ovCancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => { closeOverlay(); resolve(false); });
    ov.querySelector('#ovOk').addEventListener('click', () => { closeOverlay(); resolve(true); });
    // 後ろの画面のボタンにフォーカスが残ったままだと、Enterやスペースで
    // そのボタンを誤って押してしまうため、ダイアログ内へ移す。
    // 通常の確認はEnterで確定できるよう確定ボタンへ、削除など危険な
    // 確認は安全な側（やめる）へ移す
    (danger && cancelBtn ? cancelBtn : ov.querySelector('#ovOk')).focus({ preventScroll: true });
  });
}
function choiceOverlay({ title, items, note }) {
  return new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${esc(title)}</h3>
      ${note ? `<p class="note">${esc(note)}</p>` : ''}
      <div class="choice-list">${items.map((it, i) => `
        <button class="choice-item" data-i="${i}" ${it.disabled ? 'disabled' : ''}>
          ${icon(it.icon || 'chest')}<span class="choice-label" title="${esc(it.label)}">${esc(it.label)}</span>${it.meta ? `<span class="rmeta">${esc(it.meta)}</span>` : ''}
        </button>`).join('')}
      </div>
      <div class="overlay-btns"><button class="btn" id="ovCancel">${icon('cross')}やめる</button></div>`, () => resolve(-1));
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(-1); });
    ov.querySelectorAll('.choice-item').forEach((b) => {
      b.addEventListener('click', () => { closeOverlay(); resolve(Number(b.dataset.i)); });
    });
    const firstChoice = ov.querySelector('.choice-item:not([disabled])');
    (firstChoice || ov.querySelector('#ovCancel')).focus({ preventScroll: true });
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
let popMenuAnchor = null;
function discardMenu() {
  if (popMenuAnchor) popMenuAnchor.setAttribute('aria-expanded', 'false');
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
  if (popMenuAnchor) popMenuAnchor.setAttribute('aria-expanded', 'false');
  // メニュー内から閉じたら、開いたボタンへフォーカスを戻す
  if (popMenuAnchor && menu.contains(document.activeElement)) {
    popMenuAnchor.focus({ preventScroll: true });
  }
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
/* メニュー (「…」・プリセット切り替え・テーマ選択) の中では上下キーでも
   項目を移動できるようにする。開いたときに最初の項目へフォーカスが移る
   だけだと、あとはTabでしか辿れず、メニューらしく操作できなかった */
document.addEventListener('keydown', (e) => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const menu = e.target && e.target.closest
    ? e.target.closest('.pop-menu, .preset-menu, .theme-menu') : null;
  if (!menu || menu.classList.contains('menu-closing')) return;
  const items = [...menu.querySelectorAll('button:not([disabled])')];
  if (!items.length) return;
  e.preventDefault();
  const cur = items.indexOf(document.activeElement);
  const next = e.key === 'Home' ? 0
    : e.key === 'End' ? items.length - 1
    : e.key === 'ArrowDown' ? (cur + 1) % items.length
    : (cur - 1 + items.length) % items.length;
  items[next].focus({ preventScroll: true });
});
/* ポップメニュー (プリセットの「…」・プリセット切り替え・テーマ選択) は
   開いた位置に固定表示されるため、ページをスクロールするとアンカーの行から
   離れて画面に残ってしまう。スクロール・リサイズ・画面回転で閉じる。
   メニュー内部のスクロール (プリセット一覧など) では閉じない。
   オーバーレイは対象外。 */
function anyPopMenuOpen() {
  return !!(popMenuEl && !popMenuEl.classList.contains('menu-closing'))
    || (els.presetMenu && !els.presetMenu.hidden && !els.presetMenu.classList.contains('menu-closing'));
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
  /* テーマ選択メニュー (旧ライト/ダーク切替) はライトモード廃止で削除済み。
     ここに closeThemeMenu() の呼び出しが残っていると、起動時の
     アップデート内容表示で例外になり、初期描画やテーマ設定UIの生成まで
     止まってしまうため、呼び出しを残さないこと。 */
}
document.addEventListener('scroll', (e) => {
  if (!anyPopMenuOpen()) return;
  const t = e.target;
  if (t && t.nodeType === 1 && t.closest && t.closest('.pop-menu, .preset-menu, .theme-menu')) return;
  closeAllPopMenus();
}, { capture: true, passive: true });
window.addEventListener('resize', () => { if (anyPopMenuOpen()) closeAllPopMenus(); });
window.addEventListener('orientationchange', () => { if (anyPopMenuOpen()) closeAllPopMenus(); });
function openMenu(anchorEl, items, point) {
  discardMenu();
  popMenuAnchor = anchorEl;
  const r = anchorEl.getBoundingClientRect();
  const menu = document.createElement('div');
  menu.className = 'pop-menu';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', (point && point.label) || anchorEl.getAttribute('aria-label') || 'メニュー');
  if (anchorEl.setAttribute) anchorEl.setAttribute('aria-expanded', 'true');
  menu.innerHTML = items.map((it, i) => `<button type="button" role="menuitem" data-i="${i}" class="${it.danger ? 'danger' : ''}">${icon(it.icon || 'dots')}${esc(it.label)}</button>`).join('');
  els.menuRoot.appendChild(menu);
  popMenuEl = menu;
  const mw = Math.max(200, menu.offsetWidth);
  // 右クリックメニューはカーソル位置に、それ以外はアンカーの右下に開く
  menu.style.left = Math.max(4, Math.min(point ? point.x : r.right - mw, window.innerWidth - mw - 4)) + 'px';
  // 画面下端ではみ出す場合はアンカーの上に開く
  const mh = menu.offsetHeight;
  const wantedTop = point
    ? (point.y + mh > window.innerHeight && point.y - mh >= 4 ? point.y - mh : point.y)
    : (r.bottom + 4 + mh > window.innerHeight && r.top - mh - 4 >= 4
      ? r.top - mh - 4 : r.bottom + 4);
  menu.style.top = Math.max(4, Math.min(wantedTop, window.innerHeight - mh - 4)) + 'px';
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


/* ================= 変更履歴 =================
   バージョンごとにまとめ、利用者目線のアップデート内容だけを載せる
   (buildごとの見出しや内部的な変更は載せない)。
   各項目の build は画面には出さず、起動直後のアップデート内容で
   「前回見たbuildより新しい項目だけ」を出すための判定にだけ使う。 */
const CHANGELOG = [
  { version: 'v2.0', items: [
    { build: 2701041, text: 'PCの狭いウィンドウ（820〜1079px）での表示を直しました。MOD一覧のリスト表示で名前や詳細が潰れなくなり、設定の左カテゴリ一覧を細くして右側を広くし、ヘッダーと本文の左右の端もそろえました。長いMOD名や設定の要約はマウスを乗せると全文が見られ、プリセット選択メニューが透けて背後の文字と重なることもなくなりました。説明文の行の長さ、スクロールバー、ホバー時の浮き方、タブのフォーカス表示もPC向けにそろえ、英語表示で件数の表記に日本語が混ざる箇所も直しました' },
    { build: 2701040, text: 'PCでの操作まわりを直しました。設定の入力中にEscを押しても画面が閉じなくなり、チェックボックスを押した直後でもキーボードショートカットが使えます。CapsLockが入っていても意図しない全プリセットチェックにならず、メニュー表示中のキーで誤って操作が走ることもなくなりました。右クリックメニューが別のメニューや画面切り替えで残らなくなり、設定はタブを行き来しても前回のカテゴリとスクロール位置を保ちます。ダイアログ表示中のドラッグ＆ドロップ案内、空フォルダやリンクを落としたときの挙動も整えました' },
    { build: 2701039, text: 'PC版で、おすすめの表示名が変わったときにヘッダーの検索欄とタブバーが重なることがあったのを直しました。検索候補は上下キーで選べるようになり、低い画面でも候補が画面の外にはみ出さず、フォーカスを外すと閉じるようになりました。おすすめタブで下キーを押すとサブタブへ移れるようになり、サブタブを閉じるときに一瞬開き直す動きも直しました' },
    { build: 2701038, text: 'PC版の見た目を磨きました。ヘッダーにMOD検索が常設され（Ctrl+Kでも開けます）、MOD一覧はカードと1行リストを切り替えられ、設定は左にカテゴリ一覧・右に詳細の2ペインになりました。余白や見出し、スクロールバー、空の画面や読み込み中の表示もPC向けに整えています（スマホ・タブレットの見た目は今まで通りです）' },
    { build: 2701036, text: 'ヘッダー配置のタブバーのスライドを滑らかにしました。ドラッグ中もタブの幅に合わせてピルが連続して伸び縮みし、離したときも勢いを受け継いで自然に収まります' },
    { build: 2701035, text: 'PCでの操作を充実させました。キーボードショートカットが増え（表示設定や「?」キーで一覧が見られます）、MODカードやプリセットを右クリックするとメニューが出るようになり、jarファイルや.mrpack、プリセットJSON、modsフォルダを画面にドラッグ＆ドロップして取り込めるようになりました。PC版の余白やカードの並び、文字の大きさもPC向けに整え直しました' },
    { build: 2701034, text: '表示設定の「タブ切り替えのガラス風エフェクト」の名前を「タブ切り替えエフェクト」に変えました（オン・オフの設定はそのまま引き継がれます）' },
    { build: 2701033, text: 'タブ切り替えエフェクトが、PCやタブレットのヘッダー配置でも使えるようになりました。表示設定でオンにすると、ヘッダーのタブバーをドラッグして滑らせて切り替える操作もできます（最初の設定ではオフのままです）' },
    { build: 2701032, text: '右下のアクションボタンをなくしました。チェックはホームの「チェックする」とMOD一覧上部の「更新」、おすすめの切り替えは画面上部のボタン、MOD追加は設定トップのボタンからできます。タブレットの下配置ではタブバー単体で中央に表示されます' },
    { build: 2701031, text: 'PC版の画面を、ヘッダーにタブバーを置く形に変えました。コンテンツは中央寄せで、広い画面ではホームやMOD一覧が2カラムになります。タブレットでは表示設定で、ヘッダー配置と今までの下配置を選べます（スマホは下配置のままです）' },
    { build: 2701030, text: 'マイクラのバージョンを選ぶプルダウンのグループを、26.4系のような細かい分け方から、26系・27系のような大バージョンごとの分け方に変えました（旧表記の1.21系などはそのままです）。選べるバージョン自体は変わりません' },
    { build: 2701029, text: 'デザインを全要素マイクラのOre UI感に統一しました。パネルやカード、見出し、メニューなどの外枠も、ボタンやスイッチと同じOre UIの質感（面取りの明暗と下方向の影）にそろえています。テーマや軽量モード、半透明表示の設定はそのまま使えます' },
    { build: 2701028, text: '設定画面だけ色の差が弱くて行の境目が見えにくかったのを直しました。設定の一覧や要約の文字が、他の画面と同じくらいはっきり見えるようになりました' },
    { build: 2701027, text: '起動直後にホーム画面が空っぽになったり、表示設定からテーマ選択が消えてしまったりする不具合を直しました。テーマは表示設定の「言語・テーマ」から選べます' },
    { build: 2701026, text: 'ライトモードをなくし、代わりにテーマへ明るい色合いの「昼の平原」「浜辺」「雪の昼」を追加しました。ライトモードを使っていた人はダーク表示になり、明るくしたいときはテーマから選べます' },
    { build: 2701024, text: '共有リンクでも「未導入」の印が引き継がれるようになりました。移行アシストで確認をやめても結果が残り、試しチェックや比較、ランチャー連携で古い表示のまま操作してしまうことがないようにしました' },
    { build: 2701023, text: 'アプリの更新直後にオフラインで開けなくなることがないよう、保存の仕方を直しました。見出しフォントの読み込みで画面や更新が待たされにくくなり、フィードバックフォームが読み込めなかったときは開き直して再試行できるようになりました' },
    { build: 2701022, text: 'プリセット比較で長い名前が画面からはみ出したり、サブタブの背後の文字が透けて重なったりする表示を直しました。横画面のメニュー、長い名前のバッジ、英語表示の文字切れや日本語の混在、キーボード操作時の移動先なども整えました' },
    { build: 2701021, text: '一括チェックと通常チェックで同じ変化を二重にお知らせしたり、派生先だけ未対応なMODの変化を見逃したりしないようにしました。対象を変えたあとの自動再チェック、サーバー用リストの取りこぼし表示、統計の数え方、取り込みや保存データまわりの細かいところも直しました' },
    { build: 2612317, text: 'おすすめの候補が12件増えました' },
    { build: 2612315, text: '一括チェック中にプリセットを編集しても集計がずれないようにし、アプリを開きっぱなしで戻ってきたときも自動チェックが働くようにしました。保存容量が足りないときの保存や、MODパック・サーバー用リストの取り込み、派生元変更まわりの細かいところも直しました' },
    { build: 2612314, text: '前提MODの判定を直しました。プリセットを切り替えた直後などに、入っている前提MODを「不足」と表示したり、前提が未対応で使えないMODを対応済みに数えたりすることがなくなりました。前提MODを追加するときは、その前提もまとめて追加されます' },
    { build: 2612313, text: 'MOD追加で「このMODだけ追加する」を選んだときに、派生先のプリセットが自前で持っていた前提MODまで消えてしまうのを直しました' },
    { build: 2612312, text: 'おすすめの候補が増えました' },
    { build: 26123018, text: '設定の「アプリとして使う方法」で、ホーム画面に追加するときのアプリアイコンを選べるようになりました。マイクラのアイテム風アイコンや自作画像が使えます。すでに追加済みのアイコンを変えたいときは、一度削除して追加し直してください（データはそのままです）' },
    { build: 26123017, text: 'アプリアイコンの色ムラをなくして、くっきりしたピクセルアートに描き直しました。ホーム画面のアイコンは、一度削除して追加し直すと新しくなります（データはそのままです）' },
    { build: 26123016, text: 'iOS 26・27のiPhoneで、アプリ化手順がiOS 18以前向けになってしまうのを直しました。ほかのバージョンの手順も折りたたみから見られます' },
    { build: 26123015, text: 'アプリ化手順のiOSバージョン表記を「iOS 18以前」に直しました（iOSは18の次が26のため）' },
    { build: 26123014, text: 'iOS 26以降のアプリ化手順に、Safariのタブ表示設定（コンパクト／下／上）ごとの共有ボタンの場所を併記しました' },
    { build: 26123013, text: 'アプリとして起動しているときは、設定の「アプリとして使う方法」で手順や追加ボタンを出さず、起動中であることだけを表示するようになりました' },
    { build: 26123012, text: 'iPhone・iPadのアプリ化手順が、iOSのバージョンに合わせて表示されるようになりました（共有ボタンの位置がバージョンで違うため）' },
    { build: 26123011, text: 'Androidやパソコンでは「アプリとして追加」ボタンを主役にし、手順の説明は「追加できなかった場合は？」にまとめました' },
    { build: 26123010, text: 'Androidやパソコンでは、設定の「アプリとして使う方法」からボタンひとつでアプリとして追加できるようになりました（対応ブラウザのみ）' },
    { build: 2612309, text: '設定に「アプリとして使う方法」が付きました。使っている端末に合わせた、ホーム画面やデスクトップへの追加手順が見られます' },
    { build: 2612308, text: 'フィードバックフォームは普段折りたたまれていて、開いたときだけ読み込むようになりました' },
    { build: 2612307, text: '設定に「フィードバック」が付きました。バグ報告や要望をアプリ内から送れます' },
    { build: 2612306, text: '設定の「チェック設定」と「プリセット管理」を「プリセットとチェック」にまとめました。バージョンやローダーはプリセットごとに決めるものなので、同じ画面で設定できます' },
    { build: 2612305, text: 'タブをスライドしたときにサブタブまで上がりきらなかったのを直し、選択中のサブタブの枠をなくしました' },
    { build: 2612304, text: '英語表示でサブタブ名が切れないようにし、サーバー用リストの取り込みや「未導入」のバックアップの細かいところを直しました' },
    { build: 2612303, text: 'MODのURL貼り付けや派生元の変更、プリセット作成の細かいところを直し、継承していたMODが無警告で消えないようにしました' },
    { build: 2612302, text: '長い名前のプリセットも共有リンクで送れるようにし、壊れた共有リンクや取り込みファイルの細かいところ、ZIPのファイル名まわりを直しました' },
    { build: 2612301, text: 'チェックの再試行や集計の細かいところを直し、試しチェック・移行アシスト・統計でも前提MODが未対応のものを正しく数えるようにしました' },
    { build: 2612296, text: '対応割合のバーがテーマによって白っぽく崩れて見えるのを直し、どのテーマでも緑のバーで表示されるようにしました' },
    { build: 2612295, text: '別のタブで変えたテーマや軽量モードがこちらにも反映されるようにし、MODパック書き出しの細かいところを直しました' },
    { build: 2612294, text: 'おすすめに既に入っているMODが出ないようにし、前提MODの関係で未確認のものが分かるようにしました。比較や一括チェックの細かいところも直しました' },
    { build: 2612293, text: '英語表示で変更履歴やおすすめの説明が混ざった文にならないようにし、新しい画面の英語表示も増やしました' },
    { build: 2612292, text: 'MODパックやサーバーリストの取り込みを安全にし、カスタムテーマで明るい色を選んでも文字が読めるようにしました。軽量モードやランチャー連携の細かいところも直しました' },
    { build: 2612291, text: '開いたときの自動一括チェックが動くようになり、移行アシストで切り替えをやめても結果が消えなくなりました。テーマをデフォルトに戻したときの表示や統計の細かいところも直しました' },
    { build: 26122815, text: 'テーマを選ぶ前に、押さなくてもどんな色か分かる色見本が付きました' },
    { build: 26122814, text: 'テーマの「いつもの」の名前を「デフォルト」に変えました' },
    { build: 26122813, text: 'テーマの背景の市松模様をなくし、色だけが変わるようにしました' },
    { build: 26122812, text: '古い端末でも使いやすいよう軽くしました。表示設定の「軽量モード」で自動・オン・オフを選べます' },
    { build: 26122811, text: 'ドット絵アイコン表示（ベータ）を終了し、アイコンは絵文字表示のみになりました' },
    { build: 26122810, text: '見た目がさらにマイクラらしくなり、バイオーム風テーマや自分の色で変えられるカスタムテーマが付きました' },
    { build: 26122810, text: 'プリセットをModrinthのMODパック形式（.mrpack）で書き出し・取り込みできるようになりました' },
    { build: 26122810, text: 'Prism Launcherなどのインスタンスフォルダを読み込んで、入っているMODとプリセットの違いを確認・同期できるようになりました' },
    { build: 26122810, text: 'サーバーで必要なMODリストを取り込んで、入るのに必要なMODの対応をチェックできるようになりました' },
    { build: 26122810, text: 'チェック履歴から、対応が進んだMODやずっと未対応のMODを見られる統計画面が付きました' },
    { build: 26122810, text: '表示言語を英語に切り替えられるようになりました（表示設定）' },
    { build: 2612286, text: '全プリセットをまとめてチェックできるようになりました。対応が増えたMODや更新されたMODをまとめてお知らせします' },
    { build: 2612286, text: '前提MODの関係を一覧で見られるようになりました。足りない前提もその場で追加できます' },
    { build: 2612286, text: '新しいMinecraftへ移れるかを確認する「バージョン移行アシスト」が付きました' },
    { build: 2612286, text: '2つのプリセットのMODの違いを比べられるようになりました' },
    { build: 2612286, text: 'おすすめが、入っているMODの傾向に寄せて選ばれるようになりました' },
    { build: 2612286, text: 'modsフォルダのjarとプリセットを比べて、足りない・余分・古いMODが分かるようになりました' },
  ] },
  { version: 'v1.3', items: [
    { build: 2612285, text: 'ファイル取り込みの説明文の表記をそろえました' },
    { build: 2612284, text: '通知の表示まわりと、設定スイッチの初期表示の細かいところを整えました' },
    { build: 2612283, text: '透け具合のスイッチが今の状態を正しく表示するようになり、明るい画面でも通知の文字が読みやすくなりました' },
    { build: 2612282, text: 'アップデート内容で新しい変更が先に出るようにし、通知が続いても消えずに順番に表示されるようにしました' },
    { build: 2612281, text: '設定の一覧に戻ったときの位置や、バックアップの案内、プリセット追加途中のJSON取り込みへの移動など、細かい使い勝手を直しました' },
  ] },
  { version: 'v1.2', released: '2026年12月27日', items: [
    { build: 2612277, text: '端末の「動きを減らす」がオンのときは画面の動きを控えめにし、検索候補が出たことを読み上げでも伝えるようにしました' },
    { build: 2612278, text: '設定のプリセット管理で、JSONの書き出し・取り込みをひとつの枠にまとめました' },
    { build: 2612279, text: 'チェック完了などの通知が読みやすくなりました' },
    { build: 26122710, text: 'JSONの書き出し・取り込みは、ボタンを押すまで畳んで隠すようにしました' },
    { build: 26122711, text: 'プリセット追加の画面から、JSONの取り込みへすぐ飛べるようになりました' },
    { build: 26122718, text: 'タブバーやメニューなど、画面に浮いている部分の背景がうっすら透けるようになりました。端末で「視差効果を減らす」や「透明度を減らす」がオンのときは透けません' },
    { build: 26122719, text: '透け具合を端末の設定に合わせるか、自分で決めるかを選べるようになりました' },
    { build: 26122720, text: '透け具合を全体的に控えめにしました' },
    { build: 26122721, text: '紹介画面の「はじめる」ボタンが右に寄ってしまうことがあったのを直しました' },
    { build: 26122722, text: '小さな画面はすべて上揃えで開くようになりました' },
    { build: 26122723, text: '設定の中身をグループに分けて、探しやすくしました' },
    { build: 26122724, text: '設定がスマホの「設定」アプリのような形になりました。一覧から選んで進み、戻るボタンで一覧に戻れます' },
    { build: 2612276, text: 'キーボードで操作したときに、操作位置が先頭に戻ってしまうことがあったのを直しました。混雑時の再試行や、長すぎる名前の取り込みも整えました' },
    { build: 2612275, text: '文字が切れたり、選べない日が見えにくかったりする細かい表示を直しました' },
    { build: 2612274, text: 'アルファ版だけ対応のMODの表示や、ローダーの名前の表記をそろえ、説明も分かりやすくしました' },
    { build: 2612273, text: 'チェック中に使っているプリセットを消せてしまうなど、細かい不具合を直しました' },
    { build: 26122725, text: '変更履歴を、使う人にとって何が変わるかが分かる書き方に直しました' },
    { build: 26122726, text: 'アップデート後の更新内容を「今後は表示しない」で止められるようになりました（表示設定で戻せます）' },
    { build: 26122727, text: 'おすすめの候補が12件増えました' },
  ] },
  { version: 'v1.1', released: '2026年12月27日', items: [
    { build: 26122611, text: '別のプリセットのチェック結果が出ているときは、そのことが分かるようになりました' },
    { build: 26122612, text: '横向きのおすすめ切り替えが、タブバーに重なって見えることがあったのを直しました' },
    { build: 26122613, text: 'おすすめの候補が増えて、同じMODが短い間隔で出にくくなりました。読み込み中のアイコン表示なども整えました' },
    { build: 26122614, text: 'アイコンの見た目を分かりやすくし、JSONは本文を貼り付けて取り込めるようになりました' },
    { build: 26122615, text: 'ホームでも検索候補が出るようになりました。バージョンの選択肢は年代ごとに分かれ、MOD一覧の並び替えも増えました' },
    { build: 26122616, text: '最初の設定では、タブのガラス風演出はオフ、おすすめの切り替えは横向きになりました' },
    { build: 2612271, text: 'タブのガラス風演出は、スマホ・iPadだけで使えるようになりました' },
    { build: 26122615, text: 'バージョンやローダーを変えると、自動でチェックし直すようになりました' },
    { build: 26122615, text: 'おすすめを開いたときに切り替えが勝手に開かなくなり、チェック完了は件数つきでお知らせします' },
    { build: 26122610, text: 'MODではないリンクを入れたときなどに、理由が表示されるようになりました' },
    { build: 26122610, text: 'ローダーの名前などの表記をそろえ、情報の取得元とライセンスも表示するようになりました' },
    { build: 2612268, text: 'アイコンが出なかったり、壊れた画像の印が出たりすることがあったのを直しました' },
    { build: 2612267, text: '長いプリセット名がはみ出したり、古い対象表示が残ったりすることがあったのを直しました' },
    { build: 2612266, text: 'プリセットが無いときの案内を整理し、メモや通知も見やすくしました' },
    { build: 2612265, text: '見出しに文字が重なるなど、見た目と案内の細かいところを直しました' },
    { build: 2612264, text: 'ボタンの見分けやすさなど、見た目と案内の細かいところを直しました。「興味なし」はあとで戻せます' },
    { build: 2612263, text: '暗いテーマで文字やボタンが見えにくかったところを直しました' },
    { build: 2612262, text: 'タブを切り替えたときに見出しが隠れるなど、表示の細かいところを直しました' },
    { build: 2612261, text: '右下ボタンの位置や紹介画面の読みやすさなど、表示の細かいところを直しました' },
    { build: 26122538, text: 'オフラインでチェックしたときは理由を表示し、混雑しているときは自動で再試行します' },
    { build: 26122539, text: '検索欄やボタンなど、画面ごとに少し違っていた見た目をそろえました' },
    { build: 26122540, text: 'タブバーや右下ボタンの位置を、画面の角やノッチに合わせて調整しました' },
    { build: 26122541, text: 'ホーム画面のアイコンを、角が切り取られても欠けないデザインにしました。反映には追加し直しが必要です' },
    { build: 26122542, text: 'タブの名前が切れることがあったのを直しました' },
    { build: 2612272, text: 'おすすめの候補をさらに増やしました' },
  ] },
  { version: 'v1.0', released: '2026年12月25日', items: [
    { build: 26122537, text: 'ホーム画面のアイコンを新しくしました' },
    { build: 26122536, text: '正式版 v1.0 になりました' },
    { build: 26122535, text: '一括ダウンロードを途中で止められるようになりました' },
    { build: 26122534, text: '一括ダウンロードに、前提MODも含められるようになりました' },
    { build: 26122533, text: '「未導入」の印を自分で付け外しできるようになりました' },
    { build: 26122532, text: 'プリセットを切り替えるときに、対応状況のまとめが見えるようになりました' },
    { build: 26122531, text: '「未導入」のMODだけをまとめてダウンロードできるようになりました' },
    { build: 26122530, text: 'しばらく保存していないとき、バックアップのおすすめを表示するようになりました' },
    { build: 26122529, text: '確認できなかったMODだけを、もう一度チェックできるようになりました' },
    { build: 26122528, text: 'MODごとに、最後に更新された時期が表示されるようになりました' },
    { build: 26122527, text: 'ホーム画面のアイコン長押しから、よく使う画面へすぐ開けるようになりました（Android・PC向け）' },
    { build: 26122526, text: 'ファイルから取り込むときに、対象バージョンやローダーを推定するようになりました' },
    { build: 26122525, text: 'MODを追加する前に、そのMODが対象に対応しているか分かるようになりました' },
    { build: 26122524, text: 'おすすめに「興味なし」を付けると、今後出てこなくなります' },
    { build: 26122523, text: 'プリセットの並び順を変えられるようになりました' },
    { build: 26122522, text: 'プリセットにメモを書けるようになりました。共有や書き出しにも含まれます' },
    { build: 26122521, text: '今の設定を変えずに、別のバージョンで対応状況を試せるようになりました' },
    { build: 26122520, text: '過去のお知らせを見返せるようになりました' },
    { build: 26122519, text: '前提MODが足りないとき、その場で追加できるようになりました' },
    { build: 26122518, text: 'チェック結果を文章でコピーして、そのまま貼れるようになりました' },
    { build: 26122517, text: 'MOD一覧の中で検索したり、並び替えたりできるようになりました' },
  ] },
  { version: 'v0.10', released: '2026年12月25日', items: [
    { build: 26122516, text: '一括ダウンロードで入らなかった前提MODがあるとき、名前でお知らせするようになりました' },
    { build: 26122515, text: 'おすすめから前提MODも一緒に追加したとき、その前提MODにも「未導入」が付くようになりました' },
    { build: 26122514, text: 'MODが空のプリセットでチェックしても、前回の結果が消えなくなりました' },
    { build: 26122513, text: '派生先だけに入っているMODの通知も、設定で止められるようになりました' },
    { build: 26122512, text: '別のタブで変更しても、古い画面の操作で消えてしまうことがなくなりました' },
    { build: 26122511, text: '通信できなかったときは、前回のチェック結果を残すようになりました' },
    { build: 26122510, text: 'おすすめの切り替えが、タップやキー操作で使いやすくなりました' },
    { build: 2612259, text: 'オンラインに戻ったときに、バージョン一覧を自動で取り直すようになりました' },
    { build: 2612258, text: 'ファイルからの取り込みで、失敗した理由が分かるようになりました' },
    { build: 2612257, text: 'MODの検索と追加で、追加済みかどうかや失敗した理由が分かるようになりました' },
    { build: 2612256, text: 'おすすめから追加した直後も、表示がその場で新しくなるようになりました' },
    { build: 2612255, text: '派生プリセットの付け替えや削除で、影響が分かるようになりました' },
    { build: 2612254, text: 'メニューをキーボードでも操作しやすくなりました' },
    { build: 2612253, text: '取り込めないプリセットは、理由を表示するようになりました' },
    { build: 2612252, text: '「備考あり」から「対応済み」になったときも、お知らせするようになりました' },
    { build: 2612251, text: '途中で切れた共有リンクは、欠けたまま取り込まないようになりました' },
    { build: 26122412, text: '説明を今の使い方に合わせ、一括ダウンロードが二重に始まらないようにしました' },
    { build: 26122411, text: 'MODの一括ダウンロードが、スマホ・iPadでもできるようになりました' },
    { build: 26122410, text: '変更履歴に、公開された日付が表示されるようになりました' },
  ] },
  { version: 'v0.9', released: '2026年12月24日', items: [
    { build: 2612249, text: '横向きのおすすめ切り替えが、ボタンの真上に出るようになりました' },
    { build: 2612248, text: '横向きのおすすめ切り替えの位置と選択表示を直しました' },
    { build: 2612247, text: '横向きのおすすめ切り替えの幅を、タブと同じにしました' },
    { build: 2612246, text: 'おすすめの切り替えを横向きにする設定が効かないことがあったのを直しました' },
    { build: 2612245, text: 'おすすめの切り替えを横向きにする設定が効かないことがあったのを直しました' },
    { build: 2612244, text: 'おすすめの切り替えを、スマホ・iPadで横一列にできるようになりました' },
    { build: 2612243, text: 'プリセットの共有で、端末の共有メニューが開くようになりました' },
    { build: 2612242, text: 'プリセットの共有リンクが短くなり、SNSに貼りやすくなりました' },
    { build: 2612241, text: 'プリセットの共有リンクが大幅に短くなりました。古いリンクもそのまま開けます' },
    { build: 2612233, text: '変更履歴をバージョンごとに折りたためるようになりました' },
  ] },
  { version: 'v0.8', released: '2026年12月23日', items: [
    { build: 2612221, text: '全体の見た目を、Minecraft Bedrock Edition風にしました' },
    { build: 2612222, text: '初めての人でも迷わないよう、説明や入力例を増やし、失敗したときは理由を表示するようになりました。細かい不具合もまとめて直しました' },
    { build: 2612223, text: '説明の最初で「プリセット（起動構成）」と書くようになりました' },
    { build: 2612224, text: '選択中タブの下の線の色を変えました。緑の線にする設定も選べます' },
    { build: 2612225, text: 'プリセット追加が、名前→対象→MODの順に進む形になりました' },
    { build: 2612231, text: 'タブを横に滑らせるとき、少し上へずれても誤って切り替わらなくなりました' },
  ] },
  { version: 'v0.7', items: [
    { build: 2612201, text: 'タブのガラス風演出に説明を付けました' },
    { build: 2612202, text: 'ガラス風演出がオフのときは、タブの滑らせ切り替えも止まるようになりました' },
    { build: 2612203, text: 'ガラス風演出がオンのときは、タップでも一瞬浮き上がるようになりました' },
    { build: 2612204, text: 'タップしたときの浮き上がり方を調整しました' },
    { build: 2612205, text: 'ガラス風演出の見た目を整えました' },
    { build: 2612206, text: 'ガラス風演出を、マイクラの板ガラスに近づけました' },
    { build: 2612207, text: '板ガラス風の見た目をドット絵にしました' },
    { build: 2612208, text: 'アイコンは絵文字が標準になり、設定でドット絵にもできます' },
    { build: 2612209, text: 'ガラス風演出の切り替えがスイッチになりました' },
    { build: 26122010, text: 'ガラス風演出の説明を分かりやすくしました' },
  ] },
  { version: 'v0.6', released: '2026年12月19日', items: [
    { build: 2612181, text: '前提MODもチェックし、対応や更新をお知らせするようになりました' },
    { build: 2612182, text: '派生プリセットのバージョンとローダーが、派生元と連動するようになりました' },
    { build: 2612191, text: 'スマホ・iPadのタブバーを少し下に寄せました' },
    { build: 2612192, text: 'パッチバージョンで、親バージョンだけ対応しているMODは「備考あり」に入るようになりました' },
    { build: 2612193, text: 'アイコンをマイクラ風のドット絵にしました。設定で絵文字に戻せます' },
    { build: 2612194, text: '「通知設定」の名前を「アプリ内通知」に変えました' },
    { build: 2612195, text: 'タブバーを左寄せにし、右下に画面ごとの主なボタンを付けました' },
    { build: 2612196, text: '右下ボタンを正方形にし、タブバーを広げました' },
    { build: 2612197, text: 'タブを動かしている間、ガラス風に浮き上がる演出を戻しました' },
    { build: 2612198, text: 'ガラス風演出を、設定でオン・オフできるようになりました' },
    { build: 2612199, text: '設定の名前を「タブ切り替えのガラス風エフェクト」に変えました' },
    { build: 26121910, text: 'プリセットを選んでいないときは、案内だけを表示するようになりました' },
    { build: 26121911, text: '新しいMinecraftが出たとき、バージョンを上げるか聞くようになりました' },
    { build: 26121912, text: 'すでに最新版なのに、更新のお知らせが出ることがあったのを直しました' },
  ] },
  { version: 'v0.5', released: '2026年12月17日', items: [
    { build: 2612171, text: '前回チェックした時期が分かりやすく表示されるようになりました' },
    { build: 2612171, text: 'MODの名前を入力するだけで候補が出て、押すだけで追加できるようになりました' },
    { build: 2612171, text: 'プリセットを共有リンクで渡せるようになりました' },
    { build: 2612171, text: '前回未対応だったMODが対応したら、お知らせするようになりました' },
    { build: 2612171, text: 'キーボードの近道操作を追加しました' },
    { build: 2612172, text: '通知を全体・種類・MODごとに選べるようになりました' },
    { build: 2612173, text: 'スマホ・iPadのタブバーを浮かせた表示にしました' },
    { build: 2612174, text: '明るさの初期設定が、端末に合わせる形になりました' },
    { build: 2612175, text: 'スマホ・iPadのタブバーの幅と位置を調整しました' },
    { build: 2612176, text: 'スクロールしたときに、背景が単色にならなくなりました' },
    { build: 2612177, text: 'iPhone Duoを開いた状態では、iPadと同じ表示になるようになりました' },
  ] },
  { version: 'v0.4', released: '2026年12月15日', items: [
    { build: 2612151, text: 'ベータ版だけ対応しているMODを、分けて表示するようになりました' },
  ] },
  { version: 'v0.3', released: '2026年12月13日', items: [
    { build: 26121342, text: 'オフラインのとき、そのことが表示されるようになりました' },
    { build: 26121340, text: 'オフラインでも見出しの文字が変わらなくなりました' },
    { build: 26121341, text: 'おすすめに、どのプリセットにも対応していないMODが出なくなりました' },
    { build: 26121345, text: '変更履歴と更新内容を、バージョンごとにまとめて表示するようになりました' },
    { build: 26121343, text: '利用条件（MITライセンス）を明記しました' },
  ] },
  { version: 'v0.2', released: '2026年12月13日', items: [
    { build: 26121334, text: '初めて開いたときに、アプリの紹介を表示するようになりました' },
    { build: 26121335, text: '更新したとき、最初に更新内容を表示するようになりました' },
    { build: 26121337, text: 'ホーム画面に追加し直さなくても、アプリを更新できるようになりました' },
    { build: 26121332, text: 'iPhone・iPadで、画面上部がぼやけなくなりました' },
    { build: 26121327, text: 'iPhone・iPadで、タブバーが画面下の操作にかぶらなくなりました' },
    { build: 26121333, text: 'アイコンをつるはし風のデザインにしました' },
    { build: 26121333, text: 'メニューはスクロールすると閉じ、また開き直せるようになりました' },
    { build: 26121329, text: 'おすすめの切り替えが、チェックボタンの後ろに隠れなくなりました' },
    { build: 26121329, text: '削除ボタンを見やすくしました' },
    { build: 26121328, text: 'スマホ・iPadでは、一括ダウンロードがパソコン向けであることを案内するようになりました' },
    { build: 26121327, text: '背景の模様をやめて、見やすくしました' },
    { build: 26121327, text: '派生プリセットのアイコンを分かりやすくしました' },
  ] },
  { version: 'v0.1', released: '2026年12月13日', items: [
    { build: 26121324, text: 'バージョンとローダーを、プリセットごとに選べるようになりました' },
    { build: 26121324, text: 'プリセットをファイルで書き出し・取り込みできるようになりました' },
    { build: 26121324, text: 'MOD一覧から、配布ページを開けるようになりました' },
    { build: 26121324, text: 'チェックボタンがいつでも押せる位置に出るようになりました' },
    { build: 26121324, text: 'スマホ・iPadのタブバーを広く使いやすくしました' },
    { build: 26121324, text: 'おすすめの表示が、選んだ切り替えに合わせて変わるようになりました' },
    { build: 26121324, text: 'アイコンを絵文字にそろえました' },
    { build: 26121324, text: 'フォルダの読み込みはパソコン向けにし、スマホ・iPadではファイル選択を使えるようにしました' },
    { build: 26121324, text: '設定に開発者情報と変更履歴を追加しました' },
    { build: 26121324, text: '見た目をMinecraft風に整え、全MOD対応のとき紙吹雪が出るようになりました' },
    { build: 26121324, text: '小さな画面は中央に開き、背景を押したりEscキーでも閉じられるようになりました' },
  ] },
];
function changelogEntriesHtml(entries, concise) {
  // concise (更新直後の表示) では各項目の最初の文だけを出し、件数も絞る
  let rest = concise ? 6 : Infinity;
  return entries.map((entry, i) => {
    // 項目の並びが版ごとにばらついていても、新しいbuildから順に出す
    // (同じbuild同士は元の相対順を保つ安定ソート)
    const sorted = entry.items.slice().sort((a, b) => compareBuilds(b.build, a.build));
    const items = sorted.slice(0, Math.max(rest, 0));
    rest -= items.length;
    if (!items.length) return '';
    const textOf = (item) => concise ? item.text.split('。')[0] + '。' : item.text;
    return `
      <details class="changelog-entry"${(concise || i === 0) ? ' open' : ''}>
        <summary><h4>${esc(entry.version)}${entry.released ? ` <span class="changelog-date">${esc(entry.released)}</span>` : ''}</h4></summary>
        <ul>${items.map((item) => `<li>${esc(textOf(item))}</li>`).join('')}</ul>
      </details>`;
  }).join('');
}
function openChangelog() {
  const ov = openOverlay(`
    <h3>${icon('book')}変更履歴</h3>
    <div class="changelog-list" data-i18n-skip lang="ja">${changelogEntriesHtml(CHANGELOG)}
    </div>
    <div class="overlay-btns"><button type="button" class="btn" id="ovCancel">${icon('check')}閉じる</button></div>`);
  ov.querySelector('.overlay-panel').classList.add('changelog-panel');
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
      <div class="intro-icon" aria-hidden="true">${iconGlyph('pickaxe')}</div>
      <h3 class="intro-title">MineModWatch</h3>
      <p class="intro-lead">Minecraft MODの対応状況を、Modrinthでチェック</p>
      <p class="intro-desc">使いたいMODが、選んだMinecraftバージョン＋ローダー（Fabricなど、MODを動かす土台の種類）に対応しているかをまとめて確認できるツールです。アップデートのたびにMODが揃ったか、ひと目で分かります。</p>
    </div>
    <ul class="intro-features">
      <li>${icon('chest')}<span><strong>プリセット管理・派生</strong> — MODの組み合わせをプリセット（起動構成）として保存。派生プリセット（元の組み合わせを引き継いで追加分だけ管理するもの）で構成違いも管理できます</span></li>
      <li>${icon('check')}<span><strong>対応チェック</strong> — プリセットごとにバージョンとローダーを指定して、対応済み／備考あり／未対応を一括確認</span></li>
      <li>${icon('search')}<span><strong>個別検索</strong> — プリセットが無くても、MOD名やModrinth URLから対応状況をその場で調べられます</span></li>
      <li>${icon('star')}<span><strong>おすすめ</strong> — 通常のマイクラ（バニラ）の遊び方を大きく変えないツール系MODのうち、どれかのプリセットに対応しているものを毎日最大3件紹介。あとで見る・過去のおすすめも見られます</span></li>
      <li>${icon('download')}<span><strong>一括ダウンロード</strong> — 対応済み・備考ありMODを1つのZIPファイルにまとめてダウンロード（スマホ・iPadでも使えます）</span></li>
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
   違えば、その間に追加された変更履歴の項目を起動直後に表示する。
   CHANGELOGはバージョンごとにまとまっているので、そのまま新しい順に出せる。 */
const LAST_SEEN_BUILD_KEY = 'minemodwatch.v1.lastSeenBuild';
function buildOfVersionLabel(label) {
  const m = /build:(\d+)/.exec(label || '');
  return m ? Number(m[1]) : null;
}
const CURRENT_BUILD = buildOfVersionLabel(VERSION_LABEL);
/* ビルド番号は YYMMDD＋その日の回数で、回数が2桁になると桁数が増える
   (例: 26121912 の翌日は 2612201)。数値の大小では日付をまたぐと逆転するため、
   日付部分と回数部分を分けて比べる */
function compareBuilds(a, b) {
  const parse = (v) => {
    const s = String(v ?? '');
    return /^\d{7,}$/.test(s)
      ? [Number(s.slice(0, 6)), Number(s.slice(6))]
      : [Number(v) || 0, 0];
  };
  const [ad, ac] = parse(a);
  const [bd, bc] = parse(b);
  return ad !== bd ? ad - bd : ac - bc;
}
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
  return CHANGELOG
    .map((entry) => ({ version: entry.version, released: entry.released, items: entry.items.filter((item) => compareBuilds(item.build, lastBuild) > 0) }))
    .filter((entry) => entry.items.length);
}
function openIconUpdateInfo(backEntries) {
  const ov = openOverlay(`
    <h3>${icon('sparkles')}アイコンの更新について</h3>
    <p class="note">アプリアイコンの色ムラをなくして、くっきりしたピクセルアートに描き直しました。デザインはダイヤのツルハシのままです。</p>
    <p class="note">新しいアイコンは、ホーム画面に追加し直すと適用されます。いまのアイコンを長押しして削除し、ブラウザでこのページを開いて「ホーム画面に追加」をもう一度行ってください。プリセットなどのデータは消えません。</p>
    <div class="overlay-btns">${backEntries ? '<button type="button" class="btn" id="ovBack">アップデート内容に戻る</button>' : ''}<button type="button" class="btn btn-green" id="ovOk">${icon('check')}OK</button></div>`,
    markBuildSeen);
  ov.querySelector('.overlay-panel').classList.add('changelog-panel');
  const backBtn = ov.querySelector('#ovBack');
  if (backBtn) backBtn.addEventListener('click', () => openUpdateNotes(backEntries));
  const okBtn = ov.querySelector('#ovOk');
  okBtn.addEventListener('click', () => { markBuildSeen(); closeOverlay(); });
  okBtn.focus({ preventScroll: true });
}
function openUpdateNotes(entries) {
  const hasIconUpdate = entries.some((entry) => entry.items.some((item) => item.build === 26123017));
  const ov = openOverlay(`
    <h3>${icon('sparkles')}アップデート内容</h3>
    <div class="changelog-list" data-i18n-skip lang="ja">${changelogEntriesHtml(entries, true)}
    </div>
    <p class="note">詳しくは設定の「変更履歴」で見られます。</p>
    ${hasIconUpdate ? '<p class="note"><a href="#" id="ovIconUpdate">アイコンの更新について</a></p>' : ''}
    <div class="overlay-btns"><button type="button" class="btn" id="ovNeverShow">今後は表示しない</button><button type="button" class="btn btn-green" id="ovOk">${icon('check')}OK</button></div>`,
    markBuildSeen);
  const okBtn = ov.querySelector('#ovOk');
  okBtn.addEventListener('click', () => { markBuildSeen(); closeOverlay(); });
  const neverBtn = ov.querySelector('#ovNeverShow');
  if (neverBtn) neverBtn.addEventListener('click', () => {
    state.showUpdateNotes = false;
    save();
    applyShowUpdateNotesSwitch();
    markBuildSeen();
    closeOverlay();
  });
  const iconLink = ov.querySelector('#ovIconUpdate');
  if (iconLink) iconLink.addEventListener('click', (e) => { e.preventDefault(); openIconUpdateInfo(entries); });
  okBtn.focus({ preventScroll: true });
}
function maybeShowUpdateNotes() {
  if (state.showUpdateNotes === false) { markBuildSeen(); return; }
  const last = lastSeenBuild();
  if (last === CURRENT_BUILD) return;
  if (last === null) {
    // この機能より前からのユーザー (紹介は見済み)。全履歴は出さず最新build分だけ表示
    const entries = updateEntriesSince(CURRENT_BUILD - 1);
    if (entries.length) openUpdateNotes(entries);
    else markBuildSeen();
    return;
  }
  if (compareBuilds(last, CURRENT_BUILD) > 0) { markBuildSeen(); return; } // ダウングレード時は表示せず現在に合わせる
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
const SUB_STEP = 56; // 縦サブタブ1段の高さ (52 + gap 4)
const SUB_ROW_STEP = 65; // 横向きサブタブ列の中心までの距離 (列bottom66・高さ56・ボタン48とピル中心の差)
const pcQuery = window.matchMedia('(min-width: 820px)');
/* ヘッダー配置 (タブバーをヘッダー内に置く) になる条件:
   PCは幅820px以上で常にヘッダー配置。タブレット (iPad等) は表示設定で
   「ヘッダー」を選んだときだけ、幅700px以上でヘッダー配置になる
   (それ以外はスマホと同じ下タブバー)。CSS側は html.header-tabs で切り替える */
const isPcLayout = () => (!IS_IPAD && pcQuery.matches)
  || (IS_IPAD && state.tabletTabLayout === 'header' && window.innerWidth >= 700);
function updateHeaderTabs() {
  document.documentElement.classList.toggle('header-tabs', isPcLayout());
  // ヘッダー検索がタブバーと重ならないよう、タブバーの実幅をCSSへ渡す
  if (isPcLayout() && els.tabbarShell) {
    document.documentElement.style.setProperty('--pc-tabs-w', els.tabbarShell.offsetWidth + 'px');
  }
}
updateHeaderTabs();
/* おすすめの表示名や言語でタブバーの幅が変わったら、ヘッダー検索の
   余白とピル位置を実幅に合わせ直す (古い幅のままだと検索欄に重なる) */
if (window.ResizeObserver && els.tabbarShell) {
  let lastTabsW = 0;
  new ResizeObserver(() => {
    const w = els.tabbarShell.offsetWidth;
    if (!w || w === lastTabsW) return;
    lastTabsW = w;
    updateHeaderTabs();
    if (isPcLayout() && typeof movePill === 'function') movePill({ snap: true });
  }).observe(els.tabbarShell);
}
/* PC幅をまたいだら、PC専用の見せ方 (MOD一覧の行リスト・設定2ペイン) を合わせ直す */
let wasPcWidth = !IS_IPAD && pcQuery.matches;
function syncPcWidth() {
  const nowPc = !IS_IPAD && pcQuery.matches;
  const hs = $('headerSearchInput');
  if (hs && hs.offsetParent === null) { const b = $('headerSearchSuggest'); if (b) b.innerHTML = ''; }
  if (nowPc === wasPcWidth) return;
  wasPcWidth = nowPc;
  if (typeof applySettingsPage === 'function') applySettingsPage();
  if (state.tab === 'list') renderList();
}
const tabBtns = [...document.querySelectorAll('.tab-btn')];
const recTabBtn = tabBtns.find((b) => b.dataset.tab === 'rec');
/* メインタブのおすすめ表示は選択中のサブタブに合わせる (アイコンもサブタブと同じもの) */
const REC_TAB_LABELS = {
  today: { icon: 'star', label: '今日のおすすめ' },
  later: { icon: 'eyes', label: 'あとで見る' },
  past: { icon: 'calendar', label: '過去のおすすめ' },
};
const subBtns = [...document.querySelectorAll('.sub-btn')];
function syncRecTabLabel() {
  const cur = REC_TAB_LABELS[state.recView] || REC_TAB_LABELS.today;
  $('recTabIcon').innerHTML = iconGlyph(cur.icon);
  $('recTabLabel').textContent = cur.label;
  recTabBtn.title = `${cur.label}（再クリックでサブタブ開閉）`;
  recTabBtn.setAttribute('aria-label', cur.label);
  /* サブタブ側の選択表示もここで合わせる (おすすめを開く前に
     ホバー等でサブタブを出しても、選択中が分かるように) */
  subBtns.forEach((b) => {
    const on = b.dataset.recview === state.recView;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('[data-rec-switch]').forEach((b) => {
    const on = b.dataset.recSwitch === state.recView;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
  });
}
syncRecTabLabel();
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function setTab(tab) {
  const prevTab = state.tab;
  state.tab = tab;
  save();
  els.tabbarShell.dataset.tab = tab;
  tabBtns.forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  for (const t of TABS) $('view-' + t).hidden = t !== tab;
  /* タブを切り替えたら新しい画面の先頭から表示する (前の画面の
     スクロール位置が残ると見出しが上部バーに隠れて見える) */
  if (prevTab !== tab) {
    const mainEl = $('mainContent');
    if (mainEl) mainEl.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  const view = $('view-' + tab);
  view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
  movePill();
  closePresetMenu();
  if (tab !== 'rec') hideSubColumn(true);
  if (tab === 'home') renderHome();
  if (tab === 'rec') renderRec();
  if (tab === 'list') renderList();
  if (tab === 'settings') { if (prevTab !== tab) resetSettingsPage(); else if (settingsPage) closeSettingsPage(); applySettingsPage(); renderSettings(); }
}
/* PCはヘッダー内の横並びタブバー。ピルは各タブの実位置 (offsetLeft) へ
   横に滑り、幅もタブごとに合わせる (設定も同じ列に並ぶ)。
   位置と幅はどちらも小数タブ位置で連続補間し、JSのバネで追従させる。
   以前はドラッグ中に幅だけ最寄りタブの実幅へ段々に切り替わっていたため、
   幅の違うタブ (おすすめ等) をまたぐと伸び縮みがぎこちなかった */
function pcGeometry() {
  /* ピル自体の left (ヘッダー配置では3〜4px) の分を引いて、
     transformで各タブの左端ぴったりに重なるようにする。
     offsetLeft/offsetWidth の読み取りはレイアウトを確定させるので、
     ドラッグ中は開始時に取ったものを再利用する */
  const base = els.tabPill.offsetLeft || 0;
  return {
    pos: tabBtns.map((b) => (b.offsetLeft || 0) - base),
    widths: tabBtns.map((b) => b.offsetWidth || 80),
  };
}
function pcPillGeometryAt(idxFloat, geom) {
  const g = geom || pcGeometry();
  const f = clamp(idxFloat, 0, g.pos.length - 1);
  const lo = Math.floor(f);
  const hi = Math.min(lo + 1, g.pos.length - 1);
  const t = f - lo;
  return {
    x: g.pos[lo] + (g.pos[hi] - g.pos[lo]) * t,
    w: g.widths[lo] + (g.widths[hi] - g.widths[lo]) * t,
  };
}
function pcPillX(idxFloat, geom) {
  return pcPillGeometryAt(idxFloat, geom).x;
}
function pcIdxFromX(x, geom) {
  const pos = (geom || pcGeometry()).pos;
  if (x <= pos[0]) return 0;
  for (let i = 1; i < pos.length; i++) {
    if (x <= pos[i]) return (i - 1) + (x - pos[i - 1]) / Math.max(1, pos[i] - pos[i - 1]);
  }
  return pos.length - 1;
}
/* ヘッダーピルのバネ。ドラッグ中は臨界減衰に近い硬いバネで指・マウスへ
   遅れず付いていき、離したあとは少しだけ行き過ぎて収まる柔らかいバネに
   切り替える。速度を引き継ぐので、ドラッグ→確定の境目で止まって見えない。
   CSS transition と二重に掛けると追従が鈍るため、ヘッダー配置では
   CSS側の transform/width 遷移を切ってある (style.css) */
const headerReducedMotionQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
const headerPill = {
  x: null, w: null, vx: 0, vw: 0, tx: 0, tw: 0,
  tvx: 0, tvw: 0, lastTarget: 0, raf: 0, last: 0, mode: 'settle',
};
let headerPillReleaseVelocity = null; // ドラッグを離した瞬間の勢い (movePillが消費する)
function headerPillMotionOff() {
  return document.documentElement.classList.contains('low-power')
    || !!(headerReducedMotionQuery && headerReducedMotionQuery.matches);
}
function applyHeaderPill() {
  els.tabPill.style.width = `${headerPill.w.toFixed(2)}px`;
  els.tabPill.style.transform = `translate3d(${headerPill.x.toFixed(2)}px, 0, 0)`;
}
function snapHeaderPill(x, w) {
  if (headerPill.raf) cancelAnimationFrame(headerPill.raf);
  headerPill.raf = 0;
  headerPill.x = headerPill.tx = x;
  headerPill.w = headerPill.tw = w;
  headerPill.vx = 0;
  headerPill.vw = 0;
  headerPill.tvx = 0;
  headerPill.tvw = 0;
  applyHeaderPill();
}
function headerPillFrame(now) {
  headerPill.raf = 0;
  if (headerPill.x === null || !isPcLayout()) return;
  if (headerPillMotionOff()) { snapHeaderPill(headerPill.tx, headerPill.tw); return; }
  const dt = clamp((now - headerPill.last) / 1000, 0.001, 0.05);
  headerPill.last = now;
  /* ドラッグ中: 硬く臨界減衰。ただし目標自体が動いている分は
     目標速度を先読みして減衰項から差し引く (でないと一定速度で
     滑らせたときに数十px遅れて付いてくるゴムっぽさが出る)。
     確定後: 少し柔らかく減衰比0.8で、わずかに行き過ぎて収まる */
  const dragging = headerPill.mode === 'drag';
  const stiffness = dragging ? 1800 : 280;
  const damping = dragging ? 85 : 27;
  if (dragging && now - headerPill.lastTarget > 40) {
    const decay = Math.exp(-dt / 0.03); // 指が止まったら先読みも止める
    headerPill.tvx *= decay;
    headerPill.tvw *= decay;
  }
  const tvx = dragging ? headerPill.tvx : 0;
  const tvw = dragging ? headerPill.tvw : 0;
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    headerPill.vx += (stiffness * (headerPill.tx - headerPill.x) - damping * (headerPill.vx - tvx)) * h;
    headerPill.vw += (stiffness * (headerPill.tw - headerPill.w) - damping * (headerPill.vw - tvw)) * h;
    headerPill.x += headerPill.vx * h;
    headerPill.w += headerPill.vw * h;
  }
  const settled = Math.abs(headerPill.tx - headerPill.x) < 0.08
    && Math.abs(headerPill.tw - headerPill.w) < 0.08
    && Math.abs(headerPill.vx) < 8 && Math.abs(headerPill.vw) < 8;
  if (settled) { snapHeaderPill(headerPill.tx, headerPill.tw); return; }
  applyHeaderPill();
  headerPill.raf = requestAnimationFrame(headerPillFrame);
}
function springHeaderPill(x, w, mode, velocityX) {
  if (headerPill.x === null || headerPillMotionOff()) { snapHeaderPill(x, w); return; }
  const now = performance.now();
  if (mode === 'drag' && headerPill.mode === 'drag') {
    /* 目標の移動速度をなめらかに推定して先読みに使う */
    const dt = (now - headerPill.lastTarget) / 1000;
    if (dt > 0.004) {
      const blend = 1 - Math.exp(-dt / 0.025);
      headerPill.tvx += (clamp((x - headerPill.tx) / dt, -3000, 3000) - headerPill.tvx) * blend;
      headerPill.tvw += (clamp((w - headerPill.tw) / dt, -3000, 3000) - headerPill.tvw) * blend;
    }
  } else {
    headerPill.tvx = 0;
    headerPill.tvw = 0;
  }
  headerPill.lastTarget = now;
  headerPill.tx = x;
  headerPill.tw = w;
  headerPill.mode = mode;
  if (typeof velocityX === 'number' && Number.isFinite(velocityX)) {
    headerPill.vx = clamp(velocityX, -2400, 2400);
  }
  if (!headerPill.raf) {
    headerPill.last = performance.now();
    headerPill.raf = requestAnimationFrame(headerPillFrame);
  }
}
function stopHeaderPill() {
  if (headerPill.raf) cancelAnimationFrame(headerPill.raf);
  headerPill.raf = 0;
  headerPill.x = null;
  headerPill.w = null;
  headerPill.vx = 0;
  headerPill.vw = 0;
  headerPill.tvx = 0;
  headerPill.tvw = 0;
}
/* PCのサブタブ列は、おすすめタブの真下にドロップダウンとして出す */
function positionSubColumnPc() {
  if (!isPcLayout()) return;
  const left = `${recTabBtn.offsetLeft || 0}px`;
  els.subPanel.style.left = left;
  els.subColumn.style.left = left;
}
function movePill(opts) {
  const idx = TABS.indexOf(state.tab);
  if (isPcLayout()) {
    els.tabPill.classList.remove('pill-faded');
    const target = pcPillGeometryAt(idx);
    const velocity = opts && typeof opts.velocity === 'number'
      ? opts.velocity
      : headerPillReleaseVelocity;
    headerPillReleaseVelocity = null;
    if (opts && opts.snap) snapHeaderPill(target.x, target.w);
    else springHeaderPill(target.x, target.w, 'settle', velocity);
    positionSubColumnPc();
  } else {
    stopHeaderPill(); // 下配置へ戻ったらヘッダー用の位置・速度は捨てる
    els.subPanel.style.left = ''; // ヘッダー配置で付けた実位置を下配置のCSSに戻す
    els.subColumn.style.left = '';
    els.tabPill.classList.remove('pill-faded');
    els.tabPill.style.width = ''; // ヘッダー配置で付けた実幅を下配置のCSS幅に戻す
    const w = tabBtns[0].offsetWidth || 80;
    els.tabPill.style.transform = `translate3d(${idx * w}px, 0, 0)`;
  }
}
/* リサイズ・配置切り替えではタブの実位置自体が変わるので、滑らせず即合わせる */
window.addEventListener('resize', () => { updateHeaderTabs(); syncPcWidth(); movePill({ snap: true }); });
if (pcQuery.addEventListener) pcQuery.addEventListener('change', () => { updateHeaderTabs(); hideSubColumn(false); movePill({ snap: true }); });

/* --- サブタブカラムの表示 / 退出アニメーション --- */
let subHideTimer = 0;
let subCloseTimer = 0; // PCホバー: 斜め移動で閉じないよう閉じるまで少し待つ
let subMode = null; // 'hover' | 'pinned' | 'drag'
let subHoverSuppressed = false;
let subClosing = false; // 閉じアニメーション中にフォーカス移動で開き直さない
const subShown = () => els.subColumn.classList.contains('show')
  && !els.subColumn.classList.contains('leaving');
function syncSubUi() {
  const open = subShown();
  if (!open && els.subColumn.contains(document.activeElement)) recTabBtn.focus({ preventScroll: true });
  recTabBtn.classList.toggle('sub-open', open);
  document.body.classList.toggle('sub-open', open); // 開いている間はチェックボタンを隠す (CSS側)
  recTabBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  els.subColumn.setAttribute('aria-hidden', open ? 'false' : 'true');
  subBtns.forEach((b) => { b.tabIndex = open ? 0 : -1; });
}
function showSubColumn(mode) {
  subClosing = false;
  positionSubColumnPc();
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
    subClosing = false;
    els.subPanel.classList.remove('show', 'leaving');
    els.subColumn.classList.remove('show', 'leaving');
    syncSubUi();
    return;
  }
  subClosing = true;
  els.subPanel.classList.add('leaving');
  els.subColumn.classList.add('leaving');
  syncSubUi();
  clearTimeout(subHideTimer);
  subHideTimer = setTimeout(() => {
    subClosing = false;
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
  if (tab !== state.tab) {
    setTab(tab);
    if (state.glassPill !== false) {
      // タップ切り替えでも一瞬浮き上がる (本物のLiquid Glass風。ヘッダー配置でも同じ)
      els.tabPill.classList.remove('pill-pop');
      void els.tabPill.offsetWidth;
      els.tabPill.classList.add('pill-pop');
      setTimeout(() => els.tabPill.classList.remove('pill-pop'), 520);
    }
    return;
  }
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
  // 他タブからおすすめへ移る初回は自動展開しない (おすすめ表示中のホバー/再クリックで開く)
  if (!isPcLayout() || subHoverSuppressed || subClosing || state.tab !== 'rec') return;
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
recTabBtn.addEventListener('keydown', (e) => {
  if (!isPcLayout() || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
  e.preventDefault();
  subHoverSuppressed = false;
  subClosing = false;
  moveSubPill(Math.max(0, REC_VIEWS.indexOf(state.recView)));
  showSubColumn('pinned');
  const cur = subBtns[Math.max(0, REC_VIEWS.indexOf(state.recView))];
  if (cur) cur.focus({ preventScroll: true });
});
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
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      /* 横向き表示では左右キーでも移動できるようにする */
      e.preventDefault();
      const fwd = e.key === 'ArrowDown' || e.key === 'ArrowRight';
      const next = (i + (fwd ? 1 : subBtns.length - 1)) % subBtns.length;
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
/* 固定表示 (pinned) は外側タップ／クリックでも閉じられるようにする
   (スマホ・iPadでも同様。タブバーは開閉トグル側で処理するので除く) */
document.addEventListener('pointerdown', (e) => {
  if (subMode !== 'pinned') return;
  if (els.tabNav.contains(e.target)) return;
  hideSubColumn(true);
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
    // PC: ヘッダーの横並びタブに沿ってピルがマウスに追従する。
    // 位置も幅も小数タブ位置で連続補間し、硬いバネで目標へ付いていく
    // (幅だけ最寄りタブへ段々に切り替えると伸び縮みがぎこちない)。
    // ジオメトリはドラッグ開始時のものを使い、毎フレーム測り直さない
    const geom = drag.geom || (drag.geom = pcGeometry());
    const x = clamp(pcPillX(drag.baseIdx, geom) + dx, geom.pos[0], geom.pos[geom.pos.length - 1]);
    const mainX = pcIdxFromX(x, geom);
    drag.mainX = mainX;
    const key = 'pc,' + x.toFixed(2);
    if (key === lastDragKey) return;
    lastDragKey = key;
    springHeaderPill(x, pcPillGeometryAt(mainX, geom).w, 'drag');
    const hotIdx = clamp(Math.round(mainX), 0, tabBtns.length - 1);
    if (drag.hotIdx !== hotIdx) {
      drag.hotIdx = hotIdx;
      tabBtns.forEach((b, i) => b.classList.toggle('active', i === hotIdx));
    }
    return;
  }
  const xFloat = clamp(drag.baseIdx + dx / drag.itemW, 0, TABS.length - 1);
  const yFloat = clamp(-dy / SUB_STEP, 0, 3);
  // モード遷移 (ヒステリシス付き): おすすめ付近でしっかり上へ入るとサブ。
  // 横スライド中に指が少し上へずれただけでは入らないよう、入口は深めにする。
  // サブからは、下へ戻るか横へ抜けるかどちらかでメインに戻れる
  const nearRec = Math.abs(xFloat - REC_IDX) < 0.45;
  const horizontal = state.subHorizontal === true;
  if (drag.mode === 'main' && nearRec && yFloat > 0.8) {
    drag.mode = 'sub';
    showSubColumn('drag');
  } else if (drag.mode === 'sub' && (yFloat < 0.35 || (!horizontal && Math.abs(xFloat - REC_IDX) > 0.55))) {
    // 横向きでは横移動がサブタブ選択そのものなので、下へ戻したときだけメインに戻る
    drag.mode = 'main';
    hideSubColumn(true);
  }
  // 横向き: 各サブタブはタブ1つ分と同じ幅で左から3つ並ぶ。
  // 指の横位置で選び、ピルは1段上を横に滑る (中心はタブ単位で0/1/2)
  const px = drag.mode === 'sub' ? (horizontal ? clamp(xFloat, 0, 2) : REC_IDX) : xFloat;
  const py = drag.mode === 'sub' ? (horizontal ? Math.min(yFloat, 1) : yFloat) : 0;
  drag.px = px; drag.py = py;
  drag.hotSub = drag.mode === 'sub'
    ? (horizontal ? clamp(Math.round(px), 0, 2) : clamp(Math.round(py), 1, 3) - 1)
    : -1;
  const key = px.toFixed(3) + ',' + py.toFixed(3);
  if (key === lastDragKey) return; // 値が変わらないフレームは再描画しない
  lastDragKey = key;
  /* 横向き列はタブバーの上に隙間を空けて置く分、縦表示の1段 (56px) では
     ピルが列の中心まで届かない。横向きのときだけ実際の中心距離で上げる */
  const pillY = drag.mode === 'sub' && horizontal ? py * SUB_ROW_STEP : py * SUB_STEP;
  els.tabPill.style.transform = `translate3d(${px * drag.itemW}px, ${-pillY}px, 0)`;
  const hotTab = drag.mode === 'sub' ? REC_IDX : Math.round(px);
  tabBtns.forEach((b, i) => b.classList.toggle('active', i === hotTab));
  const hotSub = drag.hotSub;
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
    px: baseIdx, py: 0, mainX: baseIdx, hotIdx: baseIdx,
    geom: null, samples: [{ t: e.timeStamp, x: e.clientX }],
  };
  if (drag.pc) drag.geom = pcGeometry();
  lastDragKey = '';
  /* ここでは setPointerCapture しない。pointerdown 直後にキャプチャすると
     ブラウザが後続の click をキャプチャ先 (tabNav) へ付け替えてしまい、
     タブボタンの click が発火せず PC でタブ切り替えできなくなる。
     キャプチャはドラッグが確定した時点 (pointermove) で行う。 */
  // 触れたタブへピルを寄せる (スクラブ開始)。ヘッダー配置ではバネで滑らせ、
  // そのままドラッグに入っても速度を引き継いで途切れないようにする
  if (drag.pc) {
    const target = pcPillGeometryAt(baseIdx, drag.geom);
    springHeaderPill(target.x, target.w, 'settle');
  } else {
    els.tabPill.style.transform = `translate3d(${baseIdx * drag.itemW}px, 0, 0)`;
  }
  tabBtns.forEach((b, i) => b.classList.toggle('active', i === baseIdx));
});
els.tabNav.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  /* 高リフレッシュレート環境では1回のpointermoveに複数位置が束ねられる。
     ヘッダー配置では最新の位置を拾って追従遅れを減らす */
  let ev = e;
  if (drag.pc && e.getCoalescedEvents) {
    const coalesced = e.getCoalescedEvents();
    if (coalesced.length) ev = coalesced[coalesced.length - 1];
  }
  const dx = ev.clientX - drag.startX;
  const dy = ev.clientY - drag.startY;
  if (drag.pc) {
    drag.samples.push({ t: ev.timeStamp, x: ev.clientX });
    while (drag.samples.length > 2 && ev.timeStamp - drag.samples[0].t > 120) drag.samples.shift();
  }
  if (!drag.active) {
    if (state.glassPill === false) return; // ガラス風オフ時はスライド切り替えも無効 (タップのみ)
    if (Math.hypot(dx, dy) < 7) return;
    drag.active = true;
    // ドラッグ確定後にキャプチャして、バーの外へ出ても追従できるようにする
    try { els.tabNav.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    els.tabPill.classList.add('is-dragging'); // 追従中は遷移を切る
    els.tabPill.classList.remove('pill-faded');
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
  const { mode, px, py, pc, mainX, btn, startX: dragStartX, startY: dragStartY, hotSub: dragHotSub } = drag;
  /* ヘッダー配置: 離す直前の勢いを確定後のバネへ渡す。止めてから離した
     とき (最後の移動から時間が空いたとき) は勢いなしとして扱う */
  let releaseVelocity = null;
  if (pc && wasActive && !cancelled && drag.samples && drag.samples.length > 1) {
    const lastSample = drag.samples[drag.samples.length - 1];
    if (e.timeStamp - lastSample.t < 80) {
      const firstSample = drag.samples.find((s) => lastSample.t - s.t <= 90) || drag.samples[0];
      const span = (lastSample.t - firstSample.t) / 1000;
      if (span > 0.01) releaseVelocity = clamp((lastSample.x - firstSample.x) / span, -2400, 2400);
    }
  }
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
    // タップ確定: click イベントに頼らずここで切り替える。
    // 後続の click は suppressClickUntil で二重処理を防ぐ。
    // 離した位置が押したタブと違う場合は、離した側のタブを優先する。
    const releasedBtn = e.target && e.target.closest ? e.target.closest('.tab-btn') : null;
    suppressClickUntil = Date.now() + 600;
    handleTabTap(state.glassPill === false ? btn.dataset.tab : (releasedBtn || btn).dataset.tab);
    return;
  }
  suppressClickUntil = Date.now() + 400;
  suppressSubClickUntil = Date.now() + 400;
  hideSubColumn(true); // 選んだ後のカラム退出アニメーション
  if (cancelled) { setTab(state.tab); return; }
  if (pc) {
    headerPillReleaseVelocity = releaseVelocity;
    setTab(TABS[clamp(Math.round(mainX), 0, TABS.length - 1)]); // 離した位置のタブへ
  } else if (mode === 'sub' && py >= 0.5) {
    selectRecView(REC_VIEWS[dragHotSub]);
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
let modSearchSeq = 0;
/* プロジェクトID (英数字8文字・大文字小文字を区別) は小文字化すると壊れるため、
   IDらしい入力だけそのまま残し、スラッグは小文字にそろえる */
function normalizeSlugOrId(value) {
  const v = String(value || '').trim();
  return /^[A-Za-z0-9]{8}$/.test(v) && /[A-Z]/.test(v) ? v : v.toLowerCase();
}
function parseModrinthSlug(input) {
  const text = String(input || '').trim();
  // Markdownリンクや前後に文章が付いた貼り付けからもURL部分だけ拾う
  const found = text.match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)*modrinth\.com\/[^\s)\]}>"']+/i);
  if (!found) {
    // Modrinth以外のURL (CurseForge等) は名前検索に回さず理由を出す
    if (/^https?:\/\//i.test(text) || /^www\.[^\s]+\.[a-z]{2,}\//i.test(text)) return { invalid: true, reason: 'other' };
    return null;
  }
  try {
    const urlText = found[0].replace(/[.,;:]+$/, '');
    const url = new URL(/^https?:\/\//i.test(urlText) ? urlText : 'https://' + urlText);
    if (!/(^|\.)modrinth\.com$/i.test(url.hostname)) return { invalid: true, reason: 'other' };
    const parts = url.pathname.split('/').filter(Boolean).map((x) => decodeURIComponent(x));
    const kind = (parts[0] || '').toLowerCase();
    // API形式 (api.modrinth.com/v2/project/<slug>) も受け付ける
    if (kind === 'v2' && (parts[1] || '').toLowerCase() === 'project' && parts[2]) {
      return { slug: normalizeSlugOrId(parts[2]), hasQuery: !!url.search };
    }
    if ((kind === 'mod' || kind === 'project') && parts[1]) {
      return { slug: normalizeSlugOrId(parts[1]), hasQuery: !!url.search };
    }
    const typeLabels = { shader: 'シェーダー', resourcepack: 'リソースパック', datapack: 'データパック', modpack: 'Modパック', plugin: 'プラグイン' };
    if (typeLabels[kind]) return { invalid: true, reason: 'type', typeLabel: typeLabels[kind] };
    return { invalid: true };
  } catch {
    return { invalid: true };
  }
}
function modrinthUrlError(parsed) {
  if (parsed && parsed.reason === 'other') return 'Modrinth以外のサイトのURLは使えません。ModrinthのMODページURL（例: https://modrinth.com/mod/sodium）か、MOD名で検索してください。';
  if (parsed && parsed.reason === 'type') return `そのURLは${parsed.typeLabel}のページで、MODではありません。ModrinthのMODページURL（例: https://modrinth.com/mod/sodium）を入力してください。`;
  return 'ModrinthのMODページURLを入力してください（例: https://modrinth.com/mod/sodium）。';
}
async function searchIndividualMods(rawQuery) {
  const seq = ++modSearchSeq;
  const target = { version: state.version, loader: state.loader };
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
      if (seq === modSearchSeq) modSearch.message = modrinthUrlError(parsed);
      return;
    }
    const directSlug = parsed ? parsed.slug
      : (/^[a-z0-9][a-z0-9._-]*$/i.test(query) ? normalizeSlugOrId(query) : null);
    if (directSlug) {
      try {
        const project = await fetchProject(directSlug);
        if (project.project_type && project.project_type !== 'mod') {
          if (seq === modSearchSeq) modSearch.message = `「${project.title || directSlug}」はMODではありません。`;
          return;
        }
        candidates = [project];
      } catch {
        if (parsed) {
          if (seq === modSearchSeq) modSearch.message = 'そのURLのMODがModrinthで見つかりませんでした。';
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
          icon_url: h.icon_url || '', project_type: 'mod', _partial: true,
        };
        // 検索候補は部分情報なので、取得済みの完全な情報を上書きしない
        if (!projects[project.slug]) projects[project.slug] = project;
        if (project.id && !projectById[project.id]) projectById[project.id] = projects[project.slug];
        return project;
      });
    }
    if (!candidates.length) {
      if (seq === modSearchSeq) modSearch.message = '該当するMODが見つかりませんでした。名前やURLを確認してください。';
      return;
    }
    const items = await Promise.all(candidates.map(async (project) => {
      let result = null;
      let error = false;
      if (target.version) {
        try { result = await checkOne(project.slug, target); } catch { error = true; }
      }
      return { project, result, error };
    }));
    if (seq !== modSearchSeq) return; // 新しい検索・再判定が始まっていたら古い結果は捨てる
    modSearch.target = target.version + '|' + target.loader;
    modSearch.items = items;
    modSearch.searched = true;
    if (!target.version) modSearch.message = 'Minecraftバージョンがまだ選択されていないため、対応状況は確認できていません。';
    else if (parsed && parsed.hasQuery) modSearch.message = 'URLの条件（?以降）は使わず、上のMinecraftバージョンとローダーで判定しています。';
  } catch (err) {
    if (seq === modSearchSeq) modSearch.message = '検索できませんでした。通信状態を確認して、もう一度お試しください。';
  } finally {
    if (seq === modSearchSeq) {
      modSearch.searching = false;
      renderHome();
      // 検索中に対象が変わっていたら、今の対象で再判定する
      if (modSearch.searched && modSearch.items.length && modSearch.target !== targetKey()) recheckModSearch();
    }
  }
}
function modSearchBadge(item, stale) {
  if (stale) return '<span class="badge unknown">' + icon('clock') + '対象が変わりました</span>';
  if (!state.version) return '<span class="badge unknown">' + icon('clock') + 'バージョン未選択</span>';
  if (item.error || !item.result) return '<span class="badge unknown">' + icon('warn') + '確認できませんでした</span>';
  if (!item.result.supported) {
    return '<span class="badge ng">' + icon('cross') + `${esc(state.version)} / ${esc(loaderLabel(state.loader))} 未対応</span>`;
  }
  return isBetaResult(item.result)
    ? '<span class="badge beta">' + icon('warn') + `${esc(state.version)} / ${esc(loaderLabel(state.loader))} ${supportStatusLabel(item.result)}</span>`
    : '<span class="badge ok">' + icon('shield') + `${esc(state.version)} / ${esc(loaderLabel(state.loader))} 対応済み</span>`;
}
let gameVersions = []; // Modrinthのリリース一覧 (個別検索のセレクタ用)
let gameVersionsLoadedAt = 0; // 一覧を最後に取得できた時刻 (古くなったら取り直す判定用)
/* バージョン選択肢を大バージョン (26系・27系など) でグループ分けする。
   旧表記 (1.21など) は 1.21 自体が大バージョンなので、そのまま分ける */
function versionOptionsHtml(versions, selected) {
  if (!versions.length) return '<option value="" disabled selected>読み込み中…</option>';
  const groups = new Map();
  for (const v of versions) {
    const parts = String(v).split('.');
    const key = parts[0] === '1' && parts.length >= 2 ? parts.slice(0, 2).join('.') : parts[0];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(v);
  }
  return [...groups.entries()].map(([key, vs]) =>
    `<optgroup label="${esc(key)}系">${vs.map((v) => `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(v)}</option>`).join('')}</optgroup>`).join('');
}
function targetSelectsHtml(idPrefix) {
  const versions = gameVersions.length ? gameVersions : (state.version ? [state.version] : []);
  const versionOptions = versions.includes(state.version) || !state.version ? versions : [state.version, ...versions];
  return `<div class="target-selects">
    <label>${icon('tag', 'ic ic-sm')}Minecraft
      <select id="${idPrefix}Version" aria-label="Minecraftバージョン">${versionOptionsHtml(versionOptions, state.version)}</select>
    </label>
    <label>${icon('wrench', 'ic ic-sm')}ローダー
      <select id="${idPrefix}Loader" aria-label="ローダー">${LOADERS.map((l) => `<option value="${l}"${l === state.loader ? ' selected' : ''}>${loaderLabel(l)}</option>`).join('')}</select>
    </label>
  </div>`;
}
/* 対象が変わったら、個別検索の結果をその場で再判定する */
async function recheckModSearch() {
  if (!modSearch.searched || !modSearch.items.length) return;
  const seq = ++modSearchSeq;
  const target = { version: state.version, loader: state.loader };
  const sourceItems = modSearch.items;
  modSearch.searching = true;
  renderHome();
  try {
    const items = await Promise.all(sourceItems.map(async (item) => {
      let result = null;
      let error = false;
      if (target.version) {
        try { result = await checkOne(item.project.slug, target); } catch { error = true; }
      }
      return { project: item.project, result, error };
    }));
    if (seq !== modSearchSeq) return; // 対象がさらに変わっていたら新しい再判定に任せる
    modSearch.target = target.version + '|' + target.loader;
    modSearch.items = items;
    modSearch.message = target.version ? '' : 'Minecraftバージョンがまだ選択されていないため、対応状況は確認できていません。';
  } finally {
    if (seq === modSearchSeq) {
      modSearch.searching = false;
      renderHome();
    }
  }
}
let autoRecheckTimer = null;
let pendingAutoRecheck = false;
function maybeRunPendingAutoRecheck() {
  if (!pendingAutoRecheck) return;
  const preset = activePreset();
  if (!preset || !effectiveMods(preset).length || !hasResults() || state.results.target === targetKey()) {
    pendingAutoRecheck = false;
    return;
  }
  if (!navigator.onLine || checkingAll || checkingAllPresets || recheckingErrors) return; // 復帰・終了時に再判定
  pendingAutoRecheck = false;
  checkAll();
}
function onTargetChanged() {
  applyTargetToActive();
  recCache = {};
  save();
  syncTargetSelectors();
  renderList();
  renderHome();
  renderSettings(); // プリセット一覧の対象表示もその場で合わせる
  recheckModSearch();
  // 最新版へのバージョン上げ提案など、おすすめ表示中に対象が変わる場合も反映する
  if (state.tab === 'rec') renderRec().catch((err) => console.error(err));
  // 対象を変えたら、古い結果のままにせず自動で再チェックする
  // (一度もチェックしていない・MODが無い・オフラインのときは通信しない。
  //  連続で変えたときは最後の対象で1回だけ)
  clearTimeout(autoRecheckTimer);
  const preset = activePreset();
  // 一括チェック中・オフライン中に変えた場合も、終わった／復帰した時点で
  // 自動再チェックする (予約が消えて古い対象の結果が残らないように)
  pendingAutoRecheck = !!(preset && effectiveMods(preset).length && hasResults()
    && state.results.target !== targetKey());
  if (pendingAutoRecheck) autoRecheckTimer = setTimeout(maybeRunPendingAutoRecheck, 800);
}
function modSearchPanelHtml() {
  const stale = modSearch.searched && modSearch.target !== targetKey();
  const active = activePreset();
  const results = modSearch.items.map((item, idx) => {
    const project = item.project;
    const r = item.result;
    const inActive = !!(active && effectiveMods(active).some((e) => e.slug === project.slug));
    const detail = !stale && r && r.supported
      ? `<div class="detail">最新対応バージョン: ${esc(r.versionNumber)}（${esc(versionTypeLabel(r.versionType))}${r.parentOnly ? `・${esc(r.parentVersion)}向け、${esc(state.version)}は未確認` : ''}）</div>`
      : (!stale && r && !r.supported ? '<div class="detail">この対象に対応するバージョンはありません。</div>' : '');
    const deps = !stale && r && Array.isArray(r.deps) && r.deps.length
      ? `<div class="deps">${icon('branch')}前提: ${r.deps.map((d) => esc(d.name)).join('、')}</div>` : '';
    return `<article class="card mod-search-card" style="animation-delay:${Math.min(idx * 30, 240)}ms">
      <div class="card-head">
        ${modIconHtml(project.icon_url, project.title || project.slug)}
        <div><div class="name">${esc(project.title || project.slug)}</div><div class="slug">${esc(project.slug)}</div></div>
      </div>
      ${modSearchBadge(item, stale)}
      ${inActive ? `<div class="deps">${icon('check')}選択中プリセット「${esc(active.name)}」に入っています</div>` : ''}
      ${detail}${deps}
      <div class="card-btns">
        <a class="btn btn-small" href="https://modrinth.com/mod/${esc(project.slug)}" target="_blank" rel="noopener" aria-label="「${esc(project.title || project.slug)}」のModrinthページを開く">${icon('link')}Modrinth</a>
        <button class="btn btn-small" data-search-add="${esc(project.slug)}">${icon('chest')}${!hasPresets() ? 'プリセットを作って追加' : inActive ? '別のプリセットに追加' : 'プリセットに追加'}</button>
      </div>
    </article>`;
  }).join('');
  return `<section class="panel mod-search-panel">
    <h2 class="section-title">${icon('search', 'ic ic-title')}個別にMODを調べる</h2>
    <p class="note">プリセットが未選択でも、MOD名・ModrinthのURL（またはURL末尾の英字ID「スラッグ」、例: sodium）から調べられます。上のMinecraftバージョンとローダー（Fabricなど、MODを動かす土台の種類）を変えると、結果もその場で再判定します。ここで変えた対象は選択中プリセットのチェック対象にもなります（対象を変えずに試すだけなら、MOD一覧の「別のバージョンで試しチェック」を使ってください）。</p>
    ${targetSelectsHtml('modSearch')}
    <form id="modSearchForm" class="mod-search-form">
      <input id="modSearchInput" type="text" aria-label="MOD名・ModrinthのURL・スラッグ" value="${esc(modSearch.query)}" placeholder="例: Sodium / sodium / https://modrinth.com/mod/sodium" autocomplete="off">
      <button type="submit" class="btn btn-green" ${modSearch.searching ? 'disabled' : ''}>${icon('search')}${modSearch.searching ? '検索中…' : '調べる'}</button>
    </form>
    <div id="modSearchSuggest" class="search-results" role="group" aria-label="検索候補" aria-live="polite"></div>
    ${modSearch.message ? `<p class="note mod-search-message">${esc(modSearch.message)}</p>` : ''}
    ${stale ? '<p class="note check-stale">対象が変わりました。再判定中です…</p>' : ''}
    ${results ? `<div class="grid mod-search-results">${results}</div>` : ''}
  </section>`;
}

/* ================= ホーム =================
   現在のプリセットと対応状況、今日のおすすめ、各タブへのショートカットをまとめた入口 */
function renderHome() {
  if (!els.homeContent) return;
  // 再描画で検索欄や対象セレクタのフォーカスが外れないよう、終わったら戻す
  const ae = document.activeElement;
  const focusId = ae && ae.id && els.homeContent.contains(ae) ? ae.id : null;
  const selStart = focusId && typeof ae.selectionStart === 'number' ? ae.selectionStart : null;
  const selEnd = focusId && typeof ae.selectionEnd === 'number' ? ae.selectionEnd : null;
  const restoreFocus = () => {
    if (!focusId) return;
    const el = document.getElementById(focusId);
    if (!el || !els.homeContent.contains(el)) return;
    el.focus({ preventScroll: true });
    if (selStart !== null && typeof el.setSelectionRange === 'function') {
      try { el.setSelectionRange(selStart, selEnd); } catch { /* select等は対象外 */ }
    }
  };
  const preset = activePreset();
  const t = jstToday();
  const recEntry = ensureRecSelection(dayNumOf(t.y, t.m, t.d));
  if (!recEntry.result) recEntry.promise.then(() => refreshHomeRecList(recEntry));
  const recSection = `
    <section class="panel home-rec-panel">
      <h2 class="section-title">${icon('sparkles', 'ic ic-title')}今日のおすすめ<span class="home-rec-date">${esc(fmtDate(t.y, t.m, t.d))}</span></h2>
      <div class="home-rec-list" data-home-rec-list="1" data-rec-key="${esc(recEntry.key)}">
        ${recEntry.result ? homeRecListHtml(recEntry.result) : recLoadingHtml()}
      </div>
    </section>`;
  const shortcuts = `
    <div class="home-shortcuts">
      <button class="home-shortcut" data-home-go="rec">${icon('sparkles')}<span class="home-shortcut-name">おすすめ</span><span class="home-shortcut-desc">対応しているMODを1日最大3件</span></button>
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
          <span class="home-hero-meta">対象: Minecraft ${esc(state.version || '…')} / ${esc(loaderLabel(state.loader))}</span>
        </div>
      </div>
      ${presetPromptHtml()}
    </section>
    ${allCheckPanelHtml()}
    ${modSearchPanelHtml()}
    ${recSection}
    ${shortcuts}`;
    restoreFocus();
    return;
  }
  const eff = effectiveMods(preset);
  const chain = presetChain(preset);
  const total = eff.length;
  const counts = supportCounts(eff);
  const checked = hasResults() && eff.some((e) => resultFor(e.slug));
  const stale = checked && resultsStale();
  const pct = total ? Math.round((counts.usable / total) * 100) : 0;
  const old = checked && checkResultsOld();
  const issueNote = checked ? checkIssueNote(eff) : '';
  const note = (total === 0
    ? 'このプリセットにはMODがありません。設定タブの「MODの追加・管理」から、名前で検索して追加できます。'
    : !checked
    ? (hasResults()
      ? 'このプリセットのMODはまだチェックされていません。「チェックする」を押すと、各MODの対応状況がここに表示されます。'
      : 'まだ一度もチェックしていません。「チェックする」を押すと、各MODの対応状況がここに表示されます。')
    : resultsFromOtherPreset(preset)
      ? `このプリセットではまだチェックしていません。表示している件数は、別のプリセットでチェックした同じMODの結果（${checkedAtLabel()}・対象: ${resultsTargetLabel()}）です。「チェックする」でこのプリセットの結果に更新してください。`
    : stale
      ? `前回チェック（${checkedAtLabel()}・対象: ${resultsTargetLabel()}）の結果です。現在の対象とは違うので、「チェックする」で最新に更新してください。`
      : `前回チェック: ${checkedAtLabel()}（対象: ${resultsTargetLabel()}）の結果を表示しています。`
        + (old ? '結果が古くなっているので、再チェックをおすすめします。' : ''))
    + issueNote + notInstalledNote(eff);
  const warns = derivWarnings(preset);
  els.homeContent.innerHTML = `
    <section class="panel home-hero">
      <div class="home-hero-head">
        <span class="home-hero-icon">${icon('home')}</span>
        <div class="home-hero-text">
          <span class="preset-switch-label">プリセット</span>
          <span class="home-preset-name">${esc(preset.name)}</span>
          <span class="home-hero-meta">${chain.length > 1 ? esc(chain[1].name) + ' の派生 ・ ' : ''}全 ${total} MOD ・ 対象: Minecraft ${esc(state.version || '…')} / ${esc(loaderLabel(state.loader))}</span>
        </div>
      </div>
      <div class="summary-count">${icon('diamond', 'ic ic-big')}<span>${checked ? `${counts.usable} / ${total}` : `– / ${total}`}</span></div>
      <div class="xpbar"${total === 0 ? ' hidden' : ''}><div class="xpbar-fill" style="transform:scaleX(${checked ? pct / 100 : 0})"></div><div class="xpbar-ticks">${Array.from({ length: Math.max(total, 1) }, () => '<i></i>').join('')}</div></div>
      <div class="summary-pcts"><span>${checked ? summaryBreakdownText(counts, pct) : ''}</span><span>${total === 0 ? 'MODがありません' : checked ? `未対応 ${counts.unsupported} 件` : 'まだチェックしていません'}</span></div>
      <p class="note${stale || old || issueNote || resultsFromOtherPreset(preset) ? ' check-stale' : ''}">${esc(note)}</p>
      <div class="home-hero-btns">
        <button class="btn btn-green" data-home-check="1" ${checkingAll ? 'disabled' : ''}>${icon('refresh')}${checkingAll ? 'チェック中…' : 'チェックする'}</button>
        <button class="btn" data-home-go="list">${icon('sword')}MOD一覧を見る</button>
      </div>
    </section>
    ${allCheckPanelHtml()}
    ${warns.map((d) => `<button class="deriv-warn" data-home-deriv="${esc(d.id)}">${icon('redstone')}<span>派生先の構成で未対応あり: ${esc(d.name)}（押すとそのプリセットの未対応一覧へ）</span></button>`).join('')}
    ${modSearchPanelHtml()}
    ${recSection}
    ${shortcuts}`;
  restoreFocus();
}
els.homeContent.addEventListener('submit', async (e) => {
  if (e.target.id !== 'modSearchForm') return;
  e.preventDefault();
  const input = $('modSearchInput');
  await searchIndividualMods(input ? input.value : '');
});
let modSearchSuggestTimer = null;
let modSearchSuggestSeq = 0;
els.homeContent.addEventListener('input', (e) => {
  if (e.target.id !== 'modSearchInput') return;
  modSearch.query = e.target.value;
  // ホームの個別検索でも入力中の候補を出す (設定のMOD追加と同じ仕組み)。
  // 候補を押すとそのMODをそのまま調べる
  const q = e.target.value.trim();
  clearTimeout(modSearchSuggestTimer);
  const seq = ++modSearchSuggestSeq;
  const box = $('modSearchSuggest');
  if (!box) return;
  if (q.length < 2 || /modrinth\.com\//i.test(q)) { box.innerHTML = ''; return; }
  modSearchSuggestTimer = setTimeout(async () => {
    try {
      const facets = encodeURIComponent('[["project_type:mod"]]');
      const data = await api(`/search?query=${encodeURIComponent(q)}&facets=${facets}&limit=8`);
      if (seq !== modSearchSuggestSeq) return;
      const input = $('modSearchInput');
      const suggestBox = $('modSearchSuggest');
      if (!input || input.value.trim() !== q || !suggestBox) return;
      const hits = data.hits || [];
      suggestBox.innerHTML = hits.length ? hits.map((h) => `
        <button type="button" class="btn search-hit" data-search-suggest="${esc(h.slug)}">
          ${modIconHtml(h.icon_url, h.title || h.slug, 'search-hit-icon')}
          <span class="search-hit-main"><span class="search-hit-name">${esc(h.title)}</span><span class="search-hit-meta">${esc(h.slug)} ・ ${icon('arrow_down')} ${formatDownloads(h.downloads)}</span></span>
          <span class="search-hit-action">${icon('search')} 調べる</span>
        </button>`).join('')
        : '<p class="note">該当するMODが見つかりませんでした。名前のつづりを確認するか、ModrinthのページURLで調べてみてください。</p>';
    } catch {
      if (seq !== modSearchSuggestSeq) return;
      const suggestBox = $('modSearchSuggest');
      if (suggestBox) suggestBox.innerHTML = '<p class="note">候補を検索できませんでした。通信状態を確認して、入力し直すか「調べる」を押してください。</p>';
    }
  }, 300);
});
els.homeContent.addEventListener('change', (e) => {
  if (e.target.id !== 'modSearchVersion' && e.target.id !== 'modSearchLoader') return;
  if (checkingAll) {
    showModUpdateToast(['チェック中は対象を変更できません。終わってからもう一度お試しください（結果は開始時点の対象のものです）']);
    renderHome();
    return;
  }
  if (e.target.id === 'modSearchVersion' && e.target.value) { state.version = e.target.value; onTargetChanged(); }
  else if (e.target.id === 'modSearchLoader') { state.loader = e.target.value; onTargetChanged(); }
});
els.homeContent.addEventListener('click', async (e) => {
  const suggest = e.target.closest('[data-search-suggest]');
  if (suggest) {
    modSearch.query = suggest.dataset.searchSuggest;
    const box = $('modSearchSuggest');
    if (box) box.innerHTML = '';
    await searchIndividualMods(suggest.dataset.searchSuggest);
    return;
  }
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
  const allCheckBtn = e.target.closest('[data-all-check]');
  if (allCheckBtn && !allCheckBtn.disabled) { await checkAllPresets(false); return; }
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
  if (cls === 'beta') return '<span class="badge beta">' + icon('warn') + supportStatusLabel(r) + '</span>';
  if (r.supported && depStatus(slug, eff).blocked.length) return '<span class="badge ng">' + icon('warn') + '前提未対応で使えません</span>';
  return '<span class="badge ng">' + icon('cross') + '未対応</span>';
}
function depHtml(slug, eff) {
  const r = resultFor(slug);
  if (!r || !Array.isArray(r.deps) || !r.deps.length) return '';
  let h = `<div class="deps">${icon('branch')}前提: ${r.deps.map((d) => esc(d.name)).join('、')}</div>`;
  const w = depStatus(slug, eff);
  if (w.missing.length) {
    h += `<div class="warn">${icon('warn')}<span>前提MOD不足: ${w.missing.map((d) => esc(d.name)).join('、')}（このMODを動かすのに必要なMODです）</span></div>`;
    h += `<div class="card-btns dep-add-btns">${w.missing.filter((d) => d.slug).map((d) =>
      `<button class="btn btn-small" data-add-dep="${esc(d.slug)}" title="「${esc(d.name)}」を選択中プリセットに追加します">${icon('plus')}${esc(d.name)}を追加</button>`).join('')}</div>`;
  }
  if (w.blocked.length) h += `<div class="warn blocked">${icon('redstone')}<span>前提MOD（${w.blocked.map((d) => esc(d.name)).join('、')}）が未対応のため、このMODはまだ使えません</span></div>`;
  return h;
}
function modCard(e, eff, idx) {
  const slug = e.slug;
  const p = projects[slug];
  const r = resultFor(slug);
  const name = p ? p.title : slug;
  const iconUrl = modIconHtml(p && p.icon_url, name);
  const inherited = e.owner.id !== activePreset().id;
  const fresh = !!(e.owner.notInstalled && e.owner.notInstalled[slug]);
  const updatedAt = (r && r.datePublished) || (p && (p.updated || p.date_modified)) || null;
  const updatedTs = updatedAt ? Date.parse(updatedAt) : NaN;
  const detail = (r && r.error ? '<div class="detail">情報を取得できませんでした。通信環境を確認して、もう一度チェックしてください。</div>' : r && r.supported
    ? `<div class="detail">最新: ${esc(r.versionNumber)}（${esc(versionTypeLabel(r.versionType))}${r.parentOnly ? `・${esc(r.parentVersion)}向け、${esc(state.version)}は未確認` : ''}）</div>` : '')
    + (Number.isFinite(updatedTs)
      ? `<div class="detail">最終更新: ${esc(relativeTimeLabel(updatedTs))}（${esc(new Date(updatedTs).toLocaleDateString('ja-JP'))}）</div>` : '')
    + (r && r.stale ? '<div class="detail">今回のチェックでは取得エラーのため、前回チェックの結果を表示しています。</div>' : '');
  return `<article class="card" data-mod-card="${esc(slug)}" style="animation-delay:${Math.min(idx * 30, 240)}ms">
    <div class="card-head">${iconUrl}
      <div><div class="name">${esc(name)}</div><div class="slug">${esc(slug)}</div></div>
      <div class="card-actions">
        ${fresh
          ? `<button class="btn btn-small" data-install="${esc(slug)}" title="実際に導入したら押してください。「未導入」の表示が消えます">${icon('check')}導入した</button>`
          : `<button class="btn btn-small" data-not-install="${esc(slug)}" title="まだ入れていないMODに「未導入」の表示を付けます">${icon('tag')}未導入にする</button>`}
        ${inherited ? '' : `<button class="icon-btn icon-btn-danger" data-remove="${esc(slug)}" title="「${esc(name)}」を削除" aria-label="「${esc(name)}」を削除">${icon('trash')}</button>`}
      </div>
    </div>
    ${statusBadge(slug, eff)}
    ${r && r.stale ? '<span class="badge unknown">' + icon('warn') + '前回結果（再確認エラー）</span>' : ''}
    ${fresh ? '<span class="badge fresh">' + icon('tag') + '未導入</span>' : ''}
    ${inherited ? `<span class="badge unknown" title="派生元プリセット「${esc(e.owner.name)}」のMODです。削除は派生元プリセットで行ってください">${icon('branch')}${esc(e.owner.name)} から継承</span>` : ''}
    ${detail}${depHtml(slug, eff)}
    <div class="card-btns">
      <a class="btn btn-small" href="https://modrinth.com/mod/${esc(slug)}" target="_blank" rel="noopener" aria-label="「${esc(name)}」のModrinthページを開く">${icon('link')}Modrinth</a>
    </div>
  </article>`;
}
/* MOD一覧の1行リスト表示 (PCのみ)。カードと同じ操作 (導入/未導入・削除・
   Modrinth・右クリックメニュー) ができるよう、同じdata属性を使う */
function modRow(e, eff, idx) {
  const slug = e.slug;
  const p = projects[slug];
  const r = resultFor(slug);
  const name = p ? p.title : slug;
  const inherited = e.owner.id !== activePreset().id;
  const fresh = !!(e.owner.notInstalled && e.owner.notInstalled[slug]);
  const updatedAt = (r && r.datePublished) || (p && (p.updated || p.date_modified)) || null;
  const updatedTs = updatedAt ? Date.parse(updatedAt) : NaN;
  const detail = (r && r.error ? '情報を取得できませんでした。通信環境を確認して、もう一度チェックしてください。'
    : r && r.supported
      ? `最新: ${r.versionNumber}（${versionTypeLabel(r.versionType)}${r.parentOnly ? `・${r.parentVersion}向け、${state.version}は未確認` : ''}）` : '')
    + (Number.isFinite(updatedTs) ? `${r && (r.error || r.supported) ? ' ・ ' : ''}最終更新: ${relativeTimeLabel(updatedTs)}（${new Date(updatedTs).toLocaleDateString('ja-JP')}）` : '')
    + (r && r.stale ? ' ・ 前回チェックの結果（再確認エラー）' : '');
  return `<article class="mod-row" data-mod-card="${esc(slug)}" style="animation-delay:${Math.min(idx * 20, 200)}ms">
    ${modIconHtml(p && p.icon_url, name, 'row-icon')}
    <div class="mod-row-main"><div class="name" title="${esc(name)}">${esc(name)}</div><div class="slug" title="${esc(slug)}">${esc(slug)}</div></div>
    <div class="mod-row-status">
      ${statusBadge(slug, eff)}
      ${fresh ? '<span class="badge fresh">' + icon('tag') + '未導入</span>' : ''}
      ${inherited ? `<span class="badge unknown" title="派生元プリセット「${esc(e.owner.name)}」のMODです。削除は派生元プリセットで行ってください">${icon('branch')}${esc(e.owner.name)} から継承</span>` : ''}
    </div>
    <div class="mod-row-detail">${detail ? `<span>${esc(detail)}</span>` : ''}${depHtml(slug, eff)}</div>
    <div class="card-actions">
      ${fresh
        ? `<button class="btn btn-small" data-install="${esc(slug)}" title="実際に導入したら押してください。「未導入」の表示が消えます">${icon('check')}導入した</button>`
        : `<button class="btn btn-small" data-not-install="${esc(slug)}" title="まだ入れていないMODに「未導入」の表示を付けます">${icon('tag')}未導入にする</button>`}
      ${inherited ? '' : `<button class="icon-btn icon-btn-danger" data-remove="${esc(slug)}" title="「${esc(name)}」を削除" aria-label="「${esc(name)}」を削除">${icon('trash')}</button>`}
    </div>
    <a class="btn btn-small mod-row-link" href="https://modrinth.com/mod/${esc(slug)}" target="_blank" rel="noopener" aria-label="「${esc(name)}」のModrinthページを開く">${icon('link')}Modrinth</a>
  </article>`;
}
/* MOD一覧を行リストで出すかどうか (PCのみ。スマホ・タブレットはカード固定) */
function useModRows() {
  return state.listView === 'row' && !IS_IPAD && pcQuery.matches;
}
function syncListViewSwitch(disabled) {
  document.querySelectorAll('[data-list-view]').forEach((b) => {
    const on = b.dataset.listView === state.listView;
    b.classList.toggle('sel', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !!disabled;
  });
}
/* 派生先プリセットのうち、チェック結果で未対応MODを含むもの */
function derivWarnings(preset) {
  if (state.results.target !== targetKey()) return [];
  return descendantsOf(preset.id).filter((d) => {
    const deff = effectiveMods(d);
    return deff.some((e) => { const r = resultFor(e.slug); return !(r && r.error) && classify(e.slug, deff) === 'unsupported'; });
  });
}
/* --- プリセット切り替え (MOD一覧上部の大きなカスタムドロップダウン) --- */
function closePresetMenu() {
  if (!els.presetMenu) return;
  els.presetSwitchBtn.setAttribute('aria-expanded', 'false');
  els.presetSwitch.classList.remove('open');
  // 選択して閉じたときも操作位置が消えたメニューの中に残らないよう、
  // フォーカスがメニュー内にあった場合は開いたボタンへ戻す
  // (外側をクリックして閉じた場合はクリック先へ移っているので戻さない)
  const hadFocus = els.presetMenu.contains(document.activeElement);
  fadeCloseMenuEl(els.presetMenu);
  if (hadFocus) els.presetSwitchBtn.focus({ preventScroll: true });
}
/* プリセットごとの対応状況サマリー。チェック結果がそのプリセットの対象と
   合っているときだけ数える (違う対象の結果で誤解させない) */
function presetSupportSummary(p) {
  const eff = effectiveMods(p);
  if (!eff.length) return 'MODなし';
  if (!hasResults() || state.results.target !== (p.version || '') + '|' + p.loader) return '未チェック';
  const counts = supportCounts(eff);
  const other = state.results.presetId && state.results.presetId !== p.id ? '（別プリセットの結果）' : '';
  return `対応済み ${counts.supported}/${eff.length}${counts.beta ? `・備考あり ${counts.beta}` : ''}${other}`;
}
function renderPresetMenu() {
  els.presetMenu.innerHTML = state.presets.map((p) => {
    const chain = presetChain(p);
    const isActive = p.id === state.activeId;
    const sub = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '') + `全 ${effectiveMods(p).length} MOD ・ ${presetSupportSummary(p)} ・ ${presetTargetLabel(p)}`;
    const warn = derivWarnings(p).length
      ? `<span class="preset-menu-warn" title="派生先の構成で未対応あり">${icon('redstone')}</span>` : '';
    return `<button class="preset-menu-item${isActive ? ' active' : ''}" role="option" aria-selected="${isActive}" data-preset-id="${esc(p.id)}">
      <span class="preset-menu-icon">${icon(p.parentId ? 'derived' : 'chest')}</span>
      <span class="preset-menu-text"><span class="preset-menu-name">${esc(p.name)}</span><span class="preset-menu-sub">${esc(sub)}</span></span>
      ${warn}${isActive ? `<span class="preset-menu-check">${icon('check')}</span>` : ''}
    </button>`;
  }).join('') + `<button class="preset-menu-item preset-menu-add" role="option" aria-selected="false" data-add-preset="1">
      <span class="preset-menu-icon">${icon('plus')}</span>
      <span class="preset-menu-text"><span class="preset-menu-name">プリセットを追加</span></span>
    </button>`;
}
function togglePresetMenu() {
  if (els.presetMenu.hidden || els.presetMenu.classList.contains('menu-closing')) {
    renderPresetMenu();
    reopenMenuEl(els.presetMenu);
    const focusTarget = els.presetMenu.querySelector('.preset-menu-item.active') || els.presetMenu.querySelector('.preset-menu-item');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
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
  if (e.key === 'Escape' && !els.presetMenu.hidden) {
    const hadFocus = els.presetMenu.contains(document.activeElement);
    closePresetMenu();
    if (hadFocus) els.presetSwitchBtn.focus({ preventScroll: true });
  }
});

let bundling = false; // 一括ダウンロード中 (再描画でボタンが復活して二重実行しないように)
let listQuery = ''; // MOD一覧内の絞り込み (保存しない)
function renderList() {
  const preset = activePreset();
  if (!preset) {
    els.presetSwitchName.textContent = hasPresets() ? 'プリセット未選択' : 'プリセットがありません';
    els.presetSwitchIcon.innerHTML = icon('chest');
    els.presetMeta.textContent = hasPresets() ? '選択してください' : '追加してください';
    if (!els.presetMenu.hidden && !els.presetMenu.classList.contains('menu-closing')) renderPresetMenu();
    els.sumCount.textContent = '– / –';
    els.sumTarget.textContent = `対象: Minecraft ${state.version || '…'} / ${loaderLabel(state.loader)} ・ プリセット: 未選択`;
    els.xpFill.style.transform = 'scaleX(0)';
    els.xpTicks.innerHTML = '<i></i>';
    els.sumPctOk.textContent = '';
    els.sumPctNg.textContent = hasPresets() ? 'プリセットを選択してください' : 'プリセットを追加してください';
    els.checkNote.classList.remove('check-stale');
    els.checkNote.textContent = hasPresets()
      ? 'プリセットが選択されていません。上のプリセット欄から選択してください。'
      : 'プリセットがまだありません。上のプリセット欄から追加してください。';
    els.segOkCount.textContent = '';
    els.segBetaCount.textContent = '';
    els.segNgCount.textContent = '';
    if (els.segBetaLabel) els.segBetaLabel.textContent = betaSegmentLabel();
    document.querySelectorAll('.seg-btn').forEach((b) => {
      // 無効時は選択色を付けない (薄緑地に白文字で読めなくなるため)
      b.className = 'seg-btn';
      b.setAttribute('aria-pressed', 'false');
      b.disabled = true;
    });
    els.derivWarn.innerHTML = '';
    els.grid.innerHTML = '';
    els.listEmpty.hidden = false;
    els.listEmpty.innerHTML = presetPromptHtml({ includeSearch: true });
    els.bundleNote.textContent = '';
    if (els.bundlePanel) els.bundlePanel.hidden = true;
    syncListCheckButton();
    els.bundleBtn.disabled = true;
    if (els.xpBar) els.xpBar.hidden = true;
    els.checkNote.hidden = false;
    if (els.copyResultsBtn) els.copyResultsBtn.disabled = true;
    if (els.trialCheckBtn) els.trialCheckBtn.disabled = true;
    if (els.listSearch) els.listSearch.disabled = true;
    if (els.listSort) els.listSort.disabled = true;
    syncListViewSwitch(true);
    els.grid.classList.remove('mod-rows');
    return;
  }
  const eff = effectiveMods(preset);
  // プリセット切り替えボタン (現在のプリセット名を大きく表示)
  els.presetSwitchName.textContent = preset.name;
  els.presetSwitchIcon.innerHTML = icon(preset.parentId ? 'derived' : 'chest');
  const chain = presetChain(preset);
  els.presetMeta.textContent = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '') + `全 ${eff.length} MOD`;
  if (!els.presetMenu.hidden && !els.presetMenu.classList.contains('menu-closing')) renderPresetMenu();
  // サマリー
  const total = eff.length;
  const counts = supportCounts(eff);
  // 前回チェック結果があれば、未チェックの今もそれを表示する
  const checked = hasResults() && eff.some((e) => resultFor(e.slug));
  const stale = checked && resultsStale();
  if (els.xpBar) els.xpBar.hidden = total === 0;
  els.sumCount.textContent = checked ? `${counts.usable} / ${total}` : `– / ${total}`;
  els.sumTarget.textContent = `対象: Minecraft ${state.version || '…'} / ${loaderLabel(state.loader)} ・ プリセット: ${preset.name}`;
  const pct = total ? Math.round((counts.usable / total) * 100) : 0;
  els.xpFill.style.transform = `scaleX(${checked ? pct / 100 : 0})`;
  els.xpTicks.innerHTML = Array.from({ length: Math.max(total, 1) }, () => '<i></i>').join('');
  els.sumPctOk.textContent = checked ? summaryBreakdownText(counts, pct) : '';
  els.sumPctNg.textContent = total === 0 ? 'MODがありません' : checked ? `未対応 ${counts.unsupported} 件` : 'まだチェックしていません';
  const old = checked && checkResultsOld();
  const issueNote = checked ? checkIssueNote(eff) : '';
  els.checkNote.classList.toggle('check-stale', stale || old || !!issueNote || resultsFromOtherPreset(preset));
  // MOD 0件の案内は一覧側の空表示に一本化する (同じ文を2か所に出さない)
  els.checkNote.hidden = total === 0;
  els.checkNote.textContent = (total === 0
    ? ''
    : !checked
    ? (hasResults()
      ? 'このプリセットのMODはまだチェックされていません。「チェック」ボタンを押すと、各MODの対応状況がここに表示されます。'
      : 'まだ一度もチェックしていません。「チェック」ボタンを押すと、各MODの対応状況がここに表示されます。')
    : resultsFromOtherPreset(preset)
      ? `このプリセットではまだチェックしていません。表示しているのは、別のプリセットでチェックした同じMODの結果（${checkedAtLabel()}・対象: ${resultsTargetLabel()}）です。「チェック」でこのプリセットの結果に更新してください。`
    : stale
      ? `前回チェック（${checkedAtLabel()}・対象: ${resultsTargetLabel()}）の結果を表示しています。現在の対象（Minecraft ${state.version || '…'} / ${loaderLabel(state.loader)}）とは違うので、「チェック」で最新に更新してください。`
      : `前回チェック: ${checkedAtLabel()}（対象: ${resultsTargetLabel()}）の結果を表示しています。`
        + (old ? '結果が古くなっているので、再チェックをおすすめします。' : '「チェック」で最新に更新できます。'))
    + issueNote + notInstalledNote(eff);
  els.segOkCount.textContent = checked || total === 0 ? `(${counts.supported})` : '';
  if (els.segBetaLabel) els.segBetaLabel.textContent = betaSegmentLabel();
  els.segBetaCount.textContent = checked || total === 0 ? `(${counts.beta})` : '';
  const uncheckedCount = eff.filter((e) => classify(e.slug, eff) === 'unchecked').length;
  els.segNgCount.textContent = checked || total === 0
    ? (uncheckedCount ? `(${counts.unsupported}・うち未チェック${uncheckedCount})` : `(${counts.unsupported})`) : '';
  document.querySelectorAll('.seg-btn').forEach((b) => {
    b.className = 'seg-btn' + (state.segment === b.dataset.seg ? ' sel-' + b.dataset.seg : '');
    b.setAttribute('aria-pressed', String(state.segment === b.dataset.seg));
    b.disabled = false;
  });
  if (els.bundlePanel) els.bundlePanel.hidden = total === 0;
  syncListCheckButton();
  els.bundleBtn.hidden = false;
  els.bundleBtn.disabled = bundling || checkingAll || total === 0;
  if (els.copyResultsBtn) els.copyResultsBtn.disabled = total === 0;
  if (els.trialCheckBtn) els.trialCheckBtn.disabled = total === 0;
  if (els.listSearch) els.listSearch.disabled = total === 0;
  if (els.listSort) els.listSort.disabled = total === 0;
  syncListViewSwitch(total === 0);
  // 派生先の構成で未対応がある場合の警告リンク
  const warns = derivWarnings(preset);
  els.derivWarn.innerHTML = warns.map((d) =>
    `<button class="deriv-warn" data-deriv="${esc(d.id)}">${icon('redstone')}<span>派生先の構成で未対応あり: ${esc(d.name)}（押すとそのプリセットの未対応一覧へ）</span></button>`
  ).join('');
  // カード
  // 未チェックの間はセグメントに関わらず全MODを表示する (空表示防止)
  let shown = !checked ? eff.slice() : eff.filter((e) => {
    const c = classify(e.slug, eff);
    // 未チェック分は未対応側に出す (追加直後のMODがどこにも出ないのを防ぐ)
    return state.segment === 'unsupported' ? (c === 'unsupported' || c === 'unchecked') : c === state.segment;
  });
  // 一覧内の検索 (名前・スラッグ) と並び替え
  const q = listQuery.trim().toLowerCase();
  if (q) {
    shown = shown.filter((e) => e.slug.toLowerCase().includes(q)
      || (projects[e.slug] && projects[e.slug].title.toLowerCase().includes(q)));
  }
  const nameOf = (e) => (projects[e.slug] && projects[e.slug].title) || e.slug;
  if (state.listSort === 'name' || state.listSort === 'name-desc') {
    const dir = state.listSort === 'name-desc' ? -1 : 1;
    shown.sort((a, b) => dir * nameOf(a).localeCompare(nameOf(b), 'ja'));
  } else if (state.listSort === 'updated' || state.listSort === 'updated-asc') {
    const tsOf = (e) => {
      const r = resultFor(e.slug);
      const p = projects[e.slug];
      const t = Date.parse((r && r.datePublished) || (p && (p.updated || p.date_modified)) || '');
      return Number.isFinite(t) ? t : 0;
    };
    const dir = state.listSort === 'updated-asc' ? 1 : -1;
    shown.sort((a, b) => dir * (tsOf(a) - tsOf(b)) || nameOf(a).localeCompare(nameOf(b), 'ja'));
  } else if (state.listSort === 'support' || state.listSort === 'support-rev') {
    // 対応順: 対応済み → 備考あり → 未対応 → 未チェック (逆順も選べる)
    const rank = { supported: 0, beta: 1, unsupported: 2, unchecked: 3 };
    const dir = state.listSort === 'support-rev' ? -1 : 1;
    shown.sort((a, b) => dir * ((rank[classify(a.slug, eff)] ?? 3) - (rank[classify(b.slug, eff)] ?? 3))
      || nameOf(a).localeCompare(nameOf(b), 'ja'));
  }
  // 表示中タブが0件のときは一括ダウンロード欄を畳む (検索で0件のときは残す)
  if (els.bundlePanel) {
    const segCount = !checked ? total : counts[state.segment] || 0;
    els.bundlePanel.hidden = total === 0 || segCount === 0;
  }
  const rows = useModRows();
  els.grid.classList.toggle('mod-rows', rows);
  els.grid.innerHTML = shown.map((e, i) => (rows ? modRow(e, eff, i) : modCard(e, eff, i))).join('');
  els.listEmpty.hidden = shown.length > 0;
  els.listEmpty.innerHTML = icon('compass','ic ic-sm') + (total === 0
    ? 'このプリセットにはMODがありません。設定タブの「MODの追加・管理」から、名前で検索して追加できます。'
    : q ? `「${esc(listQuery.trim().length > 30 ? listQuery.trim().slice(0, 30) + '…' : listQuery.trim())}」に合うMODがこのタブにありません。検索の文字を変えるか、上のタブを切り替えてください。`
    : (state.segment === 'supported' ? '対応済みのMODはありません。'
      : state.segment === 'beta' ? `${betaSegmentLabel()}のMODはありません。` : '未対応のMODはありません。'));
  // 取得エラー分だけ再チェックできるボタン (エラー・再確認エラーがあるときだけ)
  if (els.recheckErrorsBtn) {
    const errCount = eff.filter((e) => { const r = resultFor(e.slug); return r && (r.error || r.stale); }).length;
    els.recheckErrorsBtn.hidden = !errCount || checkingAll;
    els.recheckErrorsBtn.textContent = '';
    els.recheckErrorsBtn.innerHTML = icon('refresh') + `取得エラー分だけ再チェック（${errCount}件）`;
  }
  if (els.listSort && els.listSort.value !== state.listSort) els.listSort.value = state.listSort;
  if (els.bundleIncludeDeps) els.bundleIncludeDeps.checked = state.bundleIncludeDeps === true;
  if (els.bundleOnlyNotInstalled) els.bundleOnlyNotInstalled.checked = state.bundleOnlyNotInstalled === true;
  els.bundleBtn.hidden = false;
  els.bundleBtn.disabled = bundling || checkingAll || total === 0;
  if (!bundling && !els.bundleNote.classList.contains('bundle-done')) els.bundleNote.textContent = '';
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
/* MOD一覧の表示形式 (PCのみ表示される切替。選択は保存する) */
document.querySelectorAll('[data-list-view]').forEach((b) => b.addEventListener('click', () => {
  if (state.listView === b.dataset.listView) return;
  state.listView = b.dataset.listView === 'row' ? 'row' : 'card';
  save();
  renderList();
}));
document.querySelectorAll('.seg-btn').forEach((b) => b.addEventListener('click', () => {
  state.segment = b.dataset.seg; save(); renderList();
  if (b.dataset.seg === 'supported' || b.dataset.seg === 'beta') {
    const preset = activePreset();
    if (preset) {
      const eff = effectiveMods(preset);
      // ベータ版対応も含めて全部使える状態なら紙吹雪
      if (eff.length > 0 && hasResults() && eff.every((e) => ['supported', 'beta'].includes(classify(e.slug, eff)))) {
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
  seg.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
  for (const el of [seg, els.grid]) {
    el.classList.remove('flash-highlight');
    void el.offsetWidth;
    el.classList.add('flash-highlight');
    setTimeout(() => el.classList.remove('flash-highlight'), 1300);
  }
});
/* 「導入した」を押すとボタンごと消えるため、キーボード操作中は次の「導入した」へ移す */
function focusNextInstall(container, attr, btn) {
  if (!btn || document.activeElement !== btn) return;
  const before = [...container.querySelectorAll(`[${attr}]`)];
  const idx = before.indexOf(btn);
  return () => {
    const after = [...container.querySelectorAll(`[${attr}]`)];
    const next = after[Math.min(idx, after.length - 1)];
    if (next) next.focus({ preventScroll: true });
  };
}
els.grid.addEventListener('click', async (e) => {
  const rm = e.target.closest('[data-remove]');
  if (rm) {
    const slug = rm.dataset.remove;
    const preset = activePreset();
    if (!preset) return;
    const ok = await confirmOverlay({
      title: '削除の確認',
      body: `「${esc(projects[slug] ? projects[slug].title : slug)}」をプリセット「${esc(preset.name)}」から削除しますか？<br>プリセットから外すだけで、MODのファイル自体は消えません。あとから追加し直せます。`,
      okLabel: '削除する', danger: true,
    });
    if (ok) {
      preset.mods = preset.mods.filter((s) => s !== slug);
      if (preset.notInstalled) delete preset.notInstalled[slug];
      save(); refreshPresetViews();
    }
    return;
  }
  const addDep = e.target.closest('[data-add-dep]');
  if (addDep) {
    const preset = activePreset();
    if (!preset || addDep.disabled) return;
    addDep.disabled = true;
    const slug = addDep.dataset.addDep;
    const res = await addModToPreset(preset, slug, {});
    if (res === 'added') {
      // まだ入れていない前提MODなので「未導入」を付けておく
      if (preset.mods.includes(slug)) {
        preset.notInstalled = preset.notInstalled || {};
        preset.notInstalled[slug] = true;
      }
      save(); refreshPresetViews();
      showModUpdateToast([`前提MOD「${esc(projects[slug] ? projects[slug].title : slug)}」をプリセット「${esc(preset.name)}」に追加しました`]);
    } else {
      addDep.disabled = false;
      if (res === 'exists') showModUpdateToast(['すでに追加されています']);
      else if (res === 'notfound') showModUpdateToast(['Modrinthで確認できませんでした。通信状態を確認して、もう一度お試しください']);
      else if (res === 'notmod') showModUpdateToast(['MODではありませんでした']);
    }
    return;
  }
  const notIns = e.target.closest('[data-not-install]');
  if (notIns) {
    const slug = notIns.dataset.notInstall;
    const preset = activePreset();
    if (!preset) return;
    const entry = effectiveMods(preset).find((x) => x.slug === slug);
    if (entry) {
      entry.owner.notInstalled = entry.owner.notInstalled || {};
      entry.owner.notInstalled[slug] = true;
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
    if (entry) {
      const restore = focusNextInstall(els.grid, 'data-install', ins);
      if (entry.owner.notInstalled) delete entry.owner.notInstalled[slug];
      save(); refreshPresetViews();
      if (restore) restore();
    }
  }
});
/* 画面内の主な操作ボタン (右下アクションボタンの代替) */
if (els.listCheckBtn) els.listCheckBtn.addEventListener('click', checkAll);
document.querySelectorAll('[data-rec-switch]').forEach((b) => {
  b.addEventListener('click', () => {
    hideSubColumn(true);
    selectRecView(b.dataset.recSwitch);
  });
});
if (els.settingsAddModBtn) els.settingsAddModBtn.addEventListener('click', () => {
  if (!activePreset()) {
    showModUpdateToast([hasPresets() ? '先にプリセットを選択してください' : '先にプリセットを追加してください']);
    openSettingsPage('settingsPreset', { noFocus: true, keepScroll: true });
    return;
  }
  openSettingsPage('settingsMod', { noFocus: true, keepScroll: true });
  els.addInput.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
  els.addInput.focus({ preventScroll: true });
});
/* ================= MOD一覧の補助機能 ================= */
if (els.listSearch) els.listSearch.addEventListener('input', () => {
  listQuery = els.listSearch.value;
  renderList();
});
if (els.listSort) els.listSort.addEventListener('change', () => {
  state.listSort = els.listSort.value;
  save();
  renderList();
});
/* チェック結果をDiscordやSNSに貼れるテキストにする */
function checkResultsText() {
  const preset = activePreset();
  if (!preset) return null;
  const eff = effectiveMods(preset);
  const counts = supportCounts(eff);
  const nameOf = (slug) => (projects[slug] ? projects[slug].title : slug);
  const linesFor = (cls) => eff.filter((e) => {
    const c = classify(e.slug, eff);
    return cls === 'unsupported' ? (c === 'unsupported' || c === 'unchecked') : c === cls;
  }).map((e) => {
    const r = resultFor(e.slug);
    const ver = r && r.supported && r.versionNumber ? ` ${r.versionNumber}` : '';
    const fresh = e.owner.notInstalled && e.owner.notInstalled[e.slug] ? '（未導入）' : '';
    return `- ${nameOf(e.slug)}${ver}${fresh}`;
  });
  const parts = [
    `MineModWatch チェック結果`,
    `プリセット: ${preset.name}`,
    hasResults()
      ? `対象: ${resultsTargetLabel()}（チェック日時: ${checkedAtLabel()}）`
      : `対象: Minecraft ${state.version || '…'} / ${loaderLabel(state.loader)}（まだチェックしていません）`,
    `対応済み ${counts.supported}件・備考あり ${counts.beta}件・未対応 ${counts.unsupported}件（全${eff.length}件）`,
  ];
  if (resultsStale()) parts.push(`注意: 表示中の結果は現在の対象（Minecraft ${state.version || '…'} / ${loaderLabel(state.loader)}）とは違う対象のものです`);
  const issue = checkIssueNote(eff);
  if (issue) parts.push(`注意: ${issue}`);
  if (preset.memo) parts.push(`メモ: ${preset.memo}`);
  for (const [cls, label] of [['supported', '対応済み'], ['beta', '備考あり'], ['unsupported', '未対応']]) {
    const lines = linesFor(cls);
    if (lines.length) parts.push('', `【${label}】`, ...lines);
  }
  return parts.join('\n');
}
if (els.copyResultsBtn) els.copyResultsBtn.addEventListener('click', async () => {
  const text = checkResultsText();
  if (!text) { showModUpdateToast(['プリセットを選択してください']); return; }
  if (await copyTextToClipboard(text)) {
    showModUpdateToast(['チェック結果をテキストでコピーしました。DiscordやSNSにそのまま貼れます']);
  } else {
    await confirmOverlay({
      title: 'チェック結果',
      body: `コピーできませんでした。次のテキストを手動でコピーしてください。<br><span class="share-url">${esc(text).replace(/\n/g, '<br>')}</span>`,
      okLabel: '閉じる', hideCancel: true,
    });
  }
});
/* 対象を変えずに別のバージョン・ローダーで確認する試しチェック (結果は保存しない) */
async function trialCheckFlow() {
  const preset = activePreset();
  if (!preset) { showModUpdateToast(['プリセットを選択してください']); return; }
  const eff = effectiveMods(preset);
  if (!eff.length) { showModUpdateToast(['このプリセットにはMODがありません']); return; }
  const versions = gameVersions.length ? gameVersions : (state.version ? [state.version] : []);
  const ov = openOverlay(`
    <h3>${icon('search')}別のバージョンで試しチェック</h3>
    <p class="note">プリセット「${esc(preset.name)}」のMODが、選んだ対象に対応しているかだけ確認します。今の対象（Minecraft ${esc(state.version || '…')} / ${esc(loaderLabel(state.loader))}）は変わらず、結果も保存されません。</p>
    <div class="target-selects">
      <label>${icon('tag', 'ic ic-sm')}Minecraft
        <select id="trialVersion" aria-label="試すMinecraftバージョン">${versionOptionsHtml(versions, state.version)}</select>
      </label>
      <label>${icon('wrench', 'ic ic-sm')}ローダー
        <select id="trialLoader" aria-label="試すローダー">${LOADERS.map((l) => `<option value="${l}"${l === state.loader ? ' selected' : ''}>${loaderLabel(l)}</option>`).join('')}</select>
      </label>
    </div>
    <div id="trialResult"><p class="note">対象を選んで「試しチェック」を押してください。</p></div>
    <div class="overlay-btns">
      <button type="button" class="btn" id="ovCancel">${icon('cross')}閉じる</button>
      <button type="button" class="btn btn-green" id="trialRun">${icon('refresh')}試しチェック</button>
    </div>`);
  ov.querySelector('#ovCancel').addEventListener('click', closeOverlay);
  const runBtn = ov.querySelector('#trialRun');
  runBtn.addEventListener('click', async () => {
    const version = ov.querySelector('#trialVersion').value;
    const loader = ov.querySelector('#trialLoader').value;
    const box = ov.querySelector('#trialResult');
    if (!version) { box.innerHTML = '<p class="note">Minecraftバージョンを選んでください。</p>'; return; }
    runBtn.disabled = true;
    ov.querySelector('#trialVersion').disabled = true;
    ov.querySelector('#trialLoader').disabled = true;
    box.innerHTML = `<p class="note">確認中…（全${eff.length}件）</p>`;
    const target = { version, loader };
    const results = {};
    let errors = 0;
    await runLimited(eff, 6, async (e) => {
      try { results[e.slug] = await checkOne(e.slug, target); }
      catch { errors++; results[e.slug] = null; }
    });
    if (!document.body.contains(box)) return; // 閉じられていたら描かない
    const clsOf = (slug) => {
      const r = results[slug];
      if (!r) return 'error';
      // 本チェックと同じく、前提MODが未対応なら使えないものとして数える
      return classifyWith(slug, eff, results);
    };
    const counts = { supported: 0, beta: 0, unsupported: 0, error: 0 };
    for (const e of eff) counts[clsOf(e.slug)]++;
    const rowFor = (e) => {
      const r = results[e.slug];
      const name = projects[e.slug] ? projects[e.slug].title : e.slug;
      const label = !r ? '取得エラー' : supportStatusLabel(r);
      const ver = r && r.supported && r.versionNumber ? ` ${esc(r.versionNumber)}` : '';
      return `<div class="preset-import-row"><div class="rname">${esc(name)} <span class="rmeta">${esc(label)}${ver}</span></div></div>`;
    };
    box.innerHTML = `<p class="note">Minecraft ${esc(version)} / ${esc(loaderLabel(loader))} では、対応済み ${counts.supported}件・備考あり ${counts.beta}件・未対応 ${counts.unsupported}件${counts.error ? `・取得エラー ${counts.error}件` : ''}（全${eff.length}件）です。今の対象は変わっていません。</p>`
      + `<div class="preset-import-list">${eff.map(rowFor).join('')}</div>`;
    runBtn.disabled = false;
    ov.querySelector('#trialVersion').disabled = false;
    ov.querySelector('#trialLoader').disabled = false;
  });
  ov.querySelector('#trialVersion').focus({ preventScroll: true });
}
if (els.trialCheckBtn) els.trialCheckBtn.addEventListener('click', trialCheckFlow);
const depGraphBtn = $('depGraphBtn');
if (depGraphBtn) depGraphBtn.addEventListener('click', openDepGraph);
const migrationBtn = $('migrationBtn');
if (migrationBtn) migrationBtn.addEventListener('click', openMigrationAssist);
const compareRunBtn = $('compareRunBtn');
if (compareRunBtn) compareRunBtn.addEventListener('click', async () => {
  const a = presetById(comparePresetA);
  const b = presetById(comparePresetB);
  const startA = comparePresetA;
  const startB = comparePresetB;
  if (a && b) {
    const slugs = [...new Set([...effectiveMods(a), ...effectiveMods(b)].map((e) => e.slug))];
    await runLimited(slugs, 6, (slug) => fetchProject(slug).catch(() => null));
  }
  if (comparePresetA !== startA || comparePresetB !== startB) return; // 選択変更後の案内を上書きしない
  renderCompareResult();
});
const compareSelA = $('comparePresetA');
if (compareSelA) compareSelA.addEventListener('change', () => { comparePresetA = compareSelA.value; renderCompareControls(); const b = $('compareResult'); if (b && state.presets.length >= 2) b.innerHTML = '<p class="note">「比較する」を押すと、選んだ2つのプリセットの違いを表示します。</p>'; });
const compareSelB = $('comparePresetB');
if (compareSelB) compareSelB.addEventListener('change', () => { comparePresetB = compareSelB.value; renderCompareControls(); const b = $('compareResult'); if (b && state.presets.length >= 2) b.innerHTML = '<p class="note">「比較する」を押すと、選んだ2つのプリセットの違いを表示します。</p>'; });
/* 取得エラー・再確認エラーになった分だけを再チェックする */
let recheckingErrors = false;
async function recheckErrorMods() {
  if (recheckingErrors || checkingAll || checkingAllPresets) return;
  const preset = activePreset();
  if (!preset) { showModUpdateToast(['プリセットを選択してください']); return; }
  if (resultsStale()) {
    showModUpdateToast([`表示中は前回（${resultsTargetLabel()}）の結果です。現在の対象で「チェック」してからお試しください`]);
    return;
  }
  const eff = effectiveMods(preset);
  const targets = eff.filter((e) => { const r = resultFor(e.slug); return r && (r.error || r.stale); });
  const prevClass = {};
  for (const e of targets) {
    const r = resultFor(e.slug);
    prevClass[e.slug] = r && r.error ? 'unchecked' : classify(e.slug, eff);
  }
  if (!targets.length) { showModUpdateToast(['取得エラーのMODはありません']); return; }
  recheckingErrors = true;
  if (els.recheckErrorsBtn) els.recheckErrorsBtn.disabled = true;
  const target = { version: state.version, loader: state.loader };
  let fixed = 0;
  let stillError = 0;
  try {
    await runLimited(targets, 6, async (e) => {
      try {
        state.results.bySlug[e.slug] = await checkOne(e.slug, target);
        fixed++;
      } catch {
        const prev = state.results.bySlug[e.slug];
        if (prev && !prev.error) state.results.bySlug[e.slug] = Object.assign({}, prev, { stale: true });
        stillError++;
      }
    });
    if (fixed) state.results.checkedAt = Date.now();
    // 前回結果のまま (stale) だった分が対応していたら、通常チェックと同じく知らせる
    const lines = [];
    const historyTexts = [];
    if (state.notify.enabled && state.notify.supported) {
      const names = targets.filter((e) => prevClass[e.slug] === 'unsupported'
        && ['supported', 'beta'].includes(classify(e.slug, eff)) && modNotifyEnabled(e.slug))
        .map((e) => (projects[e.slug] ? projects[e.slug].title : e.slug));
      if (names.length) {
        lines.push(`${icon('party')} ${names.map(esc).join('、')} が対応しました！`);
        historyTexts.push(`🎉 ${names.join('、')} が対応しました！`);
      }
    }
    if (historyTexts.length) recordNotifyHistory(historyTexts);
    // 一括チェック側の比較基準も進める
    const snap = Object.assign(Object.create(null), state.allCheckSnapshot || {});
    for (const e of eff) {
      const r = resultFor(e.slug);
      if (r && !r.error) snap[preset.id + '|' + target.version + '|' + target.loader + '|' + e.slug] = { cls: classify(e.slug, eff), version: r.versionNumber || null };
    }
    state.allCheckSnapshot = snap;
    save();
    renderList();
    renderHome();
    showModUpdateToast([...lines, stillError
      ? `${fixed}件を確認できました。${stillError}件はまだ取得エラーです`
      : `取得エラーだった${fixed}件を再チェックしました`]);
  } finally {
    recheckingErrors = false;
    if (els.recheckErrorsBtn) els.recheckErrorsBtn.disabled = false;
    if (typeof maybeRunPendingAutoRecheck === 'function') maybeRunPendingAutoRecheck();
  }
}
if (els.recheckErrorsBtn) els.recheckErrorsBtn.addEventListener('click', recheckErrorMods);

/* 一括ダウンロード (クライアント側ZIP) */
let bundleAbort = null; // 中止ボタン用
if (els.bundleIncludeDeps) els.bundleIncludeDeps.addEventListener('change', () => {
  state.bundleIncludeDeps = els.bundleIncludeDeps.checked;
  save();
});
if (els.bundleOnlyNotInstalled) els.bundleOnlyNotInstalled.addEventListener('change', () => {
  state.bundleOnlyNotInstalled = els.bundleOnlyNotInstalled.checked;
  save();
});
if (els.bundleCancelBtn) els.bundleCancelBtn.addEventListener('click', () => {
  if (bundleAbort) bundleAbort.abort();
});
els.bundleBtn.addEventListener('click', async () => {
  if (bundling) return;
  els.bundleNote.classList.remove('bundle-done');
  if (checkingAll) { els.bundleNote.textContent = 'チェック中です。終わってからダウンロードしてください。'; return; }
  const preset = activePreset();
  if (!preset) { els.bundleNote.textContent = 'プリセットを選択してください。'; return; }
  if (resultsStale()) {
    const msg = `表示中は前回（${resultsTargetLabel()}）の結果です。現在の対象で「チェック」してからダウンロードしてください。`;
    els.bundleNote.textContent = msg;
    showModUpdateToast([esc(msg)]);
    return;
  }
  const eff = effectiveMods(preset);
  // 取得中にプリセットや対象を切り替えても、ZIP名・README・注記が
  // 開始時点の内容とずれないよう、必要な値を先に固定する
  const bundlePresetName = preset.name;
  const bundleVersion = state.version;
  const bundleLoader = state.loader;
  // ベータ版対応も使えるので一括ダウンロードに含める。
  // 取得エラーで再確認できていない前回結果 (stale) は、古いファイルの
  // 可能性があるため含めない
  const staleExcluded = eff.filter((e) => {
    const r = resultFor(e.slug);
    return r && r.stale && ['supported', 'beta'].includes(classify(e.slug, eff));
  }).length;
  const onlyNotInstalled = state.bundleOnlyNotInstalled === true;
  const isFresh = (e) => !!(e.owner.notInstalled && e.owner.notInstalled[e.slug]);
  const toTarget = (slug, name, extraNote) => {
    const r = resultFor(slug);
    return {
      slug,
      name: name || (projects[slug] && projects[slug].title) || slug,
      projectId: projects[slug] ? projects[slug].id : null,
      deps: Array.isArray(r.deps) ? r.deps : [],
      file: r.file,
      note: (extraNote || '') + (r.parentOnly ? `（親バージョン ${r.parentVersion} 向け）` : (isBetaResult(r) ? `（${versionTypeLabel(r.versionType)}）` : '')),
    };
  };
  const targets = eff
    .filter((e) => ['supported', 'beta'].includes(classify(e.slug, eff)) && resultFor(e.slug) && !resultFor(e.slug).stale && resultFor(e.slug).file)
    .filter((e) => !onlyNotInstalled || isFresh(e))
    .map((e) => toTarget(e.slug, null, ''));
  // 前提MODも含める: プリセット外の前提MOD (チェック済みの分) を足す。
  // 「未導入だけ」のときは、未導入MODの前提だけを対象にする
  if (state.bundleIncludeDeps === true) {
    const baseEff = onlyNotInstalled ? eff.filter(isFresh) : eff;
    const inTargets = new Set(targets.map((t) => t.slug));
    for (const pre of prerequisiteMods(baseEff)) {
      if (inTargets.has(pre.slug)) continue;
      const r = resultFor(pre.slug);
      if (!r || r.error || r.stale || !r.supported || !r.file) continue;
      inTargets.add(pre.slug);
      targets.push(toTarget(pre.slug, pre.name, '（前提MOD）'));
    }
  }
  if (!targets.length) {
    showModUpdateToast(['ダウンロードできるMODがありません。先に「チェック」してください']);
    els.bundleNote.textContent = (onlyNotInstalled
      ? 'ダウンロードできる「未導入」の対応済み・備考ありMODがありません（先にチェックしてください）。'
      : 'ダウンロードできる対応済み・備考ありMODがありません（先にチェックしてください）。')
      + (staleExcluded ? `取得エラーで再確認できていない ${staleExcluded} 件は、前回結果のため含めていません。もう一度チェックしてください。` : '');
    return;
  }
  bundling = true;
  els.bundleBtn.disabled = true;
  bundleAbort = new AbortController();
  if (els.bundleCancelBtn) els.bundleCancelBtn.hidden = false;
  let bundleCancelled = false;
  try {
  const entries = [];
  const failed = [];
  const usedNames = new Set(['readme.txt']);
  const enc = new TextEncoder();
  for (let i = 0; i < targets.length; i++) {
    if (bundleAbort.signal.aborted) { bundleCancelled = true; break; }
    const e = targets[i];
    const f = e.file;
    els.bundleNote.textContent = `取得中 (${i + 1}/${targets.length}): ${f.filename}`;
    const ctrl = new AbortController();
    const onBundleAbort = () => ctrl.abort();
    bundleAbort.signal.addEventListener('abort', onBundleAbort, { once: true });
    const timer = setTimeout(() => ctrl.abort(), 60000);
    try {
      if (!/^https:\/\/cdn\.modrinth\.com\//.test(String(f.url || ''))) throw new Error('unexpected download url');
      const res = await fetch(f.url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(String(res.status));
      // ZIP内で同名になると解凍時に上書きされてしまうため、重なったら番号を付ける。
      // パス区切りが混ざっていたらフォルダとして展開されないよう平らにする
      let entryName = String(f.filename || (e.slug + '.jar')).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').normalize('NFC');
      // Windowsのパス長制限で展開できなくならないよう、拡張子を残して詰める
      if (Array.from(entryName).length > 120) {
        const dot0 = entryName.lastIndexOf('.');
        const ext0 = dot0 > 0 ? entryName.slice(dot0) : '';
        entryName = Array.from(entryName.slice(0, dot0 > 0 ? dot0 : undefined)).slice(0, 120 - ext0.length).join('') + ext0;
      }
      // Windowsで展開すると末尾の空白・ピリオドが落ちて同名化したり、
      // CON等の予約名は作れなかったりするため、先に避ける
      entryName = entryName.replace(/[.\s]+(\.[^.]*)$/, '$1').replace(/[.\s]+$/, '');
      if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(entryName)) entryName = '_' + entryName;
      if (!entryName) entryName = e.slug + '.jar';
      if (usedNames.has(entryName.toLowerCase())) {
        const dot = entryName.lastIndexOf('.');
        const stem = dot > 0 ? entryName.slice(0, dot) : entryName;
        const ext = dot > 0 ? entryName.slice(dot) : '';
        let n = 2;
        while (usedNames.has(`${stem} (${n})${ext}`.toLowerCase())) n++;
        entryName = `${stem} (${n})${ext}`;
      }
      usedNames.add(entryName.toLowerCase());
      entries.push({ name: entryName, data: new Uint8Array(await res.arrayBuffer()), note: e.note, slug: e.slug, projectId: e.projectId, deps: e.deps });
    } catch {
      if (bundleAbort.signal.aborted) { bundleCancelled = true; break; }
      failed.push(e.name);
    } finally {
      clearTimeout(timer);
      bundleAbort.signal.removeEventListener('abort', onBundleAbort);
    }
  }
  if (bundleCancelled) {
    els.bundleNote.textContent = '一括ダウンロードを中止しました。ZIPは作っていません。';
    return;
  }
  if (!entries.length) {
    els.bundleNote.textContent = 'MODを取得できませんでした。通信状態を確認して、もう一度試してください。'
      + (failed.length ? ` 失敗: ${failed.join(', ')}` : '');
    return;
  }
  // 前提MODがプリセットに無い・再確認エラーで除かれた・取得に失敗した場合は
  // 本体だけZIPに入ってしまうため、不足分を知らせる (既にmodsフォルダに
  // 入れている場合もあるので、ダウンロード自体は止めない)
  const downloadedIds = new Set(entries.map((x) => x.projectId).filter(Boolean));
  const downloadedSlugs = new Set(entries.map((x) => x.slug).filter(Boolean));
  const missingDepNames = [];
  const seenDepIds = new Set();
  for (const x of entries) {
    for (const d of x.deps || []) {
      if (!d.id || downloadedIds.has(d.id) || (d.slug && downloadedSlugs.has(d.slug)) || seenDepIds.has(d.id)) continue;
      seenDepIds.add(d.id);
      missingDepNames.push(d.name || d.id);
    }
  }
  const readme = [
    'MineModWatch 一括ダウンロード',
    `プリセット: ${bundlePresetName}`,
    `対象: Minecraft ${bundleVersion} / ${loaderLabel(bundleLoader)}`,
    `作成日時: ${new Date().toLocaleString('ja-JP')}`,
    '',
    '含まれるMOD:',
    ...entries.map((x) => '- ' + x.name + (x.note || '')),
    ...(missingDepNames.length ? ['', '注意: 次の前提MODはこのZIPに含まれていません（プリセットに追加してから、もう一度一括ダウンロードしてください）:', ...missingDepNames.map((s) => '- ' + s)] : []),
    ...(failed.length ? ['', '取得に失敗したMOD:', ...failed.map((s) => '- ' + s)] : []),
  ].join('\n');
  entries.push({ name: 'README.txt', data: enc.encode(readme) });
  const blob = zipStore(entries);
  const safeName = safeFileName(bundlePresetName);
  downloadBlob(blob, `${safeName}_mods_MC${bundleVersion}_${bundleLoader}.zip`);
  els.bundleNote.classList.add('bundle-done');
  els.bundleNote.textContent = `✅ ${entries.length - 1} 件をZIPにまとめました。` + (failed.length ? ` 失敗: ${failed.join('、')}` : '')
    + (missingDepNames.length ? ` 前提MOD「${missingDepNames.join('、')}」はZIPに含まれていません（プリセットに追加してから、もう一度一括ダウンロードしてください）。` : '')
    + (staleExcluded ? ` 取得エラーで再確認できていない ${staleExcluded} 件は含めていません（もう一度チェックしてください）。` : '');
  } catch {
    els.bundleNote.textContent = 'ZIPを作成できませんでした。もう一度試してください。';
  } finally {
    bundling = false;
    bundleAbort = null;
    if (els.bundleCancelBtn) els.bundleCancelBtn.hidden = true;
    els.bundleBtn.disabled = checkingAll;
  }
});

/* ================= v2.0: 全プリセット一括チェック ================= */
let checkingAllPresets = false;
function classifyWith(slug, eff, bySlug) {
  const r = Object.prototype.hasOwnProperty.call(bySlug, slug) ? bySlug[slug] : null;
  if (!r) return 'unchecked';
  if (r.error || !r.supported) return 'unsupported';
  // 前提未対応で使えない分は未対応に数える (前提の前提まで辿る)
  const blocked = (s, seen) => {
    const dr = Object.prototype.hasOwnProperty.call(bySlug, s) ? bySlug[s] : null;
    if (!dr) return false;
    if (dr.error || !dr.supported) return true;
    if (seen.has(s)) return false;
    seen.add(s);
    return (dr.deps || []).some((d) => {
      const depSlug = depEntrySlug(d, eff);
      return depSlug && blocked(depSlug, seen);
    });
  };
  for (const d of (r.deps || [])) {
    const depSlug = depEntrySlug(d, eff);
    if (depSlug && blocked(depSlug, new Set([slug]))) return 'unsupported';
  }
  return isBetaResult(r) ? 'beta' : 'supported';
}
function allCheckPanelHtml() {
  if (!hasPresets()) return '';
  const ac = state.allCheck;
  const rows = ac && Array.isArray(ac.presets) ? ac.presets.map((p) =>
    `<div class="preset-import-row"><div class="rname">${esc(p.name)} <span class="rmeta">${esc(p.target)}</span></div>`
    + `<div class="rmeta">対応済み ${p.supported}件・備考あり ${p.beta}件・未対応 ${p.unsupported}件（全${p.total}件）</div></div>`).join('') : '';
  const lines = ac && Array.isArray(ac.lines) && ac.lines.length
    ? `<div class="all-check-lines">${ac.lines.map((l) => `<p class="note">${esc(l)}</p>`).join('')}</div>` : '';
  return `<section class="panel all-check-panel">
      <h2 class="section-title">${icon('refresh', 'ic ic-title')}全プリセット一括チェック</h2>
      <p class="note">すべてのプリセットをまとめてチェックして、対応が増えたMODや新しいバージョンが出たMODをお知らせします。開いたときに前回から6時間以上経っていれば自動でも確認します。</p>
      ${ac && ac.checkedAt ? `<p class="note">前回の一括チェック: ${esc(new Date(ac.checkedAt).toLocaleString('ja-JP'))}（${esc(relativeTimeLabel(ac.checkedAt))}）${ac.errors ? `・取得エラー ${ac.errors}件` : ''}</p>` : '<p class="note">まだ一括チェックしていません。</p>'}
      ${lines}${rows ? `<div class="preset-import-list">${rows}</div>` : ''}
      <div class="home-hero-btns"><button class="btn btn-green" data-all-check="1" ${checkingAllPresets ? 'disabled' : ''}>${icon('refresh')}${checkingAllPresets ? '一括チェック中…' : '全プリセットをチェック'}</button></div>
    </section>`;
}
async function checkAllPresets(auto) {
  if (checkingAllPresets || checkingAll || recheckingErrors) {
    if (!auto) showModUpdateToast(['チェック中です。終わってからもう一度押してください']);
    return;
  }
  // 集計まで開始時点の対象・MOD構成で回す。チェック中にプリセットを
  // 編集・削除・対象変更されても、結果キーや比較基準がずれないようにする
  const targets = state.presets
    .filter((p) => p.version && effectiveMods(p).length)
    .map((p) => ({
      id: p.id, name: p.name, version: p.version, loader: p.loader,
      eff: effectiveMods(p).map((e) => ({ slug: e.slug })),
    }));
  if (!targets.length) {
    if (!auto) showModUpdateToast(['チェックできるプリセットがありません（プリセットとMOD、対象バージョンが必要です）']);
    return;
  }
  if (!navigator.onLine) {
    if (!auto) showModUpdateToast(['オフラインのため一括チェックできません']);
    return;
  }
  checkingAllPresets = true;
  state.allCheckLastAttemptAt = Date.now();
  renderHome();
  try {
    const jobs = new Map();
    for (const p of targets) {
      for (const e of p.eff) {
        const key = p.version + '|' + p.loader + '|' + e.slug;
        if (!jobs.has(key)) jobs.set(key, { key, slug: e.slug, target: { version: p.version, loader: p.loader } });
      }
    }
    await Promise.all([...new Set([...jobs.values()].map((j) => j.slug))]
      .map((slug) => fetchProject(slug).catch(() => null)));
    const results = {};
    let errors = 0;
    await runLimited([...jobs.values()], 6, async (job) => {
      try { results[job.key] = await checkOne(job.slug, job.target); }
      catch { errors++; results[job.key] = { supported: false, error: true, deps: [], versionNumber: null, versionType: null, file: null }; }
    });
    const prev = state.allCheckSnapshot || {};
    const nextSnapshot = {}; // 消えたプリセット・対象の古い記録は残さない
    const lines = [];
    const presetSummaries = [];
    for (const p of targets) {
      const eff = p.eff;
      const bySlug = {};
      for (const e of eff) bySlug[e.slug] = results[p.version + '|' + p.loader + '|' + e.slug];
      const counts = { supported: 0, beta: 0, unsupported: 0 };
      for (const e of eff) {
        const cls = classifyWith(e.slug, eff, bySlug);
        counts[cls === 'supported' ? 'supported' : cls === 'beta' ? 'beta' : 'unsupported']++;
        const key = p.id + '|' + p.version + '|' + p.loader + '|' + e.slug;
        const r = bySlug[e.slug];
        if (r && !r.error) {
          const before = prev[key];
          const name = projects[e.slug] ? projects[e.slug].title : e.slug;
          if (before && modNotifyEnabled(e.slug)) {
            if (before.cls === 'unsupported' && (cls === 'supported' || cls === 'beta') && state.notify.supported) {
              lines.push(`🎉 「${p.name}」の ${name} が対応しました！`);
            } else if (before.cls === 'beta' && cls === 'supported' && state.notify.supported) {
              lines.push(`🎉 「${p.name}」の ${name} が対応済みになりました！`);
            } else if (['supported', 'beta'].includes(before.cls) && ['supported', 'beta'].includes(cls)
              && before.version && r.versionNumber && before.version !== r.versionNumber && state.notify.updated) {
              lines.push(`🔄 「${p.name}」の ${name} が更新されました（${before.version} → ${r.versionNumber}）`);
            }
          }
          nextSnapshot[key] = { cls, version: r.versionNumber || null };
        } else if (prev[key]) {
          // 取得エラー分は前回の比較基準を残す (消すと次回成功時に
          // 「対応しました」通知が1回分飛んでしまう)
          nextSnapshot[key] = prev[key];
        }
      }
      presetSummaries.push({
        name: p.name, total: eff.length, ...counts,
        target: `Minecraft ${p.version} / ${loaderLabel(p.loader)}`,
      });
    }
    const seenLineKeys = new Set();
    const dedupedLines = lines.filter((l) => {
      const key = l.replace(/^[^「]*「[^」]*」の /, '');
      if (seenLineKeys.has(key)) return false;
      seenLineKeys.add(key);
      return true;
    });
    lines.length = 0; lines.push(...dedupedLines);
    const succeeded = jobs.size - errors;
    // 取得エラーが半分を超えたら、前回の集計と自動再試行の基準時刻を残す
    // (1件だけ成功した結果で上書きして6時間再試行しなくなるのを防ぐ)
    const mostlyFailed = succeeded <= 0 || errors > jobs.size / 2;
    if (succeeded > 0) state.allCheckSnapshot = nextSnapshot;
    if (!mostlyFailed) {
      state.allCheck = { checkedAt: Date.now(), presets: presetSummaries, lines: lines.slice(0, 20), errors };
      // 選択中プリセットの通常チェック結果も進め、同じ変化を二重に通知しない
      const active = activePreset();
      const activeTarget = targets.find((p) => active && p.id === active.id
        && p.version === state.version && p.loader === state.loader);
      if (activeTarget && hasResults() && state.results.target === state.version + '|' + state.loader) {
        for (const e of activeTarget.eff) {
          const r = results[activeTarget.version + '|' + activeTarget.loader + '|' + e.slug];
          if (r && !r.error) state.results.bySlug[e.slug] = r;
        }
        state.results.checkedAt = Date.now();
      }
    } else if (!auto) {
      showModUpdateToast(['取得エラーが多かったため、一括チェックの結果は前回のままにしました。通信状態を確認してもう一度お試しください']);
    }
    if (mostlyFailed) { save(); renderHome(); return; }
    if (lines.length) recordNotifyHistory(lines);
    save();
    renderHome();
    if (lines.length && state.notify.enabled) showModUpdateToast(lines.map(esc));
    else if (!auto) showModUpdateToast([`全プリセットのチェックが終わりました（${targets.length}プリセット${errors ? `・取得エラー ${errors}件` : ''}）`]);
  } catch {
    if (!auto) showModUpdateToast(['一括チェックを完了できませんでした。もう一度お試しください']);
  } finally {
    checkingAllPresets = false;
    renderHome();
    if (typeof maybeRunPendingAutoRecheck === 'function') maybeRunPendingAutoRecheck();
  }
}

/* ================= v2.0: 前提MODの関係 ================= */
async function openDepGraph() {
  const preset = activePreset();
  if (!preset) { showModUpdateToast(['プリセットを選択してください']); return; }
  const eff = effectiveMods(preset);
  if (!eff.length) { showModUpdateToast(['このプリセットにはMODがありません']); return; }
  if (!eff.some((e) => resultFor(e.slug))) {
    showModUpdateToast(['先に「チェック」してください。前提MODの関係はチェック結果から表示します']);
    return;
  }
  const nameOf = (slug) => (projects[slug] ? projects[slug].title : slug);
  const missingAll = new Map();
  const rows = eff.map((e) => {
    const r = resultFor(e.slug);
    if (!r || r.error) {
      return `<div class="preset-import-row"><div class="rname">${esc(nameOf(e.slug))}</div><div class="rmeta">未確認（このMODのチェック結果がありません）</div></div>`;
    }
    const deps = Array.isArray(r.deps) ? r.deps : [];
    if (!deps.length) {
      return `<div class="preset-import-row"><div class="rname">${esc(nameOf(e.slug))}</div><div class="rmeta">前提MODはありません</div></div>`;
    }
    const w = depStatus(e.slug, eff);
    const missingIds = new Set(w.missing.map((d) => d.id));
    const blockedIds = new Set(w.blocked.map((d) => d.id));
    for (const d of w.missing) if (d.slug) missingAll.set(d.slug, d);
    const chips = deps.map((d) => {
      const stateLabel = missingIds.has(d.id) ? '足りない' : blockedIds.has(d.id) ? '入っているが未対応' : '入っている';
      const cls = missingIds.has(d.id) ? 'dep-chip-missing' : blockedIds.has(d.id) ? 'dep-chip-blocked' : 'dep-chip-ok';
      return `<span class="dep-chip ${cls}">${esc(d.name)}（${stateLabel}）</span>`;
    }).join(' ');
    return `<div class="preset-import-row"><div class="rname">${esc(nameOf(e.slug))} <span class="rmeta">→ 前提</span></div><div class="dep-chips">${chips}</div></div>`;
  }).join('');
  const missingBtns = [...missingAll.values()].map((d) =>
    `<button type="button" class="btn btn-small" data-dep-graph-add="${esc(d.slug)}">${icon('plus')}${esc(d.name)}を追加</button>`).join('');
  const ov = openOverlay(`
    <h3>${icon('branch')}前提MODの関係</h3>
    <p class="note">プリセット「${esc(preset.name)}」の各MODが、どの前提MODを必要とするかの一覧です。「足りない」前提があると、そのMODは起動できません。${state.results && state.results.target !== preset.version + '|' + preset.loader ? '表示は前回チェックした対象の結果です。対象を変えたあとは、もう一度チェックしてください。' : ''}</p>
    ${missingAll.size ? `<p class="note check-stale">足りない前提MODが ${missingAll.size} 件あります。下のボタンでまとめて追加できます。</p><div class="card-btns dep-add-btns">${missingBtns}</div>` : '<p class="note">足りない前提MODはありません。</p>'}
    <div class="preset-import-list dep-graph-list">${rows}</div>
    <div class="overlay-btns"><button type="button" class="btn btn-green" id="ovOk">${icon('check')}閉じる</button></div>`);
  ov.querySelector('#ovOk').addEventListener('click', closeOverlay);
  ov.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-dep-graph-add]');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    const res = await addModToPreset(preset, btn.dataset.depGraphAdd, {});
    if (res === 'added' || res === 'exists') {
      save(); refreshPresetViews();
      // 取得中にこの画面を閉じて別の画面を開いていたら、そちらは閉じない
      if (document.body.contains(ov)) closeOverlay();
      showModUpdateToast(['前提MODを追加しました。もう一度チェックすると関係が更新されます']);
    } else {
      btn.disabled = false;
      btn.focus({ preventScroll: true });
      showModUpdateToast(['追加できませんでした。通信状態を確認してください']);
    }
  });
  ov.querySelector('#ovOk').focus({ preventScroll: true });
}

/* ================= v2.0: バージョン移行アシスト ================= */
async function openMigrationAssist() {
  const preset = activePreset();
  if (!preset) { showModUpdateToast(['プリセットを選択してください']); return; }
  const eff = effectiveMods(preset);
  if (!eff.length) { showModUpdateToast(['このプリセットにはMODがありません']); return; }
  const all = gameVersions.length ? gameVersions : (preset.version ? [preset.version] : []);
  const newer = all.filter((v) => compareGameVersions(v, preset.version) > 0);
  const ov = openOverlay(`
    <h3>${icon('arrow_up')}バージョン移行アシスト</h3>
    <p class="note">プリセット「${esc(preset.name)}」（今は Minecraft ${esc(preset.version || '…')} / ${esc(loaderLabel(preset.loader))}）が、新しいMinecraftへ移れるかを確認します。今の対象は変わりません。</p>
    ${newer.length ? `<div class="target-selects"><label>${icon('tag', 'ic ic-sm')}移行先のMinecraft
      <select id="migrationVersion" aria-label="移行先のMinecraftバージョン">${versionOptionsHtml(newer, newer[newer.length - 1])}</select></label></div>
    <div id="migrationResult" aria-live="polite"><p class="note">移行先を選んで「移行状況を確認」を押してください。</p></div>`
    : '<p class="note">今の対象より新しいMinecraftバージョンは、まだ一覧にありません。すでに最新に近い状態です。</p>'}
    <div class="overlay-btns">
      <button type="button" class="btn" id="ovCancel">${icon('cross')}閉じる</button>
      ${newer.length ? `<button type="button" class="btn btn-green" id="migrationRun">${icon('refresh')}移行状況を確認</button>` : ''}
    </div>`);
  ov.querySelector('#ovCancel').addEventListener('click', closeOverlay);
  const runBtn = ov.querySelector('#migrationRun');
  if (!runBtn) { ov.querySelector('#ovCancel').focus({ preventScroll: true }); return; }
  runBtn.addEventListener('click', async () => {
    const version = ov.querySelector('#migrationVersion').value;
    const box = ov.querySelector('#migrationResult');
    if (!version) return;
    runBtn.disabled = true;
    box.innerHTML = `<p class="note">確認中…（全${eff.length}件）</p>`;
    const target = { version, loader: preset.loader };
    const results = {};
    let errors = 0;
    await runLimited(eff, 6, async (e) => {
      try { results[e.slug] = await checkOne(e.slug, target); }
      catch { errors++; results[e.slug] = null; }
    });
    if (!document.body.contains(box)) return;
    const clsOf = (slug) => {
      const r = results[slug];
      if (!r) return 'error';
      // 本チェックと同じく、前提MODが未対応なら使えないものとして数える
      return classifyWith(slug, eff, results);
    };
    const counts = { supported: 0, beta: 0, unsupported: 0, error: 0 };
    for (const e of eff) counts[clsOf(e.slug)]++;
    const usable = counts.supported + counts.beta;
    const pct = eff.length ? Math.round((usable / eff.length) * 100) : 0;
    const nameOf = (slug) => (projects[slug] ? projects[slug].title : slug);
    const listFor = (cls, label) => {
      const items = eff.filter((e) => clsOf(e.slug) === cls);
      if (!items.length) return '';
      return `<h4 class="section-subtitle">${label}（${items.length}件）</h4><div class="preset-import-list">`
        + items.map((e) => {
          const r = results[e.slug];
          const ver = r && r.supported && r.versionNumber ? ` ${esc(r.versionNumber)}` : '';
          return `<div class="preset-import-row"><div class="rname">${esc(nameOf(e.slug))} <span class="rmeta">${esc(r ? supportStatusLabel(r) : '取得エラー')}${ver}</span></div></div>`;
        }).join('') + '</div>';
    };
    box.innerHTML = `<p class="note">Minecraft ${esc(version)} へは <b>${usable} / ${eff.length} 件（${pct}%）</b> が移行できます。対応済み ${counts.supported}件・備考あり ${counts.beta}件・未対応 ${counts.unsupported}件${counts.error ? `・取得エラー ${counts.error}件` : ''}です。</p>`
      + `<div class="xpbar"><div class="xpbar-fill" style="transform:scaleX(${pct / 100})"></div><div class="xpbar-ticks">${Array.from({ length: Math.max(eff.length, 1) }, () => '<i></i>').join('')}</div></div>`
      + listFor('unsupported', 'まだ移行できないMOD')
      + listFor('beta', '備考ありで移行できるMOD')
      + listFor('supported', '移行できるMOD')
      + listFor('error', '確認できなかったMOD')
      + `<div class="overlay-btns" style="justify-content:flex-start"><button type="button" class="btn" id="migrationSwitch">${icon('arrow_up')}プリセットの対象を Minecraft ${esc(version)} に切り替える</button></div>`;
    const switchBtn = box.querySelector('#migrationSwitch');
    if (switchBtn) {
      const wrap = switchBtn.parentElement;
      const showSwitchButton = () => {
        wrap.innerHTML = `<button type="button" class="btn" id="migrationSwitch">${icon('arrow_up')}プリセットの対象を Minecraft ${esc(version)} に切り替える</button>`;
        const again = wrap.querySelector('#migrationSwitch');
        again.addEventListener('click', showSwitchConfirm);
        again.focus({ preventScroll: true });
      };
      const showSwitchConfirm = () => {
        // 確認は同じ画面の中で行う (別ダイアログに置き換えると、やめたときに
        // 移行結果ごと消えて確認し直しになるため)
        const current = presetById(preset.id);
        if (!current) { showModUpdateToast(['プリセットが削除されているため、切り替えできません']); return; }
        wrap.innerHTML = `<p class="note" style="width:100%">プリセット「${esc(current.name)}」の対象を Minecraft ${esc(version)} / ${esc(loaderLabel(current.loader))} に切り替えますか？${presetChain(current).length > 1 || descendantsOf(current.id).length ? '派生関係にあるプリセットも一緒に切り替わります。' : ''}</p>`
          + '<button type="button" class="btn" id="migrationSwitchCancel">やめる</button>'
          + '<button type="button" class="btn btn-green" id="migrationSwitchOk">切り替える</button>';
        const cancelBtn = wrap.querySelector('#migrationSwitchCancel');
        cancelBtn.focus({ preventScroll: true });
        cancelBtn.addEventListener('click', showSwitchButton);
        wrap.querySelector('#migrationSwitchOk').addEventListener('click', () => {
          const latest = presetById(preset.id);
          if (!latest) { showModUpdateToast(['プリセットが削除されているため、切り替えできません']); closeOverlay(); return; }
          closeOverlay();
          if (state.activeId !== latest.id) setActivePreset(latest.id);
          state.version = version;
          state.loader = latest.loader;
          if (els.version) els.version.value = version;
          onTargetChanged();
        });
      };
      switchBtn.addEventListener('click', showSwitchConfirm);
    }
    runBtn.disabled = false;
    runBtn.focus({ preventScroll: true });
  });
  const sel = ov.querySelector('#migrationVersion');
  if (sel) sel.focus({ preventScroll: true });
}

/* ================= v2.0: プリセット比較 ================= */
let comparePresetA = '';
let comparePresetB = '';
function renderCompareControls() {
  const selA = $('comparePresetA');
  const selB = $('comparePresetB');
  const box = $('compareResult');
  if (!selA || !selB || !box) return;
  const ids = state.presets.map((p) => p.id);
  if (!ids.includes(comparePresetA)) comparePresetA = state.activeId || ids[0] || '';
  if (!ids.includes(comparePresetB) || comparePresetB === comparePresetA) {
    comparePresetB = ids.find((id) => id !== comparePresetA) || '';
  }
  const options = (selected) => state.presets.map((p) =>
    `<option value="${esc(p.id)}"${p.id === selected ? ' selected' : ''}>${esc(p.name)}（全 ${effectiveMods(p).length} MOD）</option>`).join('');
  selA.innerHTML = options(comparePresetA);
  selB.innerHTML = options(comparePresetB);
  selA.value = comparePresetA;
  selB.value = comparePresetB;
  const btn = $('compareRunBtn');
  if (btn) btn.disabled = state.presets.length < 2;
  if (state.presets.length < 2) {
    box.innerHTML = '<p class="note">比較するにはプリセットが2つ以上必要です。上の「プリセットを追加」から作れます。</p>';
  }
}
function renderCompareResult() {
  const box = $('compareResult');
  const a = presetById(comparePresetA);
  const b = presetById(comparePresetB);
  if (!box) return;
  if (!a || !b) { box.innerHTML = '<p class="note">比較するプリセットを2つ選んでください。</p>'; return; }
  if (a.id === b.id) { box.innerHTML = '<p class="note">同じプリセット同士は比較できません。別のプリセットを選んでください。</p>'; return; }
  const effA = effectiveMods(a);
  const effB = effectiveMods(b);
  const setA = new Set(effA.map((e) => e.slug));
  const setB = new Set(effB.map((e) => e.slug));
  const nameOf = (slug) => (projects[slug] ? projects[slug].title : slug);
  const listHtml = (title, slugs) => `<h4 class="section-subtitle">${esc(title)}（${slugs.length}件）</h4>`
    + (slugs.length
      ? `<div class="preset-import-list">${slugs.map((slug) =>
        `<div class="preset-import-row"><div class="rname">${esc(nameOf(slug))} <span class="rmeta">${esc(slug)}</span></div></div>`).join('')}</div>`
      : '<p class="note">ありません。</p>');
  const onlyA = [...setA].filter((s) => !setB.has(s));
  const onlyB = [...setB].filter((s) => !setA.has(s));
  const common = [...setA].filter((s) => setB.has(s));
  box.innerHTML = `<p class="note">「${esc(a.name)}」（${esc(presetTargetLabel(a))}）と「${esc(b.name)}」（${esc(presetTargetLabel(b))}）の比較です。派生元から継承しているMODも含みます。</p>`
    + listHtml(`「${a.name}」だけにあるMOD`, onlyA)
    + listHtml(`「${b.name}」だけにあるMOD`, onlyB)
    + listHtml('両方にあるMOD', common);
}

/* ================= v2.0: おすすめのパーソナライズ ================= */
const REC_GENRES = [
  ['軽量化', /軽く|軽量|FPS|メモリ|最適化|描画負荷|省電力|カクつき|処理落ち|チャンク生成|通信を軽く/],
  ['地図・探索', /マップ|地図|探索|迷子|座標|湧き|地形|遠征/],
  ['見た目・演出', /見た目|景色|テクスチャ|シェーダー|雲|アニメーション|粒子|葉|スキン|モデル|演出/],
  ['音', /音|足音|反響|環境音|効果音/],
  ['建築・技術', /建築|設計図|装置|機械|工場|自動化|検証|投影|整地|湧き潰し/],
  ['便利操作', /整理|インベントリ|クラフト|レシピ|検索|キー|マウス|移動|運搬|バックパック|ワープ|取引|耐久/],
  ['情報表示', /表示|情報|統計|進捗|デバッグ|正体|状態|満腹|顔を表示/],
];
const REC_GENRE_BY_SLUG = {
  worldedit: '建築・技術', carpet: '建築・技術', create: '建築・技術',
  sodium: '軽量化', lithium: '軽量化', iris: '見た目・演出',
  'xaeros-minimap': '地図・探索', journeymap: '地図・探索',
  appleskin: '情報表示', jade: '情報表示', wthit: '情報表示',
};
function recGenreOf(cand) {
  if (REC_GENRE_BY_SLUG[cand.slug]) return REC_GENRE_BY_SLUG[cand.slug];
  const text = (cand.desc || '') + (cand.merit || '');
  for (const [genre, re] of REC_GENRES) if (re.test(text)) return genre;
  return 'その他';
}
function recProfile() {
  const weights = {};
  const owned = new Set();
  for (const p of state.presets) for (const e of effectiveMods(p)) owned.add(e.slug);
  for (const slug of owned) {
    const cand = REC_CANDIDATES.find((c) => c.slug === slug);
    const genre = cand ? recGenreOf(cand) : REC_GENRE_BY_SLUG[slug];
    if (genre) weights[genre] = (weights[genre] || 0) + 1;
  }
  for (const slug of state.later || []) {
    const cand = REC_CANDIDATES.find((c) => c.slug === slug);
    if (cand) { const g = recGenreOf(cand); weights[g] = (weights[g] || 0) + 0.5; }
  }
  const top = Object.entries(weights).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([g]) => g);
  return { weights, top, ownedCount: owned.size };
}
function recProfileSig() {
  const { weights } = recProfile();
  return Object.entries(weights).sort().map(([g, w]) => g + ':' + w).join(',');
}
function updateRecPersonalNote() {
  const el = $('recPersonalNote');
  if (!el) return;
  const { top } = recProfile();
  el.textContent = top.length
    ? `あなたのプリセットの傾向（${top.join('・')}）に寄せて候補を選んでいます。候補リスト自体はアプリ内蔵のもので、対応しているものだけを表示します。`
    : 'プリセットにMODを入れると、入っているMODの傾向に寄せておすすめを選ぶようになります。';
}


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
  const daily = Array.from({ length: n }, (_, i) => REC_CANDIDATES[(start + i) % n]);
  // パーソナライズ: 入っているMODの傾向 (ジャンル) に合う候補を前に寄せる。
  // 日替わりの順序は同点のときの基準として残すので、毎日同じ顔ぶれにはならない
  const { weights } = recProfile();
  if (!Object.keys(weights).length) return daily;
  return daily
    .map((cand, i) => ({ cand, i, score: weights[recGenreOf(cand)] || 0 }))
    .sort((a, b) => (b.score - a.score) || (a.i - b.i))
    .map((x) => x.cand);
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
const recSupportCache = {}; // slug|version|loader -> {at, promise}
const REC_CACHE_TTL = 6 * 60 * 60 * 1000;
function checkRecSupport(slug, target) {
  const key = slug + '|' + recTargetKey(target);
  const cached = recSupportCache[key];
  if (cached && Date.now() - cached.at > REC_CACHE_TTL) delete recSupportCache[key];
  if (!recSupportCache[key]) {
    const promise = (async () => {
      const q = 'loaders=' + encodeURIComponent(JSON.stringify([target.loader]))
        + '&game_versions=' + encodeURIComponent(JSON.stringify([target.version]));
      const matched = await api(`/project/${encodeURIComponent(slug)}/version?${q}`);
      if (matched.length) return true;
      const parentVersion = parentGameVersion(target.version);
      if (!parentVersion) return false;
      const pq = 'loaders=' + encodeURIComponent(JSON.stringify([target.loader]))
        + '&game_versions=' + encodeURIComponent(JSON.stringify([parentVersion]));
      const parentMatched = await api(`/project/${encodeURIComponent(slug)}/version?${pq}`);
      return parentMatched.length > 0;
    })().catch((err) => {
      delete recSupportCache[key]; // 通信エラーは次回開いたときに再確認できるよう残さない
      throw err;
    });
    recSupportCache[key] = { at: Date.now(), promise };
  }
  return recSupportCache[key].promise;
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
  // 「興味なし」の組み合わせが変わったら選び直す
  const ownedSlugs = [...new Set(state.presets.flatMap((pr) => effectiveMods(pr).map((e) => e.slug)))].sort();
  const key = dayNum + '|' + targetKeys.join(',') + '|x:' + (state.notInterested || []).join(',') + '|p:' + recProfileSig() + '|o:' + ownedSlugs.join(',');
  const cached = recSelectionCache[key];
  // 通信エラーで候補を飛ばした結果は固定せず、次に開いたときに再確認する
  if (cached && !(cached.result && cached.result.errors)) return cached;
  if (cached) delete recSelectionCache[key];
  const entry = { key, promise: null, result: null };
  recSelectionCache[key] = entry;
  entry.promise = (async () => {
    let result;
    if (!targets.length) {
      result = { selected: [], checked: 0, errors: 0, targets, targetSource: source, noTarget: true };
    } else {
      const order = recCandidateOrder(dayNum, targetKeys)
        .filter((cand) => !(state.notInterested || []).includes(cand.slug) && !ownedSlugs.includes(cand.slug));
      const resolved = await resolveSupportedRecs(order, (cand) => recEligibleForTargets(cand, targets));
      result = { ...resolved, targets, targetSource: source, noTarget: false,
        ignoredCount: (state.notInterested || []).length, candidateCount: REC_CANDIDATES.length };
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
  if (result.selected.length >= 3) {
    return result.errors ? '一部の候補は対応状況を確認できませんでした。もう一度開くと再確認します。' : '';
  }
  const scope = result.targetSource === 'presets' ? 'どれかのプリセットの対象' : '現在の対象';
  if (!result.selected.length && result.errors) {
    return 'おすすめの対応状況を確認できませんでした。通信状態を確認して、もう一度開いてください。';
  }
  if (!result.selected.length) {
    // 「興味なし」で候補が尽きた場合は、戻し方も伝える
    if (result.ignoredCount && result.ignoredCount >= result.candidateCount) {
      return 'すべてのおすすめ候補が「興味なし」になっています。「あとで見る」画面の「興味なしにしたMOD」から戻せます。';
    }
    return `${scope}に対応しているおすすめ候補がありません。`
      + (result.ignoredCount ? '「興味なし」にしたMODは「あとで見る」画面から戻せます。' : '');
  }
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
          <span class="home-rec-text"><span class="home-rec-name">${esc(projects[c.slug] ? projects[c.slug].title : c.slug)}</span><span class="home-rec-desc" data-i18n-skip lang="ja">${esc(c.desc)}</span></span>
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
  const date = new Date(Date.UTC(y, m - 1, d));
  if (typeof currentLang === 'function' && currentLang() === 'en') {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' });
  }
  const dow = ['日', '月', '火', '水', '木', '金', '土'][date.getUTCDay()];
  return `${m}月${d}日（${dow}）`;
}
let recCache = {}; // slug|対象 -> {project, result|null, error, at}
const recDataInFlight = {};
async function ensureRecData(slug) {
  const target = { version: state.version, loader: state.loader };
  const key = slug + '|' + target.version + '|' + target.loader;
  // 通信エラーで確認できなかった分は固定せず、次に開いたときに再確認する。
  // 日付をまたいで開きっぱなしでも古い判定を使い続けないよう期限も付ける
  if (recCache[key] && !recCache[key].retryable && Date.now() - (recCache[key].at || 0) <= REC_CACHE_TTL) return recCache[key];
  if (recDataInFlight[key]) return recDataInFlight[key];
  recCache[key] = { project: null, result: null, loading: true, at: Date.now() };
  recDataInFlight[key] = (async () => {
    try {
      const project = await fetchProject(slug);
      let result = null;
      // バージョン未選択のまま問い合わせると「未対応」に見えてしまうので確認しない
      if (target.version) {
        try { result = await checkOne(slug, target); } catch { result = null; }
      }
      recCache[key] = { project, result, loading: false, retryable: !result, at: Date.now() };
    } catch {
      recCache[key] = { project: null, result: null, loading: false, error: true, retryable: true, at: Date.now() };
    } finally { delete recDataInFlight[key]; }
    return recCache[key];
  })();
  return recDataInFlight[key];
}
function recBadge(data) {
  if (!state.version) return '<span class="badge unknown">' + icon('warn') + 'Minecraftバージョン未選択</span>';
  if (!data || data.loading) return '<span class="badge unknown">' + icon('clock') + '確認中</span>';
  if (!data.result) return '<span class="badge unknown">' + icon('warn') + '確認できませんでした</span>';
  if (!data.result.supported) {
    return '<span class="badge ng">' + icon('cross') + `${esc(state.version)} / ${esc(loaderLabel(state.loader))} 未対応</span>`;
  }
  return isBetaResult(data.result)
    ? '<span class="badge beta">' + icon('warn') + `${esc(state.version)} / ${esc(loaderLabel(state.loader))} ${supportStatusLabel(data.result)}</span>`
    : '<span class="badge ok">' + icon('shield') + `${esc(state.version)} / ${esc(loaderLabel(state.loader))} 対応済み</span>`;
}
function recCard(cand, data, idx) {
  // 選定時に取得済みのプロジェクト情報があれば初回描画から使う
  // (確認完了まで名前がスラッグ・アイコンが灰色四角になるのを防ぐ)。
  // おすすめは最大3件で画面内に出るため、アイコンは遅延読み込みにしない
  const p = (data && data.project) || projects[cand.slug] || null;
  const name = p ? p.title : cand.slug;
  const iconUrl = modIconHtml(p && p.icon_url, name);
  const inLater = state.later.includes(cand.slug);
  const notInterested = (state.notInterested || []).includes(cand.slug);
  const active = activePreset();
  const inActive = !!(active && effectiveMods(active).some((e) => e.slug === cand.slug));
  return `<article class="card" data-rec-card="${esc(cand.slug)}" style="animation-delay:${idx * 40}ms">
    <div class="card-head">${iconUrl}
      <div><div class="name">${esc(name)}</div><div class="slug">${esc(cand.slug)}</div></div>
    </div>
    ${recBadge(data)}
    ${inActive ? `<div class="deps">${icon('check')}選択中プリセット「${esc(active.name)}」に入っています</div>` : ''}
    <p class="desc" data-i18n-skip lang="ja">${esc(cand.desc)}<br>${esc(cand.merit)}</p>
    <div class="card-btns">
      <a class="btn btn-small" href="https://modrinth.com/mod/${esc(cand.slug)}" target="_blank" rel="noopener" aria-label="「${esc(name)}」のModrinthページを開く">${icon('link')}Modrinth</a>
      <button class="btn btn-small ${inLater ? 'active-toggle' : ''}" data-later="${esc(cand.slug)}">${icon('eye')}${inLater ? 'あとで見るを外す' : 'あとで見る'}</button>
      <button class="btn btn-small" data-addrec="${esc(cand.slug)}">${icon('chest')}プリセットに追加</button>
      <button class="btn btn-small ${notInterested ? 'active-toggle' : ''}" data-not-interested="${esc(cand.slug)}" title="${notInterested ? '今後のおすすめに出るように戻します' : '今後のおすすめに出さないようにします'}">${icon('cross')}${notInterested ? '興味なしを戻す' : '興味なし'}</button>
    </div>
  </article>`;
}
const recRenderSeqByGrid = new WeakMap();
async function renderRecInto(gridEl, cands) {
  const seq = (recRenderSeqByGrid.get(gridEl) || 0) + 1;
  recRenderSeqByGrid.set(gridEl, seq);
  const key = targetKey();
  delete gridEl.dataset.recKey;
  gridEl.innerHTML = cands.map((c, i) => recCard(c, recCache[c.slug + '|' + key], i)).join('');
  await Promise.all(cands.map((c) => ensureRecData(c.slug)));
  // 表示切り替えや対象変更のあとに、古い結果で上書きしない
  if (seq !== recRenderSeqByGrid.get(gridEl) || key !== targetKey()) return;
  gridEl.innerHTML = cands.map((c, i) => recCard(c, recCache[c.slug + '|' + key], i)).join('');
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
  const badgeKey = targetKey();
  await Promise.all(result.selected.map((c) => ensureRecData(c.slug)));
  if (gridEl.dataset.recKey !== entry.key) return;
  // 確認中に対象が変わったら、新しい対象で描き直す (「確認中」のまま残さない)
  if (badgeKey !== targetKey()) { await renderRecSelectionInto(gridEl, dayNum); return; }
  gridEl.innerHTML = result.selected
    .map((c, i) => recCard(c, recCache[c.slug + '|' + targetKey()], i)).join('') + noteHtml;
}
let pastSel = null;   // {y,m,d}
let pastMonth = null; // {y,m}
async function renderRec() {
  syncRecTabLabel();
  updateRecPersonalNote();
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
    // 「興味なし」にしたMODは今日のおすすめから消えるため、
    // ここ（あとで見る画面）から戻せるよう一覧を出す
    const niCands = (state.notInterested || [])
      .map((slug) => REC_CANDIDATES.find((c) => c.slug === slug) || { slug, desc: '', merit: '' });
    if (els.notInterestedWrap) els.notInterestedWrap.hidden = niCands.length === 0;
    if (els.notInterestedGrid && niCands.length) await renderRecInto(els.notInterestedGrid, niCands);
  } else {
    if (!pastSel) pastSel = { ...t };
    // 開いたまま日付が変わるなどして選べる範囲 (今日までの2週間) から
    // 外れたら、範囲内に戻して表示する
    const todayNum = dayNumOf(t.y, t.m, t.d);
    const selNum = dayNumOf(pastSel.y, pastSel.m, pastSel.d);
    if (selNum > todayNum || selNum < todayNum - 13) {
      const clamped = new Date(Date.UTC(t.y, t.m - 1, t.d) - (selNum > todayNum ? 0 : 13) * 86400000);
      pastSel = { y: clamped.getUTCFullYear(), m: clamped.getUTCMonth() + 1, d: clamped.getUTCDate() };
      pastMonth = { y: pastSel.y, m: pastSel.m };
    }
    if (!pastMonth) pastMonth = { y: t.y, m: t.m };
    renderCalendar();
    els.pastDateTitle.textContent = fmtDate(pastSel.y, pastSel.m, pastSel.d) + 'のおすすめ';
    await renderRecSelectionInto(els.pastGrid, dayNumOf(pastSel.y, pastSel.m, pastSel.d));
  }
}
function renderCalendar() {
  const t = jstToday();
  const todayNum = dayNumOf(t.y, t.m, t.d);
  const { y, m } = pastMonth;
  const en = typeof currentLang === 'function' && currentLang() === 'en';
  els.calTitle.textContent = en
    ? new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    : `${y}年${m}月`;
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let html = (en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '月', '火', '水', '木', '金', '土'])
    .map((d) => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < firstDow; i++) html += '<button type="button" class="cal-day empty" disabled aria-hidden="true" tabindex="-1"></button>';
  for (let d = 1; d <= daysInMonth; d++) {
    const num = dayNumOf(y, m, d);
    const allowed = num <= todayNum && num >= todayNum - 13;
    const cls = ['cal-day', num === todayNum ? 'today' : '', pastSel && dayNumOf(pastSel.y, pastSel.m, pastSel.d) === num ? 'sel' : ''].join(' ');
    html += `<button type="button" class="${cls}" data-day="${d}" aria-label="${en ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) + (num === todayNum ? ' (today)' : '') : `${y}年${m}月${d}日${num === todayNum ? '（今日）' : ''}`}" ${pastSel && dayNumOf(pastSel.y, pastSel.m, pastSel.d) === num ? 'aria-pressed="true"' : 'aria-pressed="false"'} ${allowed ? '' : 'disabled'}>${d}</button>`;
  }
  els.calGrid.innerHTML = html;
  const minMonth = (() => { const dt = new Date(Date.UTC(t.y, t.m - 1, t.d) - 13 * 86400000); return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1 }; })();
  els.calPrev.disabled = y < minMonth.y || (y === minMonth.y && m <= minMonth.m);
  els.calNext.disabled = y > t.y || (y === t.y && m >= t.m);
}
els.calGrid.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-day]');
  if (!b || b.disabled) return;
  const hadFocus = document.activeElement === b;
  pastSel = { y: pastMonth.y, m: pastMonth.m, d: Number(b.dataset.day) };
  await renderRec();
  // 再描画でボタンごと消えて操作位置が外れないよう、選んだ日へ戻す
  if (hadFocus) {
    const sel = els.calGrid.querySelector(`[data-day="${pastSel.d}"]`);
    if (sel) sel.focus({ preventScroll: true });
  }
});
els.calPrev.addEventListener('click', async () => {
  pastMonth = pastMonth.m === 1 ? { y: pastMonth.y - 1, m: 12 } : { y: pastMonth.y, m: pastMonth.m - 1 };
  await renderRec();
  // 境界で無効化されてフォーカスが落ちたら、反対側のボタンへ移す
  if (els.calPrev.disabled && document.activeElement === document.body) els.calNext.focus({ preventScroll: true });
});
els.calNext.addEventListener('click', async () => {
  pastMonth = pastMonth.m === 12 ? { y: pastMonth.y + 1, m: 1 } : { y: pastMonth.y, m: pastMonth.m + 1 };
  await renderRec();
  if (els.calNext.disabled && document.activeElement === document.body) els.calPrev.focus({ preventScroll: true });
});

/* おすすめ・あとで見る・過去 共通のカード操作 */
async function onRecCardClick(e) {
  const niBtn = e.target.closest('[data-not-interested]');
  if (niBtn) {
    const slug = niBtn.dataset.notInterested;
    if (state.notInterested.includes(slug)) {
      state.notInterested = state.notInterested.filter((s) => s !== slug);
      save();
      await renderRec();
      renderHome();
      showModUpdateToast(['「興味なし」を戻しました。今後のおすすめに出ることがあります']);
    } else {
      state.notInterested.push(slug);
      save();
      await renderRec();
      renderHome();
      showModUpdateToast(['今後のおすすめに出さないようにしました（「あとで見る」画面の「興味なしにしたMOD」から戻せます）']);
    }
    // 再描画でボタンごと消えて操作位置が外れないよう、同じカードか
    // 次のカードのボタンへ戻す
    const niGrid = state.recView === 'later' ? els.laterGrid
      : state.recView === 'past' ? els.pastGrid : els.recGrid;
    const niSame = niGrid.querySelector(`[data-not-interested="${CSS.escape(slug)}"]`)
      || document.querySelector(`[data-not-interested="${CSS.escape(slug)}"]`);
    const niNext = niSame || niGrid.querySelector('[data-not-interested]');
    if (niNext) niNext.focus({ preventScroll: true });
    return;
  }
  const laterBtn = e.target.closest('[data-later]');
  if (laterBtn) {
    const slug = laterBtn.dataset.later;
    if (state.later.includes(slug)) state.later = state.later.filter((s) => s !== slug);
    else state.later.push(slug);
    save();
    await renderRec();
    // 再描画でボタンごと消えて操作位置が外れないよう、同じカードの
    // ボタンへ戻す (「あとで見る」から外した場合は次のカードか空表示へ)
    const grid = state.recView === 'later' ? els.laterGrid
      : state.recView === 'past' ? els.pastGrid : els.recGrid;
    const same = grid.querySelector(`[data-later="${CSS.escape(slug)}"]`);
    if (same) same.focus({ preventScroll: true });
    else if (state.recView === 'later') {
      const next = els.laterGrid.querySelector('[data-later]');
      if (next) next.focus({ preventScroll: true });
      else { els.laterEmpty.tabIndex = -1; els.laterEmpty.focus({ preventScroll: true }); }
    }
    return;
  }
  const addBtn = e.target.closest('[data-addrec]');
  if (addBtn) await addToPresetFlow(addBtn.dataset.addrec, true);
}
els.recGrid.addEventListener('click', onRecCardClick);
els.laterGrid.addEventListener('click', onRecCardClick);
if (els.notInterestedGrid) els.notInterestedGrid.addEventListener('click', onRecCardClick);
els.pastGrid.addEventListener('click', onRecCardClick);

/* ================= MOD追加フロー（前提確認つき） ================= */
async function missingDepsFor(slug, preset) {
  // 対象バージョンでの前提MODのうち、実効リストに無いものを返す
  let deps = [];
  try {
    const r = await checkOne(slug, { version: preset.version || state.version, loader: preset.loader || state.loader });
    deps = r.deps;
  } catch { return []; }
  const eff = effectiveMods(preset);
  return deps.filter((d) => d.slug && d.slug !== slug && !depEntrySlug(d, eff));
}
async function addModToPreset(preset, slug, { fromRec } = {}) {
  if (effectiveMods(preset).some((e) => e.slug === slug)) return 'exists';
  let project;
  try { project = await fetchProject(slug); } catch { return 'notfound'; }
  // リソースパックやシェーダー等、MODでないプロジェクトは追加しない
  if (project.project_type && project.project_type !== 'mod') return 'notmod';
  // プロジェクトIDや旧スラッグで入力されても、正式なスラッグで保存する
  // (同じMODがIDとスラッグで二重登録されるのを防ぐ)
  slug = project.slug || slug;
  if (effectiveMods(preset).some((e) => e.slug === slug)) return 'exists';
  const missing = await missingDepsFor(slug, preset);
  const addedDeps = []; // 実際にこのプリセットへ追加した前提MOD
  if (missing.length) {
    const idx = await choiceOverlay({
      title: '前提MODの確認',
      note: `「${project.title || slug}」には前提MODが必要です: ${missing.map((d) => d.name).join('、')}`,
      items: [
        { label: '前提MODも追加する', icon: 'branch', meta: missing.map((d) => d.slug).join(', ') },
        { label: 'このMODだけ追加する', icon: 'plus', meta: '前提不足の警告が表示されます' },
      ],
    });
    if (idx === -1) return 'cancelled';
    if (idx === 0) {
      // 前提MODの前提も足りなければ続けて追加する (追加完了と出たのに
      // 次回チェックで前提不足警告、とならないように)。暴走防止に上限付き
      let queue = missing;
      for (let round = 0; round < 10 && queue.length; round++) {
        const addedThisRound = [];
        for (const d of queue) {
          if (!effectiveMods(preset).some((e) => e.slug === d.slug)) {
            preset.mods.push(d.slug);
            addedDeps.push(d.slug);
            addedThisRound.push(d.slug);
            // おすすめ経由では前提MODもまだ入れていないので、本体と同じく未導入にする
            if (fromRec) { preset.notInstalled = preset.notInstalled || {}; preset.notInstalled[d.slug] = true; }
            try { await fetchProject(d.slug); } catch { /* ignore */ }
          }
        }
        queue = [];
        for (const depSlug of addedThisRound) {
          for (const d of await missingDepsFor(depSlug, preset)) {
            if (d.slug !== slug && !queue.some((q) => q.slug === d.slug)) queue.push(d);
          }
        }
      }
    }
  }
  // 連打や並行実行で同じMODが二重に入らないよう、追加直前にもう一度確認する
  if (effectiveMods(preset).some((e) => e.slug === slug)) return 'exists';
  preset.mods.push(slug);
  // 派生先が自前で持っていた同じMODは、継承側に隠れて削除できなくなるため除く
  // (付け替え・取り込み時と同じ不変条件)。除くのは実際にこのプリセットへ
  // 追加した分だけ。「このMODだけ追加」で前提MODを入れなかった場合に、
  // 派生先が自前で持っていた前提MODまで消してしまわないようにする
  const addedSlugs = new Set([slug, ...addedDeps]);
  for (const d of descendantsOf(preset.id)) {
    d.mods = d.mods.filter((m) => !addedSlugs.has(m));
    if (d.notInstalled) { for (const s of addedSlugs) delete d.notInstalled[s]; }
  }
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
    await confirmOverlay({ title: '追加しました', body: `「${esc(slug)}」をプリセット「${esc(preset.name)}」に追加しました。`, okLabel: '閉じる', hideCancel: true });
  } else if (res === 'exists') {
    showModUpdateToast([`「${esc(slug)}」はすでにプリセット「${esc(preset.name)}」に追加されています`]);
  } else if (res === 'notfound') {
    showModUpdateToast([`「${esc(slug)}」をModrinthで確認できませんでした。通信状態を確認して、もう一度お試しください`]);
  } else if (res === 'notmod') {
    showModUpdateToast([`「${esc(slug)}」はMODではありません（リソースパックやシェーダー等は追加できません）`]);
  }
}

/* ================= 設定: MOD追加・管理 ================= */
/* 名前入力中のリアルタイム候補: 入力のたびに少し待ってModrinthを検索し、
   アイコン・名前・ダウンロード数つきの候補を出す。押すだけで追加できる。
   スラッグ／URLの直接入力＋「追加」ボタンも従来どおり使える。 */
function formatDownloads(n) {
  const v = Number(n) || 0;
  if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, '') + '億';
  if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  return v.toLocaleString('ja-JP');
}
/* 候補の「追加済み」表示は選択中プリセット基準なので、
   プリセット切り替えやMOD削除のあとに描き直せるよう最後の候補を覚えておく */
let lastAddHits = null;
let lastAddHitsSig = '';
const addHitBadgeCache = {}; // slug|version|loader -> {result} | {error:true}
function addCandidatesSig(hits) {
  const preset = activePreset();
  const added = new Set(preset ? effectiveMods(preset).map((e) => e.slug) : []);
  return (preset ? preset.id : '') + '|' + hits.map((h) => h.slug + (added.has(h.slug) ? ':1' : ':0')).join(',');
}
function renderAddCandidates(hits) {
  lastAddHits = hits;
  lastAddHitsSig = addCandidatesSig(hits);
  const preset = activePreset();
  const added = new Set(preset ? effectiveMods(preset).map((e) => e.slug) : []);
  if (!hits.length) {
    els.searchResults.innerHTML = '<p class="note">該当するMODが見つかりませんでした。名前のつづりを確認するか、ModrinthのページURLで追加してみてください。</p>';
    return;
  }
  // 候補にも現在の対象への対応バッジを出す (取得は裏で行い、届いたら描き直す)
  const badgeTarget = { version: state.version, loader: state.loader };
  const badgeFor = (h) => {
    if (!badgeTarget.version) return '';
    const cached = addHitBadgeCache[h.slug + '|' + badgeTarget.version + '|' + badgeTarget.loader];
    if (!cached) return '<span class="badge unknown">' + icon('clock') + '確認中</span>';
    if (cached.error || !cached.result) return '<span class="badge unknown">' + icon('warn') + '確認できませんでした</span>';
    const r = cached.result;
    if (!r.supported) return '<span class="badge ng">' + icon('cross') + `${esc(badgeTarget.version)} / ${esc(loaderLabel(badgeTarget.loader))} 未対応</span>`;
    return isBetaResult(r)
      ? '<span class="badge beta">' + icon('warn') + `${esc(badgeTarget.version)} / ${esc(loaderLabel(badgeTarget.loader))} ${supportStatusLabel(r)}</span>`
      : '<span class="badge ok">' + icon('shield') + `${esc(badgeTarget.version)} / ${esc(loaderLabel(badgeTarget.loader))} 対応済み</span>`;
  };
  if (badgeTarget.version) {
    // 取得エラーは60秒で取り直す (セッション中ずっと「確認できませんでした」にしない)
    for (const h of hits) {
      const k = h.slug + '|' + badgeTarget.version + '|' + badgeTarget.loader;
      const c = addHitBadgeCache[k];
      if (c && c.error && Date.now() - (c.at || 0) > 60000) delete addHitBadgeCache[k];
    }
    const missing = hits.filter((h) => !addHitBadgeCache[h.slug + '|' + badgeTarget.version + '|' + badgeTarget.loader]);
    if (missing.length) {
      Promise.all(missing.map(async (h) => {
        const key = h.slug + '|' + badgeTarget.version + '|' + badgeTarget.loader;
        try { addHitBadgeCache[key] = { result: await checkOne(h.slug, badgeTarget) }; }
        catch { addHitBadgeCache[key] = { error: true, at: Date.now() }; }
      })).then(() => {
        // 候補が差し替わっていたら描き直さない
        if (lastAddHits === hits) renderAddCandidates(hits);
      }).catch(() => { /* ignore */ });
    }
  }
  els.searchResults.innerHTML = hits.map((h) => {
    const exists = added.has(h.slug);
    return `<button type="button" class="btn search-hit" data-add="${esc(h.slug)}" ${exists ? 'disabled' : ''}>
      ${modIconHtml(h.icon_url, h.title || h.slug, 'search-hit-icon')}
      <span class="search-hit-main"><span class="search-hit-name">${esc(h.title)}</span><span class="search-hit-meta">${esc(h.slug)} ・ ${icon('arrow_down')} ${formatDownloads(h.downloads)}</span>${badgeFor(h)}</span>
      <span class="search-hit-action">${exists ? '追加済み' : `${icon('plus')} 追加`}</span>
    </button>`;
  }).join('');
  els.searchResults.querySelectorAll('[data-add]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (b.disabled) return;
      b.disabled = true; // 前提MOD確認中などの連打で二重に処理しない
      let target = activePreset();
      if (!target) target = await selectPresetFlow();
      if (!target) { b.disabled = false; setMessage('プリセットを選択または追加してください。'); return; }
      const res = await addModToPreset(target, b.dataset.add, {});
      if (res === 'added') { els.addInput.value = ''; lastAddHits = null; els.searchResults.innerHTML = ''; save(); refreshPresetViews(); }
      else {
        b.disabled = false;
        if (res === 'exists') { setMessage('すでに追加されています'); if (lastAddHits) renderAddCandidates(lastAddHits); }
        else if (res === 'notfound') setMessage('Modrinthで確認できませんでした。通信状態を確認して、もう一度お試しください。');
        else if (res === 'notmod') setMessage('MODではありません（リソースパックやシェーダー等は追加できません）。');
      }
    });
  });
}
let addSuggestTimer = null;
let addSuggestSeq = 0;
els.addInput.addEventListener('input', () => {
  const q = els.addInput.value.trim();
  clearTimeout(addSuggestTimer);
  const seq = ++addSuggestSeq;
  // 短すぎる入力やURL貼り付けのときは候補を出さない (URLは「追加」で直接処理)
  if (q.length < 2 || /modrinth\.com\//i.test(q) || !activePreset()) {
    lastAddHits = null;
    els.searchResults.innerHTML = '';
    return;
  }
  addSuggestTimer = setTimeout(async () => {
    try {
      const facets = encodeURIComponent('[["project_type:mod"]]');
      const data = await api(`/search?query=${encodeURIComponent(q)}&facets=${facets}&limit=8`);
      if (seq !== addSuggestSeq) return; // 古い検索結果で上書きしない
      if (els.addInput.value.trim() !== q) return;
      setMessage('');
      renderAddCandidates(data.hits || []);
    } catch {
      if (seq !== addSuggestSeq || els.addInput.value.trim() !== q) return;
      // 候補が出ない理由が分かるようにする (「追加」ボタンでの再試行も案内する)
      lastAddHits = null;
      els.searchResults.innerHTML = '';
      setMessage('候補を検索できませんでした。通信状態を確認して、入力し直すか「追加」を押してもう一度お試しください。');
    }
  }, 300);
});
let addSubmitting = false;
async function onAdd(e) {
  e.preventDefault();
  if (addSubmitting) return; // 連打で同じ追加を二重に処理しない
  const q = els.addInput.value.trim();
  if (!q) { setMessage('追加したいMODの名前を入力してください（例: Sodium）。'); els.addInput.focus(); return; }
  addSubmitting = true;
  const submitBtn = els.addForm.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  try {
    setMessage('');
    lastAddHits = null;
    els.searchResults.innerHTML = '';
    let preset = activePreset();
    if (!preset) {
      preset = await selectPresetFlow();
      if (!preset) { setMessage('プリセットを選択または追加してください。'); return; }
    }
    const parsedUrl = parseModrinthSlug(q);
    if (parsedUrl && parsedUrl.invalid) {
      setMessage(modrinthUrlError(parsedUrl));
      return;
    }
    let lower = parsedUrl && parsedUrl.slug ? parsedUrl.slug : normalizeSlugOrId(q);
    let isSlug = false;
    try { const project = await fetchProject(lower); lower = project.slug || lower; isSlug = true; } catch { /* 検索へ */ }
    if (isSlug) {
      const res = await addModToPreset(preset, lower, {});
      if (res === 'added') { els.addInput.value = ''; save(); refreshPresetViews(); }
      else if (res === 'exists') setMessage('すでに追加されています: ' + lower);
      else if (res === 'notfound') setMessage('Modrinthで見つかりませんでした: ' + lower);
      else if (res === 'notmod') setMessage('MODではありません（リソースパックやシェーダー等は追加できません）: ' + lower);
      return;
    }
    if (parsedUrl) {
      // URLで指定されたのに見つからない場合、URL文字列で名前検索しない
      setMessage('そのURLのMODがModrinthで見つかりませんでした。URLを確認してください。');
      return;
    }
    try {
      const facets = encodeURIComponent('[["project_type:mod"]]');
      const data = await api(`/search?query=${encodeURIComponent(q)}&facets=${facets}&limit=8`);
      if (!data.hits.length) { setMessage('検索結果がありませんでした。名前のつづりを確認するか、ModrinthのページURLで追加してみてください。'); return; }
      renderAddCandidates(data.hits);
    } catch (err) {
      setMessage('検索できませんでした。通信状態を確認して、もう一度お試しください。');
    }
  } finally {
    addSubmitting = false;
    // プリセット未選択で無効化されている場合はそのままにする
    if (submitBtn) submitBtn.disabled = !activePreset();
  }
}
els.addForm.addEventListener('submit', onAdd);

/* 設定のMOD一覧は折りたたみ可能。初期表示は5件以下なら開く、それより多いと閉じる */
let manageOpen = null;
let manageOpenFor = null;
function applyManageCollapse() {
  els.manageCollapse.classList.toggle('open', !!manageOpen);
  els.manageToggle.setAttribute('aria-expanded', String(!!manageOpen));
  // 閉じている間は中身をキーボード・スクリーンリーダーからも触れないようにする
  // (見た目だけ畳むと、見えない削除ボタンにフォーカスが入ってしまうため)
  const body = els.manageCollapse.querySelector('.manage-collapse-body');
  if (body) body.inert = !manageOpen;
}
els.manageToggle.addEventListener('click', () => {
  manageOpen = !manageOpen;
  applyManageCollapse();
});

/* ================= 設定: 通知設定 =================
   MOD更新の通知を 全体 / 種類 (対応したとき・新バージョン) / MOD個別 でON・OFFする。
   個別設定はslug単位で保存するので、同じMODは他のプリセットでも共通。既定は全部ON。 */
/* MODごとの通知設定に出す行。チェック時の通知対象とそろえ、現在の
   プリセットのMODに加えて派生先だけのMODと、それらの前提MODも含める。
   派生先だけのMODを出さないと、そのMODだけ通知を止めたくても
   派生先プリセットへ切り替えないと設定できず、「全部OFF」でも
   派生先のMODの通知は止まらなかった */
function notifySettingRows(preset) {
  const eff = effectiveMods(preset);
  const rows = eff.map((e) => ({ slug: e.slug, name: null, tag: '' }));
  const seen = new Set(rows.map((r) => r.slug));
  const effs = [eff];
  for (const d of descendantsOf(preset.id)) {
    const deff = effectiveMods(d);
    effs.push(deff);
    for (const e of deff) {
      if (seen.has(e.slug)) continue;
      seen.add(e.slug);
      rows.push({ slug: e.slug, name: null, tag: `派生先「${d.name}」` });
    }
  }
  // 前提MOD (チェック結果の依存関係から判明した分) も個別設定の対象にする
  for (const e2 of effs) {
    for (const pre of prerequisiteMods(e2)) {
      if (seen.has(pre.slug)) continue;
      seen.add(pre.slug);
      rows.push({ slug: pre.slug, name: pre.name, tag: '前提MOD' });
    }
  }
  return rows;
}
function renderNotifySettings() {
  if (!els.notifyModList) return;
  const n = state.notify;
  els.notifyEnabled.checked = n.enabled;
  els.notifySupported.checked = n.supported;
  els.notifyUpdated.checked = n.updated;
  els.notifySupported.disabled = !n.enabled;
  els.notifyUpdated.disabled = !n.enabled;
  const preset = activePreset();
  const rows = preset ? notifySettingRows(preset) : [];
  els.notifyAllOn.disabled = !preset || !n.enabled || !rows.length;
  els.notifyAllOff.disabled = !preset || !n.enabled || !rows.length;
  if (!preset) {
    els.notifyModList.innerHTML = '<p class="note">プリセットを選択すると、そのプリセットのMODごとに通知をON／OFFできます。</p>';
    return;
  }
  els.notifyModList.innerHTML = rows.map((row) => {
    const proj = projects[row.slug];
    const name = proj ? proj.title : (row.name || row.slug);
    const img = modIconHtml(proj && proj.icon_url, name, 'row-icon');
    const on = !n.muted[row.slug];
    return `<label class="manage-row notify-row">${img}
      <span class="grow"><span class="rname">${esc(name)}</span><span class="rmeta">${esc(row.slug)}</span></span>
      ${row.tag ? `<span class="tag">${esc(row.tag)}</span>` : ''}
      <span class="notify-state">${on ? '通知する' : '通知しない'}</span>
      <input type="checkbox" class="notify-toggle toggle-switch" data-notify-slug="${esc(row.slug)}" ${on ? 'checked' : ''} ${n.enabled ? '' : 'disabled'} aria-label="${esc(name)}の更新を通知する">
    </label>`;
  }).join('') || '<p class="note">このプリセットにはMODがありません。</p>';
}
for (const [el, key] of [[els.notifyEnabled, 'enabled'], [els.notifySupported, 'supported'], [els.notifyUpdated, 'updated']]) {
  if (el) el.addEventListener('change', () => { state.notify[key] = el.checked; save(); renderNotifySettings(); });
}
if (els.notifyModList) els.notifyModList.addEventListener('change', (e) => {
  const box = e.target.closest('[data-notify-slug]');
  if (!box) return;
  const slug = box.dataset.notifySlug;
  const hadFocus = document.activeElement === box;
  if (box.checked) delete state.notify.muted[slug];
  else state.notify.muted[slug] = true;
  save(); renderNotifySettings();
  // 一覧を描き直すと押したスイッチごと消えて操作位置が外れるため、
  // キーボード等で操作していた場合は同じMODのスイッチへ戻す
  if (hadFocus) {
    const next = [...els.notifyModList.querySelectorAll('[data-notify-slug]')]
      .find((b) => b.dataset.notifySlug === slug);
    if (next) next.focus({ preventScroll: true });
  }
});
if (els.notifyHistoryBtn) els.notifyHistoryBtn.addEventListener('click', openNotifyHistory);
for (const [el, on] of [[els.notifyAllOn, true], [els.notifyAllOff, false]]) {
  if (el) el.addEventListener('click', () => {
    const preset = activePreset();
    if (!preset) return;
    const slugs = notifySettingRows(preset).map((r) => r.slug);
    for (const slug of slugs) {
      if (on) delete state.notify.muted[slug];
      else state.notify.muted[slug] = true;
    }
    save(); renderNotifySettings();
  });
}

/* プリセット行 (メモ表示・並び替えボタンつき)。未選択時と通常時で共通 */
function presetRowHtml(p, idx, { showSelect = false } = {}) {
  const effP = effectiveMods(p);
  const chain = presetChain(p);
  const meta = (chain.length > 1 ? `${chain[1].name} の派生 ・ ` : '')
    + `全 ${effP.length} MOD ・ ${presetSupportSummary(p)} ・ ${presetTargetLabel(p)}`;
  return `<div class="preset-row" data-preset-row="${esc(p.id)}">
    ${icon(p.parentId ? 'derived' : 'chest', 'ic ic-row')}
    <div class="grow">
      <div class="rname"><span class="rname-text" title="${esc(p.name)}">${esc(p.name)}</span>${p.id === state.activeId ? '<span class="tag preset-active-tag">使用中</span>' : ''}</div>
      <div class="rmeta">${esc(meta)}</div>
      ${p.memo ? `<div class="rmeta preset-memo" title="${esc(p.memo)}">${icon('memo', 'ic ic-sm')} ${esc(p.memo)}</div>` : ''}
    </div>
    ${derivWarnings(p).length ? '<span class="tag fresh">' + icon('redstone','ic ic-sm') + '派生先で未対応あり</span>' : ''}
    <span class="preset-reorder">
      <button class="icon-btn" data-pup="${esc(p.id)}" ${idx === 0 ? 'disabled' : ''} title="「${esc(p.name)}」を上へ" aria-label="「${esc(p.name)}」を上へ移動">${icon('arrow_up')}</button>
      <button class="icon-btn" data-pdown="${esc(p.id)}" ${idx === state.presets.length - 1 ? 'disabled' : ''} title="「${esc(p.name)}」を下へ" aria-label="「${esc(p.name)}」を下へ移動">${icon('arrow_down')}</button>
    </span>
    ${showSelect ? `<button class="btn btn-small" data-pselect="${esc(p.id)}">${icon('check')}選択</button>` : ''}
    <button class="icon-btn" data-pmenu="${esc(p.id)}" title="「${esc(p.name)}」のメニュー" aria-label="「${esc(p.name)}」のメニュー" aria-haspopup="menu" aria-expanded="false">${icon('dots')}</button>
  </div>`;
}
/* バックアップの促し: 30日以上エクスポート/共有していないときだけ小さく出す */
function renderBackupNote() {
  if (!els.backupNote) return;
  const base = state.lastExportAt || state.backupBaseAt;
  const days = base ? Math.floor((Date.now() - base) / 86400000) : 0;
  const show = hasPresets() && days >= 30;
  els.backupNote.hidden = !show;
  if (show) {
    els.backupNote.innerHTML = icon('info', 'ic ic-sm')
      + (state.lastExportAt
        ? `最後のバックアップ（エクスポート／共有）から${days}日経っています。ブラウザのデータが消えるとプリセットも消えてしまうので、下の「プリセットの書き出し・取り込み（JSON）」を開いて「全プリセットをエクスポート」で保存しておくのがおすすめです。`
        : 'プリセットのバックアップをまだ取っていないようです。ブラウザのデータが消えるとプリセットも消えてしまうので、下の「プリセットの書き出し・取り込み（JSON）」を開いて「全プリセットをエクスポート」で保存しておくのがおすすめです。');
  }
}
/* 設定タブ: iOSの「設定」アプリ風の階層型。一覧 (settingsHome) から
   カテゴリを選ぶと詳細画面 (各 settings-panel) に進み、「‹ 設定」で戻る */
const SETTINGS_PAGES = ['settingsPreset', 'settingsMod', 'settingsDisplay', 'settingsNotify', 'settingsAppInstall', 'settingsFeedback', 'settingsDev'];
let settingsPage = null; // 開いている詳細画面のid (null = 一覧)
let settingsHomeScroll = 0; // 一覧に戻ったときのスクロール位置
let settingsHomeMainScroll = 0; // PCではmainがスクロールするため別に持つ
const settingsPageScroll = {}; // PC 2ペイン: カテゴリごとのスクロール位置
/* PCでは設定を2ペイン (左にカテゴリ一覧を固定、右に詳細) で出す。
   スマホ・タブレットは今まで通り一覧→詳細のドリルダウン */
function isPcSettings() {
  return !IS_IPAD && pcQuery.matches;
}
function applySettingsPage() {
  const pc = isPcSettings();
  // PCでは一覧と詳細を同時に出すので、未選択なら先頭カテゴリを開いておく
  if (pc && !settingsPage) settingsPage = 'settingsPreset';
  const home = $('settingsHome');
  if (home) home.hidden = !pc && !!settingsPage;
  for (const id of SETTINGS_PAGES) {
    const panel = $(id);
    if (panel) panel.hidden = settingsPage !== id;
  }
  // 選択中カテゴリの行を分かるようにする (見た目はPCのサイドナビだけ)
  document.querySelectorAll('[data-settings-open]').forEach((row) => {
    const sum = row.querySelector('.settings-row-summary');
    if (sum && sum.textContent) sum.title = sum.textContent; // 省略されても全文が見られる
    const on = row.dataset.settingsOpen === settingsPage;
    row.classList.toggle('sel', on);
    if (on) row.setAttribute('aria-current', 'page'); else row.removeAttribute('aria-current');
  });
}
/* フィードバック (Googleフォーム埋め込み)。軽量化のため普段は
   折りたたまれていて、開いたときに初めて読み込む (iframeのsrcは
   開くまで設定しない)。オフラインや読み込み失敗でも画面が
   壊れないよう、状態表示と「ブラウザで開く」案内を出す */
let feedbackFormState = 'idle'; // idle | loading | loaded
function loadFeedbackForm() {
  const frame = $('feedbackFrame');
  const status = $('feedbackStatus');
  if (!frame || feedbackFormState === 'loaded') return;
  if (navigator.onLine === false) {
    if (status) status.textContent = 'オフラインのためフォームを読み込めません。接続してから開き直すか、下のボタンからブラウザで開いてください。';
    return;
  }
  if (feedbackFormState === 'loading') return;
  feedbackFormState = 'loading';
  if (status) status.textContent = 'フォームを読み込んでいます…';
  const onLoad = () => {
    feedbackFormState = 'loaded';
    clearTimeout(timer);
    if (status) status.textContent = '';
  };
  const timer = setTimeout(() => {
    if (feedbackFormState !== 'loading') return;
    // 失敗したまま固まらないよう状態を戻し、折りたたんで開き直せば再試行できるようにする
    feedbackFormState = 'idle';
    frame.removeEventListener('load', onLoad);
    if (status) status.textContent = 'フォームを読み込めませんでした。一度折りたたんで開き直すと再試行できます。表示されないときは、下のボタンからブラウザで開いてください。';
  }, 15000);
  frame.addEventListener('load', onLoad, { once: true });
  frame.src = frame.dataset.src;
}
function openSettingsPage(id, opts) {
  if (!SETTINGS_PAGES.includes(id)) return;
  const samePage = settingsPage === id;
  if (isPcSettings() && settingsPage && !samePage) {
    const m = $('mainContent');
    if (m) settingsPageScroll[settingsPage] = m.scrollTop;
  }
  if (!settingsPage) {
    settingsHomeScroll = window.scrollY || 0;
    const mainEl = $('mainContent');
    settingsHomeMainScroll = mainEl ? mainEl.scrollTop : 0;
  }
  settingsPage = id;
  if (id === 'settingsAppInstall' && !appIconPickerReady) {
    appIconPickerReady = true;
    renderAppIconPicker();
  }
  applySettingsPage();
  updateSettingsSummaries();
  if (!(opts && opts.keepScroll) && !samePage) {
    const mainEl = $('mainContent');
    // PCではカテゴリごとに前回の位置へ戻す (毎回先頭に戻らない)
    if (mainEl) mainEl.scrollTop = isPcSettings() ? (settingsPageScroll[id] || 0) : 0;
    if (!isPcSettings()) window.scrollTo(0, 0);
  }
  if (!(opts && opts.noFocus) && !isPcSettings()) {
    // PCの2ペインでは一覧が残るので、フォーカスは押した行のままにする
    const back = document.querySelector('#' + id + ' [data-settings-back]');
    if (back) back.focus({ preventScroll: true });
  }
}
function closeSettingsPage() {
  if (isPcSettings()) {
    // PCの2ペインでは「戻る」先が無いので、詳細は開いたまま一覧へフォーカスだけ戻す
    const row = document.querySelector('[data-settings-open="' + settingsPage + '"]');
    if (row) row.focus({ preventScroll: true });
    return;
  }
  const prev = settingsPage;
  settingsPage = null;
  applySettingsPage();
  updateSettingsSummaries();
  window.scrollTo(0, settingsHomeScroll);
  const mainEl = $('mainContent');
  if (mainEl) mainEl.scrollTop = settingsHomeMainScroll;
  if (prev) {
    const row = document.querySelector('[data-settings-open="' + prev + '"]');
    if (row) row.focus({ preventScroll: true });
  }
}
/* 設定タブを開き直したら一覧から表示する */
function resetSettingsPage() {
  // PCの2ペインでは前回見ていたカテゴリを保つ (一覧へ戻る概念がないため)
  if (isPcSettings() && settingsPage) { applySettingsPage(); updateSettingsSummaries(); return; }
  settingsPage = null;
  settingsHomeScroll = 0;
  settingsHomeMainScroll = 0;
  applySettingsPage();
  updateSettingsSummaries();
}
/* アプリ化の説明は、その端末のOS向けを最初に出し、他OS分は折りたたみへ */
function detectInstallOs() {
  const ua = navigator.userAgent || '';
  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Win/i.test(platform) || /Windows/i.test(ua)) return 'windows';
  if (/Mac/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) return 'mac';
  return 'other';
}
/* iOS/iPadOSのメジャーバージョン。判定できなければ null。
   iOS 26以降のSafariはUAのOS表記が18_7で固定されていて実バージョンが
   入らない (例: iOS 27でも「CPU iPhone OS 18_7 … Version/27.3」)。
   実バージョンはSafariのVersion/側に出るので、そちらを優先する。
   Chrome等 (CriOS等) はOS表記が実バージョンなのでそちらを使う。 */
function detectIosMajorVersion() {
  const ua = navigator.userAgent || '';
  const isSafari = !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser/i.test(ua);
  if (isSafari) {
    const safariMatch = ua.match(/Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari\//);
    if (safariMatch) return parseInt(safariMatch[1], 10);
  }
  const osMatch = ua.match(/(?:CPU (?:iPhone )?OS|iPhone OS) (\d+)[_.]/);
  if (osMatch) return parseInt(osMatch[1], 10);
  return null;
}
function isIpadDevice() {
  const ua = navigator.userAgent || '';
  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  return /iPad/i.test(ua) || (/Mac/i.test(platform) && navigator.maxTouchPoints > 1);
}
/* 自分の端末向けの手順を主役にし、同じ端末の他バージョン分は
   「ほかのiOSバージョンの手順を見る」の折りたたみへ回す (判定が
   外れても見られるように)。バージョン不明なら同じ端末種別の分を併記 */
function filterIosInstallVariants() {
  const ipad = isIpadDevice();
  const version = detectIosMajorVersion();
  let wanted = null;
  if (version !== null) {
    wanted = ipad ? (version >= 26 ? 'ipad26' : 'ipad-legacy')
      : (version >= 27 ? 'iphone27' : version >= 26 ? 'iphone26' : 'iphone-legacy');
  }
  const fold = $('appInstallIosOtherVersions');
  const foldBody = $('appInstallIosOtherVersionsBody');
  document.querySelectorAll('[data-ios-variant]').forEach((el) => {
    const variant = el.dataset.iosVariant;
    const sameDevice = ipad ? variant.startsWith('ipad') : !variant.startsWith('ipad');
    if (!sameDevice) { el.hidden = true; return; }
    if (!wanted || variant === wanted) {
      el.hidden = false;
      if (fold && el.parentNode === foldBody) fold.parentNode.insertBefore(el, fold);
    } else if (foldBody) {
      el.hidden = false;
      foldBody.appendChild(el);
    } else {
      el.hidden = true;
    }
  });
  if (fold) fold.hidden = !wanted || !foldBody || !foldBody.children.length;
}
function isStandaloneApp() {
  return !!(window.matchMedia && window.matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)').matches)
    || navigator.standalone === true;
}
function setupAppInstallGuide() {
  const primary = $('appInstallPrimary');
  const other = $('appInstallOther');
  const otherBody = $('appInstallOtherBody');
  if (!primary || !other || !otherBody) return;
  const os = detectInstallOs();
  const standalone = isStandaloneApp();
  /* iOS/iPadOSはボタンが無いので手順が主役。それ以外はボタンが主役で、
     自分の端末向け手順は「追加できなかった場合は？」の折りたたみへ */
  const stepsFold = $('appInstallStepsFold');
  const stepsBody = $('appInstallStepsBody');
  document.querySelectorAll('[data-install-os]').forEach((section) => {
    if (section.dataset.installOs !== os) otherBody.appendChild(section);
    else if (os === 'ios' || !stepsBody) primary.appendChild(section);
    else stepsBody.appendChild(section);
  });
  if (stepsFold) stepsFold.hidden = os === 'ios' || standalone || !stepsBody || !stepsBody.children.length;
  other.hidden = !otherBody.children.length;
  const standaloneNote = $('appInstallStandalone');
  const browserNote = $('appInstallBrowser');
  if (standaloneNote) standaloneNote.hidden = !standalone;
  if (browserNote) browserNote.hidden = standalone;
  /* アプリとして起動中 (display-mode: standalone / iOSのnavigator.standalone) は
     手順も追加ボタンも不要なので、「起動しています」だけ残して全部隠す */
  if (standalone) {
    for (const id of ['appInstallIntro', 'appInstallButtonRow', 'appInstallPrimary',
      'appInstallStepsFold', 'appInstallOther', 'appInstallDataNote']) {
      const el = $(id);
      if (el) el.hidden = true;
    }
  }
  if (os === 'ios') filterIosInstallVariants();
  setupAppInstallButton(os, standalone);
}
/* iOS/iPadOS以外 (Chromium系) 向け: beforeinstallprompt を受け取れたら
   「アプリとして追加」ボタンを有効にし、押したらそのまま確認画面を出す。
   イベントが来ていない/対応していない環境では無効表示のまま案内する */
let deferredInstallPrompt = window.__mmwInstallPrompt || null;
function updateAppInstallButton() {
  const btn = $('appInstallBtn');
  if (!btn) return;
  const ready = !!deferredInstallPrompt;
  btn.disabled = !ready;
  const readyNote = $('appInstallButtonReady');
  const unavailableNote = $('appInstallButtonUnavailable');
  if (readyNote) readyNote.hidden = !ready;
  if (unavailableNote) unavailableNote.hidden = ready;
}
function setupAppInstallButton(os, standalone) {
  const row = $('appInstallButtonRow');
  const btn = $('appInstallBtn');
  if (!row || !btn) return;
  if (os === 'ios' || standalone) { row.hidden = true; return; }
  row.hidden = false;
  updateAppInstallButton();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateAppInstallButton();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    btn.disabled = true;
    const readyNote = $('appInstallButtonReady');
    const unavailableNote = $('appInstallButtonUnavailable');
    const doneNote = $('appInstallButtonDone');
    if (readyNote) readyNote.hidden = true;
    if (unavailableNote) unavailableNote.hidden = true;
    if (doneNote) doneNote.hidden = false;
    updateSettingsSummaries();
  });
  btn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    btn.disabled = true;
    try {
      promptEvent.prompt();
      await promptEvent.userChoice;
    } catch (e) { /* 確認画面が出せなくても下の手順で追加できる */ }
    updateAppInstallButton();
  });
}
setupAppInstallGuide();
/* ================= アプリアイコンの選択 =================
   マイクラのアイテム風アイコン (自前のピクセルアート。公式テクスチャは
   使わない) と自作画像から選べる。選んだ画像は512x512のdata URIにして
   保存し、apple-touch-icon / favicon / manifest を動的に差し替える
   (差し替え自体はindex.html側の __mmwApplyIconData が行い、再訪時は
   app.js読み込み前にそちらで適用される)。
   既にホーム画面に追加済みのアイコンは変わらない。次に追加するときに
   使われるので、変えたい場合は削除して追加し直す必要がある。 */
/* 既定のダイヤピッケル (32x32) の形。色違いはパレットだけ替える。
   A=背景 B=素材の影 E=素材 F=明るい部分 G=ハイライト C/D/H=柄 */
const PICKAXE_MAP = [
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAABBBBBBBBBBBBBBBAAAAAAA',
  'AAAAACDBBBBBBBBBBBBBBBBBBBBAAAAA',
  'AAAAADCBBBEEEEEEEEEEEEEEFGEBAAAA',
  'AAABBEEEEEEEEEEEEEEEEEEEGGEAAAAA',
  'AAABBEEEEEBBBBBBBBBBBBBBAAAAAAAA',
  'AAABBEEEGGAAAAAAAAAAAAAAAAAAAAAA',
  'AAABBEEBGEDAAAAAAAAAAAAAAAAAAAAA',
  'AAABBEEBADCDDAAAAAAAAAAAAAAAAAAA',
  'AAABBEEBAADHDDAAAAAAAAAAAAAAAAAA',
  'AAABBEEBAADDCDDAAAAAAAAAAAAAAAAA',
  'AAABBEEBAAADDHDDAAAAAAAAAAAAAAAA',
  'AAABBEEBAAAADDCDDAAAAAAAAAAAAAAA',
  'AAABBEEBAAAAADDHDDAAAAAAAAAAAAAA',
  'AAABBFFBAAAAAADDCDDAAAAAAAAAAAAA',
  'AAABBGGBAAAAAAADDHDDAAAAAAAAAAAA',
  'AAABBEEAAAAAAAAADDCDDAAAAAAAAAAA',
  'AAABBEEAAAAAAAAAADDHDDAAAAAAAAAA',
  'AAABBBBAAAAAAAAAAADDCDDAAAAAAAAA',
  'AAAABBAAAAAAAAAAAAADDHDDAAAAAAAA',
  'AAAABBAAAAAAAAAAAAAADDCDDAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAADDHDDAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAADDCDDAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAADDHDDAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAADDDDDAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAADDCDAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAADDDAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
];
const PICKAXE_HANDLE = { C: '#a9743a', D: '#5d3d17', H: '#7d5525' };
/* 16x16のアイテム風アイコン。'.'は背景色 */
const APP_ICON_PRESETS = [
  { id: 'default', label: 'ダイヤのピッケル（既定）', preview: 'icons/icon.svg' },
  { id: 'gold-pickaxe', label: '金のピッケル', map: PICKAXE_MAP,
    palette: { A: '#26262a', B: '#8a6414', E: '#f5c542', F: '#ffd968', G: '#fff0b3', ...PICKAXE_HANDLE } },
  { id: 'iron-pickaxe', label: '鉄のピッケル', map: PICKAXE_MAP,
    palette: { A: '#26262a', B: '#6f6f6f', E: '#d8d8d8', F: '#eeeeee', G: '#ffffff', ...PICKAXE_HANDLE } },
  { id: 'netherite-pickaxe', label: 'ネザライトのピッケル', map: PICKAXE_MAP,
    palette: { A: '#20242c', B: '#2b2126', E: '#57434c', F: '#7d626e', G: '#b08d99', ...PICKAXE_HANDLE } },
  { id: 'diamond-sword', label: 'ダイヤの剣', map: [
    '................',
    '.............D..',
    '............DLD.',
    '...........DLMD.',
    '..........DLMD..',
    '.........DLMD...',
    '........DLMD....',
    '...GG..DLMD.....',
    '....GGDLMD......',
    '.....GGMD.......',
    '....HH.GG.......',
    '...HH...........',
    '..HH............',
    '.GG.............',
    '................',
    '................',
  ], palette: { '.': '#26262a', D: '#0a6e8c', M: '#12c3e6', L: '#a8ecf7', G: '#8a6414', H: '#5d3d17' } },
  { id: 'grass-block', label: '草ブロック風', map: [
    'gGgGgGgGgGgGgGgG',
    'GgGgGgGgGgGgGgGg',
    'gGgGgGgGgGgGgGgG',
    'GgGgGgGgGgGgGgGg',
    'gGg..Gg.gG..gGg.',
    'ddDddDdddDddDddd',
    'dDdddsdddDddddsd',
    'ddddDddddddDdddd',
    'dsddddDdddsddddd',
    'dddDdddddddDddsd',
    'dddddsddDddddddd',
    'dDdddddddddsdddD',
    'ddddDdddsddddddd',
    'dsdddddDddddDdds',
    'dddDdddddddsdddd',
    'dddddsdDddddddDd',
  ], palette: { g: '#5aa843', G: '#6fbf4a', '.': '#7a5a33', d: '#8a6a3f', D: '#6e5230', s: '#9a9a9a' } },
  { id: 'diamond', label: 'ダイヤモンド', map: [
    '................',
    '................',
    '................',
    '.....MMMMMM.....',
    '....MLLMMMMM....',
    '...MMLMMMMMMM...',
    '...DDDDDDDDDD...',
    '....MMLMMMMM....',
    '.....MMLMMM.....',
    '......MMMM......',
    '.......MM.......',
    '.......MM.......',
    '................',
    '................',
    '................',
    '................',
  ], palette: { '.': '#26262a', D: '#0a6e8c', M: '#12c3e6', L: '#a8ecf7' } },
  { id: 'ender-pearl', label: 'エンダーパール風', map: [
    '................',
    '................',
    '................',
    '.....DMMMMD.....',
    '....DLLMMMMD....',
    '...DMLMMMMMMD...',
    '...MMMMMMMMMM...',
    '...MMMMMMMMMM...',
    '...MMMMMMLMMM...',
    '...MMMMMMMLMM...',
    '...DMMMMLMMMD...',
    '....DMLMMMMD....',
    '.....DMMMMD.....',
    '................',
    '................',
    '................',
  ], palette: { '.': '#191423', D: '#0e4a4a', M: '#178f8a', L: '#7fe8dd' } },
  { id: 'creeper', label: 'クリーパー風', map: [
    'gGgGgGgGgGgGgGgG',
    'GgGgGgGgGgGgGgGg',
    'gGgGgGgGgGgGgGgG',
    'GgGgGgGgGgGgGgGg',
    'gG###gGgGg###gGg',
    'Gg###gGgGg###gGg',
    'gGgGgG##gGgGgGgG',
    'GgGgG####gGgGgGg',
    'gGgG####gGgGgGgG',
    'GgGg##gg##gGgGgG',
    'gGgG##gg##gGgGgG',
    'GgGg##gg##gGgGgG',
    'gGgGgGgGgGgGgGgG',
    'GgGgGgGgGgGgGgGg',
    'gGgGgGgGgGgGgGgG',
    'GgGgGgGgGgGgGgGg',
  ], palette: { g: '#4a9e3f', G: '#5cb84f', '#': '#1a1a1a' } },
  { id: 'tnt', label: 'TNT風', map: [
    'RRRRRRRRRRRRRRRR',
    'RrRrRrRrRrRrRrRr',
    'RRRRRRRRRRRRRRRR',
    'rRrRrRrRrRrRrRrR',
    'RRRRRRRRRRRRRRRR',
    'WWWWWWWWWWWWWWWW',
    'W..#..#.#..#...W',
    'W..#..##.#..#..W',
    'W..#..#.#...#..W',
    'WWWWWWWWWWWWWWWW',
    'RRRRRRRRRRRRRRRR',
    'rRrRrRrRrRrRrRrR',
    'RRRRRRRRRRRRRRRR',
    'RrRrRrRrRrRrRrRr',
    'RRRRRRRRRRRRRRRR',
    'dddddddddddddddd',
  ], palette: { R: '#c93a2e', r: '#a82c22', W: '#e8e0d0', '#': '#2a2a2a', '.': '#e8e0d0', d: '#7a1f18' } },
  { id: 'chest', label: 'チェスト風', map: [
    '................',
    '................',
    '................',
    '..DDDDDDDDDDDD..',
    '..DLLLLLLLLLLD..',
    '..DLMMMMMMMMLD..',
    '..DDDDDDGGDDDD..',
    '..DMMMMMGGMMMD..',
    '..DMMMMMMMMMMD..',
    '..DMMMMMMMMMMD..',
    '..DMMMMMMMMMMD..',
    '..DDDDDDDDDDDD..',
    '................',
    '................',
    '................',
    '................',
  ], palette: { '.': '#26262a', D: '#5d3d17', M: '#a9743a', L: '#c08d4f', G: '#d9ae4a' } },
];
const APP_ICON_IDS = APP_ICON_PRESETS.map((p) => p.id);
/* ピクセルアートのマップを512x512のPNG data URIにする。
   主体は中央80%以内に収めてある (maskableの円形切り抜きでも切れない) か、
   全面デザイン (草・クリーパー・TNT) なので、そのままmaskableにも使える */
function appIconPresetDataUrl(preset) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rows = preset.map.length;
  const cell = 512 / rows;
  preset.map.forEach((row, y) => {
    let runStart = 0;
    for (let x = 1; x <= row.length; x++) {
      if (x === row.length || row[x] !== row[runStart]) {
        ctx.fillStyle = preset.palette[row[runStart]] || '#26262a';
        ctx.fillRect(runStart * cell, y * cell, (x - runStart) * cell, cell);
        runStart = x;
      }
    }
  });
  return canvas.toDataURL('image/png');
}
let appIconPreviewCache = {};
function appIconPreviewSrc(preset) {
  if (preset.preview) return preset.preview;
  if (!appIconPreviewCache[preset.id]) appIconPreviewCache[preset.id] = appIconPresetDataUrl(preset);
  return appIconPreviewCache[preset.id];
}
/* 現在の選択を画面 (apple-touch-icon / favicon / manifest) に反映する。
   実際の差し替えはindex.html側の関数に任せる (再訪時はapp.jsより前に
   そちらで適用されるため、ロジックを1か所に寄せる) */
function applyAppIcon() {
  if (typeof window.__mmwApplyIconData === 'function') {
    window.__mmwApplyIconData(state.appIconData || '');
  }
  document.querySelectorAll('[data-app-icon-choice]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.appIconChoice === state.appIcon));
  });
}
function setAppIconMessage(text) {
  const el = $('appIconMessage');
  if (el) el.textContent = text || '';
}
function selectAppIcon(id) {
  if (id === 'custom') {
    if (!state.appIconCustom) return;
    state.appIcon = 'custom';
    state.appIconData = state.appIconCustom;
  } else {
    const preset = APP_ICON_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    state.appIcon = id;
    state.appIconData = id === 'default' ? '' : appIconPreviewSrc(preset);
  }
  save();
  applyAppIcon();
  setAppIconMessage('アイコンを選びました。次にホーム画面やデスクトップへ追加するときに、このアイコンが使われます。すでに追加済みのアイコンを変えたいときは、一度削除して追加し直してください（データはそのままです）。');
}
let appIconPickerReady = false;
function renderAppIconPicker() {
  const grid = $('appIconGrid');
  if (!grid || !appIconPickerReady) return;
  grid.innerHTML = '';
  for (const preset of APP_ICON_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-icon-choice';
    btn.dataset.appIconChoice = preset.id;
    btn.setAttribute('aria-pressed', String(state.appIcon === preset.id));
    const img = document.createElement('img');
    img.src = appIconPreviewSrc(preset);
    img.alt = '';
    img.width = 56;
    img.height = 56;
    const label = document.createElement('span');
    label.textContent = preset.label;
    btn.append(img, label);
    btn.addEventListener('click', () => selectAppIcon(preset.id));
    grid.appendChild(btn);
  }
  if (state.appIconCustom) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-icon-choice';
    btn.dataset.appIconChoice = 'custom';
    btn.setAttribute('aria-pressed', String(state.appIcon === 'custom'));
    const img = document.createElement('img');
    img.src = state.appIconCustom;
    img.alt = '';
    img.width = 56;
    img.height = 56;
    const label = document.createElement('span');
    label.textContent = '自作画像';
    btn.append(img, label);
    btn.addEventListener('click', () => selectAppIcon('custom'));
    grid.appendChild(btn);
  }
}
/* 自作画像: 真ん中を正方形に切り抜いて512x512に縮小して保存する。
   写真などPNGだと大きくなる場合はJPEGに落として保存容量を抑える */
async function handleAppIconFile(file) {
  if (!file) return;
  if (file.size > 20 * 1024 * 1024) { setAppIconMessage('画像が大きすぎます（上限20MB）。別の画像で試してください。'); return; }
  try {
    const bitmap = await createImageBitmap(file).catch(() => null);
    let source = bitmap;
    if (!source) {
      source = await new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load')); };
        img.src = url;
      });
    }
    const w = source.width;
    const h = source.height;
    if (!w || !h) throw new Error('size');
    const side = Math.min(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 512, 512);
    if (bitmap && bitmap.close) bitmap.close();
    let data = canvas.toDataURL('image/png');
    if (data.length > 400000) {
      // 透明部分は暗い背景で埋めてJPEG化する
      const flat = document.createElement('canvas');
      flat.width = 512;
      flat.height = 512;
      const fctx = flat.getContext('2d');
      fctx.fillStyle = '#26262a';
      fctx.fillRect(0, 0, 512, 512);
      fctx.drawImage(canvas, 0, 0);
      data = flat.toDataURL('image/jpeg', 0.88);
    }
    state.appIconCustom = data;
    renderAppIconPicker();
    selectAppIcon('custom');
  } catch (e) {
    setAppIconMessage('画像を読み取れませんでした。別の画像で試してください。');
  }
}
function setupAppIconPicker() {
  if (state.appIcon !== 'custom' && !APP_ICON_IDS.includes(state.appIcon)) {
    state.appIcon = 'default';
    state.appIconData = '';
  }
  // アイコン候補の画像生成は重いため、「アプリとして使う方法」を開くまで遅らせる
  const input = $('appIconFile');
  if (input) {
    input.addEventListener('change', () => {
      handleAppIconFile(input.files && input.files[0]);
      input.value = '';
    });
  }
  /* 保存済みの選択なのに適用用データが無い (旧データ等) 場合は作り直す */
  if (state.appIcon === 'custom' && state.appIconCustom && !state.appIconData) {
    state.appIconData = state.appIconCustom;
  }
  if (state.appIcon !== 'default' && state.appIcon !== 'custom' && !state.appIconData) {
    const preset = APP_ICON_PRESETS.find((p) => p.id === state.appIcon);
    if (preset) state.appIconData = appIconPreviewSrc(preset);
  }
  applyAppIcon();
}
setupAppIconPicker();
/* 一覧行の右側に出す現在の値の要約 */
function updateSettingsSummaries() {
  const set = (id, text) => { const el = $(id); if (el) { el.textContent = text; el.title = text; } };
  const preset = activePreset();
  set('settingsSummaryPreset', (preset ? preset.name : (hasPresets() ? state.presets.length + '件・未選択' : 'なし'))
    + '・' + (state.version || 'バージョン未選択') + ' / ' + loaderLabel(state.loader));
  set('settingsSummaryMod', preset ? effectiveMods(preset).length + ' MOD' : 'プリセット未選択');
  const biomeLabel = { plains: '平原', desert: '砂漠', ocean: '海', nether: 'ネザー', end: 'ジ・エンド', snow: '雪原', cherry: '桜', mushroom: 'キノコ島', dayplains: '昼の平原', beach: '浜辺', snowday: '雪の昼', custom: 'カスタム' }[state.biomeTheme];
  set('settingsSummaryDisplay', biomeLabel ? biomeLabel + ' テーマ' : 'デフォルト テーマ');
  set('settingsSummaryNotify', !state.notify || !state.notify.enabled ? 'オフ'
    : (!state.notify.supported && !state.notify.updated) ? '種類がオフ' : 'オン');
  set('settingsSummaryAppInstall', isStandaloneApp() ? 'アプリとして起動中' : 'ホーム画面・デスクトップに追加');
  set('settingsSummaryDev', 'ぴっつ (pizz-p2)');
}
document.querySelectorAll('[data-settings-open]').forEach((btn) => {
  btn.addEventListener('click', () => openSettingsPage(btn.dataset.settingsOpen));
});
document.querySelectorAll('[data-settings-back]').forEach((btn) => {
  btn.addEventListener('click', closeSettingsPage);
});
/* フィードバックフォームの折りたたみ。開いたときだけ読み込む */
{
  const toggle = $('feedbackToggle');
  const body = $('feedbackBody');
  const label = $('feedbackToggleLabel');
  if (toggle && body) {
    toggle.addEventListener('click', () => {
      const open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (label) label.textContent = open ? 'フォームを折りたたむ' : 'フォームを開く';
      if (open) loadFeedbackForm();
    });
  }
}
function renderSettings() {
  updateSettingsSummaries();
  renderCompareControls();
  renderBackupNote();
  renderNotifySettings();
  const preset = activePreset();
  if (els.presetExportAllBtn) els.presetExportAllBtn.disabled = !hasPresets();
  // プリセット0件では案内枠内の追加ボタンと重複するので下の追加ボタンと、
  // 対象が無い操作の説明 (…メニュー・並び替え・メモ) を隠す
  if (els.presetAddBtn) els.presetAddBtn.hidden = !hasPresets();
  if (els.presetManageNote) els.presetManageNote.hidden = !hasPresets();
  if (els.presetReorderNote) els.presetReorderNote.hidden = !hasPresets();
  const addSubmit = els.addForm.querySelector('button[type="submit"]');
  els.addInput.disabled = !preset;
  if (addSubmit) addSubmit.disabled = !preset;
  els.addInput.placeholder = preset
    ? 'MOD名で検索（例: Sodium）'
    : (hasPresets() ? 'プリセットを選択するとMODを追加できます' : 'プリセットを追加するとMODを追加できます');
  // 候補の「追加済み」は選択中プリセット基準。切り替えやMOD削除で
  // 食い違ったら描き直す (古い表示のまま押せない／押せるのを防ぐ)
  if (!preset && lastAddHits) { lastAddHits = null; els.searchResults.innerHTML = ''; }
  else if (lastAddHits && addCandidatesSig(lastAddHits) !== lastAddHitsSig) renderAddCandidates(lastAddHits);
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
      + state.presets.map((p, i) => presetRowHtml(p, i, { showSelect: true })).join('');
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
    const img = modIconHtml(p && p.icon_url, name, 'row-icon');
    const inherited = e.owner.id !== preset.id;
    const fresh = !!(e.owner.notInstalled && e.owner.notInstalled[e.slug]);
    return `<div class="manage-row" data-manage-slug="${esc(e.slug)}">${img}
      <div class="grow"><div class="rname">${esc(name)}</div><div class="rmeta">${esc(e.slug)}</div></div>
      ${inherited ? `<span class="tag" title="派生元プリセット「${esc(e.owner.name)}」のMODです。削除は派生元プリセットで行ってください">${icon('branch','ic ic-sm')}${esc(e.owner.name)} から継承</span>` : ''}
      ${fresh ? '<span class="tag fresh">' + icon('tag','ic ic-sm') + '未導入</span>' : ''}
      ${fresh
        ? `<button class="btn btn-small" data-minstall="${esc(e.slug)}" title="実際に導入したら押してください。「未導入」の表示が消えます">${icon('check')}導入した</button>`
        : `<button class="btn btn-small" data-mnotinstall="${esc(e.slug)}" title="まだ入れていないMODに「未導入」の表示を付けます">${icon('tag')}未導入にする</button>`}
      ${inherited ? '' : `<button class="icon-btn icon-btn-danger" data-mremove="${esc(e.slug)}" title="「${esc(name)}」を削除" aria-label="「${esc(name)}」を削除">${icon('trash')}</button>`}
    </div>`;
  }).join('') || '<p class="note">' + icon('compass','ic ic-sm') + 'MODがありません。上の入力欄から名前で検索して追加できます。</p>';

  els.presetList.innerHTML = state.presets.map((p, i) => presetRowHtml(p, i)).join('');
}
els.manageList.addEventListener('click', async (e) => {
  const rm = e.target.closest('[data-mremove]');
  if (rm) {
    const slug = rm.dataset.mremove;
    const preset = activePreset();
    if (!preset) return;
    const ok = await confirmOverlay({
      title: '削除の確認',
      body: `「${esc(projects[slug] ? projects[slug].title : slug)}」をプリセット「${esc(preset.name)}」から削除しますか？<br>プリセットから外すだけで、MODのファイル自体は消えません。あとから追加し直せます。`,
      okLabel: '削除する', danger: true,
    });
    if (ok) {
      preset.mods = preset.mods.filter((s) => s !== slug);
      if (preset.notInstalled) delete preset.notInstalled[slug];
      save(); refreshPresetViews();
    }
    return;
  }
  const notIns = e.target.closest('[data-mnotinstall]');
  if (notIns) {
    const slug = notIns.dataset.mnotinstall;
    const preset = activePreset();
    if (!preset) return;
    const entry = effectiveMods(preset).find((x) => x.slug === slug);
    if (entry) {
      entry.owner.notInstalled = entry.owner.notInstalled || {};
      entry.owner.notInstalled[slug] = true;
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
    if (entry) {
      const restore = focusNextInstall(els.manageList, 'data-minstall', ins);
      if (entry.owner.notInstalled) delete entry.owner.notInstalled[slug];
      save(); refreshPresetViews();
      if (restore) restore();
    }
  }
});

/* ================= プリセット管理 ================= */
/* 同じ名前のプリセットがあると、選択や派生元の指定で見分けが付かなくなるため作らせない */
function presetNameError(name, excludeId) {
  if (name.length > 100) return 'プリセット名が長すぎます（100文字まで）。短くしてください。';
  return state.presets.some((x) => x.id !== excludeId && x.name === name)
    ? `「${name}」という名前のプリセットがすでにあります。別の名前を付けてください。`
    : null;
}
async function pickBasePreset({ title, excludeIds, currentId, note }) {
  const items = [{ label: 'なし（通常のプリセット）', icon: 'chest', meta: '' }];
  const candidates = state.presets.filter((p) => !excludeIds.includes(p.id));
  for (const p of candidates) items.push({ label: p.name, icon: 'branch', meta: `全 ${effectiveMods(p).length} MOD` });
  const idx = await choiceOverlay({ title, items, note });
  if (idx === -1) return undefined;
  if (idx === 0) return null;
  return candidates[idx - 1].id === currentId ? currentId : candidates[idx - 1].id;
}
/* プリセット追加はステップ形式 (1:名前 → 2:対象 → 3:MOD)。
   途中でやめたら作らない。戻っても入力内容は保持する。
   完了時に作成してアクティブ化し、作成したプリセットを返す (やめたら null)。 */
function createPresetFlow() {
  return new Promise((resolve) => {
    const draft = {
      step: 1,
      name: '',
      baseId: null,
      version: state.version || '',
      loader: state.loader || 'fabric',
      mods: [], // [{slug, title, icon_url}] このプリセット自身の追加分
      query: '',
      hits: [], // 検索候補 [{slug, title, icon_url, downloads, result, error}]
      message: '',
      pending: null, // 前提MOD確認待ち {mod, missing}
    };
    let suggestTimer = null;
    let suggestSeq = 0;
    const base = () => (draft.baseId ? presetById(draft.baseId) : null);
    const target = () => {
      const b = base();
      return b ? { version: b.version, loader: b.loader } : { version: draft.version, loader: draft.loader };
    };
    const inheritedSlugs = () => {
      const b = base();
      return new Set(b ? effectiveMods(b).map((e) => e.slug) : []);
    };
    const finish = (preset) => { closeOverlay(); resolve(preset); };
    const ov = openOverlay('<div id="wizardRoot"></div>', () => resolve(null));
    ov.querySelector('.overlay-panel').setAttribute('aria-label', 'プリセットを追加');
    const root = ov.querySelector('#wizardRoot');

    function stepHead(title) {
      const labels = ['名前', '対象', 'MOD'];
      return `<h3>プリセットを追加</h3>
        <p class="note wizard-step-label">ステップ ${draft.step}/3: ${labels[draft.step - 1]}</p>
        <div class="wizard-steps" aria-hidden="true">${labels.map((l, i) =>
          `<span class="wizard-step${i + 1 === draft.step ? ' current' : ''}${i + 1 < draft.step ? ' done' : ''}">${i + 1}. ${l}</span>`).join('')}</div>
        <h4 class="wizard-title" tabindex="-1">${esc(title)}</h4>`;
    }
    function navBtns(nextLabel) {
      return `<div class="overlay-btns wizard-btns">
        <button class="btn" id="wzCancel">${icon('cross')}やめる</button>
        ${draft.step > 1 ? `<button class="btn" id="wzBack">${icon('arrow_left')}戻る</button>` : ''}
        <button class="btn btn-green" id="wzNext">${icon(draft.step === 3 ? 'check' : 'arrow_right')}${nextLabel}</button>
      </div>
      <p class="wizard-json-link"><button type="button" class="text-link" id="wzJsonImport">JSONファイル／本文から取り込む場合はこちら</button></p>`;
    }
    function bindNav(onNext) {
      root.querySelector('#wzCancel').addEventListener('click', () => finish(null));
      const jsonLink = root.querySelector('#wzJsonImport');
      if (jsonLink) jsonLink.addEventListener('click', () => {
        // 入力途中なら、無警告で下書きを捨てないよう1回目で警告する
        const nameInput = root.querySelector('#wzName');
        const dirty = draft.step > 1 || draft.mods.length
          || (nameInput && nameInput.value.trim());
        if (dirty && !jsonLink.dataset.warned) {
          jsonLink.dataset.warned = '1';
          jsonLink.textContent = '入力中の内容は消えます。もう一度押すとJSONの取り込みへ進みます';
          return;
        }
        finish(null);
        setTab('settings');
        openSettingsPage('settingsPreset', { noFocus: true });
        const body = $('presetIoBody');
        const toggle = $('presetIoToggle');
        if (body && body.hidden && toggle) toggle.click();
        const block = document.querySelector('.preset-io-block');
        if (block) block.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
        if (toggle) toggle.focus({ preventScroll: true });
      });
      const back = root.querySelector('#wzBack');
      if (back) back.addEventListener('click', () => { draft.step--; render(); });
      root.querySelector('#wzNext').addEventListener('click', onNext);
    }
    function showError(message) {
      const errEl = root.querySelector('#wzError');
      if (errEl) { errEl.textContent = message; errEl.hidden = false; }
    }

    /* ---- ステップ1: 名前 (+派生元) ---- */
    function renderStep1() {
      const baseOptions = hasPresets() ? `
        <label class="overlay-label" for="wzBase">派生元（任意）</label>
        <p class="note" style="font-size:13px;margin-bottom:8px">派生元を選ぶと、そのプリセットのMODを引き継いで、追加分だけを管理できます。分からなければ「なし」でOKです。</p>
        <select id="wzBase" aria-label="派生元">
          <option value=""${!draft.baseId ? ' selected' : ''}>なし（通常のプリセット）</option>
          ${state.presets.map((p) => `<option value="${esc(p.id)}"${p.id === draft.baseId ? ' selected' : ''}>${esc(p.name)}（全 ${effectiveMods(p).length} MOD）</option>`).join('')}
        </select>` : '';
      root.innerHTML = `${stepHead('プリセットの名前を決める')}
        <p class="note" style="font-size:13px;margin-bottom:12px">プリセット（起動構成）は、MODの組み合わせに名前を付けて保存するものです。まずは名前を決めてください。入れるMODはあとから追加できます。</p>
        <label class="overlay-label" for="wzName">プリセット名</label>
        <input type="text" id="wzName" value="${esc(draft.name)}" placeholder="例: サバイバル用、建築用、軽量化セット">
        ${baseOptions}
        <p class="note check-stale" id="wzError" role="alert" style="margin:0" hidden></p>
        ${navBtns('次へ')}`;
      const input = root.querySelector('#wzName');
      input.focus();
      const next = () => {
        draft.name = input.value.trim();
        const baseSel = root.querySelector('#wzBase');
        const newBaseId = baseSel && baseSel.value ? baseSel.value : null;
        if (newBaseId !== draft.baseId) { draft.hits = []; draft.pending = null; }
        draft.baseId = newBaseId;
        if (!draft.name) { showError('名前を入力してください。空のままでは進めません。'); input.focus(); return; }
        const dup = presetNameError(draft.name);
        if (dup) { showError(dup); input.focus(); input.select(); return; }
        if (draft.baseId && presetChain(presetById(draft.baseId)).length >= 6) {
          showError('派生は5段階までです。別の派生元を選ぶか、「なし」にしてください。');
          return;
        }
        // 派生元を変えたら、引き継ぎ分と重なる追加MODは外す
        const inherited = inheritedSlugs();
        draft.mods = draft.mods.filter((m) => !inherited.has(m.slug));
        draft.step = 2;
        render();
      };
      bindNav(next);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') next(); });
    }

    /* ---- ステップ2: 対象 (バージョン＋ローダー) ---- */
    function renderStep2() {
      const b = base();
      const t = target();
      const versions = gameVersions.length ? gameVersions : (t.version ? [t.version] : []);
      const versionOptions = versions.includes(t.version) || !t.version ? versions : [t.version, ...versions];
      root.innerHTML = `${stepHead('チェックする対象を選ぶ')}
        <p class="note" style="font-size:13px;margin-bottom:12px">このプリセットのMODが対応しているか確認する対象です。遊ぶMinecraftのバージョンと、ローダー（Fabricなど、MODを動かす土台の種類）を、使っているものに合わせてください。あとから変更もできます。</p>
        ${b ? `<p class="note check-stale" style="margin-bottom:12px">派生元「${esc(b.name)}」と対象を共有するため、ここでは変更できません（Minecraft ${esc(b.version || '…')} / ${esc(loaderLabel(b.loader))}）。</p>` : ''}
        <label class="overlay-label" for="wzVersion">Minecraftバージョン</label>
        <select id="wzVersion" aria-label="Minecraftバージョン" ${b ? 'disabled' : ''}>${versionOptionsHtml(versionOptions, t.version)}</select>
        <label class="overlay-label" for="wzLoader">ローダー</label>
        <select id="wzLoader" aria-label="ローダー" ${b ? 'disabled' : ''}>${LOADERS.map((l) => `<option value="${l}"${l === t.loader ? ' selected' : ''}>${loaderLabel(l)}</option>`).join('')}</select>
        <p class="note check-stale" id="wzError" role="alert" style="margin:0" hidden></p>
        ${navBtns('次へ')}`;
      if (!gameVersions.length) {
        // バージョン一覧がまだ無ければ取得して選択肢を埋める
        api('/tag/game_version').then((data) => {
          gameVersions = data.filter((v) => v.version_type === 'release').map((v) => v.version);
          gameVersionsLoadedAt = Date.now();
          if (!draft.version && !base()) draft.version = gameVersions[0] || '';
          if (draft.step !== 2) return;
          // 取得中にユーザーが変えた選択と操作位置を、描き直しで戻さない
          const vSel = root.querySelector('#wzVersion');
          const lSel = root.querySelector('#wzLoader');
          if (!base() && vSel && vSel.value) draft.version = vSel.value;
          if (!base() && lSel && lSel.value) draft.loader = lSel.value;
          const focusId = document.activeElement && root.contains(document.activeElement)
            ? document.activeElement.id : null;
          renderStep2();
          if (focusId) {
            const el = root.querySelector('#' + focusId);
            if (el) el.focus({ preventScroll: true });
          }
        }).catch(() => {
          // 今のバージョンで進める場合でも、選択肢が増えない理由は知らせる
          if (draft.step === 2) showError(target().version
            ? 'バージョン一覧を取得できませんでした。今のバージョンのまま進むか、通信状態を確認して開き直してください。'
            : 'バージョン一覧を取得できませんでした。通信状態を確認して、もう一度開いてください。');
        });
      }
      bindNav(() => {
        if (!base()) {
          const v = root.querySelector('#wzVersion').value;
          const l = root.querySelector('#wzLoader').value;
          // 対象が変わったら古い候補バッジ・前提確認を残さない
          if (v !== draft.version || l !== draft.loader) { draft.hits = []; draft.pending = null; }
          draft.version = v;
          draft.loader = l;
        }
        if (!target().version) { showError('Minecraftバージョンを選んでください。'); return; }
        draft.step = 3;
        render();
      });
      const focusEl = root.querySelector(b ? '.wizard-title' : '#wzVersion');
      if (focusEl) focusEl.focus({ preventScroll: true });
    }

    /* ---- ステップ3: MOD追加 ---- */
    function hitBadge(hit) {
      const t = target();
      if (hit.error || !hit.result) return '<span class="badge unknown">' + icon('warn') + '確認できませんでした</span>';
      if (!hit.result.supported) return '<span class="badge ng">' + icon('cross') + `${esc(t.version)} / ${esc(loaderLabel(t.loader))} 未対応</span>`;
      return isBetaResult(hit.result)
        ? '<span class="badge beta">' + icon('warn') + `${esc(t.version)} / ${esc(loaderLabel(t.loader))} ${supportStatusLabel(hit.result)}</span>`
        : '<span class="badge ok">' + icon('shield') + `${esc(t.version)} / ${esc(loaderLabel(t.loader))} 対応済み</span>`;
    }
    function renderStep3() {
      const b = base();
      const inherited = inheritedSlugs();
      const addedSlugs = new Set(draft.mods.map((m) => m.slug));
      const hitsHtml = draft.hits.map((h) => {
        const exists = addedSlugs.has(h.slug) || inherited.has(h.slug);
        return `<button type="button" class="btn search-hit" data-wz-add="${esc(h.slug)}" ${exists ? 'disabled' : ''}>
          ${modIconHtml(h.icon_url, h.title || h.slug, 'search-hit-icon')}
          <span class="search-hit-main"><span class="search-hit-name">${esc(h.title)}</span><span class="search-hit-meta">${esc(h.slug)} ・ ${icon('arrow_down')} ${formatDownloads(h.downloads)}</span>${hitBadge(h)}</span>
          <span class="search-hit-action">${exists ? '追加済み' : `${icon('plus')} 追加`}</span>
        </button>`;
      }).join('');
      const addedHtml = draft.mods.length ? draft.mods.map((m) => `
        <div class="manage-row">
          ${modIconHtml(m.icon_url, m.title || m.slug, 'row-icon')}
          <span class="grow"><span class="rname">${esc(m.title || m.slug)}</span><span class="rmeta">${esc(m.slug)}</span></span>
          <button type="button" class="btn btn-small" data-wz-remove="${esc(m.slug)}" aria-label="「${esc(m.title || m.slug)}」を外す">${icon('cross')}外す</button>
        </div>`).join('')
        : '<p class="note">まだMODが入っていません。</p>';
      const pendingHtml = draft.pending ? `
        <div class="wizard-pending">
          <p class="note" style="font-size:13px">「${esc(draft.pending.mod.title || draft.pending.mod.slug)}」には前提MODが必要です: ${draft.pending.missing.map((d) => esc(d.name)).join('、')}。前提MODが無いと動かないことがあります。</p>
          <div class="overlay-btns">
            <button class="btn" id="wzPendingCancel">追加しない</button>
            <button class="btn" id="wzPendingOnly">このMODだけ追加</button>
            <button class="btn btn-green" id="wzPendingAll">${icon('branch')}前提MODも追加</button>
          </div>
        </div>` : '';
      root.innerHTML = `${stepHead('MODを追加する')}
        <p class="note" style="font-size:13px;margin-bottom:12px">MOD名を入力すると候補が出ます。候補を押すと追加リストに入ります。ModrinthのURLやスラッグ（URL末尾の英字ID、例: sodium）でも追加できます。MODを入れなくても作成でき、あとから追加できます。</p>
        ${b ? `<p class="note" style="font-size:13px;margin-bottom:12px">派生元「${esc(b.name)}」のMOD（${inherited.size}件）は引き継がれます。ここでは追加分だけを選んでください。</p>` : ''}
        <label class="overlay-label" for="wzModInput">MOD名で検索</label>
        <div class="wizard-search">
          <input type="text" id="wzModInput" value="${esc(draft.query)}" placeholder="MOD名で検索（例: Sodium）" autocomplete="off">
          <button type="button" class="btn btn-green" id="wzModAdd">${icon('plus')}追加</button>
        </div>
        ${draft.message ? `<p class="note mod-search-message" aria-live="polite">${esc(draft.message)}</p>` : ''}
        ${pendingHtml}
        <div class="choice-list wizard-hits" role="group" aria-label="検索候補" aria-live="polite">${hitsHtml}</div>
        <h4 class="wizard-title">追加するMOD（${draft.mods.length}件）</h4>
        <div class="wizard-added">${addedHtml}</div>
        ${navBtns('作成する')}`;
      const input = root.querySelector('#wzModInput');
      input.addEventListener('input', () => {
        draft.query = input.value;
        draft.message = '';
        clearTimeout(suggestTimer);
        const seq = ++suggestSeq;
        const q = input.value.trim();
        if (q.length < 2 || /modrinth\.com\//i.test(q)) { draft.hits = []; renderHitsOnly(); return; }
        suggestTimer = setTimeout(async () => {
          try {
            const facets = encodeURIComponent('[["project_type:mod"]]');
            const data = await api(`/search?query=${encodeURIComponent(q)}&facets=${facets}&limit=8`);
            if (seq !== suggestSeq || draft.step !== 3) return;
            const hits = (data.hits || []).map((h) => ({
              slug: h.slug, title: h.title, icon_url: h.icon_url || '', downloads: h.downloads,
              result: null, error: false,
            }));
            for (const h of hits) {
              projects[h.slug] = projects[h.slug] || { slug: h.slug, title: h.title, icon_url: h.icon_url, project_type: 'mod', _partial: true };
            }
            // 対象への対応状況も候補に表示する
            await Promise.all(hits.map(async (h) => {
              try { h.result = await checkOne(h.slug, target()); } catch { h.error = true; }
            }));
            if (seq !== suggestSeq || draft.step !== 3) return;
            draft.hits = hits;
            draft.message = hits.length ? '' : '該当するMODが見つかりませんでした。名前を確認してください。';
            renderStep3KeepFocus();
          } catch {
            if (seq !== suggestSeq || draft.step !== 3) return;
            draft.message = '検索できませんでした。通信状態を確認して、もう一度お試しください。';
            renderStep3KeepFocus();
          }
        }, 300);
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addByInput(); } });
      root.querySelector('#wzModAdd').addEventListener('click', addByInput);
      root.querySelectorAll('[data-wz-add]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hit = draft.hits.find((h) => h.slug === btn.dataset.wzAdd);
          if (hit) tryAddMod({ slug: hit.slug, title: hit.title, icon_url: hit.icon_url });
        });
      });
      root.querySelectorAll('[data-wz-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.mods = draft.mods.filter((m) => m.slug !== btn.dataset.wzRemove);
          renderStep3KeepFocus();
        });
      });
      if (draft.pending) {
        root.querySelector('#wzPendingCancel').addEventListener('click', () => { draft.pending = null; renderStep3KeepFocus(); });
        root.querySelector('#wzPendingOnly').addEventListener('click', () => {
          const mod = draft.pending.mod;
          draft.pending = null;
          pushMod(mod);
        });
        root.querySelector('#wzPendingAll').addEventListener('click', async () => {
          const { mod, missing } = draft.pending;
          draft.pending = null;
          for (const d of missing) {
            let title = d.name;
            let iconUrl = '';
            try { const p = await fetchProject(d.slug); title = p.title || title; iconUrl = p.icon_url || ''; } catch { /* ignore */ }
            if (!draft.mods.some((m) => m.slug === d.slug) && !inheritedSlugs().has(d.slug)) {
              draft.mods.push({ slug: d.slug, title, icon_url: iconUrl });
            }
          }
          pushMod(mod);
        });
      }
      if (!draft.pending && document.activeElement === document.body) input.focus({ preventScroll: true });
      if (draft.pending) {
        const pendingBtn = root.querySelector('#wzPendingAll');
        if (pendingBtn && document.activeElement === document.body) pendingBtn.focus({ preventScroll: true });
      }
      bindNav(() => {
        if (draft.pending) {
          draft.message = '前提MODの確認が残っています。「前提MODも追加」「このMODだけ追加」「追加しない」のどれかを選んでから作成してください。';
          renderStep3KeepFocus();
          return;
        }
        const t = target();
        const p = { id: uid(), name: draft.name, mods: draft.mods.map((m) => m.slug),
          parentId: draft.baseId || null, memo: '', notInstalled: {}, version: t.version, loader: t.loader };
        state.presets.push(p);
        setActivePreset(p.id);
        save(); refreshPresetViews();
        finish(p);
      });
    }
    function renderHitsOnly() {
      // 入力中は候補だけ消して、入力欄のフォーカスを保つ
      const hitsEl = root.querySelector('.wizard-hits');
      if (hitsEl) hitsEl.innerHTML = '';
    }
    function renderStep3KeepFocus() {
      const input = root.querySelector('#wzModInput');
      const hadFocus = input && document.activeElement === input;
      const pos = hadFocus && typeof input.selectionStart === 'number' ? input.selectionStart : null;
      renderStep3();
      if (hadFocus) {
        const next = root.querySelector('#wzModInput');
        next.focus();
        if (pos !== null) { try { next.setSelectionRange(pos, pos); } catch { /* ignore */ } }
      }
    }
    function pushMod(mod) {
      if (!draft.mods.some((m) => m.slug === mod.slug) && !inheritedSlugs().has(mod.slug)) draft.mods.push(mod);
      draft.query = '';
      draft.hits = [];
      draft.message = '';
      renderStep3KeepFocus();
    }
    async function tryAddMod(mod) {
      if (draft.mods.some((m) => m.slug === mod.slug) || inheritedSlugs().has(mod.slug)) {
        draft.message = 'すでに追加されています。';
        renderStep3KeepFocus();
        return;
      }
      // 前提MODの確認 (作成前なので、仮のプリセットで判定する)
      const t = target();
      const temp = { id: '__wizard__', name: draft.name, mods: draft.mods.map((m) => m.slug),
        parentId: draft.baseId || null, memo: '', notInstalled: {}, version: t.version, loader: t.loader };
      const missing = await missingDepsFor(mod.slug, temp);
      if (draft.step !== 3) return;
      const stillMissing = missing.filter((d) => !draft.mods.some((m) => m.slug === d.slug) && !inheritedSlugs().has(d.slug));
      if (stillMissing.length) {
        draft.pending = { mod, missing: stillMissing };
        renderStep3KeepFocus();
        return;
      }
      pushMod(mod);
    }
    async function addByInput() {
      const input = root.querySelector('#wzModInput');
      const q = input.value.trim();
      if (!q) { draft.message = '追加したいMODの名前を入力してください（例: Sodium）。'; renderStep3KeepFocus(); return; }
      const parsedUrl = parseModrinthSlug(q);
      if (parsedUrl && parsedUrl.invalid) {
        draft.message = modrinthUrlError(parsedUrl);
        renderStep3KeepFocus();
        return;
      }
      const slugOrName = parsedUrl && parsedUrl.slug ? parsedUrl.slug : normalizeSlugOrId(q);
      let project = null;
      try { project = await fetchProject(slugOrName); } catch { /* 名前検索へ */ }
      if (draft.step !== 3) return;
      if (project) {
        if (project.project_type && project.project_type !== 'mod') {
          draft.message = `「${project.title || slugOrName}」はMODではありません（リソースパックやシェーダー等は追加できません）。`;
          renderStep3KeepFocus();
          return;
        }
        tryAddMod({ slug: project.slug || slugOrName, title: project.title || slugOrName, icon_url: project.icon_url || '' });
        return;
      }
      if (parsedUrl) {
        draft.message = 'そのURLのMODがModrinthで見つかりませんでした。';
        renderStep3KeepFocus();
        return;
      }
      // スラッグで見つからなければ名前検索の候補を出す
      // (1文字だと候補検索が動かないので、無言で終わらせず理由を出す)
      if (q.length < 2) {
        draft.message = '該当するMODが見つかりませんでした。名前は2文字以上で検索するか、ModrinthのページURLで追加してみてください。';
        renderStep3KeepFocus();
        return;
      }
      draft.query = q;
      input.dispatchEvent(new Event('input'));
    }

    function render() {
      if (draft.step === 1) renderStep1();
      else if (draft.step === 2) renderStep2();
      else renderStep3();
      const panel = ov.querySelector('.overlay-panel');
      if (panel) panel.scrollTop = 0;
      /* ステップを進むと前の画面の要素ごと消えてフォーカスが外れ、
         キーボード操作ではTabを押すまでどこにも入れなかった。
         次のステップの最初の入力先へ移す (ステップ3の検索欄は、
         スマホで勝手にキーボードが開かないようマウス等のときだけ) */
      if (draft.step === 2) {
        const versionSel = root.querySelector('#wzVersion');
        const target = versionSel && !versionSel.disabled ? versionSel : root.querySelector('#wzNext');
        if (target) target.focus({ preventScroll: true });
      } else if (draft.step === 3 && window.matchMedia('(pointer: fine)').matches) {
        const input = root.querySelector('#wzModInput');
        if (input) input.focus({ preventScroll: true });
      }
    }
    render();
  });
}
async function renamePresetFlow(p) {
  const name = await nameOverlay({ title: '名前を変更', initial: p.name, okLabel: '変更する', label: 'プリセット名', placeholder: '例: サバイバル用',
    validate: (name) => presetNameError(name, p.id) });
  if (!name) return;
  // 入力中に別タブの変更でstateが差し替わっている場合があるため引き直す
  const current = presetById(p.id);
  if (!current) { showModUpdateToast(['このプリセットは削除されています']); refreshPresetViews(); return; }
  current.name = name;
  save(); refreshPresetViews();
}
async function editPresetMemoFlow(p) {
  const memo = await new Promise((resolve) => {
    const ov = openOverlay(`
      <h3>${icon('book')}メモを編集</h3>
      <p class="note">プリセット「${esc(p.name)}」のメモです。用途や注意書きを書いておけます（例: サバイバル用。影MODは重いので切ってある）。共有リンクやJSONエクスポートにも含まれます。空にすると消えます。</p>
      <label class="overlay-label" for="ovMemo">メモ</label>
      <textarea id="ovMemo" rows="6" maxlength="1000" placeholder="例: サバイバル用">${esc(p.memo || '')}</textarea>
      <div class="overlay-btns">
        <button type="button" class="btn" id="ovCancel">${icon('cross')}やめる</button>
        <button type="button" class="btn btn-green" id="ovOk">${icon('check')}保存する</button>
      </div>`, () => resolve(null));
    const input = ov.querySelector('#ovMemo');
    input.focus();
    ov.querySelector('#ovCancel').addEventListener('click', () => { closeOverlay(); resolve(null); });
    ov.querySelector('#ovOk').addEventListener('click', () => { closeOverlay(); resolve(input.value.trim().slice(0, 1000)); });
  });
  if (memo === null) return;
  // 入力中に別タブの変更でstateが差し替わっている場合があるため引き直す
  const current = presetById(p.id);
  if (!current) { showModUpdateToast(['このプリセットは削除されています']); refreshPresetViews(); return; }
  current.memo = memo;
  save(); refreshPresetViews();
}
async function duplicatePresetFlow(p) {
  const name = await nameOverlay({ title: 'プリセットを複製', initial: p.name + 'のコピー', okLabel: '複製する', label: '新しいプリセット名', note: '元のプリセットのMODを引き継いだコピーを作ります。',
    validate: (name) => presetNameError(name) });
  if (!name) return;
  const np = { id: uid(), name, mods: p.mods.slice(), parentId: p.parentId, memo: p.memo || '', notInstalled: Object.assign({}, p.notInstalled), version: p.version, loader: p.loader };
  state.presets.push(np);
  save(); refreshPresetViews();
}
async function changeBaseFlow(p) {
  if (checkingAll) { showModUpdateToast(['チェック中は派生元を変更できません。終わってからもう一度お試しください']); return; }
  const exclude = [p.id, ...descendantsOf(p.id).map((d) => d.id)];
  const baseId = await pickBasePreset({ title: '派生元を変更', excludeIds: exclude, currentId: p.parentId, note: '派生元を選ぶと、そのプリセットのMODを引き継いで、追加分だけを管理できます。「なし」にすると通常のプリセットになります。' });
  if (baseId === undefined || baseId === p.parentId) return;
  // 深さは新しい派生元の段数＋自分の派生先方向の高さで決まる
  // (自分の今の祖先の段数で見ると、派生先が深い場合に上限を超えて
  //  ルート側のMODが引き継がれなくなる)
  // 旧派生元から継承していたMODのうち、新しい構成に残らない分は無警告で
  // 消えないよう件数を出して確認する (全部残したい場合は「派生を解除」)
  const oldInherited = p.parentId ? effectiveMods(presetById(p.parentId)).map((e) => e.slug) : [];
  const newInherited = new Set(baseId ? effectiveMods(presetById(baseId)).map((e) => e.slug) : []);
  const lost = oldInherited.filter((slug) => !newInherited.has(slug) && !p.mods.includes(slug));
  if (lost.length) {
    const ok = await confirmOverlay({
      title: '派生元を変更',
      body: `今の派生元から引き継いでいるMOD ${lost.length} 件が、このプリセットから外れます。引き継いだ分も全部残したい場合は、キャンセルして「派生を解除」を使ってください。`,
      okLabel: '変更する',
    });
    if (!ok) return;
  }
  if (baseId && presetChain(presetById(baseId)).length + presetSubtreeHeight(p) > 6) {
    await confirmOverlay({ title: '派生の上限', body: '派生は5段階までです。このプリセットには派生先があるため、選んだ派生元の下に付けると上限を超えてしまいます。別の派生元を選ぶか、「なし」にしてください。', okLabel: '閉じる', hideCancel: true });
    return;
  }
  p.parentId = baseId;
  // 新しい派生元から継承するMODと重なる自前MODは除く
  // (残すと継承側に隠れて削除できず、エクスポート往復で構成が変わるため)。
  // 派生先が自前で持っている分も同じ理由で除く
  if (baseId) {
    const inherited = new Set(effectiveMods(presetById(baseId)).map((e) => e.slug));
    for (const member of [p, ...descendantsOf(p.id)]) {
      member.mods = member.mods.filter((slug) => !inherited.has(slug));
      if (member.notInstalled) { for (const slug of inherited) delete member.notInstalled[slug]; }
    }
  }
  // 対象は新しい派生元チェーンに連動させる (派生先の子孫も含む)
  const root = rootPreset(p);
  for (const member of [p, ...descendantsOf(p.id)]) {
    member.version = root.version;
    member.loader = root.loader;
  }
  syncTargetFromActive();
  save(); refreshPresetViews();
}
async function materializeFlow(p) {
  if (checkingAll) { showModUpdateToast(['チェック中は派生を解除できません。終わってからもう一度お試しください']); return; }
  const ok = await confirmOverlay({
    title: '派生を解除',
    body: `派生元から引き継いでいるMODも含めて、すべて「${esc(p.name)}」自身のMODにしますか？派生元とのつながりはなくなります。`,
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
  if (checkingAll && state.activeId === p.id) {
    showModUpdateToast(['チェック中は使用中のプリセットを削除できません。終わってからもう一度お試しください']);
    return;
  }
  const children = state.presets.filter((c) => c.parentId === p.id);
  // 付け替えで、このプリセットから引き継いでいたMODは派生先からも外れる。
  // 一段上の派生元や派生先自身にも入っている分は残るので、それを除いて数える
  const parent = p.parentId ? presetById(p.parentId) : null;
  const keptAbove = new Set(parent ? effectiveMods(parent).map((e) => e.slug) : []);
  const childLabel = (c) => {
    const lost = p.mods.filter((slug) => !keptAbove.has(slug) && !c.mods.includes(slug)).length;
    return esc(c.name) + (lost ? `（引き継いでいたMOD ${lost}個が外れます）` : '');
  };
  const note = children.length
    ? `<br>派生プリセット（${children.map(childLabel).join('、')}）は、派生元が一段上に付け替わります。` : '';
  const ok = await confirmOverlay({
    title: '削除の確認',
    body: `プリセット「${esc(p.name)}」と追加MOD（${p.mods.length}個）を削除しますか？${note}<br>削除すると元に戻せません（MODのファイル自体は消えません）。`,
    okLabel: '削除する', danger: true,
  });
  if (!ok) return;
  for (const c of children) c.parentId = p.parentId;
  state.presets = state.presets.filter((x) => x.id !== p.id);
  if (state.activeId === p.id) setActivePreset(null); // 勝手に次を選ばず、選択を促す (対象は前回値を保持)
  save(); refreshPresetViews();
}
els.presetList.addEventListener('click', (e) => {
  const upBtn = e.target.closest('[data-pup]');
  const downBtn = e.target.closest('[data-pdown]');
  if (upBtn || downBtn) {
    const id = (upBtn || downBtn).dataset.pup || (upBtn || downBtn).dataset.pdown;
    const idx = state.presets.findIndex((p) => p.id === id);
    const swapWith = upBtn ? idx - 1 : idx + 1;
    if (idx < 0 || swapWith < 0 || swapWith >= state.presets.length) return;
    const hadFocus = document.activeElement === (upBtn || downBtn);
    [state.presets[idx], state.presets[swapWith]] = [state.presets[swapWith], state.presets[idx]];
    save(); refreshPresetViews();
    if (hadFocus) {
      const next = els.presetList.querySelector(`[data-${upBtn ? 'pup' : 'pdown'}="${CSS.escape(id)}"]`);
      // 端まで移動して押した矢印が無効になったら、反対向きの矢印へ移す
      const alt = els.presetList.querySelector(`[data-${upBtn ? 'pdown' : 'pup'}="${CSS.escape(id)}"]`);
      const target = next && !next.disabled ? next : alt;
      if (target && !target.disabled) target.focus({ preventScroll: true });
    }
    return;
  }
  const selectBtn = e.target.closest('[data-pselect]');
  if (selectBtn) {
    const hadFocus = document.activeElement === selectBtn;
    const id = selectBtn.dataset.pselect;
    setActivePreset(id);
    save(); refreshPresetViews();
    // 「選択」ボタン自体が消えるため、同じ行の「…」ボタンへ操作位置を移す
    if (hadFocus) {
      const menuBtn = els.presetList.querySelector(`[data-pmenu="${CSS.escape(id)}"]`);
      if (menuBtn) menuBtn.focus({ preventScroll: true });
    }
    return;
  }
  const btn = e.target.closest('[data-pmenu]');
  if (!btn) return;
  const p = presetById(btn.dataset.pmenu);
  if (!p) return;
  const items = [
    { label: '名前を変更', icon: 'edit', onClick: () => renamePresetFlow(p) },
    { label: 'メモを編集', icon: 'book', onClick: () => editPresetMemoFlow(p) },
    { label: '複製', icon: 'copy', onClick: () => duplicatePresetFlow(p) },
    { label: '派生元を変更', icon: 'branch', onClick: () => changeBaseFlow(p) },
  ];
  if (p.parentId) items.push({ label: '派生を解除', icon: 'layers', onClick: () => materializeFlow(p) });
  items.push({ label: 'エクスポート', icon: 'download', onClick: () => exportPresetFlow(p) });
  items.push({ label: 'プリセットを共有', icon: 'link', onClick: () => sharePresetFlow(p) });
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
  const entry = {
    name: p.name,
    base: parent ? parent.name : null,
    version: p.version || '',
    loader: p.loader || 'fabric',
    mods: p.mods.map((slug) => ({ slug, name: projects[slug] ? projects[slug].title : slug })),
  };
  if (p.memo) entry.memo = p.memo;
  // 「未導入」もバックアップで失われないよう書き出す
  const notInstalled = Object.keys(p.notInstalled || {}).filter((slug) => p.mods.includes(slug));
  if (notInstalled.length) entry.notInstalled = notInstalled;
  return entry;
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
  // 絵文字の途中で切らないよう書記素単位で詰め、末尾のピリオド・空白と
  // Windowsの予約名も避ける
  let cleaned = String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[.\s]+|[.\s]+$/g, '');
  cleaned = Array.from(cleaned).slice(0, 80).join('').replace(/[.\s]+$/g, '');
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(cleaned)) cleaned = '_' + cleaned;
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
  state.lastExportAt = Date.now();
  save();
  renderBackupNote();
}
let presetIoMessageTimer = null;
function setPresetIoMessage(text) {
  if (!els.presetIoMessage) return;
  els.presetIoMessage.textContent = text || '';
  if (text) showModUpdateToast([esc(text)]);
  // コピー完了などの案内が画面に残り続けないよう、しばらくしたら消す
  if (presetIoMessageTimer) clearTimeout(presetIoMessageTimer);
  if (text) presetIoMessageTimer = setTimeout(() => { els.presetIoMessage.textContent = ''; }, 10000);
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
/* JSONの書き出し・取り込みはボタンで開閉 (普段は畳んでおく) */
const presetIoToggle = $('presetIoToggle');
const presetIoBody = $('presetIoBody');
if (presetIoToggle && presetIoBody) {
  presetIoBody.inert = true;
  presetIoToggle.addEventListener('click', () => {
    const open = presetIoBody.hidden;
    presetIoBody.hidden = !open;
    presetIoBody.inert = !open;
    presetIoToggle.setAttribute('aria-expanded', String(open));
    const caret = presetIoToggle.querySelector('.manage-caret');
    if (caret) caret.textContent = open ? '▼' : '▶';
  });
}
if (els.presetExportAllBtn) els.presetExportAllBtn.addEventListener('click', exportAllPresetsFlow);

/* --- 共有リンク: プリセット (派生元チェーン含む) をURLハッシュに埋め込む ---
   中身は短縮形式 {p:[[名前, 派生元, バージョン, ローダー, [スラッグ…]], …]} を
   deflate圧縮 → base64url にしたもの (先頭に "z." を付ける)。
   圧縮できない環境では無圧縮の短縮形式 ("c.")、旧形式 (接頭辞なし) も読み込める。
   開いた側ではJSONインポートと同じ確認オーバーレイを出してから取り込む。 */
function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function base64UrlToBytes(text) {
  const b64 = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
async function deflateBytes(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function inflateBytes(bytes) {
  // 展開後サイズに上限を付ける (細工した共有リンクでタブを落とされないように)
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > 2 * 1024 * 1024) { await reader.cancel(); throw new Error('共有リンクのデータが大きすぎます。'); }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  return out;
}
/* 共有リンク短縮用のMOD辞書: Modrinthの人気MOD上位1000件 (2026-12-24時点) + 追加分。
   辞書にあるMODは番号だけで表せるのでリンクが大幅に短くなる。
   順番を変えると過去のリンクが壊れるため、追加は末尾にだけ行うこと。 */
const SHARE_MOD_DICT = 'fabric-api sodium iris entityculling cloth-config ferrite-core modmenu lithium immediatelyfast yacl fabric-language-kotlin xaeros-minimap entitytexturefeatures veinminer architectury-api sodium-extra entity-model-features xaeros-world-map appleskin not-enough-animations reeses-sodium-options jei 3dskinlayers modernfix veinminer-client continuity geckolib placeholder-api simple-voice-chat moreculling jade zoomify dynamic-fps forge-config-api-port collective fancymenu puzzles-lib konkrete mouse-tweaks balm lambdynamiclights no-chat-reports sound-physics-remastered creativecore kotlin-for-forge chat-heads melody owo-lib badoptimizations essential bookshelf-lib fzzy-config krypton indium language-reload terrablender clumps moonlight searchables controlling c2me-fabric inventory-profiles-next shulkerboxtooltip ambientsounds presence-footsteps debugify enchantment-descriptions malilib biomes-o-plenty distanthorizons oculus memoryleakfix iceberg embeddium resourceful-lib patchouli yungs-api libipn cobblemon betterf3 supermartijn642s-config-lib curios cherished-worlds modelfix timeless-and-classics-zero coroutil midnightlib packet-fixer forgified-fabric-api emi visuality cubes-without-borders morechathistory euphoria-patches supplementaries rrls litematica playeranimator waystones carry-on create optigui fallingleaves better-advancements natures-compass resourceful-config handcrafted puzzle connector rei visual-workbench e4mc fast-ip-ping polymorph lithostitched sodium-shadowy-path-blocks quark farmers-delight netherportalfix controlify cit-resewn better-mount-hud lmd glitchcore ebe fastquit trinkets customskinloader terralith athena-ctm chatanimation spark capes yosbr comforts lootr physicsmod open-parties-and-claims yungs-better-nether-fortresses chipped rhino freecam drippy-loading-screen particle-rain attributefix yungs-better-dungeons kiwi almanac kubejs yungs-better-ocean-monuments modern-ui crash-assistant better-third-person dynamiccrosshair mru dungeons-and-taverns travelersbackpack bobby sophisticated-backpacks yungs-better-mineshafts animatica sodium-options-api toms-storage yungs-better-jungle-temples sophisticated-core chunky yungs-better-end-island better-stats amendments sodium-dynamic-lights yeetus-experimentus mixintrace polytone enhancedvisuals sound servercore particle-core fabrishot supermartijn642s-core-lib ixeris cristel-lib chloride default-options wavey-capes yungs-better-strongholds replaymod cut-through l_enders-cataclysm bettergrassify paginatedadvancements prism-lib towns-and-towers vmp-fabric main-menu-credits yungs-better-witch-huts advancement-plaques veinminer-enchantment tcdcommons i18nupdatemod tectonic shatterbyte-lib item-highlighter easy-anvils invmove libjf scalablelux better-combat yungs-better-desert-temples citadel tooltipfix farmers-delight-refabricated notenoughcrashes zeta yes-steve-model pick-up-notifier fusion-connected-textures cicada another-furniture skyboxify globalpacks yungs-bridges justenoughcharacters deeperdarker starlight what-are-they-up-to cardinal-components-api jamlib starlight-forge betterend bisect-mod corgilib ukulib accessories journeymap alexs-mobs eating-animation immersive-aircraft durability-tooltip txnilib gamma-utils first-person-model imblocker-original lazydfu exposure repurposed-structures-fabric ping-wheel fastload nuit elytra-slot ai-improvements prickle necronomicon easy-magic axiom particular artifacts boat-item-view resourcify better-ping-display-fabric modernfix-mvus bad-wither-no-cookie guard-villagers craftpresence make_bubbles_pop dynamictrees sophisticated-core-unofficial-fabric-port smooth-scroll betternether mmmmmmmmmmmm leaves-be-gone rightclickharvest flashback create-steam-n-rails forge-config-screens subtle-effects yungs-extras spartan-weaponry fallingtree cobblemon-mega-showdown shoulder-surfing-reloaded smarter-farmers-farmers-replant sodium-extras bclib resource-pack-overrides connector-extras better-block-entities emiffect explorers-compass gravestone-mod trek lets-do-vinery villager-names-serilum tips alternate-current respackopts rebind-narrator xaeroplus azurelib friends-and-foes worldedit lootjs oh-the-biomes-weve-gone carpet sophisticated-backpacks-unoffical-fabric-port diagonal-fences macaws-windows naturalist advanced-netherite touhou-little-maid do-a-barrel-roll blur-plus inventoryhudplus macaws-fences-and-walls the-lost-cities createaddition paxi when-dungeons-arise copycats mes-moogs-end-structures geophilic alexs-caves zume unilib vanillabackport highlight cull-leaves aquamirae cobblemon-pokenav threadtweak legendary-tooltips neruina ct-overhaul-village ukus-armor-hud beautify-refabricated zfastnoise creeper-overhaul just-zoom neat create-fabric natures-spirit starter-kit crafting-tweaks overflowing-bars client-tweaks pehkui spartan-shields cobblemon-additions lmft incendium platform nuit-interop aether better-mods-button fast-paintings stoneworks simply-swords iron-furnaces explorify structory-towers hardcore-revival log-begone regions-unexplored navas-zamega asyncparticles ends-delight ambient-environment create-aeronautics better-beds sophisticated-storage-unofficial-fabric-port macaws-bridges fabric-seasons vein-mining no-resource-pack-warnings the-bumblezone-fabric double-doors just-enough-effect-descriptions-jeed trading-post structory badpackets chefs-delight ksyxis travelers-titles structure-layout-optimizer immersive-melodies oceans-delight xaero-zoomout borderless-mining dynamictreesplus obscure-api rechiseled emi-loot moogs-voyager-structures emi-enchanting charm-of-undying stendhal zombie-awareness villages-and-pillages cobbreeding villagersplus dynamic-trees-biomes-o-plenty caelus item-borders lets-do-herbalbrews smooth-swapping mowzies-mobs philips-ruins notenoughrecipebook particle-effects rubidium-extra rctmod fogoverrides species noxesium dynamic-trees-quark enchanting-infuser animal_feeding_trough sparsestructures magnum-torch lets-do-beachparty enhanced-attack-indicator gputape macaws-doors configmanager justenoughbreeding adorabuild-structures viafabricplus spawn-mod geckoanimfix ageing-spawners coolrain twigs macaws-roofs forcecloseworldloadingscreen illager-invasion create-big-cannons advanced-loot-info status-effect-bars tslatentitystatus legendary-monsters snow-real-magic voxy oh-the-trees-youll-grow cobblefurnies rctapi custom-villager-trades blueprint more-cobblemon-tweaks emi-ores tweakeroo enderman-overhaul create-deco emotecraft stackdeobf slice-and-dice monsters-in-the-closet fps-reducer cobblemon-capture-xp lets-do-farm-charm lets-do-meadow bosses-of-mass-destruction global-server-config punchy-fpa dynamic-lights serene-seasons kambrik crawl gd656killicon tree-harvester cluttered bountiful nyfs-spiders cobblemon-fight-or-flight-reborn botarium macaws-stairs dripsounds cull-less-leaves library-ferret create-connected srdp full-brightness-toggle open-loader immersive-armors cobbledollars lets-do-candlelight-farmcharm-compat macaws-furniture better-archeology better-selection walksylib cave-dust enchanted-arsenal bartering-station nvidium auth-me mcwifipnp reactive-music wakes do-api better-compatibility-checker adventurez formations faster-random spawn-animations chatpatches just-enough-resources-jer every-compat dcwa trade-cycling bygone-nether explosive-enhancement difficulty-lock goety galosphere show-me-your-skin pokeblocks dynamicsurroundingsfabric cobblethemes smartbrainlib bridging-mod minihud nether-chested bl4cks-sit lets-do-bakery-farmcharm-compat hearth-and-home weaponmaster radium configured-defaults taczaddon jump-over-fences cobblemon-tim-core kaleidoscope-cookery sable expanded-delight custom-splash-screen trashslot legendary-monuments combat-roll cameraoverhaul you-shall-not-spawn kleeslabs lets-do-brewery-farmcharm-compat cape-provider immersive-ui async-locator ice-and-fire-dragons fast-scrolling formations-nether clientsort sodium-options-mod-compat invmovecompats universal-sawmill animaticarefabricated hearths explorations yungs-menu-tweaks gnetum cobblemon-trainer-battle interactic tool-stats roughly-enough-professions-rep fabric-seasons-extras true-ending missingmons-cobblemon decorative-blocks create-diesel-generators more-mob-variants create-enchantment-industry sodiumleafculling ae2 swingthrough spell-engine endrem bulk-villager-trading emitrades krypton-fnp formations-overworld accessories-compat-layer exordium fabric-seasons-delight-compat critters-and-companions held-item-info cobweb irons-spells-n-spellbooks fallingleavesforge spell-power hold-my-items jade-addons-forge valkyrien-skies simple-hats farmers-knives infinite-music biome-replacer ribbits particular-reforged grass-overhaul forgiving-void fadeless farmers-delight-fabric azurelib-armor satin-free-wakes camera-utils dawn security-craft ad-astra music-notification from-the-fog sophisticated-storage the-lost-castle ecologics enders-delight in-game-account-switcher nullscape moogs-structure-lib redirected dramatic-doors easy-shulker-boxes snowy-spirit macaws-paths-and-pavings visuality-forge night-config-fixes lets-do-nethervinery create-new-age emi-professions-emip better-f1-reborn saturn betterdays brb tmcraft cobblecuisine create-central-kitchen better-clouds cobblemonraiddens cobblemon-playerxp adorable-hamster-pets small-ships promenade just-enough-professions-jep blossom-blade lukis-grand-capitals wizards automobility search-on-mcmod cobblemon-safepastures the-graveyard-fabric connectiblechains modpack-update-checker boat-break-fix mafglib winterly guard-villagers-fabricquilt flerovium treechop silk immersive-paintings kaleidoscope-world-liquor mindful-darkness dragonloot marlow-crystal-optimizer eeeab-s-mobs my-nethers-delight structure-gel-api fwaystones repurposed-structures-forge mezzconfig elytra-trims meet-your-fight simpletms-tms-and-trs-for-cobblemon allthemons-x-mega-showdown-legacy construction-wand luna vulkanmod cc-tweaked macaws-paintings chat-tools inmis runes transparent ash-api extreme_sound_muffler supplementaries-squared ranged-weapon-api mutant-monsters cobblemon-battle-extras better-nether-map skyblocker-liap reacharound additional-structures draggable-lists more-delight lazy-language-loader bellsandwhistles friends-and-foes-forge universal-graves totemcounter rubidium pixelmon skyhanni ok-zoomer lenient-death macaws-trapdoors fpsdisplay cozy-home bedrockify totw-modded icarus deuf-refabricated hybrid-aquatic voidtotem inmisaddon structure-pool-api the-man-from-the-fog no-chat-restrictions create-design-n-decor emienchants lionfish-api interiors numismatic-overhaul lets-do-bloomingnature entity-view-distance mns-moogs-nether-structures betterend-crashed-ships-tweaks huge-structure-blocks lumymon villagerconfig shield-statuses lets-do-wildernature net-music yuushya-townscape detail-armor-bar-reconstructed minecells cobbleverse-badges voidz corpse jade-addons-fabric niftycarts canary skills man-of-many-planes better-tridents fragmentum bosses-of-mass-destruction-forge immersive-lanterns thermoo jewelry tacz-tes-compat macaws-holidays xbob dark-loading-screen yigd playerrevive advancementdisable colorful-hearts prefab clean-f3 yungs-cave-biomes move-subtitles cobble-caf-forms hide-key-binding only-bottle-caps common-network nicer-skies snow soundsbegone feytweaks polymer carved-wood tiny-item-animations cobblemon-pasture-loot frostiful l2library dungeons-and-taverns-ancient-city-overhaul epic-fight-sword-soaring mobsbegone better-than-mending gensokyo-delight-youkais-feasts toadlib extra-mod-integrations statuseffecttimer lesraisins-weapon tdmon longer-chat-history distraction-free-recipes accurate-block-placement-reborn iris-flw-compat moar-concrete diagonal-walls complete-shield-fixes macos-input-fixes diagonal-windows storagedrawers epherolib serverpingerfixer load-my-resources things in-control universal-bone-meal macaws-lights-and-lamps wthit stony-cliffs-are-cool create-jetpack libz mariums-soulslike-weaponry crafttweaker botania no-telemetry cerbons-api too-fast medieval-buildings the-bumblezone betterhurtcam minecraft-comes-alive-reborn item-obliterator colorwheel detail-armor-bar plasmo-voice grind-enchantments smooth-boot-reloaded tidal-towns fast-item-frames craterlib lr-tactical rpl joy-of-painting armor-statues harvest-with-ease better-trim-tooltips jadens-nether-expansion nethers-delight-refabricated cobblemon-ui-tweaks faux-custom-entity-data cobblepedia female-gender icterine better-modlist ars-nouveau despawn-tweaks cull-less-leaves-reforged dynamic-trim autochefs-delight remove-terralith-intro-message crate-delight inventory-particles lets-do-addon-structures talkbubbles lighty screenshot-viewer ati-structures-vanilla-edition mekanism when-dungeons-arise-seven-seas immersive-messages-api tinkers-construct epic-fight armor-chroma-for-fabric rottencreatures repurposed-structures-farmers-delight-compat smooth-scrolling-refurbished world-play-time seasonhud-fabric quartz-elevator universal_ores dynamiccrosshaircompat arsdelight lumyrei pandas-falling-trees dismount-entity create-dragons-plus horsebuff nrb ubes-delight kaleidoscopechinesefood skinshuffle miners-delight baguettelib immersivethunder building-wands brewin-and-chewin ironchests fastanim connected-glass friends-and-foes-beekeeper-hut-fabric emoji-type itemphysic-lite player-animation-library ctov-friends-and-foes-compat attributes title-fixer lost-cities-modern-tweaks inventory-management mossylib endergetic delightful create-dreams-and-desires barbeques-delight-forge mss-moogs-soaring-structures tiny-skeletons viaversion create-structures l2-complements immersiveengineering chunks-fade-in create-ore-excavation inventory-sorting abridged amecs incubation tooltip-scroll cerulean-advancements aaa-particles mantle boids gardens-of-the-dead calcmod rsls bountiful-fares tiertagger herdspanic mischief-illagers dusty-decorations cobblemon-size-variations delete-worlds-to-trash catch-rate-display lets-do-furniture paladins-and-priests better-climbing superflat-world-no-slimes convenient-decor crabbers-delight codechicken-lib patpat torchmaster repurposed-structures-friends-and-foes-compat deep-aether fishing-real ctov-beautify-compat structurify c2me-neoforge obe sunflower-delight autotag cobblesafari parcool simple-discord-rpc goety-revelation cobblemon-badgebox superb-warfare mavapi catch-indicator crosshair-indicator windchimes illage-and-spillage-respillaged lightmans-currency leave-my-bars-alone guideme commandkeys mavm eldritch-end archers almostunified the-broken-script rsinfinitybooster create-goggles just-hammers packed-packs lostcitiesfilter health-indicators relics-mod effective nether-depths-upgrade esf snow-under-trees server-browser inventory-totem pandalib midnightcontrols asynclogger textrues-embeddium-options more-radical-trainers building-but-better cpvp creeper-firework itemphysic plushie-buddies fullstack-watchdog polylib vanilla-refresh scribble custom-player-models nethers-delight applied-energistics-2-wireless-terminals projectile-damage-attribute luckperms refined-storage immortalers-delight bbrb astikorcarts-redux smooth-gui cobblemon-integrations litematica-printer item-scroller spyglass-improvements autoreglib advancements-reloaded'.split(' ');
const SHARE_MOD_INDEX = new Map(SHARE_MOD_DICT.map((slug, i) => [slug, i]));
const SHARE_LOADERS = ['fabric', 'quilt', 'neoforge', 'forge'];
function shareBytesWriter() {
  const out = [];
  return {
    u8: (n) => out.push(n & 0xff),
    varint: (n) => { do { let b = n % 128; n = Math.floor(n / 128); if (n) b += 128; out.push(b); } while (n); },
    // 長さは1バイトで表すため、255バイトを超える文字列は黙って切り捨てずに止める
    // (切り捨てると名前が変わったり文字化けしたりしたまま共有されてしまう)
    text: (s) => {
      const b = new TextEncoder().encode(s);
      if (b.length > 255) throw new Error('プリセット名などが長すぎるため、共有リンクを作れません。名前を短くするか、JSONエクスポートを使ってください。');
      out.push(b.length); out.push(...b);
    },
    // メモ用: 長さをvarintで表すので255バイトを超えても入る
    textLong: (s) => {
      const b = new TextEncoder().encode(s);
      let n = b.length;
      do { let x = n % 128; n = Math.floor(n / 128); if (n) x += 128; out.push(x); } while (n);
      out.push(...b);
    },
    bytes: () => new Uint8Array(out),
  };
}
function shareBytesReader(bytes) {
  let pos = 0;
  // 途中で切れたリンクを、欠けたまま取り込まずにエラーにするため範囲を確かめる
  const need = (n) => { if (pos + n > bytes.length) throw new Error('bad share data'); };
  return {
    u8: () => { need(1); return bytes[pos++]; },
    varint: () => {
      let n = 0; let shift = 1; let b;
      do { need(1); b = bytes[pos++]; n += (b % 128) * shift; shift *= 128; } while (b >= 128);
      return n;
    },
    text: () => {
      need(1);
      const len = bytes[pos++];
      need(len);
      const s = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(pos, pos + len));
      pos += len;
      return s;
    },
    textLong: () => {
      let len = 0; let shift = 1; let b;
      do { need(1); b = bytes[pos++]; len += (b % 128) * shift; shift *= 128; } while (b >= 128);
      if (len > 100000) throw new Error('bad share data');
      need(len);
      const s = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(pos, pos + len));
      pos += len;
      return s;
    },
    done: () => pos === bytes.length,
  };
}
async function encodeShareData(presets) {
  // メモがあるときだけ新形式 (f./g.) を使う。メモが無ければ従来形式のままなので、
  // 古いバージョンのアプリでも今まで通り開ける。
  // 名前などが255バイトを超える場合 (日本語の長い名前等) は、長さをvarintで
  // 表す h./i. 形式にして、正規のプリセットを共有できない事態を避ける
  const enc = new TextEncoder();
  const withNotInstalled = presets.some((p) => p.notInstalled && Object.keys(p.notInstalled).some((slug) => p.mods.includes(slug)));
  const longText = withNotInstalled || presets.some((p) => enc.encode(p.name || '').length > 255
    || enc.encode(p.version || '').length > 255
    || p.mods.some((slug) => !SHARE_MOD_INDEX.has(slug) && enc.encode(slug).length > 255));
  const withMemo = longText || withNotInstalled || presets.some((p) => p.memo);
  const w = shareBytesWriter();
  const text = longText ? w.textLong : w.text;
  w.u8(presets.length);
  presets.forEach((p, i) => {
    const parent = p.parentId ? presetById(p.parentId) : null;
    const baseIdx = parent ? presets.findIndex((q) => q.id === parent.id) : -1;
    text(p.name);
    w.u8(baseIdx >= 0 ? baseIdx + 1 : 0);
    text(p.version || '');
    const loaderIdx = SHARE_LOADERS.indexOf(p.loader || 'fabric');
    w.u8(loaderIdx >= 0 ? loaderIdx : 255);
    if (loaderIdx < 0) text(p.loader || '');
    w.varint(p.mods.length);
    for (const slug of p.mods) {
      const idx = SHARE_MOD_INDEX.get(slug);
      if (idx !== undefined) w.varint(idx + 1);
      else { w.varint(0); text(slug); }
    }
    if (withMemo) w.textLong(p.memo || '');
    if (withNotInstalled) {
      const indexes = p.mods.map((slug, idx) => (p.notInstalled && p.notInstalled[slug] ? idx : -1)).filter((idx) => idx >= 0);
      w.varint(indexes.length);
      for (const idx of indexes) w.varint(idx);
    }
  });
  const bytes = w.bytes();
  const prefix = withNotInstalled ? ['j.', 'k.'] : longText ? ['h.', 'i.'] : withMemo ? ['f.', 'g.'] : ['d.', 'e.'];
  try {
    return prefix[0] + bytesToBase64Url(await deflateBytes(bytes));
  } catch { /* 圧縮できない環境では無圧縮で出す */ }
  return prefix[1] + bytesToBase64Url(bytes);
}
async function decodeShareData(text) {
  try {
    const raw = String(text || '');
    if (['d.', 'e.', 'f.', 'g.', 'h.', 'i.', 'j.', 'k.'].some((x) => raw.startsWith(x))) {
      const withNotInstalled = raw[0] === 'j' || raw[0] === 'k';
      // j./k. は名前も長文形式で書く (未導入を含む新形式)
      const longText = withNotInstalled || raw[0] === 'h' || raw[0] === 'i';
      const withMemo = longText || raw[0] === 'f' || raw[0] === 'g';
      let bytes = base64UrlToBytes(raw.slice(2));
      if (['d', 'f', 'h', 'j'].includes(raw[0])) bytes = await inflateBytes(bytes);
      const r = shareBytesReader(bytes);
      const text = longText ? r.textLong : r.text;
      const count = r.u8();
      if (!count) throw new Error('bad share data');
      const presets = [];
      for (let i = 0; i < count; i++) {
        const name = text();
        const baseCode = r.u8();
        // 派生元は前に出てきたプリセットだけを指せる (それ以外は壊れたリンク)
        if (baseCode > i) throw new Error('bad share data');
        const base = baseCode > 0 ? presets[baseCode - 1].name : null;
        const version = text();
        const loaderCode = r.u8();
        if (loaderCode !== 255 && loaderCode >= SHARE_LOADERS.length) throw new Error('bad share data');
        const loader = loaderCode === 255 ? text() : SHARE_LOADERS[loaderCode];
        const modCount = r.varint();
        const mods = [];
        for (let j = 0; j < modCount; j++) {
          const code = r.varint();
          // 辞書に無い番号は、新しいバージョンで作られたリンクの可能性がある。
          // 黙ってMODを欠落させず、読み取れないものとして知らせる
          if (code > SHARE_MOD_DICT.length) throw new Error('bad share data');
          mods.push(code === 0 ? text() : SHARE_MOD_DICT[code - 1]);
        }
        const memo = withMemo ? r.textLong() : '';
        let notInstalled = [];
        if (withNotInstalled) {
          const n = r.varint();
          if (n > mods.length) throw new Error('bad share data');
          for (let j = 0; j < n; j++) {
            const idx = r.varint();
            if (idx >= mods.length) throw new Error('bad share data');
            notInstalled.push(mods[idx]);
          }
        }
        presets.push({ name, base, version, loader, mods, memo, notInstalled });
      }
      if (!r.done()) throw new Error('bad share data');
      return { presets };
    }
    if (raw.startsWith('z.') || raw.startsWith('c.')) {
      let bytes = base64UrlToBytes(raw.slice(2));
      if (raw[0] === 'z') bytes = await inflateBytes(bytes);
      const compact = JSON.parse(new TextDecoder().decode(bytes));
      if (!compact || !Array.isArray(compact.p)) throw new Error('bad share data');
      return {
        presets: compact.p.map((entry) => {
          const [name, base, version, loader, mods, memo] = Array.isArray(entry) ? entry : [];
          return { name, base, version, loader, mods: Array.isArray(mods) ? mods : [], memo: typeof memo === 'string' ? memo : '' };
        }),
      };
    }
    // 旧形式: JSONエクスポート形式そのまま
    return JSON.parse(new TextDecoder().decode(base64UrlToBytes(raw)));
  } catch {
    throw new Error('共有リンクを読み取れませんでした。リンクが途中で切れていないか確認してください。新しいバージョンで作られたリンクの場合は、アプリを最新版に更新してから開き直してください。');
  }
}
async function presetShareUrl(p) {
  const chain = presetChain(p).slice().reverse(); // 祖先が先 (エクスポートと同じ)
  const data = await encodeShareData(chain);
  if (data.length > 190000) throw new Error('共有リンクが長すぎるため作れません。JSONエクスポートを使ってください。');
  const base = location.origin && location.origin !== 'null'
    ? location.origin + location.pathname
    : location.href.split('#')[0];
  return `${base}#preset=${data}`;
}
async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { /* 旧方式へフォールバック */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}
async function sharePresetFlow(p) {
  let url;
  try {
    url = await presetShareUrl(p);
  } catch (err) {
    await confirmOverlay({
      title: '共有リンクを作れません',
      body: esc(err && err.message ? err.message : '共有リンクを作れませんでした。'),
      okLabel: '閉じる', hideCancel: true,
    });
    return;
  }
  // デバイスの共有メニューが使える環境ではそちらを出す (SNS等へそのまま渡せる)
  if (navigator.share) {
    try {
      await navigator.share({ title: `MineModWatch プリセット「${p.name}」`, text: `MineModWatchのプリセット「${p.name}」を共有します`, url });
      state.lastExportAt = Date.now();
      save();
      renderBackupNote();
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return; // ユーザーがキャンセルした
      // 共有メニューが使えなかった場合はコピーへフォールバック
    }
  }
  if (await copyTextToClipboard(url)) {
    state.lastExportAt = Date.now();
    save();
    renderBackupNote();
    setPresetIoMessage(`「${p.name}」の共有リンクをコピーしました。リンクを開くと取り込み確認が表示されます。`);
  } else {
    // コピーできない環境ではリンク自体を見せて手動コピーしてもらう
    await confirmOverlay({
      title: '共有リンク',
      body: `コピーできませんでした。次のリンクを手動でコピーしてください。<br><span class="share-url">${esc(url)}</span>`,
      okLabel: '閉じる', hideCancel: true,
    });
  }
}
/* 共有リンクで開かれた場合の取り込み。ハッシュは処理後に消して、
   再読み込みで何度も確認が出ないようにする。 */
let handlingShareLink = false;
async function handleShareLink() {
  if (handlingShareLink) return;
  const hash = location.hash || '';
  const m = /^#preset=([A-Za-z0-9_.-]+)$/.exec(hash);
  if (!m) {
    // #preset= で始まるのに読めない形 (末尾に文字が付いた等) は無言で
    // 無視せず知らせる
    if (hash.startsWith('#preset=')) {
      handlingShareLink = true;
      try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
      while (els.overlayRoot.firstElementChild) await new Promise((r) => setTimeout(r, 300));
      await confirmOverlay({ title: '共有リンクを取り込めません', body: '共有リンクの形が正しくありません。リンクが途中で切れていないか、余分な文字が付いていないか確認してください。', okLabel: '閉じる', hideCancel: true });
      handlingShareLink = false;
    }
    return;
  }
  handlingShareLink = true;
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
  // 初回紹介／アップデート内容が出ている間は、閉じるまで待ってから確認を出す
  while (els.overlayRoot.firstElementChild) {
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  try {
    if (m[1].length > 200000) throw new Error('共有リンクが長すぎます。');
    const entries = parsePresetImportData(await decodeShareData(m[1]));
    const planned = planPresetImport(entries);
    if (await importPreviewOverlay(planned)) applyPresetImport(planned);
  } catch (err) {
    const message = err && err.message ? err.message : '共有リンクを読み取れませんでした。';
    await confirmOverlay({ title: '共有リンクを取り込めません', body: esc(message), okLabel: '閉じる', hideCancel: true });
  } finally {
    handlingShareLink = false;
    // 処理中に別の共有リンクが貼られていたら、続けて取り込む
    if ((location.hash || '').startsWith('#preset=')) handleShareLink();
  }
}
// 開いているタブに共有リンクを貼ってハッシュだけ変わった場合も取り込む
window.addEventListener('hashchange', () => { handleShareLink(); });

/* --- インポート: 解析と検証 --- */
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
function parsePresetImportData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('プリセットファイルの形式が違います。MineModWatchでエクスポートしたファイル（.json）を選んでください。');
  }
  if (data.format !== undefined && data.format !== PRESET_EXPORT_FORMAT) {
    throw new Error('MineModWatchのプリセットファイルではありません。');
  }
  if (data.formatVersion !== undefined && typeof data.formatVersion !== 'number') {
    throw new Error('プリセットファイルの形式が違います。MineModWatchでエクスポートしたファイル（.json）を選んでください。');
  }
  if (typeof data.formatVersion === 'number' && data.formatVersion > PRESET_EXPORT_VERSION) {
    throw new Error('このファイルは新しい形式（formatVersion ' + data.formatVersion + '）のため、このバージョンでは読み込めません。');
  }
  if (!Array.isArray(data.presets) || !data.presets.length) {
    throw new Error('ファイルにプリセットが含まれていません。');
  }
  if (data.presets.length > 200) throw new Error('プリセットが多すぎます（上限200件）。');
  const totalMods = data.presets.reduce((n, raw) => n + (raw && Array.isArray(raw.mods) ? raw.mods.length : 0), 0);
  if (totalMods > 5000) throw new Error('MODの合計が多すぎます（上限5000件）。');
  return data.presets.map((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`${i + 1}件目のプリセットの形式が違います。`);
    }
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `インポートしたプリセット${i + 1}`;
    if (Array.from(name).length > 100) throw new Error(`${i + 1}件目のプリセット名が長すぎます（100文字まで）。`);
    const base = typeof raw.base === 'string' && raw.base.trim() ? raw.base.trim() : null;
    if (base && Array.from(base).length > 100) throw new Error(`${i + 1}件目の派生元名が長すぎます。`);
    if (raw.mods !== undefined && !Array.isArray(raw.mods)) {
      throw new Error(`「${name}」のMOD一覧の形式が違います。ファイルが壊れていないか確認してください。`);
    }
    const rawMods = Array.isArray(raw.mods) ? raw.mods : [];
    if (rawMods.length > 1000) throw new Error(`「${name}」のMODが多すぎます（上限1000件）。`);
    const mods = [];
    const seen = new Set();
    for (const m of rawMods) {
      const slug = typeof m === 'string' ? m.trim()
        : (m && typeof m === 'object' && typeof m.slug === 'string' ? m.slug.trim() : '');
      if (!slug) continue; // 欠けは許容して飛ばす
      if (slug.length > 128 || !SLUG_RE.test(slug)) throw new Error(`「${name}」に正しくないMODのID（スラッグ）「${slug.slice(0, 40)}」が含まれています。`);
      const lower = slug.toLowerCase();
      if (!seen.has(lower)) { seen.add(lower); mods.push(normalizeSlugOrId(slug)); }
    }
    const version = typeof raw.version === 'string' ? raw.version.trim() : '';
    if (version.length > 64 || (version && !/^[0-9A-Za-z][0-9A-Za-z._-]*$/.test(version))) {
      throw new Error(`「${name}」のMinecraftバージョン「${version.slice(0, 40)}」の形式が正しくありません。`);
    }
    // 知らないローダーを黙って現在のローダーに置き換えると、違う対象の
    // プリセットとして取り込まれてしまうため、読み取れないものとして知らせる
    // (新しいバージョンでローダーが増えた場合も同じ。空の場合は現在の対象を引き継ぐ)
    let loader = null;
    if (raw.loader != null && String(raw.loader).trim() !== '') {
      const normalized = String(raw.loader).trim().toLowerCase();
      if (!LOADERS.includes(normalized)) {
        throw new Error(`「${name}」に、対応していないローダー「${String(raw.loader).trim().slice(0, 40)}」が含まれています。新しいバージョンで作られたファイルやリンクの場合は、アプリを最新版に更新してから取り込み直してください。`);
      }
      loader = normalized;
    }
    const memo = typeof raw.memo === 'string' ? Array.from(raw.memo.trim()).slice(0, 1000).join('') : '';
    const notInstalled = Array.isArray(raw.notInstalled)
      ? raw.notInstalled.filter((x) => typeof x === 'string' && mods.some((m) => m.toLowerCase() === x.trim().toLowerCase()))
        .map((x) => mods.find((m) => m.toLowerCase() === x.trim().toLowerCase()))
      : [];
    return { name, base, mods, version, loader, memo, notInstalled };
  });
}
function parsePresetImportText(text) {
  let data;
  try { data = JSON.parse(String(text).replace(/^\uFEFF/, '')); }
  catch { throw new Error('プリセットファイルとして読み取れませんでした。ファイルが壊れていないか確認してください。'); }
  return parsePresetImportData(data);
}

/* 取り込み計画: 名前衝突の付け替え、派生元の解決、循環・深さ上限・継承重複の調整を行う */
function planPresetImport(entries) {
  const usedNames = new Set(state.presets.map((p) => p.name));
  const planned = entries.map((entry) => {
    // .mrpack・ランチャー・サーバー用リスト経由でも、書き出し→再取り込みが
    // 壊れる値 (長すぎる名前・不正なバージョン・未知のローダー) を入れない
    const warnings = [];
    const safeName = Array.from(String(entry.name || '取り込んだプリセット')).slice(0, 100).join('');
    if (safeName !== entry.name) warnings.push(`プリセット名が長いため「${safeName}」に詰めました`);
    const safeVersion = (typeof entry.version === 'string' && /^[0-9][0-9A-Za-z.\-]*$/.test(entry.version)) ? entry.version : '';
    if (entry.version && !safeVersion) warnings.push('対象バージョンを読み取れなかったため、取り込み後に設定してください');
    const safeLoader = LOADERS.includes(entry.loader) ? entry.loader : '';
    if (entry.loader && !safeLoader) warnings.push('ローダーを読み取れなかったため、取り込み後に設定してください');
    entry = { ...entry, name: safeName, version: safeVersion, loader: safeLoader };
    let finalName = entry.name;
    if (usedNames.has(finalName)) {
      // 接尾辞で100文字を超えると再書き出し→再取り込みが壊れるため元名を詰める
      let n = 2;
      const withSuffix = (k) => Array.from(entry.name).slice(0, 100 - ` (${k})`.length).join('') + ` (${k})`;
      while (usedNames.has(withSuffix(n))) n++;
      finalName = withSuffix(n);
    }
    usedNames.add(finalName);
    return {
      name: entry.name, finalName, base: entry.base, mods: entry.mods.slice(),
      parent: null, parentLabel: null, warnings,
      preset: { id: uid(), name: finalName, mods: entry.mods.slice(), parentId: null, memo: entry.memo || '', notInstalled: Object.fromEntries((entry.notInstalled || []).map((slug) => [slug, true])), version: entry.version || '', loader: entry.loader || '' },
    };
  });
  // 派生元の解決: ファイル内の同名 (最初の一致) を優先し、無ければ既存プリセットを探す。
  // 派生元は名前だけで記録されるため、同名が複数ある場合は特定できない旨を警告する
  for (const item of planned) {
    if (!item.base) continue;
    const inFileAll = planned.filter((x) => x !== item && x.name === item.base);
    const inFile = inFileAll[0];
    if (inFile) {
      item.parent = inFile;
      item.parentLabel = inFile.finalName;
      if (inFileAll.length > 1) {
        item.warnings.push(`派生元「${item.base}」がファイル内に複数あるため、最初の「${inFile.finalName}」に紐付けます`);
      }
    } else {
      const existingAll = state.presets.filter((p) => p.name === item.base);
      const existing = existingAll[0];
      if (existing) {
        item.parent = existing;
        item.parentLabel = existing.name;
        if (existingAll.length > 1) {
          item.warnings.push(`派生元「${item.base}」が複数あるため、最初の「${existing.name}」に紐付けます`);
        }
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
  // 派生プリセットの対象は派生元チェーンのルートと連動する (ファイル内の値より優先)
  const plannedRootTarget = (item, seen) => {
    if (!item.parent || seen.has(item)) return null;
    seen.add(item);
    if (planned.includes(item.parent)) return plannedRootTarget(item.parent, seen) || item.parent.preset;
    const root = rootPreset(item.parent);
    return { version: root.version, loader: root.loader };
  };
  // 派生先が派生元より先に書かれているファイルでも対象を引き継げるよう、
  // 先にルート (派生元なし) の対象を埋めてから各プリセットへ配る
  for (const item of planned) {
    if (item.parent) continue;
    if (!item.preset.version) item.preset.version = state.version;
    if (!item.preset.loader) item.preset.loader = state.loader;
  }
  for (const item of planned) {
    item.preset.parentId = item.parent ? item.parent.id || item.parent.preset.id : null;
    const rootTarget = plannedRootTarget(item, new Set());
    if (rootTarget) {
      item.preset.version = rootTarget.version;
      item.preset.loader = rootTarget.loader;
    } else {
      // 対象がファイルに無ければ現在の対象を引き継ぐ
      if (!item.preset.version) item.preset.version = state.version;
      if (!item.preset.loader) item.preset.loader = state.loader;
    }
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
  // 確認画面を開いている間に別タブで同名が作られたり派生元が消えたりしても、
  // 同名重複や宙に浮いた派生元を持ち込まないよう確定直前に見直す
  const usedNames = new Set(state.presets.map((p) => p.name));
  for (const item of planned) {
    if (usedNames.has(item.preset.name)) {
      let n = 2;
      const withSuffix = (k) => Array.from(item.preset.name).slice(0, 100 - ` (${k})`.length).join('') + ` (${k})`;
      while (usedNames.has(withSuffix(n))) n++;
      item.preset.name = withSuffix(n);
      item.finalName = item.preset.name;
    }
    usedNames.add(item.preset.name);
    if (item.preset.parentId
      && !planned.some((x) => x.preset.id === item.preset.parentId)
      && !presetById(item.preset.parentId)) item.preset.parentId = null;
  }
  for (const item of planned) state.presets.push(item.preset);
  syncFamilyTargets(state.presets);
  // 派生プリセットの共有では祖先→派生先の順に並ぶため、最後 (本来の対象) を選ぶ
  if (!state.activeId && planned.length) setActivePreset(planned[planned.length - 1].preset.id);
  const saved = save();
  refreshPresetViews();
  const message = saved === false
    ? `${planned.length} プリセットを取り込みましたが、保存できませんでした。このまま閉じると消えるかもしれません。`
    : saved === 'slim'
      ? `${planned.length} プリセットをインポートしました（容量不足のためチェック結果などを除いて保存しています）。`
      : `${planned.length} プリセットをインポートしました。`;
  setPresetIoMessage(message);
  // 共有リンクから開いた場合など、設定タブ以外でも完了が分かるようにする
  showModUpdateToast([esc(message)]);
  // MOD名表示のためプロジェクト情報を裏で取得して再描画 (失敗しても取り込み自体は完了)。
  // 件数が多くても待機Promiseを一斉に作らないよう同時実行数を絞る
  const slugs = [...new Set(planned.flatMap((item) => item.preset.mods))];
  if (slugs.length && typeof fetch === 'function') {
    runLimited(slugs, 6, (slug) => fetchProject(slug).catch(() => null))
      .then(() => refreshPresetViews()).catch(() => { /* ignore */ });
  }
}
function importPreviewOverlay(planned) {
  return new Promise((resolve) => {
    const rows = planned.map((item) => {
      const renamed = item.finalName !== item.name;
      const meta = [
        item.parentLabel ? `追加MOD ${item.preset.mods.length} 件（派生元の分は含みません）` : `MOD ${item.preset.mods.length} 件`,
        `対象: Minecraft ${item.preset.version || '…'} / ${loaderLabel(item.preset.loader)}`,
        item.parentLabel ? `派生元: ${item.parentLabel}` : '派生元: なし',
      ].join(' ・ ');
      return `<div class="preset-import-row">
        <div class="rname">${icon(item.parentLabel ? 'derived' : 'chest', 'ic ic-sm')} ${esc(item.finalName)}${renamed ? ` <span class="rmeta">（元の名前: ${esc(item.name)}）</span>` : ''}</div>
        <div class="rmeta">${esc(meta)}</div>
        ${item.preset.mods.length ? `<div class="rmeta">含まれるMOD: ${esc(item.preset.mods.slice(0, 5).join('、'))}${item.preset.mods.length > 5 ? ` ほか${item.preset.mods.length - 5}件` : ''}</div>` : ''}
        ${item.preset.memo ? `<div class="rmeta">${icon('memo', 'ic ic-sm')} ${esc(item.preset.memo)}</div>` : ''}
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
    await confirmOverlay({ title: 'インポートできません', body: esc(message), okLabel: '閉じる', hideCancel: true });
  }
}
if (els.presetImportFile) {
  els.presetImportFile.addEventListener('change', () => {
    const file = els.presetImportFile.files && els.presetImportFile.files[0];
    els.presetImportFile.value = '';
    handlePresetImportFile(file);
  });
}
/* JSON本文の貼り付けでも取り込める (ファイル選択と同じ確認画面を通す) */
async function handlePresetImportText() {
  setPresetIoMessage('');
  const text = els.presetImportText ? els.presetImportText.value.trim() : '';
  if (!text) {
    setPresetIoMessage('貼り付け欄が空です。エクスポートしたJSON本文を貼ってから押してください。');
    if (els.presetImportText) els.presetImportText.focus();
    return;
  }
  try {
    if (text.length > 10 * 1024 * 1024) throw new Error('本文が大きすぎます（上限10MB）。');
    const entries = parsePresetImportText(text);
    const planned = planPresetImport(entries);
    if (await importPreviewOverlay(planned)) {
      applyPresetImport(planned);
      if (els.presetImportText) els.presetImportText.value = '';
    }
  } catch (err) {
    const message = err && err.message ? err.message : 'インポートに失敗しました。';
    setPresetIoMessage(message);
    await confirmOverlay({ title: 'インポートできません', body: esc(message), okLabel: '閉じる', hideCancel: true });
  }
}
if (els.presetImportTextBtn) els.presetImportTextBtn.addEventListener('click', handlePresetImportText);

/* ================= modsフォルダ取り込み ================= */
let importFound = []; // [{slug, title, file}]
let importEstimate = null; // jarから推定した対象 {version, loader} | null
let importRunSeq = 0; // 照合中に選び直したら、古い照合の結果で上書きしないための通し番号
async function sha1Hex(buf) {
  const h = await crypto.subtle.digest('SHA-1', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function handleImportFiles(fileList) {
  const run = ++importRunSeq;
  const stale = () => run !== importRunSeq;
  const displayName = (f) => f.webkitRelativePath || f.name;
  const allFiles = [...fileList];
  const files = allFiles.filter((f) => f.name.toLowerCase().endsWith('.jar'));
  // 無効化されたMOD (.jar.disabled) は取り込まないが、黙って消えると
  // 「選んだはずなのに無い」となるので、理由を表示する
  const disabledFiles = allFiles.filter((f) => f.name.toLowerCase().endsWith('.jar.disabled'));
  if (!files.length) {
    els.importReview.innerHTML = `<p class="note">.jarファイルが見つかりませんでした。MODの.jarファイル${IS_PC ? '（またはそれが入ったmodsフォルダ）' : ''}を選んでください。</p>`
      + disabledFiles.map((f) => `<div class="import-item"><span class="miss">${esc(displayName(f))} → 無効化されたMOD（.jar.disabled）のため取り込みません</span></div>`).join('');
    return;
  }
  if (!crypto.subtle) {
    els.importReview.innerHTML = '<p class="note">この開き方ではファイルの照合ができません。公開ページ（https）から開き直してください。</p>';
    return;
  }
  const byHash = {}; // hash -> [ファイル名] (同じjarが複数あっても全部表示する)
  const unreadable = [];
  for (let i = 0; i < files.length; i++) {
    els.importReview.innerHTML = `<p class="note">照合中…（${i + 1} / ${files.length} 件）</p>`;
    const f = files[i];
    try {
      const hash = await sha1Hex(await f.arrayBuffer());
      if (stale()) return;
      (byHash[hash] = byHash[hash] || []).push(displayName(f));
    } catch { if (stale()) return; unreadable.push(displayName(f)); }
  }
  const hashes = Object.keys(byHash);
  if (!hashes.length) {
    els.importReview.innerHTML = '<p class="note">ファイルを読めませんでした。ファイルが壊れていないか、もう一度選び直してください。</p>';
    return;
  }
  let versionMap = {};
  try {
    versionMap = await api('/version_files', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ hashes, algorithm: 'sha1' }),
    });
  } catch (e) {
    if (stale()) return;
    els.importReview.innerHTML = '<p class="note">Modrinthへの照合に失敗しました。通信状態を確認して、もう一度ファイルを選んでください。</p>';
    return;
  }
  if (stale()) return;
  const projectIds = [...new Set(Object.values(versionMap).map((v) => v.project_id))];
  if (projectIds.length) {
    let projectFetchFailed = false;
    try {
      const ps = await api('/projects?ids=' + encodeURIComponent(JSON.stringify(projectIds)));
      for (const p of ps) { projects[p.slug] = p; projectById[p.id] = p; }
    } catch { projectFetchFailed = true; }
    if (stale()) return;
    // 照合自体はできていてもMOD情報が取れていない分があると、
    // 「特定できませんでした」に化けたり黙って欠けたまま保存できたりする
    if (projectFetchFailed && projectIds.some((id) => !projectById[id])) {
      els.importReview.innerHTML = '<p class="note">jarの照合はできましたが、MOD情報の取得に失敗しました。通信状態を確認して、もう一度ファイルを選んでください。</p>';
      return;
    }
  }
  importFound = [];
  // 特定できたjarのバージョン情報から対象を推定する。
  // ローダーは一番多いもの、Minecraftバージョンは全jarに共通する中で一番新しいもの
  // (共通が無ければ一番多いもの)
  importEstimate = (() => {
    const versions = Object.values(versionMap).filter((v) => v && projectById[v.project_id]
      && (!projectById[v.project_id].project_type || projectById[v.project_id].project_type === 'mod'));
    if (!versions.length) return null;
    const loaderCount = {};
    for (const v of versions) {
      for (const l of (v.loaders || [])) {
        if (LOADERS.includes(l)) loaderCount[l] = (loaderCount[l] || 0) + 1;
      }
    }
    const loader = Object.entries(loaderCount).sort((a, b) => b[1] - a[1])[0];
    const gvSets = versions.map((v) => new Set(v.game_versions || [])).filter((s) => s.size);
    let version = null;
    if (gvSets.length) {
      const common = [...gvSets[0]].filter((g) => gvSets.every((s) => s.has(g)));
      const pool = common.length ? common : [...new Set(gvSets.flatMap((s) => [...s]))];
      // リリース一覧の順 (新しい順) を優先し、無ければバージョン比較で一番新しいもの
      version = pool.sort((a, b) => {
        const ia = gameVersions.indexOf(a);
        const ib = gameVersions.indexOf(b);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 9999 : ia) - (ib === -1 ? 9999 : ib);
        return compareGameVersions(b, a);
      })[0] || null;
    }
    if (!loader && !version) return null;
    return { version: version || state.version, loader: loader ? loader[0] : state.loader };
  })();
  const rows = hashes.flatMap((h) => {
    const v = versionMap[h];
    return byHash[h].map((file) => {
      if (v && projectById[v.project_id]) {
        const p = projectById[v.project_id];
        if (p.project_type && p.project_type !== 'mod') {
          return `<div class="import-item"><span class="miss">${esc(file)} → ${esc(p.title)} はMODではないため取り込みません</span></div>`;
        }
        if (!importFound.some((x) => x.slug === p.slug)) importFound.push({ slug: p.slug, title: p.title, file, versionNumber: v.version_number || null });
        return `<div class="import-item">${icon('check')} ${esc(file)} → <b>${esc(p.title)}</b>（${esc(v.version_number)}）</div>`;
      }
      return `<div class="import-item"><span class="miss">${esc(file)} → 特定できませんでした</span></div>`;
    });
  });
  for (const file of unreadable) {
    rows.push(`<div class="import-item"><span class="miss">${esc(file)} → ファイルを読めませんでした</span></div>`);
  }
  for (const f of disabledFiles) {
    rows.push(`<div class="import-item"><span class="miss">${esc(displayName(f))} → 無効化されたMOD（.jar.disabled）のため取り込みません</span></div>`);
  }
  // v2.0: 選択中プリセットとの差分 (足りない・余分・古いjar)
  const diffPreset = activePreset();
  let diffHtml = '';
  if (importFound.length && diffPreset) {
    const eff = effectiveMods(diffPreset);
    const jarSlugs = new Set(importFound.map((x) => x.slug));
    const presetSlugs = new Set(eff.map((e) => e.slug));
    const nameOf = (slug) => (projects[slug] ? projects[slug].title : slug);
    const missing = eff.filter((e) => !jarSlugs.has(e.slug)).map((e) => nameOf(e.slug));
    const extra = importFound.filter((x) => !presetSlugs.has(x.slug)).map((x) => x.title);
    const old = importFound.filter((x) => {
      if (!presetSlugs.has(x.slug) || !x.versionNumber) return false;
      const r = resultFor(x.slug);
      return r && r.supported && r.versionNumber && r.versionNumber !== x.versionNumber
        && state.results.target === diffPreset.version + '|' + diffPreset.loader;
    }).map((x) => `${x.title}（jar: ${x.versionNumber} → 最新: ${resultFor(x.slug).versionNumber}）`);
    const diffRow = (label, items) => `<div class="preset-import-row"><div class="rname">${label}（${items.length}件）</div>`
      + `<div class="rmeta">${items.length ? esc(items.join('、')) : 'ありません'}</div></div>`;
    diffHtml = `<h4 class="section-subtitle">選択中プリセット「${esc(diffPreset.name)}」との差分</h4>`
      + '<p class="note">選んだjarとプリセットの想定を比べた結果です。「最新と違う」は前回チェックの最新バージョンとの比較なので、チェックしていない場合は出ません。jarの方が新しい場合もここに出ます。</p>'
      + '<div class="preset-import-list">'
      + diffRow('足りない（プリセットにあるがjarが無い）', missing)
      + diffRow('余分（jarがあるがプリセットに無い）', extra)
      + diffRow('最新と違う（jarのバージョンが前回チェックの最新と違う）', old)
      + '</div>';
  } else if (importFound.length) {
    diffHtml = '<p class="note">プリセットを選択すると、選んだjarとの差分（足りない・余分・古い）もここに表示されます。</p>';
  }
  const estimateNote = importFound.length && importEstimate
    ? `<p class="note">${icon('info', 'ic ic-sm')}jarの情報から、対象は Minecraft ${esc(importEstimate.version || '…')} / ${esc(loaderLabel(importEstimate.loader))} と推定しました。保存するときに確認します。</p>`
    : '';
  els.importReview.innerHTML = rows.join('') + diffHtml + estimateNote + (importFound.length
    ? `<div class="overlay-btns" style="justify-content:flex-start"><button class="btn btn-green" id="importSave">${icon('chest')}特定できた ${importFound.length} 件をプリセットとして保存</button></div>`
    : '<p class="note">特定できたMODがありませんでした。Modrinthに登録されていないMODや、Modrinth以外から入手したjarは特定できません。設定タブの「MODの追加・管理」から名前で検索して追加することもできます。</p>');
  const saveBtn = $('importSave');
  if (saveBtn) saveBtn.addEventListener('click', async () => {
    if (!state.version) {
      showModUpdateToast(['Minecraftバージョンが未選択のため保存できません。バージョンを選んでから、もう一度保存してください']);
      return;
    }
    const found = importFound.slice();
    // jarから推定した対象が今の対象と違う場合は、どちらで保存するか聞く
    let saveTarget = { version: state.version, loader: state.loader };
    if (importEstimate && (importEstimate.version !== state.version || importEstimate.loader !== state.loader)) {
      const useEstimate = await confirmOverlay({
        title: '対象の確認',
        body: `取り込んだjarの情報から、対象は Minecraft ${esc(importEstimate.version || '…')} / ${esc(loaderLabel(importEstimate.loader))} と推定しました。<br>この対象で保存しますか？（「今の対象で保存」を選ぶと、Minecraft ${esc(state.version)} / ${esc(loaderLabel(state.loader))} で保存します）`,
        okLabel: '推定した対象で保存',
        cancelLabel: '今の対象で保存',
      });
      if (useEstimate) saveTarget = { ...importEstimate };
    }
    const name = await nameOverlay({ title: '取り込んだMODをプリセットとして保存', initial: 'インポートしたMOD', okLabel: '保存する', label: 'プリセット名', placeholder: '例: サバイバル用', note: `特定できた ${found.length} 件のMODを、この名前のプリセットとして保存します。対象は Minecraft ${saveTarget.version} / ${loaderLabel(saveTarget.loader)} になります（保存後に変更もできます）。`,
      validate: (name) => presetNameError(name) });
    if (!name) return;
    const p = { id: uid(), name, mods: found.map((x) => x.slug), parentId: null, memo: '', notInstalled: {}, version: saveTarget.version, loader: saveTarget.loader };
    state.presets.push(p);
    setActivePreset(p.id);
    save(); refreshPresetViews();
    els.importReview.innerHTML = `<p class="note">プリセット「${esc(name)}」として保存しました。</p>`;
  });
}
els.importFiles.addEventListener('change', () => { handleImportFiles(els.importFiles.files); els.importFiles.value = ''; });
els.importFolder.addEventListener('change', () => { handleImportFiles(els.importFolder.files); els.importFolder.value = ''; });

/* ================= 表示設定: ダーク基調 =================
   ライトモードは廃止し、常にダーク基調で表示する。
   明るい色合いにしたい場合はバイオーム風テーマの明るいテーマを選ぶ。
   旧設定 (theme: light/dark/system) は normalizeState で読み捨てる。 */
function applyTheme() {
  document.documentElement.classList.remove('light');
}
applyTheme();
/* Liquid Glass風ピルのオンオフ (タブ切り替えの演出。
   スマホ・タブレットの下配置でも、PC・タブレットのヘッダー配置でも使える。
   既定はオフで、保存済みの設定はそのまま引き継ぐ) */
function applyGlassPill() {
  const on = state.glassPill !== false;
  document.documentElement.classList.toggle('glass-pill', on);
  document.querySelectorAll('[data-glass-switch]').forEach((sw) => {
    sw.checked = on;
    sw.disabled = false;
  });
  const glassNote = $('glassNote');
  if (glassNote) glassNote.textContent = 'オンにすると、タブを切り替えるときにピルが浮き上がります。タブバーをスライドして切り替える操作もできるようになります。オフのときはタップでの切り替えのみです。';
}
document.querySelectorAll('[data-glass-switch]').forEach((sw) => {
  sw.addEventListener('change', () => {
    state.glassPill = sw.checked;
    save();
    applyGlassPill();
  });
});
applyGlassPill();
window.addEventListener('resize', applyGlassPill);
/* 選択中タブの緑の線のオンオフ (アクセシビリティ) */
function applyTabGreenLine() {
  document.documentElement.classList.toggle('green-line', state.tabGreenLine === true);
  document.querySelectorAll('[data-green-line-switch]').forEach((sw) => { sw.checked = state.tabGreenLine === true; });
}
document.querySelectorAll('[data-green-line-switch]').forEach((sw) => {
  sw.addEventListener('change', () => {
    state.tabGreenLine = sw.checked;
    save();
    applyTabGreenLine();
  });
});
applyTabGreenLine();
/* おすすめサブタブの横向き表示のオンオフ (スマホ・iPad) */
function applySubHorizontal() {
  document.documentElement.classList.toggle('sub-horizontal', state.subHorizontal === true);
  document.querySelectorAll('[data-sub-horizontal-switch]').forEach((sw) => { sw.checked = state.subHorizontal === true; });
}
document.querySelectorAll('[data-sub-horizontal-switch]').forEach((sw) => {
  sw.addEventListener('change', () => {
    state.subHorizontal = sw.checked;
    save();
    applySubHorizontal();
  });
});
applySubHorizontal();
/* タブレットのタブバー配置 (下 / ヘッダー)。スマホは下、PCはヘッダー固定で、
   この設定が効くのはタブレット (iPad等) のときだけ */
function applyTabletTabLayout() {
  document.querySelectorAll('[data-tablet-tab-layout-select]').forEach((sel) => { sel.value = state.tabletTabLayout; });
  updateHeaderTabs();
}
document.querySelectorAll('[data-tablet-tab-layout-select]').forEach((sel) => {
  sel.addEventListener('change', () => {
    state.tabletTabLayout = sel.value === 'header' ? 'header' : 'bottom';
    save();
    applyTabletTabLayout();
    applyGlassPill();
    hideSubColumn(true);
    movePill({ snap: true }); // 配置そのものが変わるので滑らせず即合わせる
  });
});
applyTabletTabLayout();
/* 軽量モード: 古い端末でも重くならないよう、ぼかし・アニメーション・
   同時通信数を抑える。設定は自動 (端末性能で判定・既定) / オン / オフ。
   自動判定はメモリ量・CPUコア数・データセーバー/低速回線を見る
   (取れない端末では通常表示のまま) */
function lowSpecDevice() {
  const nav = navigator;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return true;
  const conn = nav.connection;
  if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) return true;
  return false;
}
function lightModeEnabled() {
  if (state.lightMode === 'on') return true;
  if (state.lightMode === 'off') return false;
  return lowSpecDevice();
}
function applyLightMode() {
  document.documentElement.classList.toggle('low-power', lightModeEnabled());
  document.querySelectorAll('[data-light-mode-select]').forEach((sel) => { sel.value = state.lightMode; });
  const note = $('lightModeNote');
  if (note) {
    note.textContent = state.lightMode === 'auto'
      ? `自動では、端末の性能や通信状況を見て軽量表示にするかどうかを決めます。今は${lightModeEnabled() ? '軽量表示になっています' : '通常表示になっています'}。`
      : state.lightMode === 'on'
        ? '軽量表示にしています。ぼかしやアニメーションを抑え、通信の同時実行数も減らします。'
        : '通常表示にしています。古い端末で重く感じる場合は「自動」か「オン」がおすすめです。';
  }
}
document.querySelectorAll('[data-light-mode-select]').forEach((sel) => {
  sel.addEventListener('change', () => {
    state.lightMode = ['auto', 'on', 'off'].includes(sel.value) ? sel.value : 'auto';
    save();
    applyLightMode();
    applyFloatBlur();
  });
});
/* 半透明＋ぼかし (浮いている要素) のオンオフ。
   連動オン (既定) では端末の「視差効果を減らす」(prefers-reduced-motion) /
   「透明度を減らす」(prefers-reduced-transparency) に合わせ、どちらかオンなら透けない。
   連動オフでは手動スイッチ (state.floatBlur) で決める。手動スイッチは連動オンの間は無効表示 */
const reducedMotionQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
const reducedTransparencyQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-transparency: reduce)')
  : null;
function floatBlurEnabled() {
  if (lightModeEnabled()) return false; // 軽量モードではぼかしを使わない
  if (state.floatSyncDevice !== false) {
    return !((reducedMotionQuery && reducedMotionQuery.matches)
      || (reducedTransparencyQuery && reducedTransparencyQuery.matches));
  }
  return state.floatBlur !== false;
}
function applyFloatBlur() {
  const sync = state.floatSyncDevice !== false;
  const light = lightModeEnabled();
  document.documentElement.classList.toggle('no-float-blur', !floatBlurEnabled());
  document.querySelectorAll('[data-float-sync-switch]').forEach((sw) => { sw.checked = sync; });
  document.querySelectorAll('[data-float-blur-switch]').forEach((sw) => {
    // 連動オン・軽量モードの間は保存値ではなく、今実際に透けているかどうかを表示する
    // (保存値は触らないので、条件が外れれば元の値表示に戻る)
    sw.checked = (sync || light) ? floatBlurEnabled() : state.floatBlur !== false;
    sw.disabled = sync || light;
  });
  const note = $('floatBlurNote');
  if (note) note.textContent = light
    ? '軽量モードのため、今は透けていません。軽量モードをオフにすると、ここで透けるかどうかを選べます。'
    : sync
      ? `上の「端末の設定に連動」がオンの間は、このスイッチは使えません。今は端末の設定により${floatBlurEnabled() ? '透けています' : '透けていません'}。連動をオフにすると、ここで透けるかどうかを選べます。`
      : 'オンにすると、タブバーやダイアログなどの背景がうっすら透けてぼけます。オフにすると透けず、今までの見た目になります。';
}
document.querySelectorAll('[data-float-sync-switch]').forEach((sw) => {
  sw.addEventListener('change', () => {
    state.floatSyncDevice = sw.checked;
    save();
    applyFloatBlur();
  });
});
document.querySelectorAll('[data-float-blur-switch]').forEach((sw) => {
  sw.addEventListener('change', () => {
    state.floatBlur = sw.checked;
    save();
    applyFloatBlur();
  });
});
for (const q of [reducedMotionQuery, reducedTransparencyQuery]) {
  if (!q) continue;
  if (q.addEventListener) q.addEventListener('change', applyFloatBlur);
  else if (q.addListener) q.addListener(applyFloatBlur);
}
applyLightMode();
applyFloatBlur();
/* アップデート後の更新内容を表示するかどうか (表示設定のスイッチ) */
function applyShowUpdateNotesSwitch() {
  document.querySelectorAll('[data-update-notes-switch]').forEach((sw) => {
    sw.checked = state.showUpdateNotes !== false;
  });
}
document.querySelectorAll('[data-update-notes-switch]').forEach((sw) => {
  sw.addEventListener('change', () => {
    state.showUpdateNotes = sw.checked;
    save();
    applyShowUpdateNotesSwitch();
  });
});
applyShowUpdateNotesSwitch();
/* 別のタブ・ウィンドウで変更された保存内容を取り込む。
   取り込まないと、古いタブで何か操作したときに新しいタブの変更
   (プリセット作成など) を丸ごと上書きして消してしまう。
   表示中のタブ・セグメントはこのタブのものを保ち、別タブでタブを
   切り替えただけの保存では画面を描き直さない */
window.addEventListener('storage', (e) => {
  // 別タブで保存データが削除されたら、古いタブが次の保存で復活させないよう初期状態へ戻す
  if ((e.key === LS_KEY && !e.newValue) || e.key === null) {
    const tab = state.tab;
    state = normalizeState(defaultState());
    state.tab = tab;
    lastSavedJson = null;
    recCache = {};
    applyTheme();
    for (const fn of [renderHome, renderList, renderSettings]) { try { fn(); } catch (err) { console.error(err); } }
    refreshPresetViews();
    showModUpdateToast(['別のタブで保存データが削除されたため、この画面も初期状態に戻しました']);
    return;
  }
  if (e.key !== LS_KEY || !e.newValue || e.newValue === lastSavedJson) return;
  let next;
  try {
    const v = JSON.parse(e.newValue);
    if (!v || !Array.isArray(v.presets)) return;
    next = normalizeState(v);
  } catch { return; }
  next.tab = state.tab;
  next.segment = state.segment;
  next.recView = state.recView;
  lastSavedJson = e.newValue;
  if (JSON.stringify(next) === JSON.stringify(state)) return;
  // 検索欄などに入力中なら、描き直しで入力内容と操作位置を失わないようにする
  const ae = document.activeElement;
  const keepInput = ae && ae.id && ae.tagName === 'INPUT'
    && ['text', 'search', ''].includes(ae.type || '')
    ? { id: ae.id, value: ae.value, start: ae.selectionStart, end: ae.selectionEnd }
    : null;
  state = next;
  recCache = {};
  applyTheme();
  for (const fn of [renderHome, renderList, renderSettings]) { try { fn(); } catch (err) { console.error(err); } }
  applyGlassPill();
  applyTabGreenLine();
  applySubHorizontal();
  applyFloatBlur();
  if (typeof applyBiomeTheme === 'function') applyBiomeTheme();
  if (typeof applyLightMode === 'function') applyLightMode();
  if (typeof applyLanguage === 'function') applyLanguage();
  applyShowUpdateNotesSwitch();
  if (typeof applyAppIcon === 'function') applyAppIcon();
  if (typeof renderAppIconPicker === 'function') renderAppIconPicker();
  refreshPresetViews();
  syncRecTabLabel();
  if (typeof renderServerPack === 'function') renderServerPack();
  if (typeof renderLauncherResult === 'function') renderLauncherResult();
  if (typeof renderStats === 'function') renderStats();
  if (typeof renderCompareControls === 'function') renderCompareControls();
  if (keepInput) {
    const el = $(keepInput.id);
    if (el && el.tagName === 'INPUT') {
      el.value = keepInput.value;
      el.focus({ preventScroll: true });
      try { el.setSelectionRange(keepInput.start, keepInput.end); } catch { /* 対応していない入力欄では無視 */ }
    }
  }
});
const changelogBtn = $('changelogBtn');
if (changelogBtn) changelogBtn.addEventListener('click', openChangelog);
const introBtn = $('introBtn');
if (introBtn) introBtn.addEventListener('click', openIntro);
try { maybeShowIntroOrUpdate(); } catch (err) { console.error(err); }


/* ================= PC向け操作: キーボードショートカット / 右クリック / ドラッグ＆ドロップ =================
   1〜4: タブ / /・Ctrl+K: 検索 / c: チェック / Shift+C: 全プリセット / r: 更新 /
   a: MOD追加 / n: プリセット追加 / p・[ ]: プリセット切り替え /
   , .: おすすめ切り替え / f: MOD一覧の絞り込み / d: 一括ダウンロード / ?: 一覧。
   入力欄にフォーカス中は単独キーを無効化し、オーバーレイ表示中も任せる。 */
const SHORTCUT_ROWS = [
  ['1 〜 4', 'タブ切り替え（ホーム／おすすめ／MOD一覧／設定）'],
  ['/ または Ctrl+K', 'MOD検索にフォーカス'],
  ['c', 'チェックを実行'],
  ['Shift+C', '全プリセットをまとめてチェック'],
  ['r', 'いまの画面を更新（ホーム・MOD一覧ではチェック）'],
  ['a', 'MOD追加を開く'],
  ['n', 'プリセットを追加'],
  ['p / [ ]', 'プリセットを切り替え（[ で前、] で次）'],
  [', .', 'おすすめの表示を切り替え（今日／あとで見る／過去）'],
  ['f', 'MOD一覧の絞り込みにフォーカス'],
  ['d', 'MOD一覧で一括ダウンロード'],
  ['Esc', 'ダイアログ・メニューを閉じる／設定の詳細から戻る'],
  ['Enter', 'ダイアログの確定ボタン（削除などの危険な確定は除く）'],
  ['?', 'この一覧を表示'],
];
function openShortcutsOverlay() {
  const ov = openOverlay(`
    <h3>${icon('search')}キーボードショートカット</h3>
    <div class="shortcut-list">${SHORTCUT_ROWS.map(([key, label]) =>
      `<div class="shortcut-row"><kbd>${esc(key)}</kbd><span>${esc(label)}</span></div>`).join('')}
    </div>
    <p class="note">入力欄に文字を打っている間は、単独キーのショートカットは無効になります（Ctrl+KとEscは使えます）。MODカードやプリセットを右クリックするとメニューが出ます。jarファイルや.mrpack、プリセットJSON、modsフォルダを画面にドラッグ＆ドロップして取り込むこともできます。</p>
    <div class="overlay-btns"><button type="button" class="btn btn-green" id="ovOk">${icon('check')}閉じる</button></div>`);
  ov.querySelector('#ovOk').addEventListener('click', closeOverlay);
  ov.querySelector('#ovOk').focus({ preventScroll: true });
}
const shortcutsBtn = $('shortcutsBtn');
if (shortcutsBtn) shortcutsBtn.addEventListener('click', openShortcutsOverlay);
function focusModSearch() {
  // PCの広い画面ではヘッダーの常設検索にフォーカスする (画面は切り替えない)
  const headerInput = $('headerSearchInput');
  if (headerInput && headerInput.offsetParent !== null) {
    headerInput.focus();
    headerInput.select();
    return;
  }
  setTab('home');
  const input = $('modSearchInput');
  if (input) { input.focus(); input.select(); }
}
/* ヘッダーの常設検索 (PCの広い画面のみ表示)。
   ホームの「個別にMODを調べる」と同じ判定・候補の仕組みを使う */
async function runHeaderSearch(query) {
  const box = $('headerSearchSuggest');
  if (box) box.innerHTML = '';
  setTab('home');
  modSearch.query = String(query || '').trim();
  const searchPromise = searchIndividualMods(query);
  // 結果パネルが見える位置まで寄せる (検索中表示の時点でもパネルはある)
  const panel = document.querySelector('.mod-search-panel');
  if (panel) panel.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  await searchPromise;
}
{
  const form = $('headerSearchForm');
  const input = $('headerSearchInput');
  const box = $('headerSearchSuggest');
  if (form && input && box) {
    let suggestTimer = null;
    let suggestSeq = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!input.value.trim()) { input.focus(); return; }
      runHeaderSearch(input.value);
    });
    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(suggestTimer);
      const seq = ++suggestSeq;
      if (q.length < 2 || /modrinth\.com\//i.test(q)) { box.innerHTML = ''; return; }
      suggestTimer = setTimeout(async () => {
        try {
          const facets = encodeURIComponent('[["project_type:mod"]]');
          const data = await api(`/search?query=${encodeURIComponent(q)}&facets=${facets}&limit=8`);
          if (seq !== suggestSeq || input.value.trim() !== q) return;
          const hits = data.hits || [];
          box.innerHTML = hits.length ? hits.map((h) => `
            <button type="button" class="btn search-hit" data-header-search-suggest="${esc(h.slug)}">
              ${modIconHtml(h.icon_url, h.title || h.slug, 'search-hit-icon')}
              <span class="search-hit-main"><span class="search-hit-name">${esc(h.title)}</span><span class="search-hit-meta">${esc(h.slug)} ・ ${icon('arrow_down')} ${formatDownloads(h.downloads)}</span></span>
              <span class="search-hit-action">${icon('search')} 調べる</span>
            </button>`).join('')
            : '<p class="note">該当するMODが見つかりませんでした。名前のつづりを確認するか、ModrinthのページURLで調べてみてください。</p>';
        } catch {
          if (seq !== suggestSeq) return;
          box.innerHTML = '<p class="note">候補を検索できませんでした。通信状態を確認して、入力し直すかEnterを押してください。</p>';
        }
      }, 300);
    });
    box.addEventListener('click', (e) => {
      const suggest = e.target.closest('[data-header-search-suggest]');
      if (!suggest) return;
      input.value = suggest.dataset.headerSearchSuggest;
      runHeaderSearch(suggest.dataset.headerSearchSuggest);
    });
    input.addEventListener('keydown', (e) => {
      // 候補が出ているときのEscは候補を閉じるだけにする (フォーカスは残す)
      if (e.key === 'Escape' && box.innerHTML) {
        e.stopPropagation();
        box.innerHTML = '';
        return;
      }
      // 上下キーで候補へ移れるようにする
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const hits = [...box.querySelectorAll('[data-header-search-suggest]')];
        if (!hits.length) return;
        e.preventDefault();
        (e.key === 'ArrowDown' ? hits[0] : hits[hits.length - 1]).focus({ preventScroll: true });
      }
    });
    box.addEventListener('keydown', (e) => {
      const hits = [...box.querySelectorAll('[data-header-search-suggest]')];
      const idx = hits.indexOf(document.activeElement);
      if (idx < 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
        if (next < 0 || next >= hits.length) input.focus({ preventScroll: true });
        else hits[next].focus({ preventScroll: true });
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        box.innerHTML = '';
        input.focus({ preventScroll: true });
      }
    });
    // フォームの外へフォーカスが移ったら候補を閉じる (残したままにしない)
    form.addEventListener('focusout', (e) => {
      if (!form.contains(e.relatedTarget)) box.innerHTML = '';
    });
    document.addEventListener('click', (e) => {
      if (!form.contains(e.target)) box.innerHTML = '';
    });
  }
}
function cyclePreset(dir) {
  if (!state.presets.length) {
    showModUpdateToast(['プリセットがまだありません。「n」キーや設定から追加できます']);
    return;
  }
  const idx = state.presets.findIndex((p) => p.id === state.activeId);
  const next = state.presets[(idx + dir + state.presets.length) % state.presets.length];
  if (next.id === state.activeId) return;
  setActivePreset(next.id);
  save();
  refreshPresetViews();
  showModUpdateToast([`プリセット「${esc(next.name)}」に切り替えました`]);
}
function cycleRecView(dir) {
  const idx = REC_VIEWS.indexOf(state.recView);
  selectRecView(REC_VIEWS[(idx + dir + REC_VIEWS.length) % REC_VIEWS.length]);
}
document.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  const t = e.target;
  // 文字を打つ欄だけ単独キーを止める。チェックボックス等にフォーカスが
  // 残っているだけでショートカットが死なないようにする
  const textInputTypes = ['text', 'search', 'url', 'email', 'password', 'number', 'tel', 'date', 'time', 'month', 'week', 'datetime-local'];
  const typing = !!(t && ((t.tagName === 'INPUT' && textInputTypes.includes((t.type || 'text').toLowerCase()))
    || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  // Ctrl+K / Cmd+K は入力中でも検索へ移れるようにする
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault(); // ダイアログ中でもブラウザ側のCtrl+Kに渡さない
    if (els.overlayRoot.firstElementChild) return;
    e.preventDefault();
    closeAllPopMenus();
    focusModSearch();
    return;
  }
  if (e.key === 'Escape') {
    // オーバーレイ・メニューは既存ハンドラが閉じる。ここでは設定詳細の戻りと入力欄のフォーカス外しだけ
    if (els.overlayRoot.firstElementChild || anyPopMenuOpen()) return;
    // 入力中はまず入力をやめる (設定の詳細が閉じたり左ナビへ飛んだりしない)
    if (typing && t.blur) { t.blur(); return; }
    if (state.tab === 'settings' && settingsPage) { closeSettingsPage(); return; }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (typing) return;
  if (els.overlayRoot.firstElementChild) return;
  if (anyPopMenuOpen()) return; // メニュー表示中のキーはメニュー操作に任せる
  // CapsLockで大文字になっていても通常キーとして扱う (Shift+Cだけ全チェック)
  let key = e.key;
  if (e.getModifierState && e.getModifierState('CapsLock') && !e.shiftKey
    && key.length === 1 && key >= 'A' && key <= 'Z') key = key.toLowerCase();
  const handled = ['1', '2', '3', '4', '/', 'c', 'C', 'r', 'R', 'a', 'A', 'n', 'N',
    'p', 'P', '[', ']', ',', '.', 'f', 'F', 'd', 'D', '?'].includes(key);
  if (!handled) return;
  closeAllPopMenus();
  if (key >= '1' && key <= '4') {
    setTab(TABS[Number(key) - 1]);
  } else if (key === '/') {
    e.preventDefault();
    focusModSearch();
  } else if (key === 'c') {
    checkAll();
  } else if (key === 'C') {
    checkAllPresets(false);
  } else if (key === 'r' || key === 'R') {
    if (state.tab === 'rec') renderRec();
    else if (state.tab === 'settings') renderSettings();
    else checkAll();
  } else if (key === 'a' || key === 'A') {
    setTab('settings');
    if (els.settingsAddModBtn) els.settingsAddModBtn.click();
  } else if (key === 'n' || key === 'N') {
    setTab('settings');
    openSettingsPage('settingsPreset', { noFocus: true, keepScroll: true });
    createPresetFlow();
  } else if (key === 'p' || key === ']') {
    cyclePreset(1);
  } else if (key === 'P' || key === '[') {
    cyclePreset(-1);
  } else if (key === ',') {
    cycleRecView(-1);
  } else if (key === '.') {
    cycleRecView(1);
  } else if (key === 'f' || key === 'F') {
    e.preventDefault();
    setTab('list');
    if (els.listSearch && !els.listSearch.disabled) { els.listSearch.focus(); els.listSearch.select(); }
    else showModUpdateToast(['絞り込みできるMODがありません。先にプリセットへMODを追加してください']);
  } else if (key === 'd' || key === 'D') {
    if (state.tab !== 'list') { setTab('list'); return; }
    if (els.bundleBtn && !els.bundleBtn.disabled && !els.bundleBtn.hidden) els.bundleBtn.click();
    else showModUpdateToast(['一括ダウンロードできるMODがありません。先にチェックしてください']);
  } else if (key === '?') {
    openShortcutsOverlay();
  }
});

/* --- 右クリックメニュー (PC) ---
   MODカード・おすすめカード・管理行・プリセット行の上だけで出し、
   それ以外 (リンク、入力欄、文字選択中など) はブラウザ標準メニューのままにする。 */
function contextMenuItemsFor(target) {
  const modCard = target.closest('[data-mod-card]');
  if (modCard) {
    const slug = modCard.dataset.modCard;
    const name = projects[slug] ? projects[slug].title : slug;
    const items = [
      { label: 'Modrinthページを開く', icon: 'link', onClick: () => window.open(`https://modrinth.com/mod/${slug}`, '_blank', 'noopener') },
      { label: 'スラッグをコピー', icon: 'copy', onClick: async () => {
        if (await copyTextToClipboard(slug)) showModUpdateToast([`スラッグ「${esc(slug)}」をコピーしました`]);
      } },
      { label: 'チェックを実行', icon: 'refresh', onClick: () => checkAll() },
    ];
    const toggle = modCard.querySelector('[data-install], [data-not-install]');
    // 再描画でボタンが差し替わっても効くよう、押した時点で探し直す
    if (toggle) items.push({ label: toggle.hasAttribute('data-install') ? '導入した' : '未導入にする', icon: 'tag', onClick: () => {
      const b = document.querySelector(`[data-mod-card="${CSS.escape(slug)}"] [data-install], [data-mod-card="${CSS.escape(slug)}"] [data-not-install]`);
      if (b) b.click(); else showModUpdateToast(['表示が更新されました。もう一度右クリックしてください']);
    } });
    const remove = modCard.querySelector('[data-remove]');
    if (remove) items.push({ label: `「${name}」を削除`, icon: 'trash', danger: true, onClick: () => {
      const b = document.querySelector(`[data-mod-card="${CSS.escape(slug)}"] [data-remove]`);
      if (b) b.click(); else showModUpdateToast(['表示が更新されました。もう一度右クリックしてください']);
    } });
    return { anchor: modCard, label: `「${name}」のメニュー`, items };
  }
  const recCard = target.closest('[data-rec-card]');
  if (recCard) {
    const slug = recCard.dataset.recCard;
    const name = projects[slug] ? projects[slug].title : slug;
    const items = [
      { label: 'Modrinthページを開く', icon: 'link', onClick: () => window.open(`https://modrinth.com/mod/${slug}`, '_blank', 'noopener') },
      { label: 'スラッグをコピー', icon: 'copy', onClick: async () => {
        if (await copyTextToClipboard(slug)) showModUpdateToast([`スラッグ「${esc(slug)}」をコピーしました`]);
      } },
    ];
    const recBtn = (attr) => () => {
      const b = document.querySelector(`[data-rec-card="${CSS.escape(slug)}"] [${attr}]`);
      if (b) b.click(); else showModUpdateToast(['表示が更新されました。もう一度右クリックしてください']);
    };
    if (recCard.querySelector('[data-addrec]')) items.push({ label: 'プリセットに追加', icon: 'chest', onClick: recBtn('data-addrec') });
    if (recCard.querySelector('[data-later]')) items.push({ label: state.later.includes(slug) ? 'あとで見るを外す' : 'あとで見る', icon: 'eye', onClick: recBtn('data-later') });
    if (recCard.querySelector('[data-not-interested]')) items.push({ label: (state.notInterested || []).includes(slug) ? '興味なしを戻す' : '興味なし', icon: 'cross', onClick: recBtn('data-not-interested') });
    return { anchor: recCard, label: `「${name}」のメニュー`, items };
  }
  const manageRow = target.closest('[data-manage-slug]');
  if (manageRow) {
    const slug = manageRow.dataset.manageSlug;
    const name = projects[slug] ? projects[slug].title : slug;
    const items = [
      { label: 'Modrinthページを開く', icon: 'link', onClick: () => window.open(`https://modrinth.com/mod/${slug}`, '_blank', 'noopener') },
      { label: 'スラッグをコピー', icon: 'copy', onClick: async () => {
        if (await copyTextToClipboard(slug)) showModUpdateToast([`スラッグ「${esc(slug)}」をコピーしました`]);
      } },
    ];
    const manageBtn = (sel2) => () => {
      const b = document.querySelector(`[data-manage-slug="${CSS.escape(slug)}"] ${sel2}`);
      if (b) b.click(); else showModUpdateToast(['表示が更新されました。もう一度右クリックしてください']);
    };
    const toggle = manageRow.querySelector('[data-minstall], [data-mnotinstall]');
    if (toggle) items.push({ label: toggle.hasAttribute('data-minstall') ? '導入した' : '未導入にする', icon: 'tag', onClick: manageBtn('[data-minstall], [data-mnotinstall]') });
    const remove = manageRow.querySelector('[data-mremove]');
    if (remove) items.push({ label: `「${name}」を削除`, icon: 'trash', danger: true, onClick: manageBtn('[data-mremove]') });
    return { anchor: manageRow, label: `「${name}」のメニュー`, items };
  }
  const presetRow = target.closest('[data-preset-row]');
  if (presetRow) {
    const p = presetById(presetRow.dataset.presetRow);
    if (!p) return null;
    const items = [];
    if (p.id !== state.activeId) {
      items.push({ label: 'このプリセットに切り替え', icon: 'refresh', onClick: () => { setActivePreset(p.id); save(); refreshPresetViews(); } });
    }
    items.push(
      { label: '名前を変更', icon: 'edit', onClick: () => renamePresetFlow(p) },
      { label: 'メモを編集', icon: 'book', onClick: () => editPresetMemoFlow(p) },
      { label: '複製', icon: 'copy', onClick: () => duplicatePresetFlow(p) },
      { label: 'エクスポート', icon: 'download', onClick: () => exportPresetFlow(p) },
      { label: 'プリセットを共有', icon: 'link', onClick: () => sharePresetFlow(p) },
      { label: '削除', icon: 'trash', danger: true, onClick: () => deletePresetFlow(p) },
    );
    return { anchor: presetRow, label: `プリセット「${p.name}」のメニュー`, items };
  }
  return null;
}
document.addEventListener('contextmenu', (e) => {
  // マウス等の細かいポインタがある環境だけ (スマホの長押しは今まで通り)
  if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
  if (els.overlayRoot.firstElementChild) return;
  const t = e.target;
  if (!t || !t.closest) return;
  // リンク・入力欄・文字選択中はブラウザ標準メニュー (新しいタブで開く・コピー等) を優先
  if (t.closest('a[href], input, textarea, select, [contenteditable="true"], [contenteditable=""]')) { closeMenu(); return; }
  const sel = window.getSelection && window.getSelection();
  if (sel && !sel.isCollapsed && sel.toString().trim()
    && sel.anchorNode && t.contains(sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement)) {
    closeMenu(); return;
  }
  const found = contextMenuItemsFor(t);
  if (!found) { closeMenu(); return; }
  e.preventDefault();
  closePresetMenu();
  if (!found.anchor.hasAttribute('tabindex')) found.anchor.setAttribute('tabindex', '-1');
  openMenu(found.anchor, found.items, { x: e.clientX, y: e.clientY, label: found.label });
});

/* --- ドラッグ＆ドロップ取り込み (PC) ---
   jar / modsフォルダ / .mrpack / プリセットJSON / ランチャーのインスタンスフォルダを
   画面のどこに落としても取り込める。ファイル以外 (文字・リンク) は今まで通り。 */
let dropOverlayEl = null;
let dropDragDepth = 0;
function showDropOverlay() {
  if (dropOverlayEl) {
    // ダイアログの開閉に合わせて案内文を合わせ直す
    const note = dropOverlayEl.querySelector('.drop-overlay-note');
    const title = dropOverlayEl.querySelector('.drop-overlay-title');
    if (els.overlayRoot.firstElementChild) {
      if (title) title.textContent = 'いまは取り込めません';
      if (note) note.textContent = 'ダイアログを閉じてから、もう一度ドロップしてください';
    } else {
      if (title) title.textContent = 'ファイルをドロップして取り込む';
      if (note) note.textContent = 'jarファイル／modsフォルダ／.mrpack／プリセットJSON に対応しています';
    }
    return;
  }
  dropOverlayEl = document.createElement('div');
  dropOverlayEl.className = 'drop-overlay';
  dropOverlayEl.setAttribute('aria-hidden', 'true');
  dropOverlayEl.innerHTML = `<div class="drop-overlay-box">${icon('upload', 'ic ic-title')}<div class="drop-overlay-title">ファイルをドロップして取り込む</div><div class="drop-overlay-note">jarファイル／modsフォルダ／.mrpack／プリセットJSON に対応しています</div></div>`;
  document.body.appendChild(dropOverlayEl);
}
function hideDropOverlay() {
  dropDragDepth = 0;
  if (dropOverlayEl) { dropOverlayEl.remove(); dropOverlayEl = null; }
}
function dragHasFiles(e) {
  const types = e.dataTransfer && e.dataTransfer.types;
  return !!types && [...types].includes('Files');
}
/* フォルダごと落とされた場合は中身を辿って、相対パス付きのファイル一覧にする */
async function filesFromDataTransfer(dt) {
  const items = dt && dt.items ? [...dt.items].filter((i) => i.kind === 'file') : [];
  const entries = items.map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
  if (!entries.some((en) => en.isDirectory)) return dt && dt.files ? [...dt.files] : [];
  const out = [];
  const walk = (entry, prefix) => new Promise((resolve) => {
    if (out.length >= 2000) { resolve(); return; }
    if (entry.isFile) {
      entry.file((f) => {
        try { Object.defineProperty(f, 'webkitRelativePath', { value: prefix + entry.name }); } catch { /* 読めなくても名前で処理する */ }
        out.push(f);
        resolve();
      }, () => resolve());
      return;
    }
    if (!entry.isDirectory) { resolve(); return; }
    const reader = entry.createReader();
    const readBatch = () => {
      reader.readEntries(async (batch) => {
        if (!batch.length) { resolve(); return; }
        for (const child of batch) await walk(child, `${prefix}${entry.name}/`);
        readBatch();
      }, () => resolve());
    };
    readBatch();
  });
  for (const en of entries) await walk(en, '');
  if (out.length >= 2000) {
    showModUpdateToast(['ファイルが多すぎるため、最初の2000件だけ読み取りました。modsフォルダだけをドロップすると確実です']);
  }
  return out;
}
async function handleDroppedFiles(files) {
  closeMenu(); // 右クリックメニューを残したまま画面を切り替えない
  if (!files.length) {
    showModUpdateToast(['取り込めるファイルがありませんでした。jarファイルやmodsフォルダをドロップしてください']);
    return;
  }
  if (els.overlayRoot.firstElementChild) {
    showModUpdateToast(['ダイアログを閉じてから、もう一度ドロップしてください']);
    return;
  }
  const pathOf = (f) => (f.webkitRelativePath || f.name).replace(/\\/g, '/');
  const lower = (f) => f.name.toLowerCase();
  // ランチャーのインスタンスフォルダ (instance.cfg / mmc-pack.json 入り) は連携へ
  const isLauncher = files.some((f) => /(^|\/)(instance\.cfg|mmc-pack\.json)$/i.test(pathOf(f)));
  if (isLauncher) {
    setTab('settings');
    openSettingsPage('settingsMod', { noFocus: true, keepScroll: true });
    handleLauncherFolder(files);
    return;
  }
  const jars = files.filter((f) => lower(f).endsWith('.jar') || lower(f).endsWith('.jar.disabled'));
  const mrpacks = files.filter((f) => lower(f).endsWith('.mrpack'));
  const jsons = files.filter((f) => lower(f).endsWith('.json'));
  const others = files.filter((f) => !jars.includes(f) && !mrpacks.includes(f) && !jsons.includes(f));
  const ignoredNote = (list) => {
    if (list.length) showModUpdateToast([`対応していないファイル ${list.length} 件は取り込みませんでした（${list.slice(0, 3).map((f) => esc(f.name)).join('、')}${list.length > 3 ? ' ほか' : ''}）`]);
  };
  if (jars.length) {
    setTab('settings');
    openSettingsPage('settingsMod', { noFocus: true, keepScroll: true });
    const review = $('importReview');
    if (review) review.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    handleImportFiles(jars);
    ignoredNote([...mrpacks, ...jsons, ...others]);
    return;
  }
  if (mrpacks.length) {
    setTab('settings');
    openSettingsPage('settingsPreset', { noFocus: true, keepScroll: true });
    importMrpackFile(mrpacks[0]);
    ignoredNote([...mrpacks.slice(1), ...jsons, ...others]);
    return;
  }
  if (jsons.length) {
    setTab('settings');
    openSettingsPage('settingsPreset', { noFocus: true, keepScroll: true });
    handlePresetImportFile(jsons[0]);
    ignoredNote([...jsons.slice(1), ...others]);
    return;
  }
  showModUpdateToast(['このファイルは取り込めません。jarファイル、.mrpack、プリセットJSON、modsフォルダをドロップしてください']);
}
window.addEventListener('dragenter', (e) => {
  if (!dragHasFiles(e)) return;
  e.preventDefault();
  dropDragDepth++;
  showDropOverlay();
});
window.addEventListener('dragover', (e) => {
  if (!dragHasFiles(e)) {
    // リンクや文字を落としてページ遷移しないよう、入力欄以外では止める
    const t = e.target;
    if (!(t && t.closest && t.closest('input, textarea, [contenteditable="true"]'))) e.preventDefault();
    return;
  }
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  showDropOverlay();
});
window.addEventListener('dragleave', (e) => {
  if (!dragHasFiles(e)) return;
  dropDragDepth = Math.max(0, dropDragDepth - 1);
  if (dropDragDepth === 0) hideDropOverlay();
});
window.addEventListener('drop', async (e) => {
  if (!dragHasFiles(e)) {
    const t = e.target;
    if (!(t && t.closest && t.closest('input, textarea, [contenteditable="true"]'))) e.preventDefault();
    return;
  }
  e.preventDefault();
  hideDropOverlay();
  const files = await filesFromDataTransfer(e.dataTransfer);
  handleDroppedFiles(files);
});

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
function workerBuild(worker) {
  return new Promise((resolve) => {
    if (!worker || !window.MessageChannel) { resolve(null); return; }
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 600);
    channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data && e.data.build); };
    try { worker.postMessage({ type: 'GET_BUILD' }, [channel.port2]); }
    catch { clearTimeout(timer); resolve(null); }
  });
}
async function showUpdateBanner(worker) {
  if (document.querySelector('.update-banner')) return;
  // すでに最新版の画面を開いている (HTMLネットワーク優先で先に最新化された) 場合は出さない
  const build = await workerBuild(worker);
  if (build && CURRENT_BUILD && compareBuilds(build, CURRENT_BUILD) <= 0) return;
  if (document.querySelector('.update-banner')) return;
  const banner = document.createElement('div');
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status');
  banner.innerHTML = `<span class="update-banner-text">${icon('sparkles')}アプリの新しいバージョンがあります</span>`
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
window.addEventListener('online', () => {
  syncOfflineIndicator();
  // オフライン中に取り損ねたバージョン一覧と、アプリ更新の確認を取り直す
  refreshVersionsIfStale().catch((err) => console.error(err));
  maybeAutoAllCheck();
  maybeRunPendingAutoRecheck();
  const feedbackBody = $('feedbackBody');
  if (feedbackBody && !feedbackBody.hidden) loadFeedbackForm();
  if (swRegistration) swRegistration.update().catch(() => { /* 無視 */ });
});
window.addEventListener('offline', syncOfflineIndicator);
/* 開いたまま日付が変わった場合 (深夜に開きっぱなし、翌日に戻ってきた等) に、
   「今日のおすすめ」の日付と選択が昨日のままにならないよう描き直す */
let lastJstDayNum = (() => { const t = jstToday(); return dayNumOf(t.y, t.m, t.d); })();
function refreshIfNewDay() {
  const t = jstToday();
  const todayNum = dayNumOf(t.y, t.m, t.d);
  if (todayNum === lastJstDayNum) return;
  lastJstDayNum = todayNum;
  recCache = {};
  for (const k of Object.keys(recSupportCache)) delete recSupportCache[k];
  renderHome();
  if (state.tab === 'rec') renderRec().catch((err) => console.error(err));
}
function scheduleMidnightRefresh() {
  const now = new Date();
  const jst = new Date(now.getTime() + (9 * 60 + now.getTimezoneOffset()) * 60000);
  const msIntoDay = ((jst.getHours() * 60 + jst.getMinutes()) * 60 + jst.getSeconds()) * 1000 + jst.getMilliseconds();
  setTimeout(() => { refreshIfNewDay(); scheduleMidnightRefresh(); }, 86400000 - msIntoDay + 1000);
}
scheduleMidnightRefresh();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    refreshIfNewDay();
    refreshVersionsIfStale().catch((err) => console.error(err));
    // ホーム画面PWAを開きっぱなしで戻ってきた場合も、6時間経っていれば
    // 自動一括チェックする (refreshVersionsIfStaleは12時間未満だと
    // 早期returnしてここまで届かないため、直接判定する)
    maybeAutoAllCheck();
  }
});
syncOfflineIndicator();

/* ================= 初期化 ================= */
/* プリセットの対象が最新リリースの1つ前なら、最新版への切り替えを提案する。
   「あとで」を選んだら同じ最新版では再表示しない (次の版が出たらまた提案する)。 */
async function maybePromptLatestVersion(releases) {
  const preset = activePreset();
  if (!preset || !releases || releases.length < 2) return;
  const [latest, previous] = releases;
  if (preset.version !== previous) return;
  if (state.dismissedLatestPrompt === latest) return;
  if (els.overlayRoot.firstElementChild) return; // 紹介・アップデート内容など表示中は次回に回す
  if (location.hash.includes('preset=')) return; // 共有リンクの取り込み確認を優先
  const ok = await confirmOverlay({
    title: '最新版が公開されました',
    body: `Minecraft ${esc(latest)} が公開されています。プリセット「${esc(preset.name)}」は ${esc(previous)} です。バージョンを ${esc(latest)} に上げますか？${presetChain(preset).length > 1 || descendantsOf(preset.id).length ? '派生関係にあるプリセットも一緒に上がります。' : ''}`,
    okLabel: 'バージョンを上げる',
    cancelLabel: 'あとで',
  });
  if (ok) {
    state.dismissedLatestPrompt = '';
    state.version = latest;
    if (els.version) els.version.value = latest;
    onTargetChanged(); // 派生チェーン全体に反映される
  } else {
    state.dismissedLatestPrompt = latest;
    save();
  }
}
let populateVersionsPromise = null;
let populateVersionsAttemptAt = 0;
function populateVersions() {
  // オンライン復帰とフォアグラウンド復帰が重なっても取得は1回だけにする
  if (populateVersionsPromise) return populateVersionsPromise;
  populateVersionsAttemptAt = Date.now();
  populateVersionsPromise = populateVersionsOnce()
    .finally(() => { populateVersionsPromise = null; });
  return populateVersionsPromise;
}
async function populateVersionsOnce() {
  try {
    const data = await api('/tag/game_version');
    const releases = data.filter((v) => v.version_type === 'release').map((v) => v.version);
    gameVersions = releases;
    gameVersionsLoadedAt = Date.now();
    // プリセットの対象バージョンが一覧に無くても勝手に変えず、選択肢に足して保持する
    const options = releases.includes(state.version) || !state.version ? releases : [state.version, ...releases];
    els.version.innerHTML = versionOptionsHtml(options, state.version);
    if (!state.version) { state.version = releases[0] || ''; applyTargetToActive(); }
    els.version.value = state.version;
    save();
    renderHome();
    return releases;
  } catch (e) {
    if (gameVersions.length) {
      // 取り直しに失敗しただけなら、今ある一覧を消さずそのまま使う
      syncTargetSelectors();
      return null;
    }
    // 取得失敗でも保存済みバージョンで表示・チェックできるようにする
    els.version.innerHTML = state.version
      ? `<option value="${esc(state.version)}">${esc(state.version)}</option>`
      : '<option value="" disabled selected>取得できませんでした（通信が戻ると自動で取り直します）</option>';
    els.version.value = state.version || '';
    return null;
  }
}
/* オフラインで開いた・開いたまま時間が経った場合の取り直し。
   一覧が無いときと、取得から12時間以上経ったときに、オンライン復帰や
   フォアグラウンド復帰のタイミングで静かに取り直す (失敗の連打は避ける) */
async function refreshVersionsIfStale() {
  const stale = !gameVersions.length || Date.now() - gameVersionsLoadedAt > 12 * 60 * 60 * 1000;
  if (!stale || !navigator.onLine) return;
  // 一覧が無いときは復帰のたびに試す。古いだけのときは短時間の繰り返しを避ける
  if (gameVersions.length && Date.now() - populateVersionsAttemptAt < 30 * 1000) return;
  // バージョン選択欄を開いている最中に選択肢を作り直さない
  if (document.activeElement === els.version) return;
  const releases = await populateVersions();
  if (!releases) return;
  // 対象が未選択から決まった場合などに備え、表示を今の対象に合わせる
  renderList();
  renderSettings();
  // 紹介・取り込み確認などを表示中なら、閉じるまで待ってから提案する
  // (表示中に提案を捨てると、次に開くまで出てこないため)
  while (els.overlayRoot.firstElementChild) {
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  await maybePromptLatestVersion(releases);
  maybeAutoAllCheck();
}
function maybeAutoAllCheck() {
  // 全プリセット一括チェック: 前回から6時間以上経っていたら開いたときに自動確認する。
  // 取得エラーで終わった直後は、復帰のたびに連打しないよう30分空ける
  const lastAllCheck = state.allCheck && state.allCheck.checkedAt ? state.allCheck.checkedAt : 0;
  const lastAttempt = state.allCheckLastAttemptAt || 0;
  if (hasPresets() && navigator.onLine && Date.now() - lastAllCheck > 6 * 60 * 60 * 1000
      && Date.now() - lastAttempt > 30 * 60 * 1000) {
    checkAllPresets(true);
  }
}
async function init() {
  // modsフォルダ読み込みはPCのみ。スマホ・iPadでは.jarファイル選択だけ残す
  if (!IS_PC) {
    if (els.importSection) els.importSection.innerHTML = `${icon('folder')} .jarファイルから取り込む`;
    if (els.importNote) els.importNote.textContent = '.jarファイルを選ぶと、ファイルの指紋のような値（ハッシュ）でModrinthと照合してMODを特定し、新しいプリセットとして保存できます。jar自体は送信されません（照合用の値だけ送信します）。';
  }
  // ホーム画面ショートカット (?tab=list など) で開かれた場合はそのタブから開く
  try {
    const tabParam = new URLSearchParams(location.search).get('tab');
    if (tabParam && TABS.includes(tabParam)) state.tab = tabParam;
  } catch { /* ignore */ }
  els.loader.value = state.loader || 'fabric';
  els.loaderLink.href = LOADER_LINKS[state.loader] || LOADER_LINKS.fabric;
  els.loader.addEventListener('change', () => {
    if (checkingAll) { showModUpdateToast(['チェック中は対象を変更できません。終わってからもう一度お試しください（結果は開始時点の対象のものです）']); syncTargetSelectors(); return; }
    state.loader = els.loader.value; onTargetChanged();
  });
  if (els.versionFilter) els.versionFilter.addEventListener('input', () => {
    const q = els.versionFilter.value.trim();
    const all = gameVersions.length ? gameVersions : (state.version ? [state.version] : []);
    const matched = q ? all.filter((v) => v.includes(q)) : all;
    const options = state.version && !matched.includes(state.version) ? [state.version, ...matched] : matched;
    els.version.innerHTML = matched.length || options.length
      ? versionOptionsHtml(options, state.version)
      : '<option value="" disabled selected>合うバージョンがありません</option>';
    els.version.value = state.version || '';
  });
  els.version.addEventListener('change', () => {
    if (!els.version.value) return;
    if (checkingAll) { showModUpdateToast(['チェック中は対象を変更できません。終わってからもう一度お試しください（結果は開始時点の対象のものです）']); syncTargetSelectors(); return; }
    state.version = els.version.value; onTargetChanged();
  });
  // ネットワーク待ちの前にまず現在状態で描画する (空表示・タブ不一致防止)。
  // どれか1つの描画が失敗しても他は続行する。
  for (const fn of [() => setTab(state.tab || 'home'), renderList, renderSettings]) {
    try { fn(); } catch (err) { console.error(err); }
  }
  if (corruptStateRecovered) {
    showModUpdateToast([corruptBackupSaved
      ? '保存データを読み取れなかったため、初期状態で開きました。元のデータは消さずに退避してあります。プリセットが消えて見える場合は、JSONエクスポートや共有リンクからの取り込みで戻せます'
      : '保存データを読み取れなかったため、初期状態で開きました。元のデータの退避にも失敗したため、プリセットはJSONエクスポートや共有リンクからの取り込みで戻してください']);
  }
  const releases = await populateVersions();
  const preset = activePreset();
  const eff = preset ? effectiveMods(preset) : [];
  await Promise.all(eff.map(async (e) => { try { await fetchProject(e.slug); } catch { /* ignore */ } }));
  await Promise.all(prerequisiteMods(eff).map(async (pre) => { try { await fetchProject(pre.slug); } catch { /* ignore */ } }));
  for (const fn of [renderHome, renderList, renderSettings]) {
    try { fn(); } catch (err) { console.error(err); }
  }
  if (state.tab === 'rec') { try { await renderRec(); } catch (err) { console.error(err); } }
  await handleShareLink(); // 共有リンク (#preset=...) で開かれた場合の取り込み確認
  // 紹介・アップデート内容・共有リンク確認が終わってから最新版を提案する
  // (表示中に提案を捨てると、次に開くまで出てこないため)
  while (els.overlayRoot.firstElementChild) {
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  await maybePromptLatestVersion(releases);
  maybeAutoAllCheck();
}
init().catch((err) => {
  console.error(err);
  try { setTab(state.tab || 'home'); } catch { /* ignore */ }
  try { renderList(); } catch { /* ignore */ }
});

// MineModWatch English translation dictionary (Japanese -> English).
// Keys are the original Japanese strings as they appear in index.html / app.js,
// intended for substring (partial-match) replacement: sort keys by length
// (longest first) before replacing so long sentences win over short words.
// For dynamically interpolated text, keys are the literal fragments around the
// interpolated values, so word order may need care when integrating.
// Terminology: プリセット=preset, 対応済み=Supported, 備考あり=Supported with
// notes, 未対応=Unsupported, おすすめ=Recommendations, 前提MOD=dependency mods.
// Not included: MOD/preset names and other proper nouns, changelog entries,
// and the per-MOD recommendation descriptions (REC_CANDIDATES desc/merit).
const I18N_EN = {
  // ===== v2.0 screens =====
  '言語・テーマ': 'Language and theme',
  '表示言語': 'Display language',
  'バイオーム風テーマ': 'Biome-style theme',
  'テーマは色の雰囲気を変えます。「カスタム」を選ぶと、下の色で自分好みにできます。': 'Themes change the color mood. Choose “Custom” to use your own colors below.',
  'カスタム色を既定に戻す': 'Reset custom colors',
  'アクセント': 'Accent',
  '背景': 'Background',
  'パネル': 'Panel',
  'デフォルト': 'Default',
  '平原': 'Plains',
  '砂漠': 'Desert',
  '海': 'Ocean',
  'ネザー': 'Nether',
  'ジ・エンド': 'The End',
  '雪原': 'Snowy plains',
  '桜': 'Cherry',
  'キノコ島': 'Mushroom fields',
  '昼の平原': 'Daytime Plains',
  '浜辺': 'Beach',
  '雪の昼': 'Snowy Day',
  'カスタム': 'Custom',
  '統計': 'Stats',
  '対応状況の推移': 'Support status over time',
  'チェックするたびに記録される、対応状況の推移です。': 'How support status has changed each time you checked.',
  'まだチェック履歴がありません。「チェック」を実行すると、ここに対応状況の推移が残ります。': 'No check history yet. Run “Check” and the support trend will be recorded here.',
  '対応が進んだMOD': 'Mods that gained support',
  'ずっと未対応のMOD': 'Still unsupported mods',
  'チェック履歴': 'Check history',
  '対応状況の推移グラフ': 'Support status trend chart',
  'MODパック（.mrpack）': 'Modpack (.mrpack)',
  '選択中プリセットを.mrpackで書き出す': 'Export selected preset as .mrpack',
  '.mrpackを取り込む': 'Import .mrpack',
  'サーバー用MODリスト': 'Server mod list',
  'サーバーのリストを選ぶ': 'Choose server list',
  '対応をチェック': 'Check support',
  'プリセットとして取り込む': 'Import as preset',
  'ランチャーのインスタンスと比べる': 'Compare with a launcher instance',
  'インスタンスフォルダを選ぶ': 'Choose instance folder',
  '全プリセット一括チェック': 'Check all presets',
  '全プリセットをチェック': 'Check all presets',
  '前提MODの関係': 'Dependency relationships',
  'バージョン移行アシスト': 'Version migration assistant',
  '移行状況を確認': 'Check migration status',
  'プリセットの比較': 'Compare presets',
  '軽量モード': 'Lightweight mode',
  'テーマは色の雰囲気を変えます。明るい色合いがいいときは「昼の平原」「浜辺」「雪の昼」がおすすめです。「カスタム」を選ぶと、下の色で自分好みにできます。': 'Themes change the color mood. For a brighter look, try “Daytime Plains”, “Beach”, or “Snowy Day”. Choose “Custom” to use your own colors below.',
  '自動では、端末の性能や通信状況を見て軽量表示にするかどうかを決めます。軽量表示ではぼかしやアニメーションを抑え、通信の同時実行数も減らします。': 'In Auto, lightweight display is decided from device performance and connection. Lightweight display reduces blur and animation, and limits simultaneous requests.',
  '自動では、端末の性能や通信状況を見て軽量表示にするかどうかを決めます。今は軽量表示になっています。': 'In Auto, lightweight display is decided from device performance and connection. Lightweight display is currently on.',
  '自動では、端末の性能や通信状況を見て軽量表示にするかどうかを決めます。今は通常表示になっています。': 'In Auto, lightweight display is decided from device performance and connection. Normal display is currently on.',
  '軽量表示にしています。ぼかしやアニメーションを抑え、通信の同時実行数も減らします。': 'Lightweight display is on. Blur and animation are reduced, and simultaneous requests are limited.',
  '通常表示にしています。古い端末で重く感じる場合は「自動」か「オン」がおすすめです。': 'Normal display is on. If it feels heavy on an older device, “Auto” or “On” is recommended.',
  '軽量モードのため、今は透けていません。軽量モードをオフにすると、ここで透けるかどうかを選べます。': 'Translucency is off because lightweight mode is on. Turn lightweight mode off to choose here.',
  '今後のおすすめに出るように戻します': 'Let this appear in future recommendations again',
  'ホーム画面・デスクトップに追加': 'Add to home screen / desktop',
  '件（全': ' (of ',
  '（全': ' (',
  'まだサーバー用リストがありません。.mrpackや、MineModWatchのプリセットJSONファイルを選んでください。': 'No server mod list yet. Choose an .mrpack or a MineModWatch preset JSON file.',
  '選択中プリセットを': 'Check the selected preset against ',
  'サーバー用リストを取り込みました': 'Server mod list imported',
  '対応をチェック」で確認できます': 'Check support” to verify.',
  '特定できなかったファイル': 'unidentified files',
  '件は含まれていません': ' are not included',
  'MODが多いため先頭500件まで': 'only the first 500 mods (too many)',
  'プリセット分のMODを合算': ' presets combined',
  '対象が違うプリセットが混ざっているため、先頭の対象でチェックします': 'presets with different targets are mixed, so the first target will be used',
  '自分のプリセットにも入っています': 'also in your presets',
  '自分のプリセットには入っていません': 'not in your presets',
  'チェック済み': 'checked',
  'インスタンスフォルダを選ぶと、実際に': 'Choose an instance folder to identify the mods actually ',
  '入っているMODを特定して、': 'installed and show how they differ from the ',
  '選択中プリセットとの違いを表示します': 'selected preset',
  // ===== index.html: meta / common chrome =====
  'Minecraft MODが選択したバージョンとローダーに対応しているか、Modrinthでチェックするツール。プリセット管理・前提MOD確認・おすすめ表示つき。': 'Check on Modrinth whether Minecraft mods support your chosen version and loader. Includes preset management, dependency checks, and recommendations.',
  'Minecraft MODの対応バージョンをModrinthでチェックするツール': 'A tool to check supported Minecraft versions for mods on Modrinth',
  '本文へスキップ': 'Skip to content',
  'MineModWatchを使うにはJavaScriptが必要です。ブラウザの設定でJavaScriptを有効にしてください。': 'MineModWatch requires JavaScript. Please enable JavaScript in your browser settings.',
  '● オフライン': '● Offline',
  'オフライン': 'Offline',
  'タブ': 'Tabs',
  'おすすめのサブタブ': 'Recommendation sub-tabs',
  '今日のおすすめ（再クリックでサブタブ開閉）': "Today's recommendations (click again to open/close sub-tabs)",
  '（再クリックでサブタブ開閉）': ' (click again to open/close sub-tabs)',
  '前の月': 'Previous month',
  '次の月': 'Next month',

  // ===== Tabs / main actions =====
  'ホーム': 'Home',
  '今日のおすすめ': "Today's recommendations",
  'あとで見る': 'Watch later',
  '過去のおすすめ': 'Past recommendations',
  'おすすめ': 'Recommendations',
  'MOD一覧': 'Mod list',
  '設定': 'Settings',
  'チェック': 'Check',
  'チェックする': 'Run check',
  'チェック中…': 'Checking…',
  '表示切替': 'Switch view',
  'おすすめの表示切替': 'Switch recommendations view',
  '更新': 'Refresh',
  'MOD追加': 'Add mod',

  // ===== Recommendations (static) =====
  '上のボタン、またはおすすめタブを上へスライド（再タップ）すると、あとで見る／過去のおすすめに切り替わります。': 'Use the buttons above, or slide the Recommendations tab up (or tap it again), to switch to Watch later / Past recommendations.',
  '通常のマイクラ（バニラ）の遊び方を大きく変えないツール系MODから、どれかのプリセットに対応しているものを毎日最大3件紹介します（プリセットが無いときは今の対象で判定します）。気にならないMODはカードの「興味なし」で今後出さないようにできます。カードの対応表示は今選択中の対象基準なので、別のプリセットの対象で対応しているMODは「未対応」と表示されることがあります。': "Each day we introduce up to 3 utility mods that don't change vanilla Minecraft gameplay much and that support at least one of your presets (if you have no presets, your current target is used). Use “Not interested” on a card to stop a mod from appearing again. Support shown on cards is based on the currently selected target, so a mod that supports another preset's target may still show as “Unsupported”.",
  '「あとで見る」に入っているMODはありません。おすすめのカードから追加できます。': 'There are no mods in Watch later. You can add them from recommendation cards.',
  '興味なしにしたMOD': 'Mods marked not interested',
  '今後のおすすめに出さないようにしたMODです。カードの「興味なしを戻す」で、またおすすめに出るようになります。': 'These mods will no longer appear in recommendations. Use “Undo not interested” on a card to let one appear again.',
  '選べるのは今日までの2週間分です。': 'You can pick from the last two weeks up to today.',

  // ===== Mod list (static) =====
  'プリセット': 'Preset',
  'プリセット未選択': 'No preset selected',
  'プリセットを切り替える': 'Switch preset',
  'プリセット一覧': 'Preset list',
  '対応済み': 'Supported',
  '備考あり': 'Supported with notes',
  '未対応': 'Unsupported',
  '「備考あり」は、ベータ版・アルファ版のみ対応しているMODや、親バージョンには対応しているけれど今のバージョンでは未確認のMODです。使えることが多いですが、正式対応ではない点に注意してください（アルファ版は特に不安定なことがあります）。': '“Supported with notes” means a mod only has beta/alpha support, or supports the parent version but is unconfirmed for the current version. These often work, but note that support is not official (alpha versions can be especially unstable).',
  '一覧内を検索（例: Sodium）': 'Search this list (e.g. Sodium)',
  'MOD一覧内を検索': 'Search within the mod list',
  'MOD一覧の並び替え': 'Sort the mod list',
  '並び替え': 'Sort by',
  '追加した順': 'Order added',
  '対応順（対応済み→未対応）': 'Support (Supported → Unsupported)',
  '対応順の逆（未対応→対応済み）': 'Support reversed (Unsupported → Supported)',
  '名前順（昇順）': 'Name (A–Z)',
  '名前順（降順）': 'Name (Z–A)',
  '最近更新順': 'Recently updated',
  '更新が古い順': 'Least recently updated',
  '結果をテキストでコピー': 'Copy results as text',
  '別のバージョンで試しチェック': 'Trial check for another version',
  '取得エラー分だけ再チェック': 'Recheck only fetch errors',
  '前提MODの関係': 'Dependency relationships',
  'バージョン移行アシスト': 'Version migration assistant',
  '「試しチェック」は、今の対象を変えずに別のMinecraftバージョン・ローダーで対応状況だけ確認できます（結果は保存されません）。「前提MODの関係」は各MODが必要とする前提MODの一覧、「バージョン移行アシスト」は新しいMinecraftへ移れるMODの割合と、まだ移れないMODの一覧を確認できます。': '“Trial check” lets you check support for a different Minecraft version and loader without changing your current target (results are not saved). “Dependency relationships” lists the dependency mods each mod needs, and “Version migration assistant” shows what share of mods can move to a newer Minecraft, plus those that cannot yet.',
  '対応済み・備考ありMODをまとめてダウンロード': 'Download supported / supported-with-notes mods together',
  '一括ダウンロード': 'Bulk download',
  '中止': 'Cancel',
  '前提MODも含める（Fabric APIなど、動かすのに必要なMODもZIPに入れます）': 'Include dependency mods (mods needed to run, such as Fabric API, are added to the ZIP too)',
  '「未導入」のMODだけ（まだ入れていない分だけ落としたいとき）': 'Only “Not installed” mods (when you only want to download ones you have not installed yet)',

  // ===== Settings top (static) =====
  'よく使う設定': 'Common settings',
  'プリセットとチェック対象、MODの追加・管理': 'Presets and check target, adding and managing mods',
  'プリセットとチェック': 'Presets and checking',
  'プリセット管理': 'Preset management',
  'チェック対象（バージョンとローダー）': 'Check target (version and loader)',
  'プリセット（起動構成）はMODの組み合わせの保存単位で、チェックするMinecraftバージョンとローダーはプリセットごとに決まります。ここでプリセットの管理と、選択中プリセットのチェック対象をまとめて設定できます。': 'A preset (launch configuration) is a saved combination of mods, and the Minecraft version and loader to check are set per preset. Manage presets and the selected preset’s check target together here.',
  'MODの追加・管理': 'Add / manage mods',
  '見た目とお知らせ': 'Appearance and notifications',
  '表示のしかたと、MOD更新のお知らせ': 'How things look, and mod update notifications',
  '表示設定': 'Display settings',
  'アプリ内通知': 'In-app notifications',
  'その他': 'Other',
  'アプリ化の方法、フィードバックと開発者情報、紹介・変更履歴': 'Installing as an app, feedback, developer info, intro, and changelog',
  'アプリとして使う方法': 'Use it as an app',
  'アプリとして追加': 'Add as an app',
  'このボタンから、そのまま追加の確認画面を開けます。': 'Use this button to open the install confirmation right away.',
  'このブラウザではボタンから追加できないか、まだ準備ができていません。「追加できなかった場合は？」の手順で追加してください。': 'This browser cannot install from the button, or it is not ready yet. Please use the steps under “Could not add it?” instead.',
  '追加できなかった場合は？': 'Could not add it?',
  '追加が完了しました。ホーム画面やデスクトップのアイコンから開けます。': 'Installed. You can now open it from the icon on your home screen or desktop.',
  'ホーム画面に追加': 'Add to home screen',
  'アプリとして起動中': 'Running as an app',
  'MineModWatchはブラウザでそのまま使えますが、ホーム画面やデスクトップに追加すると、アイコンからアプリのように開けます。アプリストアから入れるものではないので、追加しても容量はほとんど増えません。': 'MineModWatch works right in your browser, but adding it to your home screen or desktop lets you open it from an icon, like an app. It does not come from an app store, so it takes almost no extra space.',
  '✅ いまはアプリとして起動しています。': '✅ You are running this as an app.',
  'いまはブラウザで表示しています。追加すると、次からはアイコンから開けます。': 'You are viewing this in a browser. Add it, and you can open it from its icon next time.',
  'iPhone・iPad（Safari）': 'iPhone / iPad (Safari)',
  'iPhone（iOS 27以降）の手順です。': 'Steps for iPhone (iOS 27 or later).',
  'これはSafariのタブ表示が「コンパクト」の場合の手順です。タブ表示が「下」や「上」の場合は、共有ボタン（四角から矢印が出ているアイコン）がそのまま見えているので、それを押して「ホーム画面に追加」を選んでください。': 'These steps are for Safari’s Compact tab layout. With the Bottom or Top layout, the Share button (a square with an arrow) is visible directly — tap it and choose “Add to Home Screen”.',
  'アドレス欄の左端にあるページメニューボタン（横線が並んだアイコン）を押して、「共有」を選びます': 'Tap the page menu button (stacked lines) at the left end of the address bar, then choose “Share”',
  'メニューを下にスクロールして「ホーム画面に追加」を選びます（見当たらないときは「表示を増やす」を押します）': 'Scroll down in the menu and choose “Add to Home Screen” (tap “View More” if you cannot find it)',
  '「Webアプリとして開く」がオンのまま、名前を確認して「追加」を押します': 'Leave “Open as Web App” on, check the name, and tap “Add”',
  'iPhone（iOS 26）の手順です。': 'Steps for iPhone (iOS 26).',
  'アドレス欄の横（画面右下）にある「…」ボタンを押して、「共有」を選びます': 'Tap the “…” button next to the address bar (bottom right), then choose “Share”',
  'iPhone（iOS 18以前）の手順です。': 'Steps for iPhone (iOS 18 or earlier).',
  '画面下の共有ボタン（四角から矢印が出ているアイコン）を押します': 'Tap the Share button (a square with an arrow) at the bottom of the screen',
  'iPad（iPadOS 26以降）の手順です。': 'Steps for iPad (iPadOS 26 or later).',
  '画面上の共有ボタン（四角から矢印が出ているアイコン）を押します': 'Tap the Share button (a square with an arrow) at the top of the screen',
  '「表示を増やす」を押して、「ホーム画面に追加」を選びます': 'Tap “View More”, then choose “Add to Home Screen”',
  'iPad（iPadOS 18以前）の手順です。': 'Steps for iPad (iPadOS 18 or earlier).',
  'ホーム画面にMineModWatchのアイコンができたら完了です。共有ボタンがそのまま見えている場合は、バージョンに関係なくそれを押してください（Safariのタブの表示設定で位置が変わります）。「ホーム画面に追加」が見当たらないときは、共有メニューのいちばん下の「アクションを編集」から追加できます。': 'You are done once the MineModWatch icon appears on your home screen. If the Share button is visible, tap it directly regardless of version (its position depends on Safari’s tab layout setting). If you cannot find “Add to Home Screen”, add it from “Edit Actions” at the very bottom of the share menu.',
  'Safariでこのページを開きます': 'Open this page in Safari',
  '画面下（iPadでは上）の共有ボタン（四角から矢印が出ているアイコン）を押します': 'Tap the Share button (a square with an arrow) at the bottom of the screen (at the top on iPad)',
  'メニューを下にスクロールして「ホーム画面に追加」を選びます': 'Scroll down in the menu and choose “Add to Home Screen”',
  '名前を確認して「追加」を押します': 'Check the name and tap “Add”',
  'ホーム画面にMineModWatchのアイコンができたら完了です。「ホーム画面に追加」が見当たらないときは、Safariで開き直してからもう一度共有メニューを見てください。': 'You are done once the MineModWatch icon appears on your home screen. If you cannot find “Add to Home Screen”, reopen this page in Safari and check the Share menu again.',
  'Android（Chrome）': 'Android (Chrome)',
  'Chromeでこのページを開きます': 'Open this page in Chrome',
  '右上のメニュー（点が3つ並んだボタン）を押します': 'Tap the menu button (three dots) at the top right',
  '「アプリをインストール」または「ホーム画面に追加」を選びます': 'Choose “Install app” or “Add to Home screen”',
  '確認画面で「インストール」または「追加」を押します': 'Tap “Install” or “Add” on the confirmation screen',
  '表示される名前は端末やChromeのバージョンで少し違います。ホーム画面にアイコンができたら完了です。': 'The exact wording varies by device and Chrome version. You are done once the icon appears on your home screen.',
  'Windows（Chrome・Edge）': 'Windows (Chrome / Edge)',
  'ChromeまたはEdgeでこのページを開きます': 'Open this page in Chrome or Edge',
  'アドレスバーの右側にあるインストールのアイコン（画面に下向き矢印が付いたもの）を押します': 'Click the install icon (a screen with a down arrow) on the right side of the address bar',
  '確認画面で「インストール」を押します': 'Click “Install” on the confirmation screen',
  'アイコンが見当たらないときは、ブラウザのメニューから「アプリ」や「保存して共有」の中にあるインストール項目を探してください。完了すると、スタートメニューやタスクバーから開けるようになります。': 'If you cannot find the icon, look for an install option under “Apps” or “Save and share” in the browser menu. Once installed, you can open it from the Start menu or taskbar.',
  'Mac（Chrome・Edge・Safari）': 'Mac (Chrome / Edge / Safari)',
  'Safariの場合は、共有ボタンから「Dockに追加」を選ぶと、Dockのアイコンから開けます。完了すると、LaunchpadやDockから開けるようになります。': 'In Safari, choose “Add to Dock” from the Share button to open it from a Dock icon. Once installed, you can open it from Launchpad or the Dock.',
  'その他の端末': 'Other devices',
  'ブラウザのメニューに「アプリをインストール」「ホーム画面に追加」「Dockに追加」のような項目があれば、それを選んでください。項目が無いブラウザでは追加できないので、そのままブックマークして使うのがおすすめです。': 'If your browser menu has an option like “Install app”, “Add to Home screen”, or “Add to Dock”, choose it. If your browser has no such option, bookmarking this page is the easiest alternative.',
  'ほかの端末での方法を見る': 'See how to do it on other devices',
  'ほかのiOSバージョンの手順を見る': 'See the steps for other iOS versions',
  '追加したアイコンから開いたとき、ブラウザで作ったプリセットが見えないことがあります。そのときは、元のブラウザで設定の「プリセットとチェック」からJSONを書き出し、アイコンから開いた方で取り込んでください。': 'Presets you made in the browser may not appear when you open the added icon. If that happens, export JSON from “Presets and checking” in Settings in the original browser, then import it in the app.',
  'フィードバック': 'Feedback',
  'バグ報告・要望': 'Bug reports & requests',
  'バグ報告・要望・感想はこちらから送れます（Googleフォームを使っています）。普段は折りたたまれていて、開いたときだけ読み込みます。フォームが表示されないときは、下のボタンからブラウザで開いてください。': 'Send bug reports, requests, and feedback here (it uses Google Forms). The form stays folded and only loads when you open it. If the form does not appear, open it in your browser with the button below.',
  'フォームを開く': 'Open the form',
  'フォームを折りたたむ': 'Fold the form',
  'フィードバックフォーム': 'Feedback form',
  'フォームを読み込んでいます…': 'Loading the form…',
  'オフラインのためフォームを読み込めません。接続してから開き直すか、下のボタンからブラウザで開いてください。': 'The form cannot load while you are offline. Reconnect and reopen this page, or open it in your browser with the button below.',
  '読み込みに時間がかかっています。表示されないときは、下のボタンからブラウザで開いてください。': 'Loading is taking a while. If the form does not appear, open it in your browser with the button below.',
  'ブラウザで開く': 'Open in browser',
  'アプリアイコンを選ぶ': 'Choose an app icon',
  'アプリアイコンの選択': 'App icon choices',
  'ホーム画面やデスクトップに追加するときのアイコンを選べます。マイクラのアイテム風アイコンのほか、自作画像も使えます。選んだアイコンは次に追加するときに使われます。すでに追加済みのアイコンは変わらないので、変えたいときは一度削除して追加し直してください（プリセットなどのデータはそのままです）。端末やブラウザによっては、選んだアイコンにならない場合があります。': 'Choose the icon used when you add this app to your home screen or desktop. Pick a Minecraft-item-style icon, or use your own image. The chosen icon applies the next time you add the app. An icon you already added will not change, so remove it and add it again to switch (your presets and other data stay as they are). On some devices and browsers, the chosen icon may not be used.',
  '自作画像を選ぶ': 'Choose your own image',
  'アイコンにする画像を選ぶ': 'Choose an image for the icon',
  '自作画像は真ん中を正方形に切り抜いて、512×512に縮小してこの端末に保存します（サーバーには送りません）。': 'Your image is center-cropped to a square, resized to 512×512, and saved on this device only (it is not sent to a server).',
  'ダイヤのピッケル（既定）': 'Diamond pickaxe (default)',
  '金のピッケル': 'Gold pickaxe',
  '鉄のピッケル': 'Iron pickaxe',
  'ネザライトのピッケル': 'Netherite pickaxe',
  'ダイヤの剣': 'Diamond sword',
  '草ブロック風': 'Grass-block style',
  'ダイヤモンド': 'Diamond',
  'エンダーパール風': 'Ender-pearl style',
  'クリーパー風': 'Creeper style',
  'TNT風': 'TNT style',
  'チェスト風': 'Chest style',
  '自作画像': 'Your image',
  'アイコンを選びました。次にホーム画面やデスクトップへ追加するときに、このアイコンが使われます。すでに追加済みのアイコンを変えたいときは、一度削除して追加し直してください（データはそのままです）。': 'Icon selected. It will be used the next time you add this app to your home screen or desktop. To change an icon you already added, remove it and add it again (your data stays as it is).',
  '画像を読み取れませんでした。別の画像で試してください。': 'Could not read that image. Please try a different one.',
  '開発者情報': 'Developer info',
  'MODの情報はModrinthから取得しています。MineModWatchはMITライセンスで公開しています。': 'Mod information comes from Modrinth. MineModWatch is released under the MIT License.',
  '紹介をもう一度見る': 'View the intro again',
  '変更履歴': 'Changelog',

  // ===== Check settings (static) =====
  'ここで選んだMinecraftバージョンとローダーが、選択中プリセットの対応チェック対象になります（派生関係にあるプリセットにも同じ対象が反映されます。プリセットが無いときは、個別検索やおすすめの判定に使われます）。ローダーはFabricなど、MODを動かす土台の種類です。普段使っているものを選んでください。': "The Minecraft version and loader you choose here become the check target for the selected preset (the same target applies to related derived presets; if you have no presets, it is used for individual searches and recommendations). A loader is the platform that runs mods, such as Fabric. Choose the one you normally use.",
  'Minecraftバージョン': 'Minecraft version',
  '読み込み中…': 'Loading…',
  'ローダー': 'Loader',
  'Fabricの公式配布ページ': 'Official Fabric download page',
  'の公式配布ページ': ' official download page',
  '絞り込み（例: 1.21）': 'Filter (e.g. 1.21)',
  'Minecraftバージョンの選択肢を絞り込む': 'Filter Minecraft version options',

  // ===== Preset management (static) =====
  '各プリセットの「…」メニューから、名前変更・複製・派生元変更・エクスポート・プリセットの共有・切り替え・削除ができます（派生プリセットでは派生の解除もできます）。': 'From each preset’s “…” menu you can rename, duplicate, change its parent, export, share, switch to, or delete it (derived presets can also be detached).',
  'プリセットの並び順は、各行の上下の矢印ボタンで変えられます。メモは各プリセットの「…」メニューの「メモを編集」から書けます（共有リンクやJSONにも含まれます）。': 'You can reorder presets with the up/down arrow buttons on each row. Notes can be written from “Edit note” in each preset’s “…” menu (they are included in share links and JSON).',
  'プリセットを追加': 'Add preset',
  'プリセット比較': 'Compare presets',
  '2つのプリセットを選ぶと、片方だけにあるMODと、両方にあるMODを並べて比べられます（派生元から継承しているMODも含みます）。': 'Pick two presets to compare mods that are in only one of them with mods that are in both (including mods inherited from a parent preset).',
  '1つ目': 'First',
  '2つ目': 'Second',
  '比較する': 'Compare',
  '比較する1つ目のプリセット': 'First preset to compare',
  '比較する2つ目のプリセット': 'Second preset to compare',
  'プリセットの書き出し・取り込み（JSON）': 'Export / import presets (JSON)',
  '全プリセットをエクスポート': 'Export all presets',
  'ファイルからインポート': 'Import from file',
  'JSON本文を貼り付けてインポート（スマホで共有された本文をそのまま貼れます）': 'Import by pasting JSON text (you can paste text shared from your phone as-is)',
  '貼り付けたJSONを取り込む': 'Import pasted JSON',
  'エクスポートはJSONファイル（.json）で保存されます。1つだけ書き出す場合は、各プリセットの「…」メニューから「エクスポート」を選んでください。同じメニューの「プリセットを共有」では、デバイスの共有メニュー（使えない環境ではリンクのコピー）で、リンクを開くだけで取り込める共有リンクを渡せます。インポートでは既存プリセットを上書きせず、名前が重なったら「名前 (2)」のように変えて追加します。': 'Exports are saved as a JSON file (.json). To export just one preset, choose “Export” from that preset’s “…” menu. “Share preset” in the same menu lets you send a share link via your device’s share menu (or copy the link where sharing is unavailable); opening the link imports the preset. Importing never overwrites existing presets — if a name clashes, it is added as “Name (2)” and so on.',
  'プリセットのJSONファイルを選ぶ': 'Choose a preset JSON file',
  'エクスポートしたJSON本文をここに貼り付け（例: {"format": ...}）': 'Paste exported JSON text here (e.g. {"format": ...})',
  'インポートするプリセットのJSON本文': 'JSON text of the preset to import',

  // ===== Add / manage mods (static) =====
  'MODを追加': 'Add a mod',
  '追加': 'Add',
  'MOD名の一部を入力すると候補が出るので、押して追加できます。ModrinthのページURLや、URL末尾の英字ID（スラッグ、例: sodium）でも追加できます。追加先は選択中のプリセットです。': 'Type part of a mod name and tap a suggestion to add it. You can also use a Modrinth page URL or the text ID at the end of the URL (the slug, e.g. sodium). Mods are added to the selected preset.',
  '現在のプリセットのMOD': 'Mods in the current preset',
  'modsフォルダから取り込む': 'Import from mods folder',
  '.jarファイル（またはmodsフォルダ）を選ぶと、ファイルの指紋のような値（ハッシュ）でModrinthと照合してMODを特定し、新しいプリセットとして保存できます。jar自体は送信されません（照合用の値だけ送信します）。フォルダごとの取り込みはパソコンのみです。': 'Choose .jar files (or a mods folder) to identify mods by matching a fingerprint-like value (hash) against Modrinth, then save them as a new preset. The jars themselves are not sent (only the matching values). Importing a whole folder is PC-only.',
  'ファイルを選ぶ': 'Choose files',
  'フォルダを選ぶ': 'Choose folder',
  '追加するMODのスラッグ、または検索する名前': 'Slug of the mod to add, or a name to search',
  'MOD名で検索（例: Sodium）': 'Search by mod name (e.g. Sodium)',
  '検索候補': 'Search suggestions',
  '.jarファイルを選ぶ': 'Choose .jar files',
  'modsフォルダを選ぶ': 'Choose mods folder',

  // ===== Display settings (static) =====
  '基本の見た目': 'Basic appearance',
  'テーマ': 'Theme',
  'デフォルト': 'Default',
  'デバイスに合わせる': 'Match device',
  'タブまわり': 'Tabs',
  'タブ切り替えエフェクト': 'Tab switching effect',
  'オンにすると、タブを切り替えるときにピルが浮き上がります。タブバーをスライドして切り替える操作もできるようになります。オフのときはタップでの切り替えのみです。': 'When on, a pill floats up when you switch tabs, and you can also slide across the tab bar to switch. When off, switching is by tap only.',
  '選択中タブの緑の線': 'Green line under selected tab',
  'オンにすると、選択中のタブの下に緑の線を表示して、どのタブを開いているか分かりやすくします。': 'When on, a green line is shown under the selected tab so it is clear which tab is open.',
  'おすすめサブタブを横向きに表示': 'Show recommendation sub-tabs horizontally',
  'タブレットのタブバー配置': 'Tablet tab bar position',
  '下に表示（今まで通り）': 'At the bottom (as before)',
  'ヘッダーに表示': 'In the header',
  'タブレット（iPadなど）で、タブバーを画面の下に置くか、上のヘッダーの中に置くかを選べます。スマホでは下に、PCではヘッダーに固定です。': 'On tablets (such as iPad), choose whether the tab bar sits at the bottom of the screen or inside the header at the top. On phones it stays at the bottom, and on PC it stays in the header.',
  'オンにすると、スマホ・iPadでおすすめのサブタブ（今日のおすすめ／あとで見る／過去のおすすめ）がタブバーの上に横一列で表示されます。オフのときは縦に並びます。': 'When on, on phones and iPad the recommendation sub-tabs (Today’s recommendations / Watch later / Past recommendations) appear in a horizontal row above the tab bar. When off, they are stacked vertically.',
  '透け具合（半透明＋ぼかし）': 'Translucency (transparency + blur)',
  '半透明＋ぼかしを端末の設定に連動': 'Link transparency + blur to device settings',
  '軽量モード（古い端末向け）': 'Lightweight mode (for older devices)',
  '軽量モード': 'Lightweight mode',
  '自動（端末に合わせる）': 'Auto (match device)',
  'オン（常に軽く）': 'On (always light)',
  'オフ（通常表示）': 'Off (normal display)',
  'オンにすると、端末の「視差効果を減らす」や「透明度を減らす」に合わせて、タブバーやダイアログなどが透けるかどうかが自動で決まります。オフにすると、下の「半透明＋ぼかし」で自分で選べます。': 'When on, whether the tab bar, dialogs, and similar elements are translucent follows your device’s “Reduce Motion” / “Reduce Transparency” settings. When off, you can choose yourself with “Transparency + blur” below.',
  '半透明＋ぼかし': 'Transparency + blur',
  'オンにすると、タブバーやダイアログなどの背景がうっすら透けてぼけます。オフにすると透けず、今までの見た目になります。': 'When on, backgrounds of the tab bar, dialogs, and similar elements are slightly translucent and blurred. When off, they are opaque, as before.',
  'アップデート': 'Updates',
  'アップデート後の更新内容を表示': 'Show what’s new after updating',
  'オンにすると、アップデートしたあと最初に開いたときに更新内容を表示します。オフにすると表示しません（変更履歴はいつでも見られます）。': 'When on, what’s new is shown the first time you open the app after an update. When off, it is not shown (the changelog is always available).',

  // ===== In-app notifications (static) =====
  'チェックしたときに前回の結果と比べて、MODの更新をお知らせします。プリセットの前提MOD（Fabric APIなど）や、派生先プリセットだけに入っているMODも対象です。全体・種類・MODごとにON／OFFできます（同じMODは他のプリセットでも共通です）。スマホへのプッシュ通知ではなく、アプリを開いてチェックしたときに表示されます。': 'When you run a check, results are compared with the previous check and mod updates are announced. Dependency mods of your presets (such as Fabric API) and mods only in derived presets are included. You can turn notifications on/off overall, by type, and per mod (the same mod is shared across presets). These are not push notifications to your phone; they appear when you open the app and run a check.',
  '通知の種類': 'Notification types',
  'MOD更新の通知': 'Mod update notifications',
  '対応したとき（未対応 → 対応／備考あり、備考あり → 対応済み）': 'When support arrives (Unsupported → Supported / Supported with notes, Supported with notes → Supported)',
  '対応したときに通知する': 'Notify when support arrives',
  '新しいバージョンが出たとき': 'When a new version is released',
  '新しいバージョンが出たときに通知する': 'Notify when a new version is released',
  'MODごとに決める（現在のプリセット・派生先・前提MOD）': 'Per-mod settings (current preset, derived presets, dependency mods)',
  '全部ON': 'All ON',
  '全部OFF': 'All OFF',
  'お知らせ履歴を見る': 'View notification history',
  'チェック時にお知らせした内容は「お知らせ履歴」に残るので、見逃してもあとから見返せます。': 'Notifications shown during checks are kept in “Notification history”, so you can review anything you missed.',

  // ===== Developer info (static) =====
  '開発者': 'Developer',
  'ゲームしてる人。ブロスタとかマイクラやってる人です': 'A gamer. Plays Brawl Stars, Minecraft, and such.',
  'YouTube【マイクラ】': 'YouTube [Minecraft]',
  'TikTok【マイクラ】': 'TikTok [Minecraft]',
  'GitHubプロフィール': 'GitHub profile',
  'リポジトリ': 'Repository',

  // ===== Common dynamic UI =====
  '閉じる': 'Close',
  'やめる': 'Cancel',
  '決定': 'OK',
  '戻る': 'Back',
  '次へ': 'Next',
  '作成する': 'Create',
  '保存する': 'Save',
  '削除': 'Delete',
  '削除する': 'Delete',
  '削除の確認': 'Confirm deletion',
  '名前': 'Name',
  '対象': 'Target',
  'メモ': 'Note',
  '選択': 'Select',
  '使用中': 'In use',
  '使用中 ・ ': 'In use · ',
  'なし': 'None',
  'ありません': 'None.',
  'まだありません': 'None yet',
  '未選択': 'Not selected',
  'バージョン未選択': 'No version selected',
  'Minecraftバージョン未選択': 'No Minecraft version selected',
  'オン': 'On',
  'オフ': 'Off',
  '種類がオフ': 'Type is off',
  '通知する': 'Notify',
  '通知しない': 'Don’t notify',
  '正式版': 'Release',
  'ベータ版': 'Beta',
  'アルファ版': 'Alpha',
  '日時不明': 'Date unknown',
  'たった今': 'Just now',
  '分前': ' min ago',
  '時間前': ' hr ago',
  '日前': ' days ago',
  'か月前': ' months ago',
  '年前': ' years ago',

  // ===== Support badges / status =====
  '対応（親バージョン・ベータ版）': 'Supported (parent version, beta)',
  '対応（親バージョン・アルファ版）': 'Supported (parent version, alpha)',
  '対応（親バージョン）': 'Supported (parent version)',
  '対応（ベータ版）': 'Supported (beta)',
  '対応（アルファ版）': 'Supported (alpha)',
  '（親バージョン対応）': ' (parent-version support)',
  '（親バージョン': ' (parent version ',
  '向け）': ')',
  '未チェック': 'Not checked',
  '取得エラー': 'Fetch error',
  '確認中': 'Checking',
  '確認できませんでした': 'Could not verify',
  '前提未対応で使えません': 'Unusable: dependency unsupported',
  '前回結果（再確認エラー）': 'Previous result (recheck failed)',
  '未導入': 'Not installed',
  '（未導入）': ' (not installed)',
  '導入した': 'Mark installed',
  '未導入にする': 'Mark not installed',
  '実際に導入したら押してください。「未導入」の表示が消えます': 'Tap this once you have actually installed it. The “Not installed” label will disappear.',
  'まだ入れていないMODに「未導入」の表示を付けます': 'Adds a “Not installed” label to a mod you have not installed yet.',
  '前提MOD不足: ': 'Missing dependency mods: ',
  '（このMODを動かすのに必要なMODです）': ' (mods required for this mod to run)',
  '前提MOD（': 'Dependency mod (',
  '）が未対応のため、このMODはまだ使えません': ') is unsupported, so this mod cannot be used yet',
  '前提: ': 'Dependencies: ',
  '前提MOD': 'Dependency mods',
  '（前提MOD）': ' (dependency mod)',
  '情報を取得できませんでした。通信環境を確認して、もう一度チェックしてください。': 'Could not fetch information. Check your connection and run the check again.',
  '最新: ': 'Latest: ',
  '最終更新: ': 'Last updated: ',
  '今回のチェックでは取得エラーのため、前回チェックの結果を表示しています。': 'Showing the previous check’s result because fetching failed this time.',
  '最新対応バージョン: ': 'Latest supported version: ',
  'この対象に対応するバージョンはありません。': 'There is no version supporting this target.',
  '・': ' · ',
  '向け、': ' build; ',
  'は未確認': ' is unconfirmed',
  'から継承': ' inherited',
  '派生元プリセット「': 'This mod belongs to the parent preset “',
  '」のMODです。削除は派生元プリセットで行ってください': '”. Delete it from the parent preset.',
  'のModrinthページを開く': ' — open Modrinth page',
  'を選択中プリセットに追加します': ' — add to the selected preset',
  'を追加': ' — add',
  'を削除': ' — delete',
  'を外す': ' — remove',
  '外す': 'Remove',

  // ===== Home / preset switching =====
  'プリセットを選択': 'Select a preset',
  '新しいプリセットを作る': 'Create a new preset',
  'チェックしたいMODの組み合わせを選んでください。': 'Choose the combination of mods you want to check.',
  'プリセットがまだありません': 'No presets yet',
  'プリセットが選択されていません': 'No preset selected',
  'まずはプリセットを追加してください。名前を付けて空のプリセットを作るか、modsフォルダから取り込めます。': 'First, add a preset. You can create an empty preset with a name, or import one from your mods folder.',
  'まずはプリセットを追加してください。名前を付けて空のプリセットを作れます。': 'First, add a preset. You can create an empty preset with a name.',
  '使うプリセットを選んでください。選択するまで対応状況のチェックや一括ダウンロードはできません。': 'Choose the preset to use. Until you select one, you cannot check support or use bulk download.',
  '個別にMODを調べる': 'Look up a mod individually',
  '対応しているMODを1日最大3件': 'Up to 3 supported mods a day',
  '対応状況の確認': 'Check support status',
  'プリセット・表示設定': 'Presets and display settings',
  '対象: Minecraft ': 'Target: Minecraft ',
  '全 ': 'Total ',
  ' MOD': ' mods',
  'MOD一覧を見る': 'View mod list',
  '派生先の構成で未対応あり': 'Unsupported mods in a derived preset',
  '派生先の構成で未対応あり: ': 'Unsupported mods in a derived preset: ',
  '（押すとそのプリセットの未対応一覧へ）': ' (tap to see that preset’s unsupported mods)',
  '派生先で未対応あり': 'Unsupported in derived preset',
  'の派生 ・ ': ' derived · ',
  ' の派生 ・ ': ' derived · ',
  'MODなし': 'No mods',
  '（別プリセットの結果）': ' (result from another preset)',
  '・備考あり ': ' · Supported with notes ',
  'プリセットがありません': 'No presets',
  '選択してください': 'Please select one',
  '追加してください': 'Please add one',
  '・ プリセット: 未選択': ' · Preset: none selected',
  'プリセットを追加してください': 'Please add a preset',
  'プリセットが選択されていません。上のプリセット欄から選択してください。': 'No preset is selected. Select one from the preset field above.',
  'プリセットがまだありません。上のプリセット欄から追加してください。': 'There are no presets yet. Add one from the preset field above.',
  '・ プリセット: ': ' · Preset: ',
  'MODがありません': 'No mods',
  'まだチェックしていません': 'Not checked yet',
  'このプリセットにはMODがありません': 'This preset has no mods',
  'このプリセットにはMODがありません。設定タブの「MODの追加・管理」から、名前で検索して追加できます。': 'This preset has no mods. You can search by name and add mods from “Add / manage mods” in the Settings tab.',
  'このプリセットにはMODがありません。設定タブの「MODの追加・管理」から追加してください': 'This preset has no mods. Add some from “Add / manage mods” in the Settings tab.',
  'このプリセットのMODはまだチェックされていません。「チェックする」を押すと、各MODの対応状況がここに表示されます。': 'This preset’s mods have not been checked yet. Tap “Run check” and each mod’s support status will appear here.',
  'まだ一度もチェックしていません。「チェックする」を押すと、各MODの対応状況がここに表示されます。': 'You have not run a check yet. Tap “Run check” and each mod’s support status will appear here.',
  'このプリセットのMODはまだチェックされていません。「チェック」ボタンを押すと、各MODの対応状況がここに表示されます。': 'This preset’s mods have not been checked yet. Tap the “Check” button and each mod’s support status will appear here.',
  'まだ一度もチェックしていません。「チェック」ボタンを押すと、各MODの対応状況がここに表示されます。': 'You have not run a check yet. Tap the “Check” button and each mod’s support status will appear here.',
  '前回チェック: ': 'Last check: ',
  '（対象: ': ' (target: ',
  '）の結果を表示しています。': '); showing those results.',
  '結果が古くなっているので、再チェックをおすすめします。': 'These results are getting old, so running a new check is recommended.',
  '「チェック」で最新に更新できます。': 'Tap “Check” to refresh to the latest.',
  'うち ': 'Of these, ',
  ' 件は今回取得エラーで再確認できなかったため、前回チェックの結果を表示しています。': ' could not be re-verified due to fetch errors this time, so previous check results are shown.',
  ' 件は取得エラーで確認できていません（「未対応」に含めています）。': ' could not be verified due to fetch errors (counted as “Unsupported”).',
  '通信環境を確認して、もう一度チェックしてください。': 'Check your connection and run the check again.',
  ' 件はまだチェックされていません（「未対応」に含めています）。「チェック」で確認できます。': ' have not been checked yet (counted as “Unsupported”). Tap “Check” to verify them.',
  '「未導入」のMODが ': 'There are ',
  ' 件あります。実際に導入したら、MOD一覧のカードの「導入した」を押してください。': ' “Not installed” mods. Once you actually install one, tap “Mark installed” on its card in the mod list.',
  '対応済み ': 'Supported ',
  '件・': ', ',
  '件（計 ': ' (total ',
  '・うち未チェック': ' · not yet checked: ',
  '「': '“',
  '」': '”',
  '」に合うMODがこのタブにありません。検索の文字を変えるか、上のタブを切り替えてください。': '” matches no mods in this tab. Change your search text or switch tabs above.',
  '対応済みのMODはありません。': 'There are no supported mods.',
  'のMODはありません。': ' mods: none.',
  '未対応のMODはありません。': 'There are no unsupported mods.',
  '取得エラー分だけ再チェック（': 'Recheck only fetch errors (',
  '件）': ')',
  'をプリセット「': '” from preset “',
  '」から削除しますか？<br>プリセットから外すだけで、MODのファイル自体は消えません。あとから追加し直せます。': '”?<br>This only removes it from the preset; the mod file itself is not deleted. You can add it again later.',
  '前提MOD「': 'Dependency mod “',
  '」をプリセット「': '” was added to preset “',
  '」に追加しました': '”.',
  'すでに追加されています': 'Already added',
  'Modrinthで確認できませんでした。通信状態を確認して、もう一度お試しください': 'Could not verify on Modrinth. Check your connection and try again.',
  'MODではありませんでした': 'That was not a mod',

  // ===== Checking / toasts / notifications =====
  'プリセットを選択してください': 'Please select a preset',
  'プリセットを選択してください。': 'Please select a preset.',
  'チェック中です。終わってからもう一度押してください': 'A check is running. Please wait for it to finish, then tap again.',
  'チェック中はプリセットを切り替えられません。終わってからもう一度お試しください（結果は開始時点のプリセット・対象のものです）': 'You cannot switch presets while checking. Please try again after it finishes (results are for the preset and target at the start).',
  'チェック中は対象を変更できません。終わってからもう一度お試しください（結果は開始時点の対象のものです）': 'You cannot change the target while checking. Please try again after it finishes (results are for the target at the start).',
  'Minecraftバージョンがまだ選択されていません。設定タブの「プリセットとチェック」で選んでください': 'No Minecraft version is selected yet. Choose one in “Presets and checking” in the Settings tab.',
  'オフラインのためチェックできません。通信できる状態でもう一度押してください（前回の結果はそのまま表示しています）': 'Cannot check while offline. Tap again once you are back online (previous results are still shown).',
  'チェック中です…終わったら結果をお知らせします': 'Checking… you will be notified when the results are ready.',
  'チェック結果は開始時点の対象（Minecraft ': 'Check results are for the target at the start (Minecraft ',
  '）のものです。現在の対象で確認するには、もう一度チェックしてください': '). Run the check again to verify against the current target.',
  '（派生先「': ' (derived preset “',
  '」）': '”)',
  ' が対応しました！': ' is now supported!',
  ' が対応済みになりました！': ' is now fully supported!',
  '（備考あり → 対応済み）': ' (Supported with notes → Supported)',
  ' が更新されました（': ' was updated (',
  'チェックが終わりました（対応済み ': 'Check finished (Supported ',
  '件・備考あり ': ', Supported with notes ',
  '件・未対応 ': ', Unsupported ',
  'チェックが終わりました。結果はホーム／MOD一覧で確認できます': 'Check finished. See the results on Home / Mod list.',
  'チェックを完了できませんでした。もう一度お試しください': 'The check could not be completed. Please try again.',
  '全プリセット一括チェック': 'Check all presets',
  'すべてのプリセットをまとめてチェックして、対応が増えたMODや新しいバージョンが出たMODをお知らせします。開いたときに前回から6時間以上経っていれば自動でも確認します。': 'Checks all presets at once and announces mods that gained support or released new versions. It also runs automatically on open if more than 6 hours have passed since the last run.',
  '前回の一括チェック: ': 'Last check-all: ',
  'まだ一括チェックしていません。': 'Check-all has not been run yet.',
  '一括チェック中…': 'Checking all presets…',
  '全プリセットをチェック': 'Check all presets',
  'チェックできるプリセットがありません（プリセットとMOD、対象バージョンが必要です）': 'There are no presets that can be checked (a preset, mods, and a target version are required).',
  'オフラインのため一括チェックできません': 'Cannot run check-all while offline.',
  '」の ': '”: ',
  '全プリセットのチェックが終わりました（': 'Finished checking all presets (',
  'プリセット・取得エラー ': ' presets · fetch errors: ',
  'プリセット）': ' presets)',
  '一括チェックを完了できませんでした。もう一度お試しください': 'Check-all could not be completed. Please try again.',
  'お知らせ履歴': 'Notification history',
  'チェックしたときにお知らせした内容です（新しい順、最大50件）。': 'Notifications shown during checks (newest first, up to 50).',
  'まだお知らせはありません。チェックしてMODが対応・更新されると、ここに残ります。': 'No notifications yet. When a check finds newly supported or updated mods, they will be kept here.',
  '履歴を消す': 'Clear history',
  'お知らせ履歴を消しました': 'Notification history cleared',
  'プリセットを選択すると、そのプリセットのMODごとに通知をON／OFFできます。': 'Select a preset to turn notifications on/off for each of its mods.',
  'このプリセットにはMODがありません。': 'This preset has no mods.',
  'の更新を通知する': ' — notify about updates',
  '派生先「': 'Derived preset “',
  '保存容量が足りないため、チェック結果を除いて保存しました。プリセットや設定は保存されています。ブラウザの空き容量を確認してください': 'Saved without check results because storage space is low. Presets and settings were saved. Please check your browser’s available storage.',
  '保存できませんでした。このまま閉じると変更が消えるかもしれません。ブラウザの空き容量やプライベートモードを確認してください': 'Could not save. If you close now, your changes may be lost. Check your browser’s available storage and private-mode settings.',
  '保存データを読み取れなかったため、初期状態で開きました。元のデータは消さずに退避してあります。プリセットが消えて見える場合は、JSONエクスポートや共有リンクからの取り込みで戻せます': 'Saved data could not be read, so the app opened in its initial state. The original data has been set aside, not deleted. If presets appear to be missing, you can restore them from a JSON export or a share link.',

  // ===== Individual search / adding mods =====
  'シェーダー': 'Shader',
  'リソースパック': 'Resource pack',
  'データパック': 'Data pack',
  'Modパック': 'Modpack',
  'プラグイン': 'Plugin',
  'Modrinth以外のサイトのURLは使えません。ModrinthのMODページURL（例: https://modrinth.com/mod/sodium）か、MOD名で検索してください。': 'URLs from sites other than Modrinth cannot be used. Search with a Modrinth mod page URL (e.g. https://modrinth.com/mod/sodium) or a mod name.',
  'そのURLは': 'That URL is a ',
  'のページで、MODではありません。ModrinthのMODページURL（例: https://modrinth.com/mod/sodium）を入力してください。': ' page, not a mod. Enter a Modrinth mod page URL (e.g. https://modrinth.com/mod/sodium).',
  'ModrinthのMODページURLを入力してください（例: https://modrinth.com/mod/sodium）。': 'Enter a Modrinth mod page URL (e.g. https://modrinth.com/mod/sodium).',
  'MOD名、スラッグ、またはModrinthのURLを入力してください。': 'Enter a mod name, slug, or Modrinth URL.',
  '」はMODではありません。': '” is not a mod.',
  'そのURLのMODがModrinthで見つかりませんでした。': 'The mod at that URL was not found on Modrinth.',
  '該当するMODが見つかりませんでした。名前やURLを確認してください。': 'No matching mod was found. Check the name or URL.',
  'Minecraftバージョンがまだ選択されていないため、対応状況は確認できていません。': 'Support has not been verified because no Minecraft version is selected yet.',
  'URLの条件（?以降）は使わず、上のMinecraftバージョンとローダーで判定しています。': 'URL parameters (after ?) are ignored; judging by the Minecraft version and loader above.',
  '検索できませんでした。通信状態を確認して、もう一度お試しください。': 'Search failed. Check your connection and try again.',
  '対象が変わりました': 'Target changed',
  '対象が変わりました。再判定中です…': 'Target changed. Re-evaluating…',
  ' 未対応': ' Unsupported',
  ' 対応済み': ' Supported',
  '系': ' series',
  '選択中プリセット「': 'Selected preset “',
  '」に入っています': '” contains this',
  '別のプリセットに追加': 'Add to another preset',
  'プリセットに追加': 'Add to preset',
  '検索中…': 'Searching…',
  '調べる': 'Look up',
  'Minecraft MOD対応チェッカー': 'Minecraft mod compatibility checker',
  'MODを調べる（例: Sodium）': 'Look up a mod (e.g. Sodium)',
  'MOD名・ModrinthのURL・スラッグで調べる': 'Look up by mod name, Modrinth URL, or slug',
  '候補を検索できませんでした。通信状態を確認して、入力し直すかEnterを押してください。': 'Could not search for suggestions. Check your connection, then retype or press Enter.',
  'MOD一覧の表示形式': 'Mod list view',
  'カード表示': 'Card view',
  'リスト表示': 'List view',
  ' 調べる': ' Look up',
  'プリセットが未選択でも、MOD名・ModrinthのURL（またはURL末尾の英字ID「スラッグ」、例: sodium）から調べられます。上のMinecraftバージョンとローダー（Fabricなど、MODを動かす土台の種類）を変えると、結果もその場で再判定します。ここで変えた対象は選択中プリセットのチェック対象にもなります（対象を変えずに試すだけなら、MOD一覧の「別のバージョンで試しチェック」を使ってください）。': 'Even with no preset selected, you can look up a mod by name, Modrinth URL, or the text ID at the end of the URL (the slug, e.g. sodium). Changing the Minecraft version and loader above (a loader is the platform that runs mods, such as Fabric) re-evaluates the result on the spot. Changing the target here also changes the selected preset’s check target (to try without changing the target, use “Trial check for another version” in the mod list).',
  'MOD名・ModrinthのURL・スラッグ': 'Mod name, Modrinth URL, or slug',
  '例: Sodium / sodium / https://modrinth.com/mod/sodium': 'e.g. Sodium / sodium / https://modrinth.com/mod/sodium',
  '該当するMODが見つかりませんでした。名前のつづりを確認するか、ModrinthのページURLで調べてみてください。': 'No matching mod was found. Check the spelling, or try looking it up by its Modrinth page URL.',
  '候補を検索できませんでした。通信状態を確認して、入力し直すか「調べる」を押してください。': 'Could not search for suggestions. Check your connection, then retype or tap “Look up”.',
  '前提MODの確認': 'Check dependency mods',
  '」には前提MODが必要です: ': '” requires dependency mods: ',
  '前提MODも追加する': 'Add dependency mods too',
  'このMODだけ追加する': 'Add only this mod',
  '前提不足の警告が表示されます': 'A missing-dependency warning will be shown',
  'このMODを追加するには、まずプリセットを作成してください。': 'To add this mod, first create a preset.',
  'プリセットを作って追加': 'Create a preset and add',
  '名前を付けて作成': 'Create with a name',
  '追加済み': 'Added',
  '新しいプリセットを作って追加': 'Create a new preset and add',
  'どのプリセットに追加しますか？': 'Which preset should it be added to?',
  '追加先のプリセットを選択': 'Select the destination preset',
  'プリセットが未選択です。追加先を選んでください。': 'No preset is selected. Choose a destination.',
  '追加しました': 'Added',
  '」はすでにプリセット「': '” is already in preset “',
  '」に追加されています': '”.',
  '」をModrinthで確認できませんでした。通信状態を確認して、もう一度お試しください': '” could not be verified on Modrinth. Check your connection and try again.',
  '」はMODではありません（リソースパックやシェーダー等は追加できません）': '” is not a mod (resource packs, shaders, etc. cannot be added).',
  '」はMODではありません（リソースパックやシェーダー等は追加できません）。': '” is not a mod (resource packs, shaders, etc. cannot be added).',
  '該当するMODが見つかりませんでした。名前のつづりを確認するか、ModrinthのページURLで追加してみてください。': 'No matching mod was found. Check the spelling, or try adding it by its Modrinth page URL.',
  ' 追加': ' Add',
  'プリセットを選択または追加してください。': 'Please select or add a preset.',
  'Modrinthで確認できませんでした。通信状態を確認して、もう一度お試しください。': 'Could not verify on Modrinth. Check your connection and try again.',
  'MODではありません（リソースパックやシェーダー等は追加できません）。': 'That is not a mod (resource packs, shaders, etc. cannot be added).',
  'MODではありません（リソースパックやシェーダー等は追加できません）: ': 'Not a mod (resource packs, shaders, etc. cannot be added): ',
  '候補を検索できませんでした。通信状態を確認して、入力し直すか「追加」を押してもう一度お試しください。': 'Could not search for suggestions. Check your connection, then retype or tap “Add” to try again.',
  '追加したいMODの名前を入力してください（例: Sodium）。': 'Enter the name of the mod to add (e.g. Sodium).',
  'すでに追加されています: ': 'Already added: ',
  'Modrinthで見つかりませんでした: ': 'Not found on Modrinth: ',
  '検索結果がありませんでした。名前のつづりを確認するか、ModrinthのページURLで追加してみてください。': 'No search results. Check the spelling, or try adding it by its Modrinth page URL.',
  'プリセットを選択するとMODを追加できます': 'Select a preset to add mods',
  'プリセットを追加するとMODを追加できます': 'Add a preset to add mods',
  'プリセットが選択されていません。下のプリセットから選択してください。': 'No preset is selected. Select one from the presets below.',
  'MODがありません。上の入力欄から名前で検索して追加できます。': 'No mods. Search by name in the field above to add some.',

  // ===== Recommendations (dynamic) =====
  '軽量化': 'Performance',
  '地図・探索': 'Maps & exploration',
  '見た目・演出': 'Visuals & effects',
  '音': 'Audio',
  '建築・技術': 'Building & technical',
  '便利操作': 'Quality of life',
  '情報表示': 'Information display',
  'あなたのプリセットの傾向（': 'Suggestions are tailored to your presets’ tendencies (',
  '）に寄せて候補を選んでいます。候補リスト自体はアプリ内蔵のもので、対応しているものだけを表示します。': '). The candidate list is built into the app, and only supported mods are shown.',
  'プリセットにMODを入れると、入っているMODの傾向に寄せておすすめを選ぶようになります。': 'Once your presets contain mods, recommendations will be tailored to the kinds of mods you use.',
  'おすすめの対応状況を確認できませんでした': 'Could not verify recommendation support',
  'Minecraftバージョンが選択されていないため、おすすめの対応状況を確認できません。': 'Recommendation support cannot be verified because no Minecraft version is selected.',
  '一部の候補は対応状況を確認できませんでした。もう一度開くと再確認します。': 'Support could not be verified for some candidates. Reopen to check again.',
  'どれかのプリセットの対象': 'the target of one of your presets',
  '現在の対象': 'the current target',
  'おすすめの対応状況を確認できませんでした。通信状態を確認して、もう一度開いてください。': 'Could not verify recommendation support. Check your connection and open this again.',
  'すべてのおすすめ候補が「興味なし」になっています。「あとで見る」画面の「興味なしにしたMOD」から戻せます。': 'All recommendation candidates are marked “Not interested”. You can restore them from “Mods marked not interested” on the Watch later screen.',
  'に対応しているおすすめ候補がありません。': ' has no supported recommendation candidates.',
  '「興味なし」にしたMODは「あとで見る」画面から戻せます。': 'Mods marked “Not interested” can be restored from the Watch later screen.',
  'に対応しているおすすめ候補が': ' has only ',
  '件のため、この日は': ' supported recommendation candidates, so only ',
  '件だけ表示しています。': ' are shown for this day.',
  '一部の候補は対応状況を確認できませんでした。': 'Support could not be verified for some candidates.',
  '対応しているおすすめを確認中…': 'Checking for supported recommendations…',
  '日': 'Sun',
  '月': 'Mon',
  '火': 'Tue',
  '水': 'Wed',
  '木': 'Thu',
  '金': 'Fri',
  '土': 'Sat',
  'のおすすめ': ' recommendations',
  '1日3MOD ': '3 mods a day ',
  '（今日）': ' (today)',
  'あとで見るを外す': 'Remove from Watch later',
  '興味なしを戻す': 'Undo not interested',
  '興味なし': 'Not interested',
  '今後のおすすめに出さないようにします': 'Stops this from appearing in future recommendations',
  '「興味なし」を戻しました。今後のおすすめに出ることがあります': '“Not interested” undone. This may appear in future recommendations.',
  '今後のおすすめに出さないようにしました（「あとで見る」画面の「興味なしにしたMOD」から戻せます）': 'This will no longer appear in recommendations (restore it from “Mods marked not interested” on the Watch later screen).',

  // ===== Copy results / trial check / recheck =====
  'MineModWatch チェック結果': 'MineModWatch check results',
  'プリセット: ': 'Preset: ',
  'メモ: ': 'Note: ',
  'チェック結果をテキストでコピーしました。DiscordやSNSにそのまま貼れます': 'Check results copied as text. You can paste them straight into Discord or social media.',
  'チェック結果': 'Check results',
  'コピーできませんでした。次のテキストを手動でコピーしてください。': 'Could not copy. Please copy the following text manually.',
  'プリセット「': 'Preset “',
  '」のMODが、選んだ対象に対応しているかだけ確認します。今の対象（Minecraft ': '” mods are only checked against the chosen target. Your current target (Minecraft ',
  '）は変わらず、結果も保存されません。': ') does not change, and results are not saved.',
  '試すMinecraftバージョン': 'Minecraft version to try',
  '試すローダー': 'Loader to try',
  '対象を選んで「試しチェック」を押してください。': 'Choose a target and tap “Trial check”.',
  '試しチェック': 'Trial check',
  'Minecraftバージョンを選んでください。': 'Please choose a Minecraft version.',
  '確認中…（全': 'Checking… (',
  ' では、対応済み ': ': Supported ',
  'です。今の対象は変わっていません。': '. Your current target has not changed.',
  '表示中は前回（': 'Showing previous results (',
  '）の結果です。現在の対象で「チェック」してからお試しください': '). Run “Check” for the current target first, then try again.',
  '取得エラーのMODはありません': 'There are no mods with fetch errors',
  '件を確認できました。': ' verified. ',
  '件はまだ取得エラーです': ' still have fetch errors.',
  '取得エラーだった': 'Rechecked the ',
  '件を再チェックしました': ' mods that had fetch errors.',

  // ===== Dependency relationships / migration / compare =====
  '先に「チェック」してください。前提MODの関係はチェック結果から表示します': 'Run “Check” first. Dependency relationships are shown from check results.',
  '前提MODはありません': 'No dependency mods',
  '足りない': 'Missing',
  '入っているが未対応': 'Included but unsupported',
  '入っている': 'Included',
  '→ 前提': '→ dependencies',
  'の各MODが、どの前提MODを必要とするかの一覧です。「足りない」前提があると、そのMODは起動できません。': ' lists which dependency mods each mod needs. If a dependency is “Missing”, that mod cannot start.',
  '足りない前提MODが ': 'There are ',
  ' 件あります。下のボタンでまとめて追加できます。': ' missing dependency mods. You can add them all with the button below.',
  '足りない前提MODはありません。': 'No dependency mods are missing.',
  '前提MODを追加しました。もう一度チェックすると関係が更新されます': 'Dependency mods added. Run the check again to update the relationships.',
  '追加できませんでした。通信状態を確認してください': 'Could not add. Check your connection.',
  '（今は Minecraft ': ' (currently Minecraft ',
  '）が、新しいMinecraftへ移れるかを確認します。今の対象は変わりません。': ') can move to a newer Minecraft. Your current target does not change.',
  '移行先のMinecraft': 'Destination Minecraft',
  '移行先のMinecraftバージョン': 'Destination Minecraft version',
  '移行先を選んで「移行状況を確認」を押してください。': 'Choose a destination and tap “Check migration status”.',
  '今の対象より新しいMinecraftバージョンは、まだ一覧にありません。すでに最新に近い状態です。': 'There is no Minecraft version newer than your current target in the list yet. You are already close to the latest.',
  '移行状況を確認': 'Check migration status',
  ' へは ': ': ',
  ' 件（': ' mods (',
  '%）</b> が移行できます。対応済み ': '%)</b> can migrate. Supported ',
  'まだ移行できないMOD': 'Mods that cannot migrate yet',
  '備考ありで移行できるMOD': 'Mods that can migrate with notes',
  '移行できるMOD': 'Mods that can migrate',
  '確認できなかったMOD': 'Mods that could not be verified',
  'プリセットの対象を Minecraft ': 'Switch preset target to Minecraft ',
  ' に切り替える': '',
  '対象バージョンの切り替え': 'Switch target version',
  '」の対象を Minecraft ': '” target to Minecraft ',
  ' に切り替えますか？': '?',
  '派生関係にあるプリセットも一緒に切り替わります。': 'Related derived presets will switch together.',
  '切り替える': 'Switch',
  '（全 ': ' (',
  ' MOD）': ' mods)',
  '比較するにはプリセットが2つ以上必要です。上の「プリセットを追加」から作れます。': 'Comparing requires at least two presets. You can create one with “Add preset” above.',
  '比較するプリセットを2つ選んでください。': 'Choose two presets to compare.',
  '同じプリセット同士は比較できません。別のプリセットを選んでください。': 'A preset cannot be compared with itself. Choose a different preset.',
  '）と「': ') and “',
  '」の比較です。派生元から継承しているMODも含みます。': '”. Mods inherited from parent presets are included.',
  '」だけにあるMOD': '” only',
  '両方にあるMOD': 'In both presets',

  // ===== Bulk download =====
  'チェック中です。終わってからダウンロードしてください。': 'A check is running. Please download after it finishes.',
  '）の結果です。現在の対象で「チェック」してからダウンロードしてください。': '). Run “Check” for the current target before downloading.',
  'ダウンロードできるMODがありません。先に「チェック」してください': 'There are no mods available to download. Run “Check” first.',
  'ダウンロードできる「未導入」の対応済み・備考ありMODがありません（先にチェックしてください）。': 'There are no downloadable “Not installed” supported / supported-with-notes mods (run a check first).',
  'ダウンロードできる対応済み・備考ありMODがありません（先にチェックしてください）。': 'There are no downloadable supported / supported-with-notes mods (run a check first).',
  '取得エラーで再確認できていない ': '',
  ' 件は、前回結果のため含めていません。もう一度チェックしてください。': ' mods are not included because they rely on previous results. Please run the check again.',
  '取得中 (': 'Downloading (',
  '一括ダウンロードを中止しました。ZIPは作っていません。': 'Bulk download cancelled. No ZIP was created.',
  'MODを取得できませんでした。通信状態を確認して、もう一度試してください。': 'Could not download the mods. Check your connection and try again.',
  ' 失敗: ': ' Failed: ',
  'MineModWatch 一括ダウンロード': 'MineModWatch bulk download',
  '作成日時: ': 'Created: ',
  '含まれるMOD:': 'Included mods:',
  '注意: 次の前提MODはこのZIPに含まれていません（プリセットに追加してから、もう一度一括ダウンロードしてください）:': 'Note: The following dependency mods are not in this ZIP (add them to the preset, then run bulk download again):',
  '取得に失敗したMOD:': 'Mods that failed to download:',
  ' 件をZIPにまとめました。': ' mods were packed into the ZIP.',
  ' 前提MOD「': ' Dependency mod “',
  '」はZIPに含まれていません（プリセットに追加してから、もう一度一括ダウンロードしてください）。': '” is not in the ZIP (add it to the preset, then run bulk download again).',
  ' 取得エラーで再確認できていない ': ' ',
  ' 件は含めていません（もう一度チェックしてください）。': ' mods that could not be re-verified due to fetch errors are not included (please run the check again).',
  'ZIPを作成できませんでした。もう一度試してください。': 'Could not create the ZIP. Please try again.',

  // ===== Preset wizard / management =====
  '名前を入力してください。空のままでは進めません。': 'Please enter a name. You cannot continue with it empty.',
  'プリセット名が長すぎます（100文字まで）。短くしてください。': 'Preset name is too long (up to 100 characters). Please shorten it.',
  '」という名前のプリセットがすでにあります。別の名前を付けてください。': '” already exists. Please choose a different name.',
  'なし（通常のプリセット）': 'None (regular preset)',
  'ステップ ': 'Step ',
  '/3: ': '/3: ',
  'JSONファイル／本文から取り込む場合はこちら': 'Import from a JSON file / text instead',
  '入力中の内容は消えます。もう一度押すとJSONの取り込みへ進みます': 'What you have entered will be lost. Tap again to go to JSON import.',
  '派生元（任意）': 'Parent preset (optional)',
  '派生元を選ぶと、そのプリセットのMODを引き継いで、追加分だけを管理できます。分からなければ「なし」でOKです。': 'Choosing a parent preset inherits its mods so you only manage the additions. If you are not sure, “None” is fine.',
  '派生元': 'Parent preset',
  'プリセット（起動構成）は、MODの組み合わせに名前を付けて保存するものです。まずは名前を決めてください。入れるMODはあとから追加できます。': 'A preset (launch configuration) saves a combination of mods under a name. First, decide on a name. Mods can be added later.',
  'プリセット名': 'Preset name',
  '例: サバイバル用、建築用、軽量化セット': 'e.g. Survival, Building, Performance set',
  '例: サバイバル用': 'e.g. Survival',
  'プリセットの名前を決める': 'Name your preset',
  '派生は5段階までです。別の派生元を選ぶか、「なし」にしてください。': 'Derivation is limited to 5 levels. Choose a different parent preset, or “None”.',
  'このプリセットのMODが対応しているか確認する対象です。遊ぶMinecraftのバージョンと、ローダー（Fabricなど、MODを動かす土台の種類）を、使っているものに合わせてください。あとから変更もできます。': 'This is the target against which this preset’s mods are checked. Match the Minecraft version you play and your loader (the platform that runs mods, such as Fabric). You can change this later.',
  'チェックする対象を選ぶ': 'Choose the check target',
  '派生元「': 'Parent preset “',
  '」と対象を共有するため、ここでは変更できません（Minecraft ': '” shares its target, so it cannot be changed here (Minecraft ',
  'バージョン一覧を取得できませんでした。今のバージョンのまま進むか、通信状態を確認して開き直してください。': 'Could not fetch the version list. Continue with the current version, or check your connection and reopen.',
  'バージョン一覧を取得できませんでした。通信状態を確認して、もう一度開いてください。': 'Could not fetch the version list. Check your connection and open this again.',
  'まだMODが入っていません。': 'No mods yet.',
  '。前提MODが無いと動かないことがあります。': '. Without them, it may not work.',
  '追加しない': 'Don’t add',
  'このMODだけ追加': 'Add only this mod',
  '前提MODも追加': 'Add dependency mods too',
  'MODを追加する': 'Add mods',
  'MOD名を入力すると候補が出ます。候補を押すと追加リストに入ります。ModrinthのURLやスラッグ（URL末尾の英字ID、例: sodium）でも追加できます。MODを入れなくても作成でき、あとから追加できます。': 'Type a mod name to see suggestions; tap one to add it to the list. Modrinth URLs and slugs (the text ID at the end of the URL, e.g. sodium) also work. You can create the preset with no mods and add them later.',
  'MOD名で検索': 'Search by mod name',
  '追加するMOD（': 'Mods to add (',
  '」のMOD（': '” mods (',
  '件）は引き継がれます。ここでは追加分だけを選んでください。': ') are inherited. Choose only the additions here.',
  '該当するMODが見つかりませんでした。名前を確認してください。': 'No matching mod was found. Check the name.',
  'すでに追加されています。': 'Already added.',
  '該当するMODが見つかりませんでした。名前は2文字以上で検索するか、ModrinthのページURLで追加してみてください。': 'No matching mod was found. Search with at least 2 characters, or try adding it by its Modrinth page URL.',
  '名前を変更': 'Rename',
  '変更する': 'Rename',
  'メモを編集': 'Edit note',
  '」のメモです。用途や注意書きを書いておけます（例: サバイバル用。影MODは重いので切ってある）。共有リンクやJSONエクスポートにも含まれます。空にすると消えます。': '” note. Write its purpose or any remarks (e.g. For survival. Shader mod turned off because it is heavy). It is included in share links and JSON exports. Leave it empty to delete it.',
  'プリセットを複製': 'Duplicate preset',
  'のコピー': ' copy',
  '複製する': 'Duplicate',
  '新しいプリセット名': 'New preset name',
  '元のプリセットのMODを引き継いだコピーを作ります。': 'Creates a copy inheriting the original preset’s mods.',
  '派生元を変更': 'Change parent preset',
  '派生元を選ぶと、そのプリセットのMODを引き継いで、追加分だけを管理できます。「なし」にすると通常のプリセットになります。': 'Choosing a parent preset inherits its mods so you only manage the additions. “None” makes it a regular preset.',
  '派生の上限': 'Derivation limit',
  '派生は5段階までです。このプリセットには派生先があるため、選んだ派生元の下に付けると上限を超えてしまいます。別の派生元を選ぶか、「なし」にしてください。': 'Derivation is limited to 5 levels. Because this preset has derived presets, attaching it under the chosen parent would exceed the limit. Choose a different parent preset, or “None”.',
  '派生を解除': 'Detach from parent',
  '派生元から引き継いでいるMODも含めて、すべて「': 'Make all mods, including those inherited from the parent, belong to “',
  '」自身のMODにしますか？派生元とのつながりはなくなります。': '” itself? The link to the parent preset will be removed.',
  '解除する': 'Detach',
  'チェック中は使用中のプリセットを削除できません。終わってからもう一度お試しください': 'The preset in use cannot be deleted while checking. Please try again after it finishes.',
  '（引き継いでいたMOD ': ' (',
  '個が外れます）': ' inherited mods will be removed)',
  '派生プリセット（': 'Derived presets (',
  '）は、派生元が一段上に付け替わります。': ') will be reattached one level up.',
  '」と追加MOD（': '” and its added mods (',
  '個）を削除しますか？': ') — delete?',
  '削除すると元に戻せません（MODのファイル自体は消えません）。': 'This cannot be undone (the mod files themselves are not deleted).',
  '複製': 'Duplicate',
  'エクスポート': 'Export',
  'プリセットを共有': 'Share preset',
  'このプリセットに切り替え': 'Switch to this preset',
  '」を派生元（': '” was exported together with its parent preset (',
  '）と一緒にエクスポートしました。': ').',
  '」をエクスポートしました。': '” was exported.',
  ' プリセットをエクスポートしました。': ' presets.',
  'を上へ': ' — move up',
  'を上へ移動': ' — move up',
  'を下へ': ' — move down',
  'を下へ移動': ' — move down',
  'のメニュー': ' — menu',
  '最後のバックアップ（エクスポート／共有）から': 'It has been ',
  '日経っています。ブラウザのデータが消えるとプリセットも消えてしまうので、下の「プリセットの書き出し・取り込み（JSON）」を開いて「全プリセットをエクスポート」で保存しておくのがおすすめです。': ' days since your last backup (export/share). If your browser data is cleared, your presets will be gone too, so it is a good idea to open “Export / import presets (JSON)” below and save them with “Export all presets”.',
  'プリセットのバックアップをまだ取っていないようです。ブラウザのデータが消えるとプリセットも消えてしまうので、下の「プリセットの書き出し・取り込み（JSON）」を開いて「全プリセットをエクスポート」で保存しておくのがおすすめです。': 'It looks like you have not backed up your presets yet. If your browser data is cleared, your presets will be gone too, so it is a good idea to open “Export / import presets (JSON)” below and save them with “Export all presets”.',
  '件・未選択': ' mods · not selected',

  // ===== Share / export / import (JSON) =====
  '共有リンクのデータが大きすぎます。': 'The share link data is too large.',
  'プリセット名などが長すぎるため、共有リンクを作れません。名前を短くするか、JSONエクスポートを使ってください。': 'A share link cannot be created because the preset name or similar is too long. Shorten the name, or use JSON export.',
  '共有リンクを読み取れませんでした。リンクが途中で切れていないか確認してください。新しいバージョンで作られたリンクの場合は、アプリを最新版に更新してから開き直してください。': 'The share link could not be read. Check that the link is not truncated. If the link was created by a newer version, update the app to the latest version and open it again.',
  '共有リンクを作れません': 'Cannot create share link',
  '共有リンクを作れませんでした。': 'Could not create a share link.',
  'MineModWatch プリセット「': 'MineModWatch preset “',
  'MineModWatchのプリセット「': 'Sharing the MineModWatch preset “',
  '」を共有します': '”',
  '」の共有リンクをコピーしました。リンクを開くと取り込み確認が表示されます。': '” share link copied. Opening the link shows an import confirmation.',
  '共有リンク': 'Share link',
  'コピーできませんでした。次のリンクを手動でコピーしてください。': 'Could not copy. Please copy the following link manually.',
  '共有リンクが長すぎます。': 'The share link is too long.',
  '共有リンクを読み取れませんでした。': 'The share link could not be read.',
  '共有リンクを取り込めません': 'Cannot import share link',
  'プリセットファイルの形式が違います。MineModWatchでエクスポートしたファイル（.json）を選んでください。': 'The preset file format is wrong. Choose a file (.json) exported from MineModWatch.',
  'MineModWatchのプリセットファイルではありません。': 'This is not a MineModWatch preset file.',
  'このファイルは新しい形式（formatVersion ': 'This file uses a newer format (formatVersion ',
  '）のため、このバージョンでは読み込めません。': '), so this version cannot read it.',
  'ファイルにプリセットが含まれていません。': 'The file contains no presets.',
  'プリセットが多すぎます（上限200件）。': 'Too many presets (limit: 200).',
  '件目のプリセットの形式が違います。': 'th preset has the wrong format.',
  'インポートしたプリセット': 'Imported preset',
  '件目のプリセット名が長すぎます（100文字まで）。': 'th preset name is too long (up to 100 characters).',
  '」のMODが多すぎます（上限1000件）。': '” has too many mods (limit: 1000).',
  '」に正しくないMODのID（スラッグ）「': '” contains an invalid mod ID (slug) “',
  '」が含まれています。': '”.',
  '」のMinecraftバージョン「': '” Minecraft version “',
  '」の形式が正しくありません。': '” has an invalid format.',
  '」に、対応していないローダー「': '” contains an unsupported loader “',
  '」が含まれています。新しいバージョンで作られたファイルやリンクの場合は、アプリを最新版に更新してから取り込み直してください。': '”. If the file or link was created by a newer version, update the app to the latest version and import again.',
  'プリセットファイルとして読み取れませんでした。ファイルが壊れていないか確認してください。': 'Could not read this as a preset file. Check that the file is not corrupted.',
  '」がファイル内に複数あるため、最初の「': '” appears multiple times in the file, so it will be linked to the first “',
  '」に紐付けます': '”.',
  '」が複数あるため、最初の「': '” appears multiple times, so it will be linked to the first “',
  '」が見つからないため、通常のプリセットとして取り込みます': '” was not found, so it will be imported as a regular preset.',
  '派生の上限（5段階）を超えるか循環しているため、派生元なしで取り込みます': 'It exceeds the derivation limit (5 levels) or is circular, so it will be imported without a parent preset.',
  '派生元から継承するMODと重複する ': 'Removing ',
  ' 件を除きます': ' mods that duplicate mods inherited from the parent preset.',
  ' プリセットをインポートしました。': ' presets imported.',
  ' プリセットをインポートしました': ' presets imported',
  '追加MOD ': 'Added mods: ',
  ' 件（派生元の分は含みません）': ' (excluding parent preset mods)',
  'MOD ': 'Mods: ',
  '派生元: ': 'Parent preset: ',
  '派生元: なし': 'Parent preset: none',
  'プリセットのインポート': 'Import presets',
  '次の ': 'The following ',
  ' プリセットを追加します。既存のプリセットは上書きされません。': ' presets will be added. Existing presets will not be overwritten.',
  'インポートする': 'Import',
  ' （元の名前: ': ' (original name: ',
  'ファイルが大きすぎます（上限10MB）。': 'The file is too large (limit: 10 MB).',
  'インポートに失敗しました。': 'Import failed.',
  'インポートできません': 'Cannot import',
  '貼り付け欄が空です。エクスポートしたJSON本文を貼ってから押してください。': 'The paste field is empty. Paste the exported JSON text, then tap the button.',
  '本文が大きすぎます（上限10MB）。': 'The text is too large (limit: 10 MB).',

  // ===== Import from .jar / mods folder =====
  ' .jarファイルから取り込む': ' Import from .jar files',
  '.jarファイルを選ぶと、ファイルの指紋のような値（ハッシュ）でModrinthと照合してMODを特定し、新しいプリセットとして保存できます。jar自体は送信されません（照合用の値だけ送信します）。': 'Choose .jar files to identify mods by matching a fingerprint-like value (hash) against Modrinth, then save them as a new preset. The jars themselves are not sent (only the matching values).',
  '.jarファイルが見つかりませんでした。MODの.jarファイル': 'No .jar files were found. Please choose mod .jar files',
  '（またはそれが入ったmodsフォルダ）': ' (or the mods folder containing them)',
  'を選んでください。': '.',
  '無効化されたMOD（.jar.disabled）のため取り込みません': 'Not imported because it is a disabled mod (.jar.disabled)',
  'この開き方ではファイルの照合ができません。公開ページ（https）から開き直してください。': 'Files cannot be matched when opened this way. Please reopen from the public page (https).',
  '照合中…（': 'Matching… (',
  ' / ': ' / ',
  'ファイルを読めませんでした。ファイルが壊れていないか、もう一度選び直してください。': 'Could not read the file. Check that it is not corrupted, then choose it again.',
  'Modrinthへの照合に失敗しました。通信状態を確認して、もう一度ファイルを選んでください。': 'Matching against Modrinth failed. Check your connection and choose the files again.',
  'jarの照合はできましたが、MOD情報の取得に失敗しました。通信状態を確認して、もう一度ファイルを選んでください。': 'The jars were matched, but fetching mod information failed. Check your connection and choose the files again.',
  'はMODではないため取り込みません': 'is not a mod, so it will not be imported',
  '特定できませんでした': 'Could not be identified',
  'ファイルを読めませんでした': 'Could not read the file',
  '（jar: ': ' (jar: ',
  ' → 最新: ': ' → latest: ',
  '」との差分': '” — differences',
  '選んだjarとプリセットの想定を比べた結果です。「古い」は前回チェックの最新バージョンとの比較なので、チェックしていない場合は出ません。': 'Comparison of the chosen jars against what the preset expects. “Outdated” compares against the latest version from the previous check, so it does not appear if you have not checked.',
  '足りない（プリセットにあるがjarが無い）': 'Missing (in preset, no jar)',
  '余分（jarがあるがプリセットに無い）': 'Extra (jar present, not in preset)',
  '古い（jarが最新より古い）': 'Outdated (jar older than latest)',
  'プリセットを選択すると、選んだjarとの差分（足りない・余分・古い）もここに表示されます。': 'Select a preset to also see differences from the chosen jars (missing, extra, outdated) here.',
  'jarの情報から、対象は Minecraft ': 'Based on the jar information, the target is estimated to be Minecraft ',
  ' と推定しました。保存するときに確認します。': '. You will confirm this when saving.',
  '特定できた ': 'Identified ',
  ' 件をプリセットとして保存': ' mods — save as preset',
  '特定できたMODがありませんでした。Modrinthに登録されていないMODや、Modrinth以外から入手したjarは特定できません。設定タブの「MODの追加・管理」から名前で検索して追加することもできます。': 'No mods could be identified. Mods not registered on Modrinth, or jars obtained outside Modrinth, cannot be identified. You can also search by name and add mods from “Add / manage mods” in the Settings tab.',
  'Minecraftバージョンが未選択のため保存できません。バージョンを選んでから、もう一度保存してください': 'Cannot save because no Minecraft version is selected. Choose a version, then save again.',
  '対象の確認': 'Confirm target',
  '取り込んだjarの情報から、対象は Minecraft ': 'Based on the imported jar information, the target is estimated to be Minecraft ',
  ' と推定しました。<br>この対象で保存しますか？（「今の対象で保存」を選ぶと、Minecraft ': '.<br>Save with this target? (Choosing “Save with current target” saves it as Minecraft ',
  ' で保存します）': '.)',
  '推定した対象で保存': 'Save with estimated target',
  '今の対象で保存': 'Save with current target',
  '取り込んだMODをプリセットとして保存': 'Save imported mods as a preset',
  'インポートしたMOD': 'Imported mods',
  ' 件のMODを、この名前のプリセットとして保存します。対象は Minecraft ': ' mods will be saved as a preset with this name. The target will be Minecraft ',
  ' になります（保存後に変更もできます）。': ' (you can change it after saving).',
  '」として保存しました。': '” has been saved.',

  // ===== Intro / update notes / icon / banner =====
  'Minecraft MODの対応状況を、Modrinthでチェック': 'Check Minecraft mod support on Modrinth',
  '使いたいMODが、選んだMinecraftバージョン＋ローダー（Fabricなど、MODを動かす土台の種類）に対応しているかをまとめて確認できるツールです。アップデートのたびにMODが揃ったか、ひと目で分かります。': 'A tool to check at a glance whether the mods you want to use support your chosen Minecraft version and loader (the platform that runs mods, such as Fabric). See instantly whether your mods are ready after each update.',
  'プリセット管理・派生': 'Preset management & derivation',
  'MODの組み合わせをプリセット（起動構成）として保存。派生プリセット（元の組み合わせを引き継いで追加分だけ管理するもの）で構成違いも管理できます': 'Save combinations of mods as presets (launch configurations). Derived presets (which inherit the original combination and manage only the additions) let you handle variations too.',
  '対応チェック': 'Support check',
  'プリセットごとにバージョンとローダーを指定して、対応済み／備考あり／未対応を一括確認': 'Specify a version and loader per preset and check Supported / Supported with notes / Unsupported all at once.',
  '個別検索': 'Individual search',
  'プリセットが無くても、MOD名やModrinth URLから対応状況をその場で調べられます': 'Even without a preset, look up support on the spot by mod name or Modrinth URL.',
  '通常のマイクラ（バニラ）の遊び方を大きく変えないツール系MODのうち、どれかのプリセットに対応しているものを毎日最大3件紹介。あとで見る・過去のおすすめも見られます': 'Up to 3 utility mods a day that don’t change vanilla gameplay much and support at least one of your presets. Watch later and past recommendations are also available.',
  '対応済み・備考ありMODを1つのZIPファイルにまとめてダウンロード（スマホ・iPadでも使えます）': 'Download supported / supported-with-notes mods together in a single ZIP file (works on phones and iPad too).',
  '開発者: ぴっつ (pizz-p2)': 'Developer: Pizz (pizz-p2)',
  'はじめる': 'Get started',
  'アイコンの更新について': 'About the icon update',
  'アプリアイコンの色ムラをなくして、くっきりしたピクセルアートに描き直しました。デザインはダイヤのツルハシのままです。': 'The home-screen icon has been refined. The frame is gone, leaving just the diamond pickaxe, so it will not be clipped by iPhone/iPad rounded corners or Android circle/teardrop masks.',
  '新しいアイコンは、ホーム画面に追加し直すと適用されます。いまのアイコンを長押しして削除し、ブラウザでこのページを開いて「ホーム画面に追加」をもう一度行ってください。プリセットなどのデータは消えません。': 'The new icon applies when you add it to your home screen again. Long-press the current icon to remove it, open this page in your browser, and use “Add to Home Screen” again. Your presets and other data will not be lost.',
  'アップデート内容': 'What’s new',
  'アップデート内容に戻る': 'Back to what’s new',
  '詳しくは設定の「変更履歴」で見られます。': 'See “Changelog” in Settings for details.',
  '今後は表示しない': 'Don’t show again',
  'アプリの新しいバージョンがあります': 'A new version of the app is available',
  '最新版に更新': 'Update to the latest version',
  '最新版が公開されました': 'A new version has been released',
  ' が公開されています。プリセット「': ' has been released. Preset “',
  '」は ': '” is on ',
  ' です。バージョンを ': '. Raise the version to ',
  ' に上げますか？': '?',
  '派生関係にあるプリセットも一緒に上がります。': 'Related derived presets will be raised together.',
  'バージョンを上げる': 'Raise version',
  'あとで': 'Later',
  '取得できませんでした（通信が戻ると自動で取り直します）': 'Could not fetch (will retry automatically when connection returns)',
  '合うバージョンがありません': 'No matching versions',

  // ===== Display settings (dynamic notes) / shortcuts =====
  '上の「端末の設定に連動」がオンの間は、このスイッチは使えません。今は端末の設定により': 'While “Link to device settings” above is on, this switch cannot be used. Currently, due to device settings, it is ',
  '透けています': 'translucent',
  '透けていません': 'not translucent',
  '。連動をオフにすると、ここで透けるかどうかを選べます。': '. Turn linking off to choose translucency here.',
  'キーボードショートカット': 'Keyboard shortcuts',
  '入力欄に文字を打っている間は、単独キーのショートカットは無効になります（Ctrl+KとEscは使えます）。MODカードやプリセットを右クリックするとメニューが出ます。jarファイルや.mrpack、プリセットJSON、modsフォルダを画面にドラッグ＆ドロップして取り込むこともできます。': 'Single-key shortcuts are disabled while typing in a text field (Ctrl+K and Esc still work). Right-click a mod card or preset for a menu. You can also drag and drop jar files, .mrpack files, preset JSON, or a mods folder onto the screen to import them.',
  'MOD検索にフォーカス': 'Focus mod search',
  'チェックを実行': 'Run check',
  'この一覧を表示': 'Show this list',
  'タブ切り替え（ホーム／おすすめ／MOD一覧／設定）': 'Switch tabs (Home / Recommendations / Mod list / Settings)',
  '全プリセットをまとめてチェック': 'Check all presets',
  'いまの画面を更新（ホーム・MOD一覧ではチェック）': 'Refresh the current screen (runs a check on Home / Mod list)',
  'MOD追加を開く': 'Open Add mod',
  'プリセットを追加': 'Add a preset',
  'プリセットを切り替え（[ で前、] で次）': 'Switch preset ([ for previous, ] for next)',
  'おすすめの表示を切り替え（今日／あとで見る／過去）': 'Switch recommendations view (Today / Later / Past)',
  'MOD一覧の絞り込みにフォーカス': 'Focus the mod list filter',
  'MOD一覧で一括ダウンロード': 'Bulk download on the mod list',
  'ダイアログ・メニューを閉じる／設定の詳細から戻る': 'Close a dialog or menu / go back from a settings detail',
  'ダイアログの確定ボタン（削除などの危険な確定は除く）': 'Confirm a dialog (except dangerous actions like delete)',
  'Modrinthページを開く': 'Open Modrinth page',
  'スラッグをコピー': 'Copy slug',
  'ファイルをドロップして取り込む': 'Drop files to import',
  'jarファイル／modsフォルダ／.mrpack／プリセットJSON に対応しています': 'Supports jar files, mods folders, .mrpack, and preset JSON',
  'PC向け操作': 'PC controls',
  'キーボードショートカットの一覧を見る': 'View keyboard shortcuts',
  'PCでは、MODカードやプリセットの右クリックメニュー、jarファイルや.mrpack、プリセットJSON、modsフォルダのドラッグ＆ドロップ取り込みも使えます。': 'On PC, you can also right-click mod cards and presets for a menu, and drag and drop jar files, .mrpack files, preset JSON, or a mods folder to import them.',
  // ===== Stale-result notes / counters (fragments) =====
  'このプリセットではまだチェックしていません。表示している件数は、別のプリセットでチェックした同じMODの結果（': 'This preset has not been checked yet. The counts shown are results for the same mods checked in another preset (',
  '）です。「チェックする」でこのプリセットの結果に更新してください。': '). Tap “Run check” to update to this preset’s results.',
  'このプリセットではまだチェックしていません。表示しているのは、別のプリセットでチェックした同じMODの結果（': 'This preset has not been checked yet. Shown are results for the same mods checked in another preset (',
  '）です。「チェック」でこのプリセットの結果に更新してください。': '). Tap “Check” to update to this preset’s results.',
  '前回チェック（': 'Previous check (',
  '）の結果です。現在の対象とは違うので、「チェックする」で最新に更新してください。': '); this differs from the current target, so tap “Run check” to refresh.',
  '）の結果を表示しています。現在の対象（Minecraft ': '); this differs from the current target (Minecraft ',
  '）とは違うので、「チェック」で最新に更新してください。': '), so tap “Check” to refresh.',
  '・取得エラー ': ' · fetch errors: ',
  '未対応 ': 'Unsupported ',
  ' 件': '',
  'いまは取り込めません': 'Cannot import right now',
  'ダイアログを閉じてから、もう一度ドロップしてください': 'Close the dialog, then drop the files again',
  '取り込めるファイルがありませんでした。jarファイルやmodsフォルダをドロップしてください': 'No importable files found. Drop jar files or a mods folder.',
  '表示が更新されました。もう一度右クリックしてください': 'The view was updated. Right-click again.',
  '絞り込みできるMODがありません。先にプリセットへMODを追加してください': 'No mods to filter. Add mods to a preset first.',
  'ファイルが多すぎるため、最初の2000件だけ読み取りました。modsフォルダだけをドロップすると確実です': 'Too many files, so only the first 2000 were read. Dropping just the mods folder works best.',
  '件': '',
  '）の比較です。派生元から継承しているMODも含みます。': ') — comparison. Mods inherited from parent presets are included.',
  'と推定しました。<br>この対象で保存しますか？（「今の対象で保存」を選ぶと、Minecraft ': '.<br>Save with this target? (Choosing “Save with current target” saves it as Minecraft ',
};

/* ================= v2.0 大型更新 ================= */
/* --- テーマ (バイオーム風・カスタム) / 言語 --- */
/* 色見本は [背景, パネル, アクセント]。style.css の各テーマ変数と合わせる */
const BIOME_THEMES = [
  ['default', 'デフォルト', ['#1a1a1a', '#262626', '#5aa843']],
  ['plains', '平原', ['#1e2b1c', '#2b3a28', '#6fbf4a']],
  ['desert', '砂漠', ['#2e2417', '#40321f', '#d9ae4a']],
  ['ocean', '海', ['#0f2733', '#17394a', '#4db8cc']],
  ['nether', 'ネザー', ['#2a1210', '#3d1c17', '#e07a45']],
  ['end', 'ジ・エンド', ['#191423', '#28203c', '#ab92d6']],
  ['snow', '雪原', ['#1b2733', '#28394a', '#82b6c9']],
  ['cherry', '桜', ['#2c1e28', '#3f2a38', '#e08cae']],
  ['mushroom', 'キノコ島', ['#2b2229', '#3e313a', '#dd8577']],
  ['dayplains', '昼の平原', ['#bfe3f2', '#f4f1dc', '#3f7d28']],
  ['beach', '浜辺', ['#cdeef2', '#fdf3d8', '#17707f']],
  ['snowday', '雪の昼', ['#dbe9f5', '#ffffff', '#5b8fc9']],
  ['custom', 'カスタム', null], /* 現在のカスタム色を表示 */
];
function applyBiomeTheme() {
  const root = document.documentElement;
  if (!state.biomeTheme || state.biomeTheme === 'default') root.removeAttribute('data-biome');
  else root.setAttribute('data-biome', state.biomeTheme);
  const cc = state.customColors || {};
  // 明るいパネル色でも文字が読めるよう、文字色を明度で自動で切り替える
  const lum = (hex) => {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return 0;
    const n = parseInt(m[1], 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };
  const lightPanel = lum(cc.panel) > 0.6;
  root.style.setProperty('--custom-text', lightPanel ? '#1a1a1a' : '#f2f2f2');
  root.style.setProperty('--custom-muted', lightPanel ? '#444444' : '#c8c8c8');
  const lightBg = lum(cc.bg) > 0.6;
  root.style.setProperty('--custom-bg-text', lightBg ? '#1a1a1a' : '#f2f2f2');
  root.style.setProperty('--custom-bg-muted', lightBg ? '#444444' : '#c8c8c8');
  root.style.setProperty('--custom-accent-text', lum(cc.accent) > 0.6 ? '#1a1a1a' : '#ffffff');
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
  if (cc.accent) root.style.setProperty('--custom-accent', cc.accent);
  if (cc.bg) root.style.setProperty('--custom-bg', cc.bg);
  if (cc.panel) root.style.setProperty('--custom-panel', cc.panel);
  document.querySelectorAll('[data-biome-choice]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.biomeChoice === state.biomeTheme));
  });
  /* カスタムの色見本は現在のカスタム色に追随させる */
  const customBtn = document.querySelector('[data-biome-choice="custom"]');
  if (customBtn) {
    const cols = [cc.bg, cc.panel, cc.accent];
    customBtn.querySelectorAll('.theme-chip').forEach((chip, i) => {
      if (cols[i]) chip.style.background = cols[i];
    });
  }
}
/* 言語: 辞書 (I18N_EN) による文言置換。原文は保持して日本語に戻せる */
const i18nOriginalText = new WeakMap();
const i18nOriginalAttr = new WeakMap();
function currentLang() {
  if (state.lang === 'ja' || state.lang === 'en') return state.lang;
  return /^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en';
}
function translateString(s) {
  if (typeof I18N_EN === 'undefined') return s;
  if (I18N_EN[s]) return I18N_EN[s];
  let out = s;
  for (const key of i18nKeysSorted()) {
    if (key.length >= 2 && out.includes(key)) out = out.split(key).join(I18N_EN[key]);
  }
  return out;
}
let i18nKeysCache = null;
function i18nKeysSorted() {
  if (!i18nKeysCache) {
    i18nKeysCache = (typeof I18N_EN === 'undefined' ? [] : Object.keys(I18N_EN))
      .sort((a, b) => b.length - a.length);
  }
  return i18nKeysCache;
}
function applyLanguage() {
  const en = currentLang() === 'en';
  document.documentElement.lang = en ? 'en' : 'ja';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement && (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName)
      || n.parentElement.closest('[data-i18n-skip]')))
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (!i18nOriginalText.has(n)) i18nOriginalText.set(n, { orig: n.nodeValue, written: n.nodeValue });
    const rec = i18nOriginalText.get(n);
    if (n.nodeValue !== rec.written) { rec.orig = n.nodeValue; }
    const orig = rec.orig;
    const trimmed = orig.trim();
    if (!trimmed) { rec.written = n.nodeValue; continue; }
    n.nodeValue = en ? orig.replace(trimmed, translateString(trimmed)) : orig;
    rec.written = n.nodeValue;
  }
  document.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
    if (el.closest('[data-i18n-skip]')) return;
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const v = el.getAttribute(attr);
      if (!v) continue;
      let store = i18nOriginalAttr.get(el);
      if (!store) { store = {}; i18nOriginalAttr.set(el, store); }
      // 自分が書いた値と違う値になっていたら、画面側が更新した新しい原文として取り直す
      if (!(attr in store) || (store[attr + ':written'] !== undefined && v !== store[attr + ':written'])) store[attr] = v;
      const next = en ? translateString(store[attr]) : store[attr];
      store[attr + ':written'] = next;
      el.setAttribute(attr, next);
    }
  });
}
/* 動的に描画された文言にも言語を当てる (描画関数のあとに軽く再適用) */
let i18nApplying = false;
const i18nObserver = new MutationObserver(() => {
  if (i18nApplying || currentLang() !== 'en') return;
  i18nApplying = true;
  try { applyLanguage(); } finally { i18nApplying = false; }
});
function setupDisplayExtras() {
  const panel = document.getElementById('settingsDisplay');
  if (!panel || document.getElementById('displayExtras')) return;
  const wrap = document.createElement('div');
  wrap.id = 'displayExtras';
  wrap.innerHTML = `
    <h3 class="section-subtitle">言語・テーマ</h3>
    <div class="setting-row">
      <span class="setting-label">表示言語 / Language</span>
      <select id="langSelect" aria-label="表示言語">
        <option value="auto">端末に合わせる / Auto</option>
        <option value="ja">日本語</option>
        <option value="en">English</option>
      </select>
    </div>
    <p class="note">英語表示では画面の文言を英語に切り替えます（変更履歴などの長文は日本語のままの場合があります）。</p>
    <div class="setting-row"><span class="setting-label">バイオーム風テーマ</span></div>
    <div class="theme-swatches" id="biomeSwatches">
      ${BIOME_THEMES.map(([id, label, colors]) => {
        const cols = colors || [state.customColors.bg, state.customColors.panel, state.customColors.accent];
        const chips = cols.map((c) => `<span class="theme-chip" style="background:${esc(c)}"></span>`).join('');
        return `<button type="button" class="theme-swatch" data-biome-choice="${id}" aria-pressed="false"><span class="theme-chips" aria-hidden="true">${chips}</span>${label}</button>`;
      }).join('')}
    </div>
    <p class="note">テーマは色の雰囲気を変えます。明るい色合いがいいときは「昼の平原」「浜辺」「雪の昼」がおすすめです。「カスタム」を選ぶと、下の色で自分好みにできます。</p>
    <div class="color-pickers">
      <label>アクセント<input type="color" id="customAccent" value="${esc(state.customColors.accent)}"></label>
      <label>背景<input type="color" id="customBg" value="${esc(state.customColors.bg)}"></label>
      <label>パネル<input type="color" id="customPanel" value="${esc(state.customColors.panel)}"></label>
    </div>
    <div class="preset-io-btns"><button type="button" class="btn btn-small" id="customColorReset">カスタム色を既定に戻す</button></div>`;
  panel.appendChild(wrap);
  const langSelect = wrap.querySelector('#langSelect');
  langSelect.value = state.lang || 'auto';
  langSelect.addEventListener('change', () => {
    state.lang = langSelect.value; save(); applyLanguage();
  });
  wrap.querySelectorAll('[data-biome-choice]').forEach((b) => {
    b.addEventListener('click', () => {
      state.biomeTheme = b.dataset.biomeChoice; save(); applyBiomeTheme();
    });
  });
  const bindColor = (id, key) => {
    const input = wrap.querySelector(id);
    input.addEventListener('input', () => {
      state.customColors[key] = input.value;
      if (state.biomeTheme !== 'custom') state.biomeTheme = 'custom';
      save(); applyBiomeTheme();
    });
  };
  bindColor('#customAccent', 'accent');
  bindColor('#customBg', 'bg');
  bindColor('#customPanel', 'panel');
  wrap.querySelector('#customColorReset').addEventListener('click', () => {
    state.customColors = { accent: '#3c8527', bg: '#1a1a1a', panel: '#262626' };
    wrap.querySelector('#customAccent').value = state.customColors.accent;
    wrap.querySelector('#customBg').value = state.customColors.bg;
    wrap.querySelector('#customPanel').value = state.customColors.panel;
    save(); applyBiomeTheme();
    showModUpdateToast(['カスタム色を既定に戻しました']);
  });
  applyBiomeTheme();
}
setupDisplayExtras();
applyBiomeTheme();
if (currentLang() === 'en') applyLanguage();
i18nObserver.observe(document.body, { childList: true, subtree: true });

/* --- ZIP読み取り (.mrpack取り込み用) --- */
async function unzipEntries(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ZIP形式として読み取れませんでした。');
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const entries = new Map();
  for (let n = 0; n < count; n++) {
    if (offset + 46 > buf.length || view.getUint32(offset, true) !== 0x02014b50) break;
    const method = view.getUint16(offset + 10, true);
    const compSize = view.getUint32(offset + 20, true);
    const rawSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    if (offset + 46 + nameLen > buf.length || localOffset + 30 > buf.length) break;
    const name = dec.decode(buf.subarray(offset + 46, offset + 46 + nameLen));
    // 実際に展開するのは modrinth.index.json だけ。overrides内の大きなjar等で
    // 正規のパックまで弾かないよう、上限はindexにだけ適用する
    if (name === 'modrinth.index.json' && rawSize > 20 * 1024 * 1024) throw new Error('ファイルの中身が大きすぎます（展開後20MBまで）。');
    if (view.getUint32(localOffset, true) !== 0x04034b50) { offset += 46 + nameLen + extraLen + commentLen; continue; }
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const comp = buf.subarray(dataStart, dataStart + compSize);
    entries.set(name, { method, comp });
    offset += 46 + nameLen + extraLen + commentLen;
  }
  const read = async (name) => {
    const e = entries.get(name);
    if (!e) return null;
    if (e.method === 0) return e.comp;
    if (e.method === 8) {
      const stream = new Blob([e.comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const reader = stream.getReader();
      const chunks = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > 20 * 1024 * 1024) { await reader.cancel(); throw new Error('ファイルの中身が大きすぎます（展開後20MBまで）。'); }
        chunks.push(value);
      }
      const out = new Uint8Array(total);
      let pos = 0;
      for (const c of chunks) { out.set(c, pos); pos += c.length; }
      return out;
    }
    throw new Error('対応していない圧縮方式のファイルです。');
  };
  return { names: [...entries.keys()], read };
}
/* --- .mrpack (Modrinth MODパック) --- */
const MRPACK_LOADER_KEY = { fabric: 'fabric-loader', quilt: 'quilt-loader', neoforge: 'neoforge', forge: 'forge' };
async function loaderVersionForMrpack(loader, mcVersion) {
  // 応答が返らない接続で書き出しが「作成中」のまま固まらないよう、
  // タイムアウト付きで取得する (失敗時は既定値)
  const fetchJson = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const list = await res.json();
      return Array.isArray(list) ? list : null;
    } finally { clearTimeout(timer); }
  };
  try {
    if (loader === 'fabric') {
      const list = await fetchJson('https://meta.fabricmc.net/v2/versions/loader/' + encodeURIComponent(mcVersion));
      const stable = list && (list.find((x) => x.loader && x.loader.stable) || list[0]);
      if (stable && stable.loader) return stable.loader.version;
    }
    if (loader === 'quilt') {
      const list = await fetchJson('https://meta.quiltmc.org/v3/versions/loader/' + encodeURIComponent(mcVersion));
      if (list && list[0] && list[0].loader) return list[0].loader.version;
    }
  } catch { /* 取得できなければ下の既定値 */ }
  return { fabric: '0.16.0', quilt: '0.26.0', neoforge: '21.1.0', forge: '52.0.0' }[loader] || '1.0.0';
}
let mrpackExporting = false;
async function exportMrpack(preset) {
  if (mrpackExporting) { showModUpdateToast(['MODパックを作成中です。終わってからもう一度押してください']); return; }
  const eff = effectiveMods(preset);
  if (!eff.length) { showModUpdateToast(['このプリセットにはMODがありません']); return; }
  if (!preset.version) { showModUpdateToast(['対象のMinecraftバージョンが未選択です']); return; }
  mrpackExporting = true;
  try {
  showModUpdateToast(['MODパックを作成しています…']);
  const files = [];
  const skipped = [];
  await runLimited(eff, 6, async (e) => {
    try {
      const q = 'loaders=' + encodeURIComponent(JSON.stringify([preset.loader]))
        + '&game_versions=' + encodeURIComponent(JSON.stringify([preset.version]));
      const versions = await api(`/project/${encodeURIComponent(e.slug)}/version?${q}`);
      const best = pickBestVersion(versions);
      const f = best && Array.isArray(best.files) ? (best.files.find((x) => x.primary) || best.files[0]) : null;
      const fileName = f && typeof f.filename === 'string' ? f.filename.split(/[\\/]/).pop() : '';
      if (!f || !f.hashes || !f.hashes.sha1 || !f.hashes.sha512 || !f.size
        || !fileName || /[:*?"<>|\u0000-\u001f]/.test(fileName)
        || !/^https:\/\/cdn\.modrinth\.com\//.test(String(f.url || ''))) { skipped.push(e.slug); return; }
      let project = projects[e.slug];
      if (!project) { try { project = await fetchProject(e.slug); } catch { /* ignore */ } }
      const envOf = (v) => (['required', 'optional', 'unsupported'].includes(v) ? v : 'required');
      files.push({
        path: 'mods/' + fileName,
        hashes: { sha1: f.hashes.sha1, sha512: f.hashes.sha512 || '' },
        env: {
          client: envOf(project && project.client_side),
          server: envOf(project && project.server_side),
        },
        downloads: [f.url],
        fileSize: f.size || 0,
      });
    } catch { skipped.push(e.slug); }
  });
  if (!files.length) { showModUpdateToast(['対象バージョンに対応するMODが無く、MODパックを作れませんでした']); return; }
  // 同名ファイルが重なると読み込み先で上書きされるため、後から来た分は対象外にする
  const seenPaths = new Set();
  for (let i = files.length - 1; i >= 0; i--) {
    const key = files[i].path.toLowerCase();
    if (seenPaths.has(key)) { skipped.push(files[i].path.slice(5)); files.splice(i, 1); }
    else seenPaths.add(key);
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  const index = {
    formatVersion: 1,
    game: 'minecraft',
    versionId: '1.0.0',
    name: preset.name,
    summary: preset.memo || `MineModWatchで作成したプリセット（Minecraft ${preset.version} / ${loaderLabel(preset.loader)}）`,
    files,
    dependencies: {
      minecraft: preset.version,
      [MRPACK_LOADER_KEY[preset.loader] || 'fabric-loader']: await loaderVersionForMrpack(preset.loader, preset.version),
    },
  };
  const enc = new TextEncoder();
  const blob = zipStore([{ name: 'modrinth.index.json', data: enc.encode(JSON.stringify(index, null, 2)) }]);
  downloadBlob(blob, `${safeFileName(preset.name)}.mrpack`);
  state.lastExportAt = Date.now(); save();
  const missingDeps = prerequisiteMods(eff).filter((pre) => !eff.some((e) => e.slug === pre.slug));
  showModUpdateToast([`MODパック（.mrpack）を作成しました（${files.length}件${skipped.length ? `・対象外 ${skipped.length}件: ${skipped.map(esc).join('、')}` : ''}）${missingDeps.length ? `。前提MOD（${missingDeps.map((d) => esc(d.name)).join('、')}）は含まれていないため、読み込み先で追加が必要な場合があります` : ''}`]);
  } finally { mrpackExporting = false; }
}
async function parseMrpackFile(file, forServer) {
  const zip = await unzipEntries(file);
  const indexBytes = await zip.read('modrinth.index.json');
  if (!indexBytes) throw new Error('.mrpackではありません（modrinth.index.jsonが見つかりません）。');
  let index;
  try { index = JSON.parse(new TextDecoder().decode(indexBytes)); }
  catch { throw new Error('MODパックの中身（modrinth.index.json）を読み取れませんでした。'); }
  if (!index || typeof index !== 'object' || Array.isArray(index)) throw new Error('MODパックの中身が正しい形式ではありません。');
  const deps = (index.dependencies && typeof index.dependencies === 'object') ? index.dependencies : {};
  const loaderKey = Object.keys(MRPACK_LOADER_KEY).find((k) => MRPACK_LOADER_KEY[k] in deps);
  const slugs = [];
  const unknown = [];
  // サーバー用リストでは「サーバーで使えないもの」を除く (通常はクライアント基準)
  const envSide = forServer ? 'server' : 'client';
  const ids = [];
  const allFiles = Array.isArray(index.files) ? index.files : [];
  if (allFiles.length > 1000) unknown.push(...allFiles.slice(1000).map((f) => (f && f.path) || '?'));
  for (const f of allFiles.slice(0, 1000)) {
    if (!f || typeof f !== 'object') continue;
    if (typeof f.path === 'string' && !/^mods\/[^/]+$/i.test(f.path)) { unknown.push(f.path); continue; }
    if (f.env && f.env[envSide] === 'unsupported') {
      unknown.push(f.path || (forServer ? 'クライアント専用ファイル' : 'サーバー専用ファイル'));
      continue;
    }
    const urls = Array.isArray(f.downloads) ? f.downloads.filter((u) => typeof u === 'string') : [];
    const url = urls[0] || '';
    const m = urls.map((u) => u.match(/cdn\.modrinth\.com\/data\/([^/]+)\//)).find(Boolean);
    if (m) { ids.push({ id: m[1], label: f.path || url }); continue; }
    unknown.push(f.path || url || '?');
  }
  // MOD数が多いパックでも確認画面まで待たせすぎないよう並行して特定する
  await runLimited(ids, 6, async ({ id, label }) => {
    try {
      const proj = await fetchProject(id);
      if (proj && proj.slug && !slugs.includes(proj.slug)) slugs.push(proj.slug);
    } catch { unknown.push(label); }
  });
  const overrideJars = zip.names.filter((n) => (forServer
    ? /^(overrides|server-overrides)\/mods\/[^/]+\.jar$/i
    : /^(overrides|client-overrides)\/mods\/[^/]+\.jar$/i).test(n));
  return {
    name: typeof index.name === 'string' && index.name ? index.name.slice(0, 100) : '取り込んだMODパック',
    version: typeof deps.minecraft === 'string' && /^[0-9][0-9A-Za-z.\-]*$/.test(deps.minecraft) ? deps.minecraft : '',
    loader: loaderKey || '',
    mods: slugs,
    unknownCount: unknown.length + overrideJars.length,
  };
}
async function importMrpackFile(file) {
  try {
    if (file.size > 50 * 1024 * 1024) throw new Error('ファイルが大きすぎます（上限50MB）。');
    const pack = await parseMrpackFile(file);
    if (!pack.mods.length) throw new Error('MODパックからMODを特定できませんでした。');
    const planned = planPresetImport([{ name: pack.name, base: null, mods: pack.mods, version: pack.version, loader: pack.loader, memo: '' }]);
    if (pack.unknownCount) planned[0].warnings.push(`特定できなかったファイルが ${pack.unknownCount} 件あるため、それらは取り込みません`);
    if (await importPreviewOverlay(planned)) applyPresetImport(planned);
  } catch (err) {
    await confirmOverlay({ title: '取り込めません', body: esc(err && err.message ? err.message : '取り込みに失敗しました。'), okLabel: '閉じる', hideCancel: true });
  }
}
/* --- サーバー用MODリスト --- */
let checkingServerPack = false;
let serverPackCheckSeq = 0;
async function checkServerPack() {
  const pack = state.serverPack;
  if (!pack || !pack.mods.length) { showModUpdateToast(['先にサーバー用リストを取り込んでください']); return; }
  if (checkingServerPack) { showModUpdateToast(['サーバー用リストをチェック中です。終わってからもう一度押してください']); return; }
  const target = { version: pack.version || state.version, loader: pack.loader || state.loader };
  if (!target.version) { showModUpdateToast(['Minecraftバージョンがまだ選択されていません。対象を選んでからチェックしてください']); return; }
  checkingServerPack = true;
  const seq = ++serverPackCheckSeq;
  const btn = document.getElementById('serverPackCheckBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'チェック中…'; }
  try {
    const results = {};
    await runLimited(pack.mods.slice(), 6, async (slug) => {
      try { results[slug] = await checkOne(slug, target); }
      catch { results[slug] = { supported: false, error: true, deps: [], file: null }; }
    });
    // チェック中に別のリストへ差し替わっていたら、古い結果で上書きしない
    if (seq !== serverPackCheckSeq || state.serverPack !== pack) return;
    pack.results = results;
    pack.checkedAt = Date.now();
    pack.checkedVersion = target.version;
    pack.checkedLoader = target.loader;
    save();
    renderServerPack();
  } finally {
    checkingServerPack = false;
    const btn2 = document.getElementById('serverPackCheckBtn');
    if (btn2) { btn2.disabled = false; btn2.textContent = '対応をチェック'; }
  }
}
function renderServerPack() {
  const box = document.getElementById('serverPackResult');
  if (!box) return;
  const pack = state.serverPack;
  if (!pack) { box.innerHTML = '<p class="note">まだサーバー用リストがありません。.mrpackや、MineModWatchのプリセットJSONファイルを選んでください。</p>'; return; }
  const rows = pack.mods.map((slug) => {
    const r = pack.results && pack.results[slug];
    const name = projects[slug] ? projects[slug].title : slug;
    const label = !r ? '未チェック' : r.error ? '取得エラー' : supportStatusLabel(r);
    const mine = state.presets.some((p) => effectiveMods(p).some((e) => e.slug === slug));
    return `<div class="preset-import-row"><div class="rname">${esc(name)}</div><div class="rmeta">${esc(label)}${mine ? ' ・ 自分のプリセットにも入っています' : ' ・ 自分のプリセットには入っていません'}</div></div>`;
  }).join('');
  const checkedLabel = pack.checkedAt
    ? ` ・ チェック済み（Minecraft ${esc(pack.checkedVersion || pack.version || '?')} / ${esc(loaderLabel(pack.checkedLoader || pack.loader || state.loader))}）`
    : '';
  const warnLabel = (pack.unknownCount ? ` ・ 特定できなかったファイル ${pack.unknownCount}件は含まれていません` : '')
    + (pack.truncated ? ' ・ MODが多いため先頭500件までです' : '');
  box.innerHTML = `<p class="note">「${esc(pack.name)}」（Minecraft ${esc(pack.version || '?')} / ${esc(loaderLabel(pack.loader || state.loader))}、${pack.mods.length} MOD）${checkedLabel}${warnLabel}</p>`
    + `<div class="preset-import-list">${rows}</div>`;
}
async function setServerPackFromFile(file) {
  try {
    if (file.size > 50 * 1024 * 1024) throw new Error('ファイルが大きすぎます（上限50MB）。');
    let pack;
    if (/\.mrpack$/i.test(file.name)) {
      pack = await parseMrpackFile(file, true);
    } else {
      const entries = parsePresetImportText(await file.text());
      // 全プリセット書き出しや派生チェーンを渡されても、先頭だけ使って
      // 残りを黙って捨てないよう全件のMODを合算する (上限500件)
      const mods = [...new Set(entries.flatMap((e) => e.mods))];
      const targets = new Set(entries.map((e) => (e.version || '') + '|' + (e.loader || '')));
      pack = { name: entries[0].name, version: entries[0].version, loader: entries[0].loader, mods: mods.slice(0, 500), truncated: mods.length > 500, merged: entries.length, mixedTargets: targets.size > 1 };
    }
    const truncated = pack.truncated || pack.mods.length > 500;
    serverPackCheckSeq++; // 進行中の古いチェック結果を反映しない
    state.serverPack = { name: pack.name, version: pack.version, loader: pack.loader, mods: pack.mods.slice(0, 500), checkedAt: null, checkedVersion: '', checkedLoader: '', unknownCount: pack.unknownCount || 0, truncated, results: null };
    save(); renderServerPack();
    const notes = [];
    if (truncated) notes.push('MODが多いため先頭500件まで');
    if (pack.unknownCount) notes.push(`特定できなかったファイル ${pack.unknownCount}件は含まれていません`);
    if (pack.merged > 1) notes.push(`${pack.merged}プリセット分のMODを合算`);
    if (pack.mixedTargets) notes.push('対象が違うプリセットが混ざっているため、先頭の対象でチェックします');
    showModUpdateToast([`サーバー用リストを取り込みました${notes.length ? `（${notes.join('。')}）` : ''}。「対応をチェック」で確認できます`]);
  } catch (err) {
    await confirmOverlay({ title: '取り込めません', body: esc(err && err.message ? err.message : '取り込みに失敗しました。'), okLabel: '閉じる', hideCancel: true });
  }
}
/* --- ランチャー連携 (Prism Launcher等) --- */
let launcherFound = null; // {name, version, loader, slugs:[{slug,title}], unknown}
async function handleLauncherFolder(fileList) {
  const box = document.getElementById('launcherResult');
  const files = [...fileList];
  const pathOf = (f) => (f.webkitRelativePath || f.name).replace(/\\/g, '/');
  const jars = files.filter((f) => /(^|\/)mods\/[^/]+\.jar$/i.test(pathOf(f)));
  const disabledJars = files.filter((f) => /(^|\/)mods\/[^/]+\.jar\.disabled$/i.test(pathOf(f))).length;
  const nestedJars = files.filter((f) => /(^|\/)mods\/[^/]+\/[^/]+\.jar$/i.test(pathOf(f))).length;
  const cfgFiles = files.filter((f) => /(^|\/)instance\.cfg$/i.test(pathOf(f)));
  const cfg = cfgFiles[0];
  const mmcPack = files.find((f) => /(^|\/)mmc-pack\.json$/i.test(pathOf(f)));
  let name = 'ランチャーのインスタンス';
  let version = '';
  let loader = '';
  try {
    if (cfg) {
      const text = await cfg.text();
      const m = text.match(/^name=(.+)$/m);
      if (m) name = m[1].trim();
    }
    if (mmcPack) {
      const data = JSON.parse(await mmcPack.text());
      for (const c of (data.components || [])) {
        if (c.uid === 'net.minecraft') version = c.version || '';
        if (/fabric/i.test(c.uid || '')) loader = 'fabric';
        if (/quilt/i.test(c.uid || '')) loader = 'quilt';
        if (/neoforge/i.test(c.uid || '')) loader = 'neoforge';
        if (/forge/i.test(c.uid || '') && !/neoforge/i.test(c.uid || '')) loader = 'forge';
      }
    }
  } catch { /* 読めなくてもjar照合は続ける */ }
  if (!jars.length) {
    box.innerHTML = '<p class="note">modsフォルダのjarが見つかりませんでした。インスタンスフォルダ（.minecraftやmodsを含むフォルダ）を選んでください。フォルダ選択はパソコンのブラウザで使えます。</p>';
    return;
  }
  box.innerHTML = `<p class="note">照合中…（${jars.length}件）</p>`;
  const byHash = {};
  for (const f of jars) {
    try { byHash[await sha1Hex(await f.arrayBuffer())] = f.name; } catch { /* ignore */ }
  }
  let versionMap = {};
  try {
    versionMap = await api('/version_files', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ hashes: Object.keys(byHash), algorithm: 'sha1' }),
    });
  } catch {
    box.innerHTML = '<p class="note">Modrinthへの照合に失敗しました。通信状態を確認してもう一度選んでください。</p>';
    return;
  }
  const slugs = [];
  let unknown = 0;
  for (const [hash, fileName] of Object.entries(byHash)) {
    const v = versionMap[hash];
    if (!v) { unknown++; continue; }
      try {
      const p = await fetchProject(v.project_id);
      if (p && (!p.project_type || p.project_type === 'mod')) {
        if (!slugs.some((x) => x.slug === p.slug)) slugs.push({ slug: p.slug, title: p.title, file: fileName });
      } else unknown++;
    } catch { unknown++; }
  }
  launcherFound = { name, version: version || state.version, loader: loader || state.loader, slugs, unknown, disabledJars, nestedJars, multipleInstances: cfgFiles.length > 1, targetGuessed: !version || !loader };
  renderLauncherResult();
}
function renderLauncherResult() {
  const box = document.getElementById('launcherResult');
  if (!box || !launcherFound) return;
  const preset = activePreset();
  const jarSlugs = new Set(launcherFound.slugs.map((x) => x.slug));
  let diffHtml = '';
  if (preset) {
    const eff = effectiveMods(preset);
    const presetSlugs = new Set(eff.map((e) => e.slug));
    const missing = eff.filter((e) => !jarSlugs.has(e.slug)).map((e) => (projects[e.slug] ? projects[e.slug].title : e.slug));
    const extra = launcherFound.slugs.filter((x) => !presetSlugs.has(x.slug));
    diffHtml = `<p class="note">選択中プリセット「${esc(preset.name)}」との違い: プリセットにあるが入っていない ${missing.length}件（${esc(missing.join('、') || 'なし')}）／ 入っているがプリセットに無い ${extra.length}件（${esc(extra.map((x) => x.title).join('、') || 'なし')}）</p>`
      + (extra.length ? '<div class="preset-io-btns"><button type="button" class="btn" id="launcherSyncBtn">入っているMODをプリセットに追加して同期</button></div>' : '');
  }
  box.innerHTML = `<p class="note">「${esc(launcherFound.name)}」（Minecraft ${esc(launcherFound.version || '?')} / ${esc(loaderLabel(launcherFound.loader))}${launcherFound.targetGuessed ? '・対象は推定です。インスタンス情報が読めなかったため今の対象を使っています' : ''}）: MOD ${launcherFound.slugs.length}件を特定${launcherFound.unknown ? `、特定できなかったjar ${launcherFound.unknown}件` : ''}${launcherFound.disabledJars ? `、無効化されたjar ${launcherFound.disabledJars}件は対象外` : ''}${launcherFound.nestedJars ? `、mods配下のサブフォルダ内jar ${launcherFound.nestedJars}件は対象外` : ''}${launcherFound.multipleInstances ? '。複数のインスタンスが混ざっている可能性があるため、1つのインスタンスフォルダだけを選ぶのがおすすめです' : ''}</p>`
    + (launcherFound.slugs.length ? '' : '<p class="note">MODを1件も特定できませんでした。Modrinthに登録されていないjarや、読み取れないjarばかりの可能性があります。</p>')
    + diffHtml
    + (launcherFound.slugs.length ? '<div class="preset-io-btns"><button type="button" class="btn btn-green" id="launcherCreateBtn">このインスタンスからプリセットを作る</button></div>' : '');
  const createBtn = box.querySelector('#launcherCreateBtn');
  if (createBtn) createBtn.addEventListener('click', async () => {
    const planned = planPresetImport([{
      name: launcherFound.name, base: null, mods: launcherFound.slugs.map((x) => x.slug),
      version: launcherFound.version, loader: launcherFound.loader, memo: '',
    }]);
    if (await importPreviewOverlay(planned)) applyPresetImport(planned);
  });
  const syncBtn = box.querySelector('#launcherSyncBtn');
  const syncPresetId = preset ? preset.id : null;
  if (syncBtn) syncBtn.addEventListener('click', () => {
    const p = activePreset();
    if (!p || p.id !== syncPresetId) {
      renderLauncherResult();
      showModUpdateToast(['選択中プリセットが変わったため、違いを表示し直しました。内容を確認してから同期してください']);
      return;
    }
    const have = new Set(effectiveMods(p).map((e) => e.slug));
    let added = 0;
    const addedSlugs = new Set();
    for (const x of launcherFound.slugs) {
      if (!have.has(x.slug)) { p.mods.push(x.slug); added++; addedSlugs.add(x.slug); }
    }
    // 派生先が自前で持っていた同じMODは、継承側に隠れて削除できなくなるため除く
    for (const d of descendantsOf(p.id)) {
      d.mods = d.mods.filter((m) => !addedSlugs.has(m));
      if (d.notInstalled) { for (const slug of addedSlugs) delete d.notInstalled[slug]; }
    }
    save(); refreshPresetViews(); renderLauncherResult();
    const nextBtn = box.querySelector('#launcherCreateBtn');
    if (nextBtn) nextBtn.focus({ preventScroll: true });
    showModUpdateToast([`${added}件のMODをプリセット「${esc(p.name)}」に追加しました`]);
  });
}
/* --- 統計ダッシュボード --- */
function recordCheckHistory(presetId, target, bySlug, effSnapshot) {
  const preset = presetById(presetId);
  if (!preset) return;
  const eff = effSnapshot || effectiveMods(preset);
  const mods = {};
  const counts = { supported: 0, beta: 0, unsupported: 0, unknown: 0, total: eff.length };
  for (const e of eff) {
    const r = bySlug[e.slug];
    if (!r || r.error || r.stale) { counts.unknown++; continue; } // 取得エラー・前回結果を当日の結果として刻まない
    const cls = classifyWith(e.slug, eff, bySlug);
    mods[e.slug] = cls;
    if (counts[cls] !== undefined) counts[cls]++;
  }
  if (!Object.keys(mods).length) return;
  state.checkHistory = Array.isArray(state.checkHistory) ? state.checkHistory : [];
  state.checkHistory.unshift({
    at: Date.now(), presetId, presetName: preset.name,
    target: target.version + '|' + target.loader, counts, mods,
  });
  state.checkHistory = state.checkHistory.slice(0, 100);
}
function renderStats() {
  const box = document.getElementById('statsBody');
  if (!box) return;
  const history = (state.checkHistory || []).slice().sort((a, b) => a.at - b.at); // 古い順
  if (!history.length) {
    box.innerHTML = '<p class="note">まだチェック履歴がありません。「チェック」を実行すると、ここに対応状況の推移が残ります。</p>';
    return;
  }
  const totalOf = (h) => h.counts.total || (h.counts.supported + h.counts.beta + h.counts.unsupported + (h.counts.unknown || 0));
  const maxTotal = Math.max(1, ...history.map(totalOf));
  const W = 640; const H = 180; const pad = 28;
  const x = (i) => pad + (history.length === 1 ? (W - pad * 2) / 2 : (i * (W - pad * 2)) / (history.length - 1));
  const y = (v) => H - pad - (v / maxTotal) * (H - pad * 2);
  const line = (key) => history.map((h, i) => `${x(i).toFixed(1)},${y(h.counts[key]).toFixed(1)}`).join(' ');
  const bars = history.map((h, i) => {
    const total = totalOf(h);
    const pct = total ? Math.round(((h.counts.supported + h.counts.beta) / total) * 100) : 0;
    return `<div class="preset-import-row"><div class="rname">${esc(new Date(h.at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}「${esc(h.presetName)}」</div>`
      + `<div class="mmw-xp" role="img" aria-label="対応割合 ${pct}%"><div class="mmw-xp-fill" style="transform:scaleX(${pct / 100})"></div></div>`
      + `<div class="rmeta">対応済み ${h.counts.supported}・備考あり ${h.counts.beta}・未対応 ${h.counts.unsupported}${h.counts.unknown ? `・未確認 ${h.counts.unknown}` : ''}（全${total}件・対応割合 ${pct}%）</div></div>`;
  }).reverse().join('');
  // 対応が進んだMOD / ずっと未対応のMOD
  // プリセット・対象をまたいだ結果で「進んだ」ことにしないよう単位を分ける
  const seen = new Map();
  for (const h of history) {
    for (const [slug, cls] of Object.entries(h.mods)) {
      const key = (h.presetId || h.presetName || '') + '|' + (h.target || '') + '|' + slug;
      const cur = seen.get(key) || { slug, first: cls, last: cls, count: 0, alwaysUnsupported: true };
      cur.last = cls;
      cur.count++;
      if (cls !== 'unsupported') cur.alwaysUnsupported = false;
      seen.set(key, cur);
    }
  }
  const nameOf = (slug) => (projects[slug] ? projects[slug].title : slug);
  const progressed = [...new Set([...seen.values()].filter((x) => x.count >= 2 && x.first === 'unsupported' && x.last !== 'unsupported').map((x) => x.slug))];
  const stuck = [...new Set([...seen.values()].filter((x) => x.count >= 2 && x.alwaysUnsupported).map((x) => x.slug))];
  box.innerHTML = `
    <svg class="stats-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="対応状況の推移グラフ">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="currentColor" opacity="0.4"/>
      <polyline points="${line('supported')}" fill="none" stroke="#7ee95a" stroke-width="3"/>
      <polyline points="${line('beta')}" fill="none" stroke="#e8c85a" stroke-width="3"/>
      <polyline points="${line('unsupported')}" fill="none" stroke="#e85a5a" stroke-width="3"/>
    </svg>
    <div class="stats-legend"><span><span style="color:#7ee95a" aria-hidden="true">■</span> 対応済み</span><span><span style="color:#e8c85a" aria-hidden="true">■</span> 備考あり</span><span><span style="color:#e85a5a" aria-hidden="true">■</span> 未対応</span><span>（チェック ${history.length}回分）</span></div>
    <h3 class="section-subtitle">対応が進んだMOD（${progressed.length}件）</h3>
    <p class="note">${progressed.length ? esc(progressed.map(nameOf).join('、')) : 'まだありません。未対応だったMODが対応すると、ここに出ます。'}</p>
    <h3 class="section-subtitle">ずっと未対応のMOD（${stuck.length}件）</h3>
    <p class="note">${stuck.length ? esc(stuck.map(nameOf).join('、')) : 'ありません。'}</p>
    <h3 class="section-subtitle">チェック履歴</h3>
    <div class="preset-import-list">${bars}</div>`;
}
/* --- 設定画面への組み込み --- */
function setupPackSections() {
  const presetPanel = document.getElementById('settingsPreset');
  if (presetPanel && !document.getElementById('mrpackSection')) {
    const sec = document.createElement('div');
    sec.id = 'mrpackSection';
    sec.innerHTML = `
      <h3 class="section-subtitle">MODパック（.mrpack）</h3>
      <p class="note">選択中プリセットをModrinthのMODパック形式（.mrpack）で書き出せます。Modrinth AppやPrism Launcherでそのまま読み込めます。逆に、受け取った.mrpackを取り込むこともできます。</p>
      <div class="preset-io-btns">
        <button type="button" class="btn" id="mrpackExportBtn">選択中プリセットを.mrpackで書き出す</button>
        <label class="btn">.mrpackを取り込む<input id="mrpackImportFile" type="file" accept=".mrpack" class="visually-hidden-file" aria-label=".mrpackファイルを選ぶ"></label>
      </div>
      <h3 class="section-subtitle">サーバー用MODリスト</h3>
      <p class="note">マルチサーバーで必要なMODリスト（.mrpackやJSON）を取り込むと、そのサーバーに入るのに必要なMODの対応状況をチェックできます。</p>
      <div class="preset-io-btns">
        <label class="btn">サーバーのリストを選ぶ<input id="serverPackFile" type="file" accept=".mrpack,.json,application/json" class="visually-hidden-file" aria-label="サーバー用リストのファイルを選ぶ"></label>
        <button type="button" class="btn btn-green" id="serverPackCheckBtn">対応をチェック</button>
        <button type="button" class="btn" id="serverPackImportBtn">プリセットとして取り込む</button>
      </div>
      <div id="serverPackResult" aria-live="polite"></div>`;
    presetPanel.appendChild(sec);
    sec.querySelector('#mrpackExportBtn').addEventListener('click', () => {
      const p = activePreset();
      if (!p) { showModUpdateToast(['プリセットを選択してください']); return; }
      exportMrpack(p);
    });
    const importInput = sec.querySelector('#mrpackImportFile');
    importInput.addEventListener('change', () => {
      const f = importInput.files && importInput.files[0];
      importInput.value = '';
      if (f) importMrpackFile(f);
    });
    const serverInput = sec.querySelector('#serverPackFile');
    serverInput.addEventListener('change', () => {
      const f = serverInput.files && serverInput.files[0];
      serverInput.value = '';
      if (f) setServerPackFromFile(f);
    });
    sec.querySelector('#serverPackCheckBtn').addEventListener('click', checkServerPack);
    sec.querySelector('#serverPackImportBtn').addEventListener('click', async () => {
      const pack = state.serverPack;
      if (!pack) { showModUpdateToast(['先にサーバー用リストを取り込んでください']); return; }
      const planned = planPresetImport([{ name: pack.name, base: null, mods: pack.mods, version: pack.version, loader: pack.loader, memo: '' }]);
      if (await importPreviewOverlay(planned)) applyPresetImport(planned);
    });
    renderServerPack();
  }
  const modPanel = document.getElementById('settingsMod');
  if (modPanel && !document.getElementById('launcherSection')) {
    const sec = document.createElement('div');
    sec.id = 'launcherSection';
    sec.innerHTML = `
      <h3 class="section-subtitle">ランチャーのインスタンスと比べる</h3>
      <p class="note">Prism Launcherなどのインスタンスフォルダを選ぶと、実際に入っているMODを特定して、選択中プリセットとの違いを表示します。入っているMODをプリセットに追加して同期したり、インスタンスから新しいプリセットを作ったりできます。フォルダ選択はパソコンのブラウザで使えます（スマホでは使えない場合があります）。jar自体は送信されません。</p>
      <div class="preset-io-btns">
        <label class="btn">インスタンスフォルダを選ぶ<input id="launcherFolder" type="file" webkitdirectory class="visually-hidden-file" aria-label="インスタンスフォルダを選ぶ"></label>
      </div>
      <div id="launcherResult" aria-live="polite"></div>`;
    modPanel.appendChild(sec);
    const input = sec.querySelector('#launcherFolder');
    input.addEventListener('change', () => {
      if (input.files && input.files.length) handleLauncherFolder(input.files);
      input.value = '';
    });
  }
  // 統計: 設定一覧に行とパネルを追加
  const settingsHome = document.querySelector('[data-settings-open="settingsDev"]');
  if (settingsHome && !document.querySelector('[data-settings-open="settingsStats"]')) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'settings-row';
    row.dataset.settingsOpen = 'settingsStats';
    row.innerHTML = '<span class="ic settings-row-icon" aria-hidden="true">📊</span>'
      + '<span class="settings-row-name">統計</span>'
      + '<span class="settings-row-summary">対応状況の推移</span>'
      + '<span class="settings-row-chevron" aria-hidden="true">›</span>';
    settingsHome.parentElement.appendChild(row);
    const panel = document.createElement('section');
    panel.className = 'panel settings-panel';
    panel.id = 'settingsStats';
    panel.hidden = true;
    panel.innerHTML = '<button type="button" class="btn btn-small settings-back" data-settings-back><span aria-hidden="true">‹</span> 設定</button>'
      + '<h2 class="section-title">統計</h2>'
      + '<p class="note">チェックするたびに記録される、対応状況の推移です。</p>'
      + '<div id="statsBody"></div>';
    const devPanel = document.getElementById('settingsDev');
    devPanel.parentElement.appendChild(panel);
    if (typeof SETTINGS_PAGES !== 'undefined' && !SETTINGS_PAGES.includes('settingsStats')) SETTINGS_PAGES.push('settingsStats');
    row.addEventListener('click', () => {
      if (typeof SETTINGS_PAGES !== 'undefined' && !SETTINGS_PAGES.includes('settingsStats')) SETTINGS_PAGES.push('settingsStats');
      openSettingsPage('settingsStats');
      renderStats();
    });
    panel.querySelector('[data-settings-back]').addEventListener('click', () => {
      closeSettingsPage();
    });
  }
}
setupPackSections();
