// Seviye: nereden başlanacağı. Kişi kendisi seçer ya da 20 kelimelik kısa testle ölçülür. Test basış kaydetmez; yalnız başlangıç grubunu seçer
// (kk.yol.grup, tanıtım yoksa kk.seviye). Böylece bilinen seviyelerin kelimeleri "yeni" diye önüne gelmez.
import { lsSet } from './depo.js';
import { app, esc, shuffle } from './araclar.js';
import { yolAktif, yolBitir, yolYaz } from './yol.js';
import { prefsKur } from './ayarlar.js';
import { TEST } from './veri.js';
import { QUIZ } from './yukle.js';
import { FOLDERS } from './klasorler.js';
import { EKRANLAR, go, hazirla, render, view } from './ekran.js';

// grup: klasör, test: bu seviyeden kaç soru
var SEVIYELER = [
  { grup: 'jl45', ad: 'Yeni başlıyorum', ne: 'N5–N4', bas: 'N5–N4', soru: 7 },
  { grup: 'jl3', ad: 'Temelim var', ne: 'N4\'ü bitirdim, N3\'ten başlayayım', bas: 'N3', soru: 7 },
  { grup: 'jl2', ad: 'Orta düzeydeyim', ne: 'N3 rahat, N2\'den başlayayım', bas: 'N2', soru: 6 },
  { grup: 'kic', ad: 'İleri düzeydeyim', ne: 'N2\'yi bitirdim, bağlam içinde çalışayım', bas: 'Bağlam içinde kanji', soru: 0 }
];
function grupSec(grup) {
  if (yolAktif()) yolYaz({ grup: grup }); else lsSet('kk.seviye', grup);
  go({ name: 'home' });
}

function renderSeviye() {
  app.innerHTML = '<div class="wrap seviye"><div class="deckhead"><h1>Nereden başlayalım?</h1></div><p class="sub">Sonradan değiştirebilirsin. Bütün desteler yine dursun, yalnız başlangıç yerini seçiyorsun.</p>' +
    '<ul class="secim">' + SEVIYELER.filter(function (s) { return FOLDERS[s.grup]; }).map(function (s) { return '<li><button data-grup="' + s.grup + '"><b>' + s.ad + '</b><span>' + esc(s.ne) + '</span></button></li>'; }).join('') +
    '<li><button id="olc"><b>Emin değilim, ölç</b><span>20 kelimelik kısa test, yaklaşık 2 dakika</span></button></li></ul>' +
    '<p class="actions"><button class="btn" id="yol-ac">' + (yolAktif() ? 'Tanıtımı geç, her şeyi aç' : 'Vazgeç') + '</button></p></div>';
  app.querySelectorAll('[data-grup]').forEach(function (b) { b.addEventListener('click', function () { grupSec(b.dataset.grup); }); });
  document.getElementById('olc').addEventListener('click', function () { hazirla(['test', 'kartlar'], testBasla); });
  document.getElementById('yol-ac').addEventListener('click', function () { if (yolAktif()) { yolBitir(); prefsKur(); } go({ name: 'home' }); });
}
function testBasla() {
  var sorular = [];
  SEVIYELER.forEach(function (s, i) {
    if (!s.soru) return;
    var onceki = new Set(SEVIYELER.slice(0, i).reduce(function (a, x) { return a.concat(FOLDERS[x.grup] ? FOLDERS[x.grup].gks : []); }, []));
    shuffle(FOLDERS[s.grup].gks.filter(function (gk) { return TEST.has(gk) && !onceki.has(gk); })).slice(0, s.soru)
      .forEach(function (gk) { sorular.push({ gk: gk, s: i, o: shuffle(QUIZ[gk][0].map(function (_, k) { return k; })) }); });
  });
  go({ name: 'seviyetest', sorular: sorular, pos: 0, dogru: SEVIYELER.map(function () { return 0; }) });
}
// bir seviyeyi biliyor sayılmak için sorularının en az %70'i; ilk takıldığı seviyeden başlar
function sonuc(dogru) {
  for (var i = 0; i < SEVIYELER.length; i++) if (!SEVIYELER[i].soru || dogru[i] / SEVIYELER[i].soru < .7) return i;
  return SEVIYELER.length - 1;
}
function renderSeviyeTest() {
  var v = view, x = v.sorular[v.pos];
  if (!x) {
    var i = sonuc(v.dogru), s = SEVIYELER[i], top = v.dogru.reduce(function (a, b) { return a + b; }, 0);
    app.innerHTML = '<div class="wrap seviye"><div class="deckhead"><h1>' + s.bas + ' ile başla</h1></div><p class="sub">' + v.sorular.length + ' kelimeden ' + top + ' tanesini bildin. Daha kolay ya da zor istersen seviyeyi kendin seç.</p>' +
      '<p class="actions"><button class="btn primary" id="tamam">Buradan başla</button><button class="btn" id="sec">Kendim seçeyim</button></p></div>';
    document.getElementById('tamam').addEventListener('click', function () { grupSec(s.grup); });
    document.getElementById('sec').addEventListener('click', function () { go({ name: 'seviye' }); });
    return;
  }
  var opts = QUIZ[x.gk][0];
  app.innerHTML = '<div class="study"><div class="studytop"><button class="iconbtn" id="quit" aria-label="Testten çık">✕</button><span class="muted tnum">' + (v.pos + 1) + ' / ' + v.sorular.length + '</span><span class="spacer"></span></div>' +
    '<div class="progress"><i style="width:' + (v.pos / v.sorular.length * 100) + '%"></i></div>' +
    '<div class="card quiz"><div class="front"><div class="bigword" lang="ja">' + esc(x.gk.split('|')[0]) + '</div></div><div class="opts" role="group" aria-label="Türkçesi">' +
    x.o.map(function (o, k) { return '<button class="opt" data-o="' + o + '"><span class="k tnum">' + (k + 1) + '</span><span>' + esc(opts[o]) + '</span></button>'; }).join('') + '</div></div>' +
    '<div class="answerbar one"><button class="big" id="qskip">Bilmiyorum</button></div></div>';
  function sec(o) { if (o === 0) v.dogru[x.s]++; v.pos++; render(); window.scrollTo(0, 0); }
  app.querySelectorAll('.opt').forEach(function (b) { b.addEventListener('click', function () { sec(+b.dataset.o); }); });
  document.getElementById('qskip').addEventListener('click', function () { sec(-1); });
  document.getElementById('quit').addEventListener('click', function () { go({ name: 'seviye' }); });
}
EKRANLAR.seviye = { ciz: renderSeviye };
EKRANLAR.seviyetest = { ciz: renderSeviyeTest, gerek: function () { return ['test', 'kartlar']; }, geri: function () { go({ name: 'seviye' }); },
  tus: function (e) { var b = /^[1-5]$/.test(e.key) ? app.querySelectorAll('.opt')[e.key - 1] : e.key === '0' || e.key === '6' ? document.getElementById('qskip') : null; if (b) { e.preventDefault(); b.click(); } } };
