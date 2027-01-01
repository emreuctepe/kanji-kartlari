// Tek kayıt yeri: localStorage kk.*, oturumlar, basışlar ve kelime durumları.
import { toast } from './araclar.js';
import { WORDS } from './veri.js';

function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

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
var sessions = new Map();
var MAX_EVENTS = 2500;
var cur = null;
function newSession() {
  var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  cur = { id: id, t0: Date.now(), k: [], kidx: new Map(), e: [] };
}
newSession();

// ---------- stats ----------
var stats = new Map(); // gk -> {g, r, last, lastAt, firstAt, byDeck:{}}
var deckLast = {}; // deckId -> son basışın zamanı
function allEvents() {
  var out = [];
  function push(s) {
    for (var i = 0; i < s.e.length; i++) {
      var e = s.e[i];
      out.push({ t: s.t0 + e[0], ck: s.k[e[1]], res: e[2], ms: e[3], x: e[4] === 1, w: e[5] || 1, src: e[6] || '', sent: e[7] || '', hid: e[8] || 0, pick: e[9], s: s });
    }
  }
  sessions.forEach(function (s, id) { if (id !== cur.id) push(s); });
  push(cur);
  out.sort(function (a, b) { return a.t - b.t; });
  // iki oturumda aynı an + aynı kelime tek basıştır: JSON yüklenmiş cihaz sonra buluta bağlanırsa ikisinde de durur
  return out.filter(function (x, i) {
    for (var j = i - 1; j >= 0 && out[j].t === x.t; j--) if (out[j].s !== x.s && out[j].ck.slice(out[j].ck.indexOf('/')) === x.ck.slice(x.ck.indexOf('/'))) return false;
    return true;
  });
}

// eski 2年文法 desteleri (gr1–gr11) kalıp destelerine (gp1–gp9) bölündü; eski basışlar kelimenin yeni destesine sayılır
function liveDeckId(deckId, gk) {
  if (!/^gr\d+$/.test(deckId) || !WORDS.has(gk)) return deckId;
  var ds = WORDS.get(gk).decks.filter(function (id) { return /^gp/.test(id); });
  return ds.length ? ds[0] : deckId;
}
function recompute() {
  stats = new Map(); deckLast = {};
  allEvents().forEach(function (ev) {
    var slash = ev.ck.indexOf('/');
    var gk = ev.ck.slice(slash + 1), deckId = liveDeckId(ev.ck.slice(0, slash), gk);
    var s = stats.get(gk);
    if (!s) { s = { g: 0, r: 0, last: null, lastAt: 0, firstAt: ev.t, byDeck: {} }; stats.set(gk, s); }
    var bd = s.byDeck[deckId] || (s.byDeck[deckId] = { g: 0, r: 0 });
    if (ev.res) { s.g++; bd.g++; } else { s.r += ev.w; bd.r += ev.w; }
    KKFukushu.bas(s, ev.res, ev.t, ev.src);
    s.last = ev.res ? 'g' : 'r'; s.lastAt = ev.t;
    if (!(deckLast[deckId] >= ev.t)) deckLast[deckId] = ev.t;
  });
}

// green last answer only counts as learned once ✓ outnumber ✗; otherwise it is 'y' (kısmen)
function status(gk) { var s = stats.get(gk); return !s ? 'n' : s.last === 'r' ? 'r' : (s.g > s.r ? 'g' : 'y'); }
var STATUS_TR = { g: 'öğrendim', y: 'kısmen', r: 'öğrenemedim', n: 'yeni' };

// ---------- storage ----------
// her basış bu tarayıcının localStorage'ına yazılır; claude.ai hesabından taşınan eski oturumlar data/progress.js'te
var store = { kind: 'local', ready: false };
function localSave() {
  var all = lsGet('kk.sessions', {});
  all[cur.id] = { t0: cur.t0, k: cur.k, e: cur.e };
  if (!cur.e.length) delete all[cur.id];
  if (!lsSet('kk.sessions', all)) toast('Kayıt alanı doldu. JSON indirip yedek al.');
}
function markDirty() { localSave(); KKBulut.degisti(); }
function rotateIfNeeded() {
  if (cur.e.length >= MAX_EVENTS) {
    localSave();
    sessions.set(cur.id, { t0: cur.t0, k: cur.k, e: cur.e });
    newSession();
  }
}
function flushNow() { localSave(); }

// ---------- recording ----------
// öğrenilmiş (yeşil) bir kelime unutulup ✗ basılırsa 3 kırmızı sayılır; dönen değer kırmızının ağırlığı
var FORGOT_W = 3;

// w0 verilirse ağırlık odur (çeviri testinde yanlış her zaman 1 kırmızı)
// from: { src, sent, hid, pick } (bkz. sessions açıklaması)
function record(card, res, ms, extraShown, w0, from) {
  var w = w0 || (!res && status(card.gk) === 'g' ? FORGOT_W : 1);
  var idx = cur.kidx.get(card.ck);
  if (idx === undefined) { idx = cur.k.length; cur.k.push(card.ck); cur.kidx.set(card.ck, idx); }
  cur.e.push(evRow(Date.now() - cur.t0, idx, Object.assign({}, from, { res: res, ms: Math.min(Math.round(ms), 3600000), x: extraShown, w: w })));
  recompute(); markDirty(); rotateIfNeeded();
  return w;
}

// belirli bir basışı siler (geri al ve ön yüzde kelimeye ikinci dokunuş); oturum dönmüşse bulunamaz, bir şey yapılmaz
function unrecord(ev) {
  var i = cur.e.lastIndexOf(ev);
  if (i < 0) return false;
  cur.e.splice(i, 1); recompute(); markDirty(); return true;
}

// bellekteki oturumlar yeniden okunur (buluttan kayıt geldi)
function oturumlariOku() {
  sessions = new Map();
  var all = lsGet('kk.sessions', {});
  Object.keys(all).forEach(function (id) { if (id !== cur.id) sessions.set(id, all[id]); });
  recompute();
}

export { oturumlariOku, FORGOT_W, SRC, STATUS_TR, allEvents, cur, deckLast, evRow, flushNow, liveDeckId, lsGet, lsSet, recompute, record, sessions, stats, status, store, unrecord };
