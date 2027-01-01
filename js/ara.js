// Kelime arama: kanji, kana ya da Türkçe. Sonuca dokununca kelime sayfası açılır, basış kaydedilmez.
import { app, esc, norm } from './araclar.js';
import { parcali } from './parcali.js';
import { status } from './kayit.js';
import { KELIME } from './veri.js';
import { rubyW } from './cumle.js';
import { EKRANLAR, go, view } from './ekran.js';
import { openWord } from './kelime.js';

var DIZIN = null;
function dizinKur() { return DIZIN || (DIZIN = KELIME.map(function (k) { return { k: k, w: norm(k.w), r: norm(k.r), m: norm(k.m) }; })); }
// sıra: birebir aynı, yazımı ya da okunuşu böyle başlayan, anlamı bu kelimeyle başlayan, içinde geçen; kısa kelime önce
function bul(q) {
  var t = norm(q).trim(); if (!t) return [];
  var out = [];
  dizinKur().forEach(function (x) {
    var p = x.w === t || x.r === t ? 0 : x.w.indexOf(t) === 0 || x.r.indexOf(t) === 0 ? 2 : x.w.indexOf(t) > 0 || x.r.indexOf(t) > 0 ? 4 : 9, i = x.m.indexOf(t);
    if (i >= 0) { var bas = i === 0 || !/[\p{L}]/u.test(x.m[i - 1]), son = !/[\p{L}]/u.test(x.m[i + t.length] || ' '); p = Math.min(p, bas && son ? 1 : bas ? 3 : 5); }
    if (p < 9) out.push({ k: x.k, p: p });
  });
  return out.sort(function (a, b) { return a.p - b.p || a.k.w.length - b.k.w.length || a.k.i - b.k.i; }).map(function (x) { return x.k; });
}
function satir(k) {
  return '<li><button class="sonuc" data-gk="' + esc(k.gk) + '"><i class="dot ' + status(k.gk) + '"></i><span class="wm"><span class="w" lang="ja">' + rubyW(k.w, k.r) + '</span><span class="m">' + esc(k.m) + '</span></span></button></li>';
}
function renderAra() {
  var v = view;
  app.innerHTML = '<div class="wrap ara"><button class="back" id="back">← ' + (v.back && v.back.name !== 'home' ? 'Geri' : 'Bölümler') + '</button><div class="deckhead"><h1>Kelime ara</h1></div>' +
    '<div class="sfind"><input type="search" id="aq" value="' + esc(v.q || '') + '" placeholder="Kanji, kana ya da Türkçe" aria-label="Kelime ara" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div>' +
    '<p class="sub tnum" id="asay" aria-live="polite"></p><ul class="words" id="asonuc"></ul></div>';
  var q = document.getElementById('aq'), ul = document.getElementById('asonuc'), z = 0;
  function doldur() {
    var l = bul(q.value);
    document.getElementById('asay').textContent = !q.value.trim() ? KELIME.length + ' kelimenin içinde arar.' : l.length ? l.length + ' kelime' : 'Bu aramayla kelime yok.';
    parcali(ul, l, satir, v);
  }
  q.addEventListener('input', function () { clearTimeout(z); z = setTimeout(function () { v.q = q.value; v.kac = 0; doldur(); }, 90); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') q.blur(); });
  ul.addEventListener('click', function (e) { var b = e.target.closest('.sonuc'); if (b) openWord(b.dataset.gk); });
  document.getElementById('back').addEventListener('click', function () { go(v.back || { name: 'home' }); });
  doldur(); if (!v.q) q.focus({ preventScroll: true });
}
EKRANLAR.ara = { ciz: renderAra, gerek: function () { return ['kartlar']; } };
