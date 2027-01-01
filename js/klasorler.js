// Klasörler, ana listenin sırası, kilit sırası ve deste sayıları.
import { deckLast, stats, status } from './kayit.js';
import { prefs } from './ayarlar.js';
import { TT } from './trdil.js';
import { DECKS, FIELD_DECKS, GU_WEEK_FOLDERS, KARE_DECKS, USER_DECKS } from './veri.js';

// klasörler iç içe olabilir (JLPT › N5–N4 › desteler); decks = alt desteler ya da alt klasörler
var FOLDERS = {}, PARENT = {}, HOME = [], CHAINS = [], FOLDER = null;
function tekil(listeler) { var s = new Set(); listeler.forEach(function (x) { x.gks.forEach(function (gk) { s.add(gk); }); }); return Array.from(s); }
function makeFolder(id, title, kids) {
  // aynı kelime birden çok destede olsa da klasörde bir kez sayılır (klasörün içindeki toplamla aynı)
  var f = { id: id, title: TT(title), jt: title, folder: true, decks: kids, get gks() { return this._g || (this._g = tekil(kids)); } };
  kids.forEach(function (k) { PARENT[k.id] = f; });
  return FOLDERS[id] = f;
}
function leaves(x) { return x.folder ? x.decks.reduce(function (a, k) { return a.concat(leaves(k)); }, []) : [x]; }
// kimliği re'ye uyan desteler, sondaki sayıya göre sıralı
function seri(re) { return DECKS.filter(function (d) { return re.test(d.id); }).sort(function (a, b) { return +a.id.match(/\d+$/)[0] - +b.id.match(/\d+$/)[0]; }); }
function varsa(id, title, kids) { return kids.length ? makeFolder(id, title, kids) : null; }

function klasorKur() {
  // 2年文法 kalıp desteleri ana listede tek bir klasör olarak görünür
  var gramer = DECKS.filter(function (d) { return /^gp\d+$/.test(d.id); });
  FOLDER = makeFolder('gram', '2年文法', gramer);
  // JLPT › N5–N4 (jlN) / N3 (j3dN) / N2 (j2dN) / N1 (j1dN); her seviye kendi kilit zinciri
  var seviyeler = [varsa('jl45', 'N5–N4', seri(/^jl\d+$/)), varsa('jl3', 'N3', seri(/^j3d\d+$/)), varsa('jl2', 'N2', seri(/^j2d\d+$/)), varsa('jl1', 'N1', seri(/^j1d\d+$/))].filter(Boolean);
  var jlpt = varsa('jlpt', '日本語能力試験', seviyeler);
  // preply (eski adı Wakako): 1:1 özel ders desteleri (wkN = ders N)
  var wakako = varsa('wako', 'preply', seri(/^wk\d+$/));
  // 第N回 desteleri onluk klasörlerde (1–10, 11–20, …); Kanji in Context: bütün onluklar tek ana klasörde, ana listede ilk onluğun yerinde
  var onluk = {}, onluklar = [];
  seri(/^\d+$/).forEach(function (d) { var g = Math.floor((+d.id - 1) / 10); (onluk[g] = onluk[g] || []).push(d); });
  Object.keys(onluk).map(Number).sort(function (a, b) { return a - b; }).forEach(function (g) {
    var l = onluk[g], lo = l[0].id, hi = l[l.length - 1].id;
    onluklar.push(makeFolder('kai' + g, '第' + lo + (lo === hi ? '' : '–' + hi) + '回', l));
  });
  var kic = varsa('kic', '文脈の中の漢字', onluklar);
  // Edebiyat bilimine giriş: 15 cümlelik mini desteler (edebNN); Japon edebiyatına giriş: dönem desteleri (jedebN) + hikâye alt klasörleri
  var edeb = makeFolder('edebf', '文学研究入門', seri(/^edeb\d+$/));
  var hikayeler = [varsa('kumof', '蜘蛛の糸', seri(/^kumo\d+$/)), varsa('hanaf', '鼻', seri(/^hana\d+$/)), varsa('rashof', '羅生門', seri(/^rasho\d+$/))].filter(Boolean);
  var jedeb = makeFolder('jedebf', '日本文学入門', seri(/^jedeb\d+$/).concat(hikayeler));
  // 文章表現 8・9: konu sınırlarında en fazla 20 cümlelik alt desteler (yaN)
  var ya = varsa('yaf', '文章表現 8・9', seri(/^ya\d+$/));
  // デミル: デミルの逃げ場 (YouTube) videolarının dökümleri (dmN)
  var demir = varsa('dmf', 'デミル', seri(/^dm\d+$/));
  // Arşiv: bitmiş/ara sıra bakılan desteler tek klasörde, ana listenin sonunda
  var arsiv = makeFolder('arsiv', 'アーカイブ', ['keigo', 'wiki', 'y67', 'g2d', 'tato', 'ono', 'kotw', 'kany']
    .map(function (id) { return DECKS.filter(function (d) { return d.id === id; })[0]; }).filter(Boolean).concat(wakako ? [wakako] : []));
  var alan = makeFolder('alanf', '専門用語', FIELD_DECKS), sarki = varsa('songs', '歌', USER_DECKS);
  var gu = makeFolder('guf', '文法演習', GU_WEEK_FOLDERS.map(function (x) { return makeFolder('guw' + x.w, x.w + '. hafta · ' + x.t, x.kids); }));
  var kare = varsa('karef', 'Kanji Kare', KARE_DECKS);

  // ana liste: klasör, içindeki ilk destenin veri sırasındaki yerinde durur
  var yeri = {}; yeri[gramer[0] && gramer[0].id] = FOLDER; if (kic) yeri[onluklar[0].decks[0].id] = kic;
  yeri.edeb1 = edeb; yeri.jedeb1 = jedeb; yeri.ya1 = ya;
  HOME = [kare, gu, jlpt].filter(Boolean);
  DECKS.forEach(function (d) { if (yeri[d.id]) HOME.push(yeri[d.id]); else if (!PARENT[d.id]) HOME.push(d); });
  HOME = HOME.concat([alan, demir, sarki, arsiv.decks.length ? arsiv : null].filter(Boolean));
  // kilit sırası: ana listede yukarıdan aşağı, klasörün içindekiler kendi sırasıyla; JLPT kendi zinciri (ana listeyi kilitlemez).
  // Arşiv, uygulama, oyun, kişisel ve alan desteleri ile デミル kilide girmez, hep açıktır
  var serbest = new Set([jlpt, wakako, arsiv, gu, kare, sarki, alan, demir]), sira = [];
  HOME.forEach(function (x) { if (!serbest.has(x)) sira = sira.concat(leaves(x)); });
  CHAINS = [sira].concat(seviyeler.map(leaves));
}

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
  d.gks.forEach(function (gk) {
    c[status(gk)]++;
    var s = stats.get(gk);
    if (s && d.id === 'all') { c.pg += s.g; c.pr += s.r; }
    else if (s && d.ids) d.ids.forEach(function (id) { if (s.byDeck[id]) { c.pg += s.byDeck[id].g; c.pr += s.byDeck[id].r; } });
    else if (s && s.byDeck[d.id]) { c.pg += s.byDeck[d.id].g; c.pr += s.byDeck[d.id].r; }
  });
  return c;
}
// kilit: desteler yukarıdan aşağı sırayla açılır; tamamı yeşil olmayan ilk desteden (blocker) sonrakiler kilitli
function locks() {
  var set = new Set(), blocker = null, by = {};
  if (!prefs.lock) return { set: set, blocker: null, by: by };
  CHAINS.forEach(function (chain, ci) {
    var b = null;
    chain.forEach(function (d) {
      if (b) { set.add(d.id); by[d.id] = b; }
      else if (!d.gks.every(function (gk) { return status(gk) === 'g'; })) b = d;
    });
    if (ci === 0) blocker = b;
  });
  return { set: set, blocker: blocker, by: by };
}
function isLocked(lk, d) { return lk.set.has(leaves(d)[0].id); }
function lockBlocker(lk, d) { return lk.by[leaves(d)[0].id] || lk.blocker; }

// klasör başlığı = klasördeki (kilidi açık) bütün destelerin birleşimi; aynı kelime tek kart, kartlar kendi destelerinde kalır
function unionDeck(f) {
  var lk = locks(), ds = leaves(f).filter(function (d) { return !isLocked(lk, d); });
  return {
    id: 'u-' + f.id, title: f.title, union: f, ids: ds.map(function (d) { return d.id; }), sents: [], gks: tekil(ds),
    get cards() {
      if (!this._c) { var seen = new Set(), l = this._c = []; ds.forEach(function (d) { d.cards.forEach(function (c) { if (!seen.has(c.gk)) { seen.add(c.gk); l.push(c); } }); }); }
      return this._c;
    }
  };
}

export { FOLDER, FOLDERS, HOME, PARENT, byRecent, deckCounts, isLocked, klasorKur, leaves, lockBlocker, locks, unionDeck };
