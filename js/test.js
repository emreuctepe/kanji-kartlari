// Çeviri testi.
import { ROUND_MAX } from './sabitler.js';
import { app, esc, shuffle, toast } from './araclar.js';
import { cur, flushNow, record, status, unrecord } from './kayit.js';
import { prefs } from './ayarlar.js';
import { TEST, WORDS, kartOf } from './veri.js';
import { QUIZ, kartParcalari } from './yukle.js';
import { fontAttrs, fontTag, takeFont } from './yazitipi.js';
import { countsHTML, rubyW } from './cumle.js';
import { EKRANLAR, go, goBackTo, hazirla, render, view } from './ekran.js';
import { bindExs, exsHTML } from './oturum.js';

// ---------- çeviri testi ----------
// Kelimenin çevirisi beş şıktan seçilir; Türkçe ve İngilizce ayrı testlerdir. İçerik data/quiz.js'te (tools/build_quiz.js),
// içeriği olmayan kelimeler sorulmaz (düğmede hazır / toplam yazar). Cevaptan önce cümle gösterilmez ki bağlamdan bulunmasın; yazımı aynı olup okunuşu
// farklı kart varsa hangisi olduğu belli olsun diye okunuş yazılır. Doğru = 1 yeşil, yanlış ya da Bilmiyorum = 1 kırmızı
// (yeşil kelimede de 1). Önce yeşil olmayan kelimeler gelir.
var QLANG = { tr: 'Türkçe', en: 'İngilizce' }, HOMO = null;
function sameSpelling(card) {
  if (!HOMO) { HOMO = new Map(); WORDS.forEach(function (w) { HOMO.set(w.w, (HOMO.get(w.w) || 0) + 1); }); }
  return HOMO.get(card.w) > 1;
}
function quizCards(cards) { return cards.filter(function (c) { return TEST.has(c.gk); }); }

// cümlelerdeki kelimelerin kartları, kelime başına bir kez
function sentCards(list) {
  var seen = new Set(), out = [];
  list.forEach(function (e) {
    e.gks.forEach(function (gk) {
      if (seen.has(gk) || !TEST.has(gk)) return;
      for (var i = 0; i < e.ids.length; i++) { var c = kartOf(e.ids[i], gk); if (c) { seen.add(gk); out.push(c); return; } }
    });
  });
  return out;
}
function quizBtns(cards) {
  var n = quizCards(cards).length;
  return n ? Object.keys(QLANG).map(function (l) {
    return '<button class="btn" data-quiz="' + l + '" title="Kelimenin ' + QLANG[l] + ' çevirisini 5 şıktan seç · doğru 1 yeşil, yanlış 1 kırmızı">Çeviri testi: ' + QLANG[l] + ' · ' + n + (n < cards.length ? ' / ' + cards.length : '') + '</button>';
  }).join('') : '';
}
function bindQuiz(cards, title) {
  app.querySelectorAll('[data-quiz]').forEach(function (b) { b.addEventListener('click', function () { startQuiz(b.dataset.quiz, quizCards(cards()), title); }); });
}
function startQuiz(lang, cards, title) { hazirla(['test', 'kartlar'], function () { testeBasla(lang, cards, title); }); }
function testeBasla(lang, cards, title) {
  var rest = shuffle(cards.filter(function (c) { return status(c.gk) !== 'g'; }));
  var q = rest.concat(shuffle(cards.filter(function (c) { return status(c.gk) === 'g'; })));
  if (!prefs.more) q = q.slice(0, ROUND_MAX);
  if (!q.length) return;
  view.y = window.scrollY;
  go({ name: 'quiz', lang: lang, title: title, from: view, font: takeFont(), pos: 0, pick: null, shownAt: Date.now(), hist: [], g: 0, r: 0,
    queue: q.map(function (c) { return { c: c, o: shuffle(QUIZ[c.gk][lang === 'en' ? 1 : 0].map(function (_, i) { return i; })) }; }) });
}
function renderQuiz() {
  var v = view, it = v.queue[v.pos], card = it.c, opts = QUIZ[card.gk][v.lang === 'en' ? 1 : 0], done = v.pick !== null;
  var h = '<div class="study' + fontAttrs(v) + '">';
  h += '<div class="studytop"><button class="iconbtn" id="quit" aria-label="Testten çık">✕</button>' +
    '<span class="title">' + esc(v.title) + '</span><span class="muted tnum">' + (v.pos + 1) + ' / ' + v.queue.length + '</span>' +
    '<span class="spacer"></span><span class="tally"><span class="g">✓ ' + v.g + '</span><span class="r">✗ ' + v.r + '</span></span>' +
    '<button class="iconbtn" id="undo"' + (v.hist.length ? '' : ' disabled') + ' title="Son cevabı geri al" aria-label="Son cevabı geri al">↶<span class="ga"> Geri al</span></button></div>';
  h += '<div class="progress"><i style="width:' + ((v.pos + (done ? 1 : 0)) / v.queue.length * 100) + '%"></i></div>' + fontTag(v);
  h += '<div class="card quiz' + (done ? ' revealed' : '') + '"><div class="front"><div class="bigword" lang="ja">' + (done || sameSpelling(card) ? rubyW(card.w, card.r) : esc(card.w)) + '</div>' +
    (done ? '<div class="meaning">' + esc(card.m) + '</div>' + (prefs.adapt ? '' : '<div class="counts">' + countsHTML(card.gk) + '</div>') : '<div class="hint">' + QLANG[v.lang] + ' çevirisi hangisi?</div>') + '</div>';
  h += '<div class="opts" role="group" aria-label="' + QLANG[v.lang] + ' çevirisi">' + it.o.map(function (oi, i) {
    var cls = !done ? '' : oi === 0 ? ' ok' : oi === v.pick ? ' no' : ' off';
    return '<button class="opt' + cls + '" data-o="' + oi + '"' + (done ? ' disabled' : '') + '><span class="k tnum">' + (i + 1) + '</span><span' + (v.lang === 'en' ? ' lang="en"' : '') + '>' + esc(opts[oi]) + '</span>' +
      (done && oi === 0 ? '<b aria-label="doğru cevap">✓</b>' : done && oi === v.pick ? '<b aria-label="senin cevabın, yanlış">✗</b>' : '') + '</button>';
  }).join('') + '</div>' + (done ? exsHTML(card) : '') + '</div>';
  h += '<div class="answerbar one">' + (done
    ? '<button class="big reveal" id="qnext">' + (v.pos + 1 < v.queue.length ? 'Sonraki' : 'Testi bitir') + '<small class="kbd">Boşluk</small></button>'
    : '<button class="big" id="qskip">Bilmiyorum<small class="kbd">6 veya 0</small></button>') + '</div></div>';
  app.innerHTML = h;
  document.getElementById('quit').addEventListener('click', endQuiz);
  document.getElementById('undo').addEventListener('click', undoQuiz);
  if (done) { document.getElementById('qnext').addEventListener('click', nextQuiz); bindExs(); return; }
  document.getElementById('qskip').addEventListener('click', function () { pickQuiz(-1); });
  app.querySelectorAll('.opt').forEach(function (b) { b.addEventListener('click', function () { pickQuiz(+b.dataset.o); }); });
}
function pickQuiz(oi) {
  var v = view; if (v.name !== 'quiz' || v.pick !== null) return;
  var ok = oi === 0;
  var it = v.queue[v.pos];
  record(it.c, ok, Date.now() - v.shownAt, false, 1, { src: v.lang, pick: ok ? undefined : oi < 0 ? '' : QUIZ[it.c.gk][v.lang === 'en' ? 1 : 0][oi] });
  v.hist.push({ pos: v.pos, ok: ok, ev: cur.e[cur.e.length - 1] });
  if (ok) v.g++; else v.r++;
  v.pick = oi;
  v.cizince = function () { document.getElementById('qnext').focus({ preventScroll: true }); };
  render();
}
function nextQuiz() {
  var v = view; if (v.name !== 'quiz' || v.pick === null) return;
  if (v.pos + 1 >= v.queue.length) { endQuiz(); return; }
  v.pos++; v.pick = null; v.taps = {}; v.shownAt = Date.now();
  render(); window.scrollTo(0, 0);
}
function undoQuiz() {
  var v = view; if (v.name !== 'quiz' || !v.hist.length) return;
  var last = v.hist.pop();
  unrecord(last.ev);
  if (last.ok) v.g--; else v.r--;
  v.pos = last.pos; v.pick = null; v.taps = {}; v.shownAt = Date.now();
  render(); window.scrollTo(0, 0); toast('Son cevap geri alındı');
}
function endQuiz() {
  var v = view;
  flushNow(); goBackTo(v.from);
  if (v.hist.length) toast('Çeviri testi · ✓ ' + v.g + ' · ✗ ' + v.r);
}
function testTus(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  var k = e.key, v = view, onBtn = e.target.closest && e.target.closest('button, a, summary');
  if (k === 'Escape') { e.stopImmediatePropagation(); endQuiz(); }
  else if (k === 'z' || k === 'Z' || k === 'Backspace') { e.preventDefault(); undoQuiz(); }
  else if (v.pick === null && /^[1-5]$/.test(k)) { e.preventDefault(); pickQuiz(v.queue[v.pos].o[+k - 1]); }
  else if (v.pick === null && (k === '6' || k === '0')) { e.preventDefault(); pickQuiz(-1); }
  else if (v.pick !== null && (k === ' ' || k === 'Enter') && !onBtn) { e.preventDefault(); nextQuiz(); } // odaktaki düğme kendi tıklamasını yapar
}

EKRANLAR.quiz = { ciz: renderQuiz, tus: testTus, gerek: function (v) { return v.pick === null ? ['test', 'kartlar'] : kartParcalari(v.queue[v.pos].c, null, true); }, geri: endQuiz };

export { bindQuiz, quizBtns, quizCards, sentCards, startQuiz };
