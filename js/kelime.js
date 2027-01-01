// Kelime sayfası ve ortak kanjili kelimeler.
import { app, esc } from './araclar.js';
import { STATUS_TR, stats, status } from './kayit.js';
import { prefs } from './ayarlar.js';
import { EXAM_POOL, WORDS, ilkKart } from './veri.js';
import { kelimeParcalari } from './yukle.js';
import { countsHTML, rubyW } from './cumle.js';
import { EKRANLAR, go, goBackTo, view } from './ekran.js';
import { sesHTML } from './ses.js';
import { bindExs, exsHTML } from './oturum.js';

// ---------- ortak kanjili kelimeler ----------
// Kart arkasında ilk örnek cümleden sonra: kelimedeki her kanji için o kanjiyi içeren diğer kelimeler. Normalde yalnızca
// çalışılmış (en az bir ✓/✗) kelimeler; Sınav için açıkken yalnızca sınav kelimeleri, çalışılmamışlar da dahil.
// Sıra: kırmızı, sarı, yeni, yeşil. Dokununca kelime sayfası açılır (basış kaydedilmez), "Karta dön" oturuma döner.
var KW_OPEN = 6, KW_ORDER = { r: 0, y: 1, n: 2, g: 3 }, KIDX = null;
function kanjiOf(w) { return Array.from(new Set(w.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || [])); }

// hepsi: çalışılmamış kelimeler de gelir, en sonda (kaydırma modu)
function kanjiMates(k, gk, hepsi) {
  var sira = hepsi ? { r: 0, y: 1, g: 2, n: 3 } : KW_ORDER;
  if (!KIDX) {
    KIDX = new Map();
    WORDS.forEach(function (w, g) {
      if (EXAM_POOL && !EXAM_POOL.has(g)) return;
      kanjiOf(w.w).forEach(function (c) { if (!KIDX.has(c)) KIDX.set(c, []); KIDX.get(c).push(g); });
    });
  }
  return (KIDX.get(k) || []).filter(function (g) { return g !== gk && (hepsi || EXAM_POOL || stats.has(g)); })
    .map(function (g) { var s = stats.get(g); return { gk: g, st: status(g), d: s ? s.r - s.g : 0, at: s ? s.lastAt : 0 }; })
    .sort(function (a, b) { return sira[a.st] - sira[b.st] || b.d - a.d || a.at - b.at; });
}
function kanjiLinksHTML(card) {
  var rows = kanjiOf(card.w).map(function (k) {
    var l = kanjiMates(k, card.gk);
    if (!l.length) return '';
    var all = l.length <= KW_OPEN || (view.kopen && view.kopen[view.name === 'study' || view.name === 'quiz' ? view.pos + k : k]);
    return '<div class="krow"><span class="kk" lang="ja">' + k + '</span><div class="kws">' + l.map(function (x, i) {
      return '<button class="kw" data-gk="' + esc(x.gk) + '" data-k="' + k + '"' + (all || i < KW_OPEN ? '' : ' hidden') + ' title="' + STATUS_TR[x.st] + '"><i class="dot ' + x.st + '"></i><span lang="ja">' + esc(WORDS.get(x.gk).w) + '</span></button>';
    }).join('') + (all ? '' : '<button class="kmore" data-k="' + k + '">+' + (l.length - KW_OPEN) + ' daha</button>') + '</div></div>';
  }).join('');
  return rows ? '<div class="klinks"><div class="exn">Ortak kanjili ' + (EXAM_POOL ? 'sınav kelimeleri' : 'kelimeler') + '</div>' + rows + '</div>' : '';
}
function openWord(gk, via) {
  view.y = window.scrollY;
  go({ name: 'word', card: ilkKart(gk), via: via, back: view });
}

// karttan bu kelimeye kadar geçilen görünümler: [çalışma kartı, kelime, kelime, …, şimdiki]
function wordPath() {
  var p = [view];
  while (p[0].name === 'word') p.unshift(p[0].back);
  return p;
}

// adımlar satranç notasyonu gibi tek satırda: 1 小学校  2 小説  3 説明; kelimeye hangi kanjiden geçildiği o kanjinin
// renginden anlaşılır. Adıma dokununca oraya dönülür, sonrası silinir. Uzayınca şerit yana kayar, son adım görünür.
function pathHTML(path) {
  return '<nav class="wpath" aria-label="Geçtiğin kelimeler"><ol>' + path.map(function (x, i) {
    var w = esc(x.name === 'ara' ? 'Ara' : x.name === 'swipe' ? x.list[x.pos].p.slice(0, 6) + '…' : (x.card || x.queue[x.pos]).w), on = x === view;
    if (x.via) w = w.replace(x.via, '<b>' + x.via + '</b>');
    return '<li><button class="ps' + (on ? ' on" aria-current="step' : '') + '" data-i="' + i + '" title="' + (on ? 'Şu anki kelime' : i ? 'Bu kelimeye dön' : 'Karta dön') + '">' +
      '<span class="pn tnum">' + (i + 1) + '</span><span lang="ja">' + w + '</span></button></li>';
  }).join('') + '</ol></nav>';
}
function bindPath(path) {
  var wp = app.querySelector('.wpath');
  var fade = function () { // yalnızca devamı olan kenar solar
    wp.classList.toggle('fl', wp.scrollLeft > 2);
    wp.classList.toggle('fr', wp.scrollLeft + wp.clientWidth < wp.scrollWidth - 2);
  };
  wp.scrollLeft = wp.scrollWidth; fade();
  wp.addEventListener('scroll', fade, { passive: true });
  wp.addEventListener('wheel', function (e) { // fare tekerleği şeridi yana kaydırır
    if (wp.scrollWidth <= wp.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); wp.scrollLeft += e.deltaY;
  }, { passive: false });
  wp.querySelectorAll('.ps:not(.on)').forEach(function (b) { b.addEventListener('click', function () { goBackTo(path[+b.dataset.i]); }); });
}
function renderWord() {
  var c = view.card, path = wordPath();
  app.innerHTML = '<div class="wrap wordpage"><div class="wordnav"><button class="back" id="tocard" aria-label="Karta dön" title="Karta dön">←</button>' + pathHTML(path) + '</div>' +
    '<div class="front"><div class="bigword" lang="ja">' + rubyW(c.w, c.r) + '</div><div class="answer"><div class="meaning">' + esc(c.m) + '</div>' +
    (prefs.adapt ? '' : '<div class="counts">' + countsHTML(c.gk) + sesHTML(c.r, 'Kelimeyi seslendir') + '</div>') + '</div></div>' + exsHTML(c) + '</div>';
  document.getElementById('tocard').addEventListener('click', function () { goBackTo(path[0]); });
  bindPath(path);
  bindExs();
}
function kelimeTus(e) { if (e.key === 'Escape') { e.stopImmediatePropagation(); goBackTo(view.back); } }

EKRANLAR.word = { ciz: renderWord, tus: kelimeTus, gerek: function (v) { return kelimeParcalari(v.card.gk); }, geri: function () { goBackTo(view.back); } };

export { KW_OPEN, kanjiLinksHTML, kanjiMates, kanjiOf, openWord };
