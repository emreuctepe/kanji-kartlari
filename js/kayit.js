// Çalışma kaydı: oturumlar, basışlar ve kelime durumları (okuma ve yazma depo.js'te). Biçim: README.md "Kayıt". Testi: tools/kare-test/kayit.test.js
//
// Açık oturum her basışta yalnız kendi küçük anahtarına (kk.acik.<id>) yazılır; büyük kk.sessions ekran gizlenince, oturum bitince ve
// bulut okumadan önce birleşir. Uygulama araya girmeden kapanırsa bir sonraki açılışta kk.acik.* içinden tamamlanır.
import { lsGet, lsSet, lsSil } from './depo.js';
import { toast } from './araclar.js';
import { WORDS } from './veri.js';

// ---------- oturumlar ----------
// sessions: id -> {t0, k:[cardKey], e:[[dtMs, keyIndex, 1|0, responseMs, extraShown, redWeight?, kaynak?, cümle?, gizli?, şık?]]}
// kaynak: SRC kodu (dışarıdan yüklenen kayıtta başka bir ad da olabilir: oyun, okuma…); cümle: o an ön yüzde görünen cümlenin
// hashOf özeti; gizli: 1 cümle gizliydi, 2 gizliydi ama açıldı; şık: testte seçilen yanlış şıkkın metni ('' = Bilmiyorum).
// Sondaki boş alanlar yazılmaz; eski basışlarda bu alanlar yoktur (kaynağı bilinmiyor demektir).
var SRC = { k: 'kart', c: 'cümle fukushū', d: 'cümlede dokunma', tr: 'çeviri testi (Türkçe)', en: 'çeviri testi (İngilizce)', y: 'okunuşu yazma', t: 'Türkçeden yazma' };
function evRow(dt, idx, a) {
  var e = [dt, idx, a.res ? 1 : 0, a.ms, a.x ? 1 : 0, a.w > 1 ? a.w : 1, a.src || 0, a.sent || 0, a.hid || 0];
  if (typeof a.pick === 'string') e.push(a.pick);
  else { while (e.length > 6 && !e[e.length - 1]) e.pop(); if (e.length === 6 && e[5] === 1) e.pop(); }
  return e;
}
var sessions = new Map(), cur = null, kirli = false;
var MAX_EVENTS = 2500, ACIK = 'kk.acik.';
function newSession() {
  var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  cur = { id: id, t0: Date.now(), k: [], kidx: new Map(), e: [] };
}
newSession();
function saglam(s) { return s && typeof s === 'object' && s.t0 > 0 && Array.isArray(s.k) && Array.isArray(s.e); }

// ---------- kelime durumları ----------
var stats = new Map(); // gk -> {g, r, last, lastAt, firstAt, byDeck:{}}
var deckLast = {};     // deckId -> son basışın zamanı
var sonAn = 0;         // işlenmiş en yeni basış
function olay(s, e) { return { t: s.t0 + e[0], ck: s.k[e[1]], res: e[2], ms: e[3], x: e[4] === 1, w: e[5] || 1, src: e[6] || '', sent: e[7] || '', hid: e[8] || 0, pick: e[9], s: s }; }
// iki oturumda aynı an + aynı kelime tek basıştır: JSON yüklenmiş cihaz sonra buluta bağlanırsa ikisinde de durur
function tekle(out) {
  out.sort(function (a, b) { return a.t - b.t; });
  return out.filter(function (x, i) {
    for (var j = i - 1; j >= 0 && out[j].t === x.t; j--) if (out[j].s !== x.s && out[j].ck.slice(out[j].ck.indexOf('/')) === x.ck.slice(x.ck.indexOf('/'))) return false;
    return true;
  });
}
function herOturum(f) { sessions.forEach(function (s, id) { if (id !== cur.id) f(s); }); f(cur); }
function allEvents() {
  var out = [];
  herOturum(function (s) { for (var i = 0; i < s.e.length; i++) if (typeof s.k[s.e[i][1]] === 'string') out.push(olay(s, s.e[i])); });
  return tekle(out);
}
// eski 2年文法 desteleri (gr1–gr11) kalıp destelerine (gp1–gp9) bölündü; eski basışlar kelimenin yeni destesine sayılır
function liveDeckId(deckId, gk) {
  if (!/^gr\d+$/.test(deckId) || !WORDS.has(gk)) return deckId;
  var ds = WORDS.get(gk).decks.filter(function (id) { return /^gp/.test(id); });
  return ds.length ? ds[0] : deckId;
}
function isle(ev) {
  var slash = ev.ck.indexOf('/');
  var gk = ev.ck.slice(slash + 1), deckId = liveDeckId(ev.ck.slice(0, slash), gk);
  var s = stats.get(gk);
  if (!s) { s = { g: 0, r: 0, last: null, lastAt: 0, firstAt: ev.t, byDeck: {} }; stats.set(gk, s); }
  var bd = s.byDeck[deckId] || (s.byDeck[deckId] = { g: 0, r: 0 });
  if (ev.res) { s.g++; bd.g++; } else { s.r += ev.w; bd.r += ev.w; }
  KKFukushu.bas(s, ev.res, ev.t, ev.src);
  s.last = ev.res ? 'g' : 'r'; s.lastAt = ev.t;
  if (!(deckLast[deckId] >= ev.t)) deckLast[deckId] = ev.t;
  if (ev.t > sonAn) sonAn = ev.t;
}
function recompute() { stats = new Map(); deckLast = {}; sonAn = 0; allEvents().forEach(isle); }
// tek kelimenin durumu baştan: geri alınan basıştan sonra bütün geçmişi yeniden işlemek gerekmesin
function kelimeyiYenile(gk) {
  var l = [], son = '/' + gk;
  herOturum(function (s) {
    var ix = new Set(); s.k.forEach(function (ck, i) { if (ck.slice(ck.indexOf('/')) === son) ix.add(i); });
    if (ix.size) s.e.forEach(function (e) { if (ix.has(e[1])) l.push(olay(s, e)); });
  });
  stats.delete(gk); tekle(l).forEach(isle);
}
// green last answer only counts as learned once ✓ outnumber ✗; otherwise it is 'y' (kısmen)
function status(gk) { var s = stats.get(gk); return !s ? 'n' : s.last === 'r' ? 'r' : (s.g > s.r ? 'g' : 'y'); }
var STATUS_TR = { g: 'öğrendim', y: 'kısmen', r: 'öğrenemedim', n: 'yeni' };

// ---------- kaydetme ----------
function localSave() {
  var all = lsGet('kk.sessions', {});
  all[cur.id] = { t0: cur.t0, k: cur.k, e: cur.e };
  if (!cur.e.length) delete all[cur.id];
  if (!lsSet('kk.sessions', all)) { toast('Kayıt alanı doldu. JSON indirip yedek al.'); return; }
  kirli = false; lsSil(ACIK + cur.id);
}
function markDirty() {
  kirli = true;
  if (!lsSet(ACIK + cur.id, { t0: cur.t0, k: cur.k, e: cur.e })) localSave();
  KKBulut.degisti();
}
function flushNow() { if (kirli) localSave(); }
function rotateIfNeeded() {
  if (cur.e.length < MAX_EVENTS) return;
  localSave(); sessions.set(cur.id, { t0: cur.t0, k: cur.k, e: cur.e }); newSession();
}
// yarım kalmış kk.acik.* kayıtları (uygulama kapatılmış) kk.sessions'a katılır; en son yazılan onlardır. Değişen var mı döner
function aciklariKat(all) {
  var n = 0, l = [];
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(ACIK) === 0) l.push(k); } } catch (e) { return 0; }
  l.forEach(function (k) {
    var s = lsGet(k, null), id = k.slice(ACIK.length); if (!saglam(s)) return;
    if (s.e.length) all[id] = { t0: s.t0, k: s.k, e: s.e }; else delete all[id];
    n++;
  });
  if (n && lsSet('kk.sessions', all)) l.forEach(lsSil);
  return n;
}
// data/progress.js: eski hesaptan taşınan ilerleme. Yalnız bu tarayıcıda daha önce çalışılmışsa ve hiç taşınmamışsa bir kez eklenir;
// siteyi ilk kez açan sıfırdan başlar. tohumYukle dosyayı indirir, çünkü artık kimse her açılışta indirmiyor.
function tohumGerek() {
  if (lsGet('kk.seeded', null) !== null) return false;
  var calisilmis = Object.keys(lsGet('kk.sessions', {})).length || lsGet('kk.ping', []).length || lsGet('kk.rounds', []).length;
  if (!calisilmis) lsSet('kk.seeded', 0);
  return !!calisilmis;
}
function tohumEkle(seed) {
  var all = lsGet('kk.sessions', {});
  Object.keys(seed).forEach(function (id) { if (!all[id] || all[id].e.length < seed[id].e.length) all[id] = seed[id]; });
  if (lsSet('kk.sessions', all)) lsSet('kk.seeded', 1);
}
// bellekteki oturumlar kayıttan okunur (açılış; buluttan kayıt geldi)
function oturumlariOku() {
  var all = lsGet('kk.sessions', {});
  aciklariKat(all);
  sessions = new Map();
  Object.keys(all).forEach(function (id) { if (id !== cur.id && saglam(all[id])) sessions.set(id, all[id]); });
  recompute();
}
function oturumEkle(id, s) {
  var all = lsGet('kk.sessions', {}); all[id] = s; sessions.set(id, s);
  if (!lsSet('kk.sessions', all)) toast('Kayıt alanı doldu.');
  recompute();
}

// ---------- basış ----------
// öğrenilmiş (yeşil) bir kelime unutulup ✗ basılırsa 3 kırmızı sayılır; dönen değer kırmızının ağırlığı
var FORGOT_W = 3;
// w0 verilirse ağırlık odur (çeviri testinde yanlış her zaman 1 kırmızı)
// from: { src, sent, hid, pick } (bkz. sessions açıklaması)
function record(card, res, ms, extraShown, w0, from) {
  var w = w0 || (!res && status(card.gk) === 'g' ? FORGOT_W : 1);
  var idx = cur.kidx.get(card.ck);
  if (idx === undefined) { idx = cur.k.length; cur.k.push(card.ck); cur.kidx.set(card.ck, idx); }
  var e = evRow(Date.now() - cur.t0, idx, Object.assign({}, from, { res: res, ms: Math.min(Math.round(ms), 3600000), x: extraShown, w: w })), o = olay(cur, e);
  cur.e.push(e);
  if (o.t >= sonAn) isle(o); else recompute(); // telefonun saati geri alınmışsa sıra bozulmasın
  markDirty(); rotateIfNeeded(); sonBasis();
  return w;
}
// belirli bir basışı siler (geri al ve ön yüzde kelimeye ikinci dokunuş); oturum dönmüşse bulunamaz, bir şey yapılmaz
function unrecord(ev) {
  var i = cur.e.lastIndexOf(ev);
  if (i < 0) return false;
  var ck = cur.k[ev[1]]; cur.e.splice(i, 1); kelimeyiYenile(ck.slice(ck.indexOf('/') + 1)); markDirty(); return true;
}
// her basıştan sonra haber verilecekler (günlük süre, tanıtım)
var dinleyen = [];
function basisDinle(f) { dinleyen.push(f); }
function sonBasis() { dinleyen.forEach(function (f) { f(); }); }

export { FORGOT_W, SRC, STATUS_TR, allEvents, cur, deckLast, evRow, flushNow, liveDeckId, oturumEkle, oturumlariOku, recompute, record, sessions, stats, status, tohumEkle, tohumGerek, unrecord };
