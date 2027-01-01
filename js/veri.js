// Desteler, kartlar, cümleler.
import { plainG, plainOf } from './araclar.js';
import { lsGet } from './kayit.js';
import { TT, trDeck } from './trdil.js';

var DECKS = window.DECK_DATA;
var EXTRA = window.EXTRA_DATA;

// Kişisel desteler (şarkı sözleri vb.): depoda değil, yalnızca bu tarayıcıda (kk.userdecks); JSON yükle ile gelir,
// JSON indir ile birlikte taşınır. Ana listede Şarkılar klasöründe durur, kilide girmez.
var USER_DECKS = (function () {
  var have = new Set(DECKS.map(function (d) { return d.id; }));
  return lsGet('kk.userdecks', []).filter(function (d) { return d && d.id && !have.has(d.id) && Array.isArray(d.sents) && Array.isArray(d.words); });
})();
USER_DECKS.forEach(function (d) { d.user = true; });
DECKS = DECKS.concat(USER_DECKS);

// Tatoeba destesi: data/extra.js'teki ek cümleler; her cümlede o cümlenin eklendiği kelime kart olur (durumu kelimeyle ortak)
var TATO = { id: 'tato', title: 'Tatoeba', sents: [], words: [] };
(function () {
  var mean = {};
  DECKS.forEach(function (d) { d.words.forEach(function (x) { var k = x[0] + '|' + x[1]; if (!(k in mean)) mean[k] = x[2]; }); });
  Object.keys(EXTRA).forEach(function (gk) {
    if (!(gk in mean)) return;
    var e = EXTRA[gk], bar = gk.indexOf('|'), i = TATO.sents.length;
    TATO.sents.push({ n: i + 1, g: e.g, t: e.t, tid: e.id });
    TATO.words.push([gk.slice(0, bar), gk.slice(bar + 1), mean[gk], [[i, e.h[0], e.h[1]]]]);
  });
  DECKS = DECKS.concat([TATO]);
})();

// 専門用語: alana özel terim desteleri (alanN); kelimeler sonra eklenecek, boşken de listede görünür
var FIELD_DECKS = [['alan1', '防衛産業・防衛技術', 'Savunma Sanayi ve Teknolojileri'], ['alan2', 'サイバーセキュリティ', 'Siber Güvenlik'],
  ['alan3', '災害・緊急事態', 'Afet ve Acil Durumlar'], ['alan4', '医療・病気', 'Tıbbi Durumlar']].map(function (x) {
  return DECKS.filter(function (d) { return d.id === x[0]; })[0] || { id: x[0], title: x[1], p: x[2], sents: [], words: [] };
});
DECKS = DECKS.filter(function (d) { return !/^alan\d+$/.test(d.id); }).concat(FIELD_DECKS);
DECKS.forEach(trDeck);

// ---------- model ----------
var WORDS = new Map(); // "word|reading" -> {w, r, m, decks:[]}
var CARD = new Map(); // "deck/word|reading" -> card
function addCards(d) {
  d.cards = d.words.map(function (x, i) {
    var gk = x[0] + '|' + x[1];
    var c = { deck: d, i: i, w: x[0], r: x[1], m: x[2], occ: x[3], gk: gk, ck: d.id + '/' + gk };
    CARD.set(c.ck, c);
    if (!WORDS.has(gk)) WORDS.set(gk, { w: x[0], r: x[1], m: x[2], decks: [] });
    var ds = WORDS.get(gk).decks;
    if (ds.indexOf(d.id) < 0) ds.push(d.id);
    return c;
  });
}
DECKS.forEach(addCards);

// Sınav modu (ayar: Sınav için): data/exam.js'teki destelerde (第12–23回, 第63–74回) yalnızca sınav listesindeki
// kelimelerin kartları kalır. Kayıtlar silinmez; ayar kapanınca bütün kartlar geri gelir. Ayar değişince sayfa yenilenir.
var EXAM_POOL = null; // sınav modunda: sınav kelimelerinin kümesi (ortak kanjili kelimeler yalnızca bunlardan seçilir)
if (lsGet('kk.prefs', {}).exam) {
  EXAM_POOL = new Set();
  var EXAM = window.EXAM_DATA || {};
  DECKS.forEach(function (d) {
    if (!EXAM[d.id]) return;
    var keep = new Set(EXAM[d.id]);
    keep.forEach(function (gk) { EXAM_POOL.add(gk); });
    d.cards = d.cards.filter(function (c) { return keep.has(c.gk); });
    d.exam = 'Sınav kelimeleri';
  });
  // Dilbilgisi: data/exam_gramer.js'teki 2年文法 destelerinde (11–24) yalnızca sınav cümleleri ve onların kelimeleri kalır.
  // Destenin asıl cümleleri, Tüm kelimeler'deki kartlar bozulmasın diye listelerde görünmeyen bir kopyada durur.
  var EXG = window.EXAM_GRAMMAR || {};
  DECKS.forEach(function (d) {
    var x = EXG[d.id];
    if (!x) return;
    var orig = Object.assign({}, d, { hidden: true });
    orig.cards.forEach(function (c) { c.deck = orig; });
    d.sents = x.sents; d.words = x.words; d.p = x.p; d.exam = 'Sınav cümleleri';
    addCards(d);
    d.cards.forEach(function (c) { EXAM_POOL.add(c.gk); });
  });
}

// tüm kelimeler: her kelime bir kez, kendi (ilk) destesindeki kartıyla
var ALL = { id: 'all', title: TT('すべての単語'), jt: 'すべての単語', sents: [], cards: [] };
WORDS.forEach(function (w, gk) { ALL.cards.push(CARD.get(w.decks[0] + '/' + gk)); });

// ---------- Gramer uygulaması (3. sınıf): yönlendirme desteleri ----------
// Veride yeni cümle yok: her kalıp destesi, mevcut destelerde o kalıbı içeren cümlelere yönlendirmedir. Cümlenin
// furiganalı metni (g) aynı dizi nesnesi olarak paylaşılır, kopyalanmaz; kartlar o cümlelerdeki kelimelerdir.
// Kelime durumu zaten kelimeye bağlı olduğu için buradaki basışlar asıl destelerdeki kartlarla ortaktır.
// Bu desteler WORDS/Tüm kelimeler/Tüm cümleler'e ayrıca girmez (tekrar sayılmasın diye).
var GU_WEEKS = [
  { w: 5, t: 'わけ・はず', pats: [
    ['わけだ', /わけ(だ|です|である|なのだ)/],
    ['わけではない', /わけ(では|じゃ)(ない|なく|あり)|わけでもない/],
    ['わけがない', /わけ(が|は)ない/],
    ['わけにはいかない', /わけにはいか/],
    ['はずだ', /はず(だ|です|では|なのに|の)/],
    ['はずがない', /はず(が|は)ない/]] },
  { w: 6, t: 'Tahmin, görünüş ve kesinlik', pats: [
    ['そうだ（様態）', /(?<=[^\sるたいだ「『、。！？])そう(だ|です|な|に)/],
    ['そうだ（伝聞）', /(る|た|い|だ|ない)そう(だ|です)/],
    ['ようだ', /よう(だ|です|である)|ような気が/],
    ['らしい', /(?<!素晴|晴|珍|憎|愛|汚|可愛|め|ず|わざと|いや|嫌|男|女|子供|学生|自然|春|人間)らし(い|く|かっ)/],
    ['に違いない', /に違い(ない|あり)|にちがい(ない|あり)/],
    ['に決まっている', /に決まって/]] }
];
var VDECKS = [];
var GU_WEEK_FOLDERS = GU_WEEKS.map(function (wk) {
  var kids = wk.pats.map(function (pt, pi) {
    var d = { id: 'gu' + wk.w + String.fromCharCode(97 + pi), title: pt[0], p: wk.w + '. hafta · ' + wk.t, sents: [], words: [], virtual: true };
    var seen = new Set(), at = new Map();
    DECKS.forEach(function (src) {
      if (src.id === TATO.id) return;
      var hit = {};
      src.sents.forEach(function (s, i) {
        var p = plainG(s.g);
        if (!pt[1].test(p) || seen.has(p)) return;
        seen.add(p); hit[i] = d.sents.length;
        d.sents.push({ n: d.sents.length + 1, g: s.g, t: s.t, from: src.title + ' · ' + s.n + '. cümle', src: [src.id, i] });
      });
      src.words.forEach(function (x) {
        x[3].forEach(function (o) {
          if (!(o[0] in hit)) return;
          var gk = x[0] + '|' + x[1], w = at.get(gk);
          if (!w) { w = [x[0], x[1], x[2], []]; at.set(gk, w); d.words.push(w); }
          w[3].push([hit[o[0]], o[1], o[2]]);
        });
      });
    });
    d.cards = d.words.map(function (x, i) {
      var gk = x[0] + '|' + x[1];
      var c = { deck: d, i: i, w: x[0], r: x[1], m: x[2], occ: x[3], gk: gk, ck: d.id + '/' + gk };
      CARD.set(c.ck, c);
      return c;
    });
    VDECKS.push(d);
    return d;
  });
  return { w: wk.w, t: wk.t, kids: kids };
});

// Kanji Kare desteleri: oyun sonunda kaçırılan ve botun yazdığı kelimelerden oluşturulur (kk.karedecks: [{ id, t, k: [kelime|okunuş] }]).
// Dilbilgisi uygulaması gibi yönlendirmedir: yalnızca kelime listesi saklanır, kartlar ve cümleler asıl destelerden gelir, basışlar ortaktır.
// Her kelimenin en kısa KARE_SENT cümlesi alınır; artık hiçbir destede olmayan kelime atlanır.
var KARE_SENT = 3;
function kareList() { var l = lsGet('kk.karedecks', []); return (Array.isArray(l) ? l : []).filter(function (x) { return x && /^kare\w+$/.test(x.id) && Array.isArray(x.k); }); }
var KARE_DECKS = kareList().sort(function (a, b) { return b.t - a.t; }).map(function (x) {
  var d = { id: x.id, title: new Date(x.t).toLocaleString('tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), sents: [], words: [], virtual: true, kare: true };
  var at = new Map();
  Array.from(new Set(x.k)).forEach(function (gk) {
    var w = WORDS.get(gk), occ = [];
    if (!w) return;
    w.decks.forEach(function (id) {
      if (id === TATO.id) return;
      var c = CARD.get(id + '/' + gk);
      c.occ.forEach(function (o) { occ.push({ d: c.deck, o: o, p: plainG(c.deck.sents[o[0]].g) }); });
    });
    var seen = new Set();
    occ = occ.sort(function (a, b) { return a.p.length - b.p.length; }).filter(function (a) { return !seen.has(a.p) && seen.add(a.p); }).slice(0, KARE_SENT);
    if (!occ.length) return;
    d.words.push([w.w, w.r, w.m, occ.map(function (a) {
      if (!at.has(a.p)) {
        var s = a.d.sents[a.o[0]];
        at.set(a.p, d.sents.length);
        d.sents.push({ n: d.sents.length + 1, g: s.g, t: s.t, from: s.from || a.d.title + ' · ' + s.n + '. cümle', src: s.src || (a.d.hidden ? null : [a.d.id, a.o[0]]) });
      }
      return [at.get(a.p), a.o[1], a.o[2]];
    })]);
  });
  d.cards = d.words.map(function (x, i) {
    var gk = x[0] + '|' + x[1], c = { deck: d, i: i, w: x[0], r: x[1], m: x[2], occ: x[3], gk: gk, ck: d.id + '/' + gk };
    CARD.set(c.ck, c);
    return c;
  });
  VDECKS.push(d);
  return d;
}).filter(function (d) { return d.cards.length; });
var SENTS = [];
(function () {
  var byText = new Map();
  DECKS.forEach(function (d) {
    var gks = d.sents.map(function () { return []; });
    d.cards.forEach(function (c) { c.occ.forEach(function (o) { if (gks[o[0]].indexOf(c.gk) < 0) gks[o[0]].push(c.gk); }); });
    d.sents.forEach(function (s, i) {
      var p = plainOf(s.g), e = byText.get(p);
      if (!e) { e = { i: SENTS.length, g: s.g, t: s.t, e: s.e, p: p, src: [], ids: [], gks: [], at: [] }; byText.set(p, e); SENTS.push(e); }
      else if (s.e && !e.e) e.e = s.e;
      e.src.push(d.title + ' · ' + s.n + '. cümle');
      if (e.ids.indexOf(d.id) < 0) e.ids.push(d.id);
      if (d !== TATO) e.at.push([d.id, i]);
      gks[i].forEach(function (gk) { if (e.gks.indexOf(gk) < 0) e.gks.push(gk); });
    });
  });
})();
function deckById(id) { if (id === 'all') return ALL; for (var i = 0; i < DECKS.length; i++) if (DECKS[i].id === id) return DECKS[i]; for (i = 0; i < VDECKS.length; i++) if (VDECKS[i].id === id) return VDECKS[i]; return null; }

export { ALL, CARD, DECKS, EXAM_POOL, EXTRA, FIELD_DECKS, GU_WEEK_FOLDERS, KARE_DECKS, SENTS, TATO, USER_DECKS, VDECKS, WORDS, deckById, kareList };
