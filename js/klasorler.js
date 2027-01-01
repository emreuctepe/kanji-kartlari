// Klasörler, kilit sırası, deste sayıları.
import { deckLast, stats, status, store } from './kayit.js';
import { prefs } from './ayarlar.js';
import { TT } from './trdil.js';
import { DECKS, FIELD_DECKS, GU_WEEK_FOLDERS, KARE_DECKS, USER_DECKS } from './veri.js';

// kilide girmeyen, her zaman açık desteler
var FREE = ['tato', 'ono', 'kotw', 'kany'].concat(FIELD_DECKS.map(function (d) { return d.id; }));

// 2年文法 kalıp desteleri ana listede tek bir klasör olarak görünür; desteler aynı kalır
// klasörler iç içe olabilir (JLPT › N5–N4 › desteler); decks = alt desteler ya da alt klasörler
var FOLDERS = {}, PARENT = {};
function makeFolder(id, title, kids) {
  var f = { id: id, title: TT(title), jt: title, folder: true, decks: kids, cards: [] };
  // aynı kelime birden çok destede olsa da klasörde bir kez sayılır (klasörün içindeki toplamla aynı)
  var seen = new Set();
  kids.forEach(function (k) {
    PARENT[k.id] = f;
    k.cards.forEach(function (c) { if (!seen.has(c.gk)) { seen.add(c.gk); f.cards.push(c); } });
  });
  FOLDERS[id] = f;
  return f;
}
function leaves(x) { return x.folder ? x.decks.reduce(function (a, k) { return a.concat(leaves(k)); }, []) : [x]; }
var GRAMMAR = DECKS.filter(function (d) { return /^gp\d+$/.test(d.id); });
var FOLDER = makeFolder('gram', '2年文法', GRAMMAR);

// JLPT › N5–N4 (jlN) / N3 (j3dN) / N2 (j2dN) / N1 (j1dN); her seviye kendi kilit zinciri
function jlLevel(fid, title, re) {
  var ds = DECKS.filter(function (d) { return re.test(d.id); })
    .sort(function (a, b) { return +a.id.match(/\d+$/)[0] - +b.id.match(/\d+$/)[0]; });
  return ds.length ? makeFolder(fid, title, ds) : null;
}
var JL_LEVELS = [jlLevel('jl45', 'N5–N4', /^jl\d+$/), jlLevel('jl3', 'N3', /^j3d\d+$/),
  jlLevel('jl2', 'N2', /^j2d\d+$/), jlLevel('jl1', 'N1', /^j1d\d+$/)].filter(Boolean);
var JLPT = JL_LEVELS.length ? makeFolder('jlpt', '日本語能力試験', JL_LEVELS) : null;

// preply (eski adı Wakako): 1:1 özel ders desteleri (wkN = ders N), JLPT gibi kendi kilit zinciri
var WK = DECKS.filter(function (d) { return /^wk\d+$/.test(d.id); })
  .sort(function (a, b) { return +a.id.slice(2) - +b.id.slice(2); });
var WAKAKO = WK.length ? makeFolder('wako', 'preply', WK) : null;

// 第N回 desteleri onluk klasörlerde (1–10, 11–20, …); klasör ana listede ilk destesinin yerinde durur
var FIRST = {}, KAIS = [];

// 第N回 desteleri onluk klasörlerde (1–10, 11–20, …); klasör ana listede ilk destesinin yerinde durur
FIRST[GRAMMAR[0] && GRAMMAR[0].id] = FOLDER;
(function () {
  var groups = {};
  DECKS.forEach(function (d) {
    if (!/^\d+$/.test(d.id)) return;
    var g = Math.floor((+d.id - 1) / 10);
    (groups[g] = groups[g] || []).push(d);
  });
  Object.keys(groups).forEach(function (g) {
    var kids = groups[g].sort(function (a, b) { return +a.id - +b.id; });
    var lo = kids[0].id, hi = kids[kids.length - 1].id;
    FIRST[lo] = makeFolder('kai' + g, '第' + lo + (lo === hi ? '' : '–' + hi) + '回', kids);
    KAIS.push(FIRST[lo]);
  });
})();

// Kanji in Context: bütün 第N回 onluk klasörleri tek ana klasörde; ana listede ilk onluğun yerinde durur
KAIS.sort(function (a, b) { return +a.id.slice(3) - +b.id.slice(3); });
var KIC = KAIS.length ? makeFolder('kic', '文脈の中の漢字', KAIS) : null;

// Edebiyat bilimine giriş: 15 cümlelik mini desteler (edebNN) tek klasörde
var EDEB = makeFolder('edebf', '文学研究入門', DECKS.filter(function (d) { return /^edeb\d+$/.test(d.id); })
  .sort(function (a, b) { return +a.id.slice(4) - +b.id.slice(4); }));

// Japon edebiyatına giriş: 日本文学の流れ dönem desteleri (jedebN) + hikâye alt klasörleri (蜘蛛の糸: kumoN, 鼻: hanaN, 羅生門: rashoN)
function byNum(re, n) {
  return DECKS.filter(function (d) { return re.test(d.id); }).sort(function (a, b) { return +a.id.slice(n) - +b.id.slice(n); });
}
var STORIES = [['kumof', '蜘蛛の糸', byNum(/^kumo\d+$/, 4)], ['hanaf', '鼻', byNum(/^hana\d+$/, 4)],
  ['rashof', '羅生門', byNum(/^rasho\d+$/, 5)]]
  .filter(function (x) { return x[2].length; }).map(function (x) { return makeFolder(x[0], x[1], x[2]); });
var JEDEB = makeFolder('jedebf', '日本文学入門', byNum(/^jedeb\d+$/, 5).concat(STORIES));

// 文章表現 8・9: konu sınırlarında en fazla 20 cümlelik alt desteler (yaN)
var YA = byNum(/^ya\d+$/, 2);
var YAF = YA.length ? makeFolder('yaf', '文章表現 8・9', YA) : null;

// デミル: デミルの逃げ場 (YouTube) videolarının dökümleri (dmN); kilit zincirine girmez, hep açık
var DM = byNum(/^dm\d+$/, 2);
var DEMIR = DM.length ? makeFolder('dmf', 'デミル', DM) : null;

// Arşiv: bitmiş/ara sıra bakılan desteler tek klasörde, ana listenin sonunda; kilit zincirine girmez (hep açık)
var ARCHIVE = makeFolder('arsiv', 'アーカイブ', ['keigo', 'wiki', 'y67', 'g2d', 'tato', 'ono', 'kotw', 'kany']
  .map(function (id) { return DECKS.filter(function (d) { return d.id === id; })[0]; }).filter(Boolean).concat(WAKAKO ? [WAKAKO] : []));
var FIELD = makeFolder('alanf', '専門用語', FIELD_DECKS);
var SONGS = USER_DECKS.length ? makeFolder('songs', '歌', USER_DECKS) : null;
var GU = makeFolder('guf', '文法演習', GU_WEEK_FOLDERS.map(function (x) { return makeFolder('guw' + x.w, x.w + '. hafta · ' + x.t, x.kids); }));
var KAREF = KARE_DECKS.length ? makeFolder('karef', 'Kanji Kare', KARE_DECKS) : null;
var HOME = (KAREF ? [KAREF] : []).concat([GU], JLPT ? [JLPT] : []);
DECKS.forEach(function (d) {
  if (PARENT[d.id]) {
    var f0 = FIRST[d.id];
    if (f0 && PARENT[d.id] === f0) {
      if (KIC && PARENT[f0.id] === KIC) { if (f0 === KAIS[0]) HOME.push(KIC); }
      else HOME.push(f0);
    }
    if (d.id === 'edeb1') HOME.push(EDEB);
    if (d.id === 'jedeb1') HOME.push(JEDEB);
    if (d.id === 'ya1') HOME.push(YAF);
  }
  else HOME.push(d);
});
HOME.push(FIELD);
if (DEMIR) HOME.push(DEMIR);
if (SONGS) HOME.push(SONGS);
if (ARCHIVE.decks.length) HOME.push(ARCHIVE);

// kilit sırası: ana listede yukarıdan aşağı, klasörün içindekiler kendi sırasıyla; JLPT kendi zinciri (ana listeyi kilitlemez)
var ORDER = [];
HOME.forEach(function (x) { if (FREE.indexOf(x.id) < 0 && x !== JLPT && x !== WAKAKO && x !== ARCHIVE && x !== GU && x !== KAREF && x !== SONGS && x !== FIELD && x !== DEMIR) ORDER = ORDER.concat(leaves(x)); });
var CHAINS = [ORDER].concat(JL_LEVELS.map(leaves));

// "Son çalışılan" açıkken listeler son çalışılandan eskiye sıralanır (klasör: içindeki en son çalışılan deste);
// hiç çalışılmamışlar sona, kendi sıralarıyla. Kilit sırası bundan etkilenmez.
function lastStudied(x) { return leaves(x).reduce(function (m, d) { return Math.max(m, deckLast[d.id] || 0); }, 0); }
function byRecent(list) {
  if (!prefs.recent) return list;
  return list.map(function (x, i) { return { x: x, i: i, t: lastStudied(x) }; })
    .sort(function (a, b) { return b.t - a.t || a.i - b.i; }).map(function (o) { return o.x; });
}
function deckCounts(d) {
  var c = { g: 0, y: 0, r: 0, n: 0, pg: 0, pr: 0 };
  d.cards.forEach(function (card) {
    c[status(card.gk)]++;
    var s = stats.get(card.gk);
    if (s && d.id === 'all') { c.pg += s.g; c.pr += s.r; }
    else if (s && d.ids) d.ids.forEach(function (id) { if (s.byDeck[id]) { c.pg += s.byDeck[id].g; c.pr += s.byDeck[id].r; } });
    else if (s && s.byDeck[d.id]) { c.pg += s.byDeck[d.id].g; c.pr += s.byDeck[d.id].r; }
  });
  return c;
}

// kilit: desteler yukarıdan aşağı sırayla açılır; tamamı yeşil olmayan ilk desteden (blocker) sonrakiler kilitli
function locks() {
  var set = new Set(), blocker = null, by = {};
  if (!prefs.lock || !store.ready) return { set: set, blocker: null, by: by };
  CHAINS.forEach(function (chain, ci) {
    var b = null;
    chain.forEach(function (d) {
      if (b) { set.add(d.id); by[d.id] = b; }
      else if (!d.cards.every(function (c) { return status(c.gk) === 'g'; })) b = d;
    });
    if (ci === 0) blocker = b;
  });
  return { set: set, blocker: blocker, by: by };
}
function isLocked(lk, d) { return lk.set.has(leaves(d)[0].id); }
function lockBlocker(lk, d) { return lk.by[leaves(d)[0].id] || lk.blocker; }

// klasör başlığı = klasördeki (kilidi açık) bütün destelerin birleşimi; aynı kelime tek kart, kartlar kendi destelerinde kalır
function unionDeck(f) {
  var lk = locks(), ds = leaves(f).filter(function (d) { return !isLocked(lk, d); }), seen = new Set(), cards = [];
  ds.forEach(function (d) { d.cards.forEach(function (c) { if (!seen.has(c.gk)) { seen.add(c.gk); cards.push(c); } }); });
  return { id: 'u-' + f.id, title: f.title, union: f, ids: ds.map(function (d) { return d.id; }), cards: cards, sents: [] };
}

export { FOLDER, FOLDERS, HOME, PARENT, byRecent, deckCounts, isLocked, leaves, lockBlocker, locks, unionDeck };
