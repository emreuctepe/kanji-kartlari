// Klasör ve deste sayfaları.
import { ROUND_MAX } from './sabitler.js';
import { lsSet } from './depo.js';
import { app, esc, toast } from './araclar.js';
import { parcali } from './parcali.js';
import { acik } from './yol.js';
import { flushNow, stats, status } from './kayit.js';
import { prefs, sade } from './ayarlar.js';
import { TRUI } from './trdil.js';
import { DECKS, TATO, deckById, kareList } from './veri.js';
import { FOLDER, FOLDERS, PARENT, byRecent, deckCounts, isLocked, leaves, lockBlocker, locks, unionDeck } from './klasorler.js';
import { takeFont } from './yazitipi.js';
import { barHTML, rubyW } from './cumle.js';
import { EKRANLAR, go, view } from './ekran.js';
import { startSwipe } from './kaydirma.js';
import { calis, fkOrder, startRound } from './oturum.js';
import { startYaz, yazKartlari } from './yazma-ekran.js';
import { bindQuiz, quizBtns } from './test.js';
import { renderSadeDeck, renderSadeFolder } from './sade.js';

// ana listedeki ve klasördeki deste satırı; klasör satırı içindeki destelerin toplamını gösterir
function deckItemHTML(d, lk) {
  var c = deckCounts(d), total = d.gks.length, locked = isLocked(lk, d);
  var meta = locked ? '🔒 Kilitli · önce ' + esc(lockBlocker(lk, d).title) + ' tamamen yeşil olmalı'
    : c.g + ' öğrendim · ' + c.y + ' kısmen · ' + c.r + ' öğrenemedim · ' + c.n + ' yeni';
  return '<li><button class="deck' + (d.folder ? ' folder' : '') + (locked ? ' locked' : '') + '" data-deck="' + d.id + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
    '<span class="t">' + esc(d.title) + '</span>' +
    '<span class="n tnum">' + (d.folder ? leaves(d).length + ' deste ›' : total + ' kart') + '</span>' +
    (d.p ? '<span class="pat">' + esc(d.p) + '</span>' : '') + (d.exam ? '<span class="pat">' + esc(d.exam) + '</span>' : '') + barHTML(c, total) +
    '<span class="meta tnum">' + meta + '</span></button></li>';
}
function bindDecks() {
  app.querySelectorAll('.deck[data-deck]').forEach(function (b) {
    b.addEventListener('click', function () { openEntry(b.dataset.deck); });
  });
}
function openEntry(id) {
  if (id === 'sents') { go({ name: 'sents', q: '', open: new Set() }); return; }
  if (id === 'fav') { go({ name: 'favs' }); return; }
  var d = FOLDERS[id] || deckById(id), lk = locks();
  if (isLocked(lk, d)) { toast('🔒 Önce ' + lockBlocker(lk, d).title + ' destesinin tamamını yeşil yap'); return; }
  go(d.folder ? { name: 'folder', f: d } : { name: 'deck', deck: d });
}
function renderFolder() {
  var f = view.f || FOLDER, u = unionDeck(f), c = deckCounts(u), lk = locks(), up = PARENT[f.id];
  var h = '<div class="wrap">';
  h += '<button class="back" id="back">← ' + (up ? esc(up.title) : 'Bölümler') + '</button>';
  h += '<button class="folderhead" id="union" title="Klasördeki bütün desteleri birlikte çalış">';
  h += '<span class="deckhead"><h1>' + esc(up ? up.title + ' › ' + f.title : f.title) + ' <span class="go">›</span></h1><span class="muted tnum">' + (f.decks[0] && f.decks[0].folder ? f.decks.length + ' klasör · ' + leaves(f).length + ' deste' : f.decks.length + ' deste') + ' · ' + u.gks.length + ' kart</span></span>';
  h += '<span style="display:block;margin-top:.8rem">' + barHTML(c, u.gks.length) + '</span>';
  h += '<span class="sub tnum" style="display:block;margin:.4rem 0 0">' + c.g + ' öğrendim · ' + c.y + ' kısmen · ' + c.r + ' öğrenemedim · ' + c.n + ' yeni</span></button>';
  h += '<ul class="decks">' + byRecent(f.decks).map(function (d) { return deckItemHTML(d, lk); }).join('') + '</ul></div>';
  app.innerHTML = h;
  document.getElementById('back').addEventListener('click', function () { go(up ? { name: 'folder', f: up } : { name: 'home' }); });
  document.getElementById('union').addEventListener('click', function () { go({ name: 'deck', deck: u }); });
  bindDecks();
}
function kelimeSatiri(card) {
  var st = status(card.gk), s = stats.get(card.gk);
  return '<li><i class="dot ' + st + '"></i><span class="wm"><span class="w" lang="ja">' + rubyW(card.w, card.r) + '</span><span class="m">' + esc(card.m) + '</span></span>' +
    '<span class="c">' + (s ? '<span class="cg">✓' + s.g + '</span><span class="cr">✗' + s.r + '</span>' : '') + '</span></li>';
}
function cumlesiVar(d) { return d.id === 'all' || (d.ids ? d.ids.map(deckById) : [d]).some(function (x) { return x.n > 0 || x.kare; }); }
function renderDeck() {
  var d = view.deck, c = deckCounts(d);
  var inFolder = d.union || PARENT[d.id];
  var due = d.cards.filter(function (card) { return status(card.gk) !== 'g'; });
  // fukushū: daha önce en az bir kez basılmış (yeşil, sarı, kırmızı) bütün kelimeler
  var seen = d.cards.filter(function (card) { return status(card.gk) !== 'n'; });
  var sg = sentGroups(d.id === 'all' ? DECKS : d.ids ? d.ids.map(deckById) : [d]);
  var h = '<div class="wrap">';
  h += '<button class="back" id="back">← ' + (inFolder ? esc(inFolder.title) : 'Bölümler') + '</button>';
  h += '<div class="deckhead"><h1>' + esc(d.title) + '</h1><span class="muted tnum">' + d.cards.length + ' kart · ' + (d.id === 'all' ? DECKS.length + ' desteden' : d.union ? d.ids.length + ' desteden' : d.sents.length + ' cümle') + '</span>' + (d.p ? '<span class="pat">' + esc(d.p) + '</span>' : '') + (d.exam ? '<span class="pat">' + esc(d.exam) + '</span>' : '') + '</div>';
  h += '<div style="margin-top:.8rem">' + barHTML(c, d.cards.length) + '</div>';
  h += '<p class="sub tnum" style="margin-top:.4rem">' + c.g + ' öğrendim · ' + c.y + ' kısmen · ' + c.r + ' öğrenemedim · ' + c.n + ' yeni · ' + (d.union ? 'bu klasörde ' : 'bu destede ') + c.pg + ' yeşil, ' + c.pr + ' kırmızı basış</p>';
  h += '<div class="actions">' +
    '<button class="btn primary" id="study-due"' + (due.length ? '' : ' disabled') + '>Çalış · ' + due.length + ' kart</button>' +
    '<button class="btn" id="study-all">Hepsini çalış · ' + d.cards.length + '</button>' +
    (c.r ? '<button class="btn" id="study-red">Sadece kırmızılar · ' + c.r + '</button>' : '') +
    (sg.length && acik('hepsi') ? '<button class="btn" id="study-sfk" title="Bütün kelimeleri yeşil olan cümleler · cümle cümle, karışık · ön yüzde cümledeki bilmediğin kelimeye dokununca ✗ eklenir">' + (TRUI ? 'Cümle tekrarı' : '文復習 Cümle fukushū') + ' · ' + sg.length + ' cümle</button>' : '') +
    (d.id === 'all' && acik('fk') ? '<button class="btn" id="study-rev"' + (seen.length ? '' : ' disabled') + ' title="Şimdiye kadar çalıştığın bütün kelimeler: yeşil, sarı ve kırmızı · her 20 kartın 15\'i çok yanlış yaptıkların ve uzun süredir görmediklerin, 5\'i rastgele">' + (TRUI ? 'Tekrar' : '復習 Fukushū') + ' · ' + seen.length + '</button>' : '') + (acik('yaz') && yazKartlari(d.cards).length ? '<button class="btn" id="yaz" title="Cevabı hafızandan yaz: az bildiğin kelimede okunuşu, iyi bildiğinde Türkçesinden Japoncası">Yazma · ' + yazKartlari(d.cards).length + '</button>' : '') + (acik('kaydir') && cumlesiVar(d) ? '<button class="btn" id="swipe" title="Destenin cümlelerini rastgele sırayla kaydır">Cümleleri kaydır</button>' : '') + (acik('test') ? quizBtns(d.cards) : '') + '</div>';
  h += '<p class="sub" style="margin:-.6rem 0 1.2rem">' + (prefs.more ? ROUND_MAX + ' kart cevaplayınca oturum tamamlanır; istersen listenin sonuna kadar devam edebilirsin.' : 'Her oturum en fazla ' + ROUND_MAX + ' kart; bitince ana ekrana dönersin.') + '</p>';
  h += '<ul class="words" id="words">';
  // Tüm kelimeler listesi: en çok ✗ alandan aşağı doğru (eşitler kendi sırasında)
  var list = d.id === 'all' ? d.cards.slice().sort(function (a, b) {
    var sa = stats.get(a.gk), sb = stats.get(b.gk);
    return (sb ? sb.r : 0) - (sa ? sa.r : 0);
  }) : d.cards;
  h += '</ul>' + (d.kare ? '<p><button class="btn" id="kare-del">Desteyi kaldır</button></p>' : '') + '</div>';
  app.innerHTML = h;
  parcali(document.getElementById('words'), list, kelimeSatiri, view);
  var del = document.getElementById('kare-del');
  if (del) del.addEventListener('click', function () {
    if (!confirm('Bu deste listeden kaldırılsın mı? Kelimelerdeki ilerlemen kalır.')) return;
    flushNow(); lsSet('kk.karedecks', kareList().filter(function (x) { return x.id !== d.id; })); location.reload();
  });
  document.getElementById('back').addEventListener('click', function () { go(inFolder ? { name: 'folder', f: inFolder } : { name: 'home' }); });
  document.getElementById('study-due').addEventListener('click', function () { startRound(d, due); });
  document.getElementById('study-all').addEventListener('click', function () { startRound(d, d.cards.slice()); });
  var red = document.getElementById('study-red');
  if (red) red.addEventListener('click', function () { startRound(d, d.cards.filter(function (x) { return status(x.gk) === 'r'; })); });
  var rev = document.getElementById('study-rev');
  if (rev) rev.addEventListener('click', function () { startRound(d, seen, true); });
  var sfk = document.getElementById('study-sfk');
  if (sfk) sfk.addEventListener('click', function () { startSentRound(d, sg); });
  var yzb = document.getElementById('yaz');
  if (yzb) yzb.addEventListener('click', function () { startYaz(d, d.cards); });
  var swb = document.getElementById('swipe');
  if (swb) swb.addEventListener('click', function () { startSwipe(d, view); });
  bindQuiz(function () { return d.cards; }, d.title);
}

// ---------- cümle fukushū ----------
// Yalnızca içindeki bütün kelimeleri yeşil (öğrendim) olan cümleler girer; sıra fkOrder. Oturum cümle cümle ilerler: her cümlenin
// kelimeleri (cümledeki sırasıyla) art arda gelir, ön yüzde hep o cümle gösterilir. Cümledeki diğer kelimelere dokunma
// (✗) bu oturumda ayardan bağımsız hep açıktır; ✗ alan kelime kırmızıya döner, cümle bir sonraki fukushūya girmez.
// Aynı cümle birden çok destede geçiyorsa bir kez alınır; Tatoeba (tek kelimelik ek cümleler) dahil değildir.
function sentGroups(ds) {
  var out = [], seenP = new Set();
  ds.forEach(function (d) {
    if (!d || d === TATO || !d.sents || !d.cards) return;
    var by = new Map();
    d.cards.forEach(function (c) {
      c.occ.forEach(function (oc) {
        var a = by.get(oc[0]);
        if (!a) { a = []; by.set(oc[0], a); }
        if (!a.some(function (x) { return x.c.gk === c.gk; })) a.push({ c: c, o: oc });
      });
    });
    by.forEach(function (items, si) {
      if (!items.every(function (x) { return status(x.c.gk) === 'g'; })) return;
      var p = d.sents[si].ayni;
      if (seenP.has(p)) return;
      seenP.add(p);
      out.push(items.sort(function (a, b) { return a.o[1] - b.o[1]; }));
    });
  });
  return out;
}
function startSentRound(d, groups) {
  var gs = fkOrder(groups, function (g) { return g.map(function (x) { return x.c.gk; }); }), q = [], so = [], sn = [], n = 0;
  for (var i = 0; i < gs.length; i++) {
    if (!prefs.more && q.length >= ROUND_MAX) break;
    n++;
    gs[i].forEach(function (x) { q.push(x.c); so.push(x.o); sn.push(n); });
  }
  if (!q.length) return;
  calis({ name: 'study', deck: d, queue: q, so: so, sn: sn, sk: n, goal: Math.min(ROUND_MAX, q.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: true });
}

EKRANLAR.folder = { ciz: function () { if (sade()) renderSadeFolder(); else renderFolder(); } };
EKRANLAR.deck = { ciz: function () { if (sade()) renderSadeDeck(); else renderDeck(); }, gerek: function (v) { return v.deck.kare ? ['hepsi'] : ['kartlar']; } };

export { bindDecks, cumlesiVar, deckItemHTML, kelimeSatiri, openEntry, sentGroups, startSentRound };
