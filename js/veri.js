// Desteler, kartlar, cümleler. Açılışta yalnız data/v/dizin.json beklenir (hangi kelime hangi destede); anlamlar, kelimelerin cümledeki
// yerleri ve cümleler arkada iner (yukle.js). Kart ve cümle nesneleri ilk istendiğinde kurulur, açılışta 21 bin kart kurulmaz.
import { lsGet } from './depo.js';
import { plainOf } from './araclar.js';
import { TT, trDeck } from './trdil.js';
import { GU_KALIP, GU_WEEKS } from './kalip.js';

var KELIME = [];       // kelimeler, verideki sırayla
var WORDS = new Map(); // "kelime|okunuş" -> Kelime
var CUMLE = [];        // cümle numarası -> { g, t, e, tid, konu, p } (inmemişse boş)
var DECKS = [], VDECKS = [], USER_DECKS = [], FIELD_DECKS = [], KARE_DECKS = [], GU_WEEK_FOLDERS = [], BYID = new Map();
var ALL = null, TATO = null;
var EXAM_POOL = null;  // sınav modunda: sınav kelimelerinin kümesi (ortak kanjili kelimeler yalnızca bunlardan seçilir)
var HAZIR = 0, AYNI = {}, CUMLE_N = 0, TEST = new Set(); // hazır cümle sayısı, metni aynı cümleler, farklı cümle sayısı, testi olan kelimeler
var kartlarHazir = false; // kartlar.json indi mi
var desteYeri = null;  // kelime sırası -> deste kimlikleri

class Kelime {
  constructor(i, gk, m) { var b = gk.indexOf('|'); this.i = i; this.w = b < 0 ? gk : gk.slice(0, b); this.r = b < 0 ? gk : gk.slice(b + 1); this.gk = this.w + '|' + this.r; this.m = m; }
  // kelimenin geçtiği desteler, listedeki sırayla (Kanji Kare ve dilbilgisi uygulaması yönlendirmedir, girmez)
  get decks() {
    if (!desteYeri) { desteYeri = KELIME.map(function () { return []; }); DECKS.forEach(function (d) { (d.asil ? [d.asil, d] : [d]).forEach(function (x) { x.kel.forEach(function (k) { var l = desteYeri[k]; if (l[l.length - 1] !== d.id) l.push(d.id); }); }); }); }
    return desteYeri[this.i];
  }
}
class Kart {
  constructor(d, i) { this.deck = d; this.i = i; this.k = KELIME[d.kel[i]]; }
  get w() { return this.k.w; }
  get r() { return this.k.r; }
  get gk() { return this.k.gk; }
  get ck() { return this.deck.id + '/' + this.k.gk; }
  get m() { return this.i in this.deck.fark ? this.deck.fark[this.i] : this.k.m; }
  // kelimenin destedeki geçişleri: [[cümle sırası, başlangıç, bitiş], …]
  get occ() {
    if (!this.o) { var l = this.deck.occ[this.i], o = []; for (var j = 0; j < l.length; j += 3) o.push([l[j], l[j + 1], l[j + 2]]); this.o = o; }
    return this.o;
  }
}
// destedeki cümle: numarası (n) destenin, içeriği ortak cümle listesinin
class CumleYeri {
  constructor(n, v, from, src) { this.n = n; this.v = v; this.from = from; this.src = src; }
  get var() { return CUMLE[this.v] !== undefined; }
  get g() { return CUMLE[this.v].g; }
  get t() { return CUMLE[this.v].t; }
  get e() { return CUMLE[this.v].e; }
  get tid() { return CUMLE[this.v].tid; }
  get p() { return duzMetin(this.v); }
  get ayni() { return AYNI[this.v] === undefined ? this.v : AYNI[this.v]; }
}
function duzMetin(v) { var c = CUMLE[v]; return c.p || (c.p = plainOf(c.g)); }
class Deste {
  constructor(x) { this.fark = {}; this.occ = []; this.cno = []; this.ilk = 1; Object.assign(this, x); }
  // sınav modunda yalnız sınav kelimeleri (sinav: kelime kümesi)
  get gks() {
    if (!this._g) { var s = this.sinav; this._g = this.kel.map(function (k) { return KELIME[k].gk; }); if (s) this._g = this._g.filter(function (gk) { return s.has(gk); }); }
    return this._g;
  }
  get butunKartlar() { if (!this._b) { var d = this; if (d.kur) d.kur(); d._b = d.kel.map(function (_, i) { return new Kart(d, i); }); } return this._b; }
  get cards() { if (!this._c) { var s = this.sinav; this._c = s ? this.butunKartlar.filter(function (c) { return s.has(c.gk); }) : this.butunKartlar; } return this._c; }
  get sents() {
    if (!this._s) { if (!kartlarHazir && !this.ham) return []; if (this.kur) this.kur(); var d = this; this._s = this.cno.map(function (v, i) { return d.yer ? new CumleYeri(i + 1, v, d.yer[i][0], d.yer[i][1]) : new CumleYeri(d.ilk + i, v); }); }
    return this._s;
  }
  bul(gk) {
    if (!this._m) { this._m = new Map(); var m = this._m; this.butunKartlar.forEach(function (c) { m.set(c.gk, c); }); }
    return this._m.get(gk) || (this.asil ? this.asil.bul(gk) : null);
  }
}
function deckById(id) { return BYID.get(id) || null; }
function kartOf(id, gk) { var d = BYID.get(id); return d ? d.bul(gk) : null; }
function ilkKart(gk) { var w = WORDS.get(gk); return w ? kartOf(w.decks[0], gk) : null; } // kelimenin ilk destesindeki kartı
function kelimeEkle(w, r, m) {
  var gk = w + '|' + r, k = WORDS.get(gk);
  if (!k) { k = new Kelime(KELIME.length, gk, m); KELIME.push(k); WORDS.set(gk, k); }
  return k;
}
function cumleEkle(s) { var v = CUMLE.length; s.g.cno = v; CUMLE.push({ g: s.g, t: s.t, e: s.e, tid: s.tid, konu: '' }); return v; }
// cümleleri ve kelimeleri yanında gelen deste (kişisel deste, sınav cümleleri): [kelime, okunuş, anlam, geçişler]
function hamDeste(d, ek) {
  var fark = {}, kel = d.words.map(function (x, i) { var k = kelimeEkle(x[0], x[1], x[2]); if (k.m !== x[2]) fark[i] = x[2]; return k.i; });
  return new Deste(Object.assign({ id: d.id, title: d.title, p: d.p || '', kel: kel, n: d.sents.length, fark: fark, occ: d.words.map(function (x) { return x[3].flat(); }), cno: d.sents.map(cumleEkle), ilk: d.sents[0] ? d.sents[0].n : 1, ham: true }, ek));
}

// dizin: data/v/dizin.json; sinav: null ya da { kelimeler: EXAM_DATA, gramer: EXAM_GRAMMAR }
function veriKur(dizin, sinav) {
  HAZIR = dizin.n; CUMLE = new Array(HAZIR); CUMLE_N = dizin.c;
  dizin.k.forEach(function (gk, i) { var k = new Kelime(i, gk, ''); KELIME.push(k); WORDS.set(k.gk, k); });
  dizin.t.forEach(function (i) { TEST.add(KELIME[i].gk); });
  var hazir = dizin.d.map(function (x, i) { return new Deste({ id: x[0], title: x[1], p: x[2] || '', kel: x[3], n: x[4], sira: i }); });
  TATO = hazir.pop();
  // Kişisel desteler (şarkı sözleri vb.): depoda değil, yalnızca bu tarayıcıda (kk.userdecks); JSON yükle ile gelir,
  // JSON indir ile birlikte taşınır. Ana listede Şarkılar klasöründe durur, kilide girmez.
  var have = new Set(hazir.map(function (d) { return d.id; })), kisisel = lsGet('kk.userdecks', []);
  USER_DECKS = (Array.isArray(kisisel) ? kisisel : []).filter(function (d) { return d && d.id && !have.has(d.id) && Array.isArray(d.sents) && Array.isArray(d.words); })
    .map(function (d) { return hamDeste(d, { user: true }); });
  DECKS = hazir.concat(USER_DECKS, [TATO]);
  // 専門用語: alana özel terim desteleri (alanN); kelimeler sonra eklenecek, boşken de listede görünür
  FIELD_DECKS = [['alan1', '防衛産業・防衛技術', 'Savunma Sanayi ve Teknolojileri'], ['alan2', 'サイバーセキュリティ', 'Siber Güvenlik'],
    ['alan3', '災害・緊急事態', 'Afet ve Acil Durumlar'], ['alan4', '医療・病気', 'Tıbbi Durumlar']].map(function (x) {
    return DECKS.filter(function (d) { return d.id === x[0]; })[0] || new Deste({ id: x[0], title: x[1], p: x[2], kel: [], n: 0 });
  });
  DECKS = DECKS.filter(function (d) { return !/^alan\d+$/.test(d.id); }).concat(FIELD_DECKS);
  DECKS.forEach(trDeck);
  if (sinav) sinavKur(sinav);
  DECKS.forEach(function (d) { BYID.set(d.id, d); });
  // tüm kelimeler: her kelime bir kez, kendi (ilk) destesindeki kartıyla
  ALL = { id: 'all', title: TT('すべての単語'), jt: 'すべての単語', sents: [], n: 0, get gks() { return this._g || (this._g = KELIME.map(function (k) { return k.gk; })); }, get cards() { return this._c || (this._c = KELIME.map(function (k) { return kartOf(k.decks[0], k.gk); })); } };
  BYID.set('all', ALL);
  kalipKur(dizin);
  kareKur();
}
// Sınav modu (ayar: Sınav için): data/exam.js'teki destelerde (第12–23回, 第63–74回) yalnızca sınav listesindeki
// kelimelerin kartları kalır. Kayıtlar silinmez; ayar kapanınca bütün kartlar geri gelir. Ayar değişince sayfa yenilenir.
function sinavKur(s) {
  EXAM_POOL = new Set();
  DECKS.forEach(function (d) {
    if (!s.kelimeler[d.id]) return;
    d.sinav = new Set(s.kelimeler[d.id]); d.exam = 'Sınav kelimeleri';
    d.sinav.forEach(function (gk) { EXAM_POOL.add(gk); });
  });
  // Dilbilgisi: data/exam_gramer.js'teki 2年文法 destelerinde (11–24) yalnızca sınav cümleleri ve onların kelimeleri kalır.
  // Destenin asıl cümleleri, Tüm kelimeler'deki kartlar bozulmasın diye listelerde görünmeyen bir kopyada (asil) durur.
  DECKS = DECKS.map(function (d) {
    var x = s.gramer[d.id]; if (!x) return d;
    d.hidden = true;
    var y = hamDeste({ id: d.id, title: d.title, p: x.p, sents: x.sents, words: x.words }, { jt: d.jt, exam: 'Sınav cümleleri', asil: d });
    y.gks.forEach(function (gk) { EXAM_POOL.add(gk); });
    return y;
  });
}
// ---------- dilbilgisi uygulaması (3. sınıf): yönlendirme desteleri ----------
// Kartlar kalıbın geçtiği cümlelerdeki kelimelerdir; durumu kelimeye bağlı olduğu için basışlar asıl destelerdeki kartlarla ortaktır.
// Bu desteler WORDS/Tüm kelimeler/Tüm cümleler'e ayrıca girmez (tekrar sayılmasın diye). Hazır destelerdeki yerler dizinde gelir,
// kişisel desteler ve sınav cümleleri burada taranır.
function kalipKur(dizin) {
  var ham = DECKS.filter(function (d) { return d.ham; });
  var ds = GU_KALIP.map(function (k, i) {
    var x = dizin.v[i], d = new Deste({ id: k.id, title: k.title, p: k.p, kel: x[1].slice(), n: x[2], virtual: true, yer: [], sira: i });
    ham.forEach(function (src) {
      var yer = {};
      src.cno.forEach(function (v, si) { if (k.re.test(duzMetin(v))) { yer[si] = d.n++; (d.ekYer || (d.ekYer = [])).push([src, si]); } });
      src.kel.forEach(function (w, wi) {
        var o = src.occ[wi];
        for (var j = 0; j < o.length; j += 3) if (o[j] in yer) {
          var a = d.kel.indexOf(w); if (a < 0) { a = d.kel.length; d.kel.push(w); }
          (d.ekOcc || (d.ekOcc = [])).push([a, yer[o[j]], o[j + 1], o[j + 2]]);
        }
      });
    });
    VDECKS.push(d); BYID.set(d.id, d); return d;
  });
  GU_WEEK_FOLDERS = GU_WEEKS.map(function (wk) { return { w: wk.w, t: wk.t, kids: ds.filter(function (_, i) { return GU_KALIP[i].w === wk.w; }) }; });
}
function yerAdi(d, si) { return d.title + ' · ' + (d.ilk + si) + '. cümle'; }
// data/v/kartlar.json indi: anlamlar, geçişler, cümle numaraları
function kartlarKur(x) {
  AYNI = x.a; kartlarHazir = true;
  x.m.forEach(function (m, i) { KELIME[i].m = m; });
  var hazir = []; DECKS.forEach(function (d) { var y = d.asil || d; if (y.sira !== undefined) hazir[y.sira] = y; });
  x.d.forEach(function (y, i) {
    var d = hazir[i]; for (var j = 0; j < y[0].length; j += 2) for (var k = 0; k < y[0][j + 1]; k++) d.cno.push(y[0][j] + k);
    d.ilk = y[1]; d.occ = y[2]; d.fark = y[3];
  });
  VDECKS.forEach(function (d) {
    if (d.sira === undefined) return;
    var y = x.v[d.sira]; d.occ = y[1]; d.fark = y[2];
    for (var j = 0; j < y[0].length; j += 2) { var s = hazir[y[0][j]], si = y[0][j + 1]; d.cno.push(s.cno[si]); d.yer.push([yerAdi(s, si), s.hidden ? null : [s.id, si]]); }
    (d.ekYer || []).forEach(function (e) { d.cno.push(e[0].cno[e[1]]); d.yer.push([yerAdi(e[0], e[1]), [e[0].id, e[1]]]); });
    (d.ekOcc || []).forEach(function (e) { (d.occ[e[0]] || (d.occ[e[0]] = [])).push(e[1], e[2], e[3]); });
  });
}
function cumleParcasi(bas, l) { l.forEach(function (c, i) { c[0].cno = bas + i; CUMLE[bas + i] = { g: c[0], t: c[1], e: c[2] || undefined, tid: c[3] || undefined, konu: c[4] }; }); }

// ---------- Kanji Kare desteleri ----------
// Oyun sonunda kaçırılan ve botun yazdığı kelimelerden oluşturulur (kk.karedecks: [{ id, t, k: [kelime|okunuş] }]). Dilbilgisi
// uygulaması gibi yönlendirmedir: yalnızca kelime listesi saklanır, kartlar ve cümleler asıl destelerden gelir, basışlar ortaktır.
// Her kelimenin en kısa KARE_SENT cümlesi alınır; artık hiçbir destede olmayan kelime atlanır.
var KARE_SENT = 3;
function kareList() { var l = lsGet('kk.karedecks', []); return (Array.isArray(l) ? l : []).filter(function (x) { return x && /^kare\w+$/.test(x.id) && Array.isArray(x.k); }); }
function kareYerleri(k) { return k.decks.filter(function (id) { return id !== TATO.id; }).flatMap(function (id) { var c = kartOf(id, k.gk); return c.occ.map(function (o) { return { d: c.deck, o: o, v: c.deck.cno[o[0]] }; }); }); }
function kareKur() {
  KARE_DECKS = kareList().sort(function (a, b) { return b.t - a.t; }).map(function (x) {
    var kel = Array.from(new Set(x.k)).map(function (gk) { return WORDS.get(gk); }).filter(function (k) { return k && k.decks.some(function (id) { return id !== TATO.id; }); });
    var d = new Deste({ id: x.id, title: new Date(x.t).toLocaleString('tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), kel: kel.map(function (k) { return k.i; }), n: 0, virtual: true, kare: true, kur: kareCumleleri });
    VDECKS.push(d); BYID.set(d.id, d); return d;
  }).filter(function (d) { return d.kel.length; });
}
// cümleleri deste ilk açılınca seçilir (bütün cümleler inmiş olmalı)
function kareCumleleri() {
  var d = this, at = new Map(); d.kur = null; d.yer = [];
  d.occ = d.kel.map(function (ki) {
    var gorulen = new Set();
    return kareYerleri(KELIME[ki]).sort(function (a, b) { return duzMetin(a.v).length - duzMetin(b.v).length; }).filter(function (a) { var p = duzMetin(a.v); return !gorulen.has(p) && gorulen.add(p); }).slice(0, KARE_SENT).flatMap(function (a) {
      var p = duzMetin(a.v);
      if (!at.has(p)) { at.set(p, d.cno.length); d.cno.push(a.v); d.yer.push([yerAdi(a.d, a.o[0]), a.d.hidden ? null : [a.d.id, a.o[0]]]); }
      return [at.get(p), a.o[1], a.o[2]];
    });
  });
  d.n = d.cno.length;
}

// ---------- tüm cümleler ----------
// Aynı metin birden çok destede geçiyorsa tek satır; gks = cümlede geçen kartların kelimeleri. Bütün parçalar inince bir kez kurulur.
var SENTS = [], SENT_BY_P = new Map();
function cumlelerKur() {
  if (SENTS.length) return;
  DECKS.forEach(function (d) {
    var gks = d.cno.map(function () { return []; });
    d.cards.forEach(function (c) { c.occ.forEach(function (o) { if (gks[o[0]].indexOf(c.gk) < 0) gks[o[0]].push(c.gk); }); });
    d.sents.forEach(function (s, i) {
      var p = s.p, e = SENT_BY_P.get(p);
      if (!e) { e = { i: SENTS.length, g: s.g, t: s.t, e: s.e, p: p, konu: CUMLE[s.v].konu || 'z', src: [], ids: [], gks: [], at: [] }; SENT_BY_P.set(p, e); SENTS.push(e); }
      else if (s.e && !e.e) e.e = s.e;
      e.src.push(d.title + ' · ' + s.n + '. cümle');
      if (e.ids.indexOf(d.id) < 0) e.ids.push(d.id);
      if (d !== TATO) e.at.push([d.id, i]);
      gks[i].forEach(function (gk) { if (e.gks.indexOf(gk) < 0) e.gks.push(gk); });
    });
  });
}
// ana sayfada yazan sayı; kişisel destelerin cümleleri kendi içinde tekrarsız sayılır
function cumleSayisi() { return SENTS.length || CUMLE_N + new Set(CUMLE.slice(HAZIR).map(function (_, i) { return duzMetin(HAZIR + i); })).size; }

export { ALL, DECKS, EXAM_POOL, FIELD_DECKS, GU_WEEK_FOLDERS, HAZIR, KARE_DECKS, KELIME, SENTS, SENT_BY_P, TATO, TEST, USER_DECKS, VDECKS, WORDS, cumleParcasi, cumleSayisi, cumlelerKur, deckById, ilkKart, kareList, kartOf, kartlarKur, veriKur };
