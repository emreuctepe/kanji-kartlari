// Bağlamda oku.
import { app, esc, plainOf } from './araclar.js';
import { TATO, deckById } from './veri.js';
import { parcalari } from './yukle.js';
import { furiHTML, trHTML } from './cumle.js';
import { EKRANLAR, go, view } from './ekran.js';

// ---------- bağlamda oku ----------
// Karttaki örnek cümlenin etiketine (ör. 第12回 · 7. cümle ↗) dokununca o cümlenin asıl destesi sırayla açılır,
// cümle vurgulanır; "← Karta dön" çalışma oturumuna kaldığı yerden döner. Ayar: Bağlamda oku (prefs.ctxlink).
function ctxSrc(d, si) {
  var s = d.sents[si];
  if (s.src) return s.src;            // Dilbilgisi uygulaması ve Kanji Kare: cümlenin asıl destesi
  if (d.kare) return null;
  if (d.hidden) return null;         // sınav modunda yerine sınav cümleleri gelen deste
  if (d === TATO || s.tid) return null; // Tatoeba: tek cümle, bağlamı yok
  return [d.id, si];
}
function openRead(id, si) {
  var back = view.name === 'study' || view.name === 'quiz' || view.name === 'word' || view.name === 'favs' ? view : null;
  if (back) back.y = window.scrollY;
  go({ name: 'read', deck: deckById(id), at: si, back: back, open: new Set([si]), cizince: function () {
    var el = document.getElementById('rd-' + si);
    if (el) el.scrollIntoView({ block: 'center' });
  } });
}
function readInner(s, open) {
  return '<span class="ja" lang="ja"><span class="rn tnum">' + s.n + '</span>' + (open ? furiHTML(s.g, 0, 0) : esc(plainOf(s.g))) + '</span><span></span>' +
    (open ? trHTML(s, 'span') : '');
}
function renderRead() {
  var v = view, d = v.deck;
  var h = '<div class="wrap">';
  h += '<button class="back" id="back">← ' + (v.back ? (v.back.name === 'favs' ? 'Beğendiklerim' : v.back.name === 'word' ? 'Kelimeye dön' : 'Karta dön') : 'Bölümler') + '</button>';
  h += '<div class="deckhead"><h1>' + esc(d.title) + '</h1><span class="muted tnum">' + d.sents.length + ' cümle · dokun: furigana ve çeviri</span>' + (d.p ? '<span class="pat">' + esc(d.p) + '</span>' : '') + '</div>';
  h += '<ul class="sents rd">' + d.sents.map(function (s, i) {
    var open = v.open.has(i);
    return '<li><div class="sent' + (open ? ' open' : '') + (i === v.at ? ' hit' : '') + '" id="rd-' + i + '" role="button" tabindex="0" aria-expanded="' + open + '" data-i="' + i + '">' + readInner(s, open) + '</div></li>';
  }).join('') + '</ul></div>';
  app.innerHTML = h;
  document.getElementById('back').addEventListener('click', readBack);
  app.querySelector('.rd').addEventListener('click', function (e) {
    var el = e.target.closest('.sent'); if (!el) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) return;
    var i = +el.dataset.i, open = !v.open.has(i);
    if (open) v.open.add(i); else v.open.delete(i);
    el.classList.toggle('open', open); el.setAttribute('aria-expanded', open);
    el.innerHTML = readInner(d.sents[i], open);
  });
}
function readBack() {
  var b = view.back;
  if (!b) { go({ name: 'home' }); return; }
  go(b); window.scrollTo(0, b.y || 0);
}
function okuTus(e) { if (e.key === 'Escape') { e.stopImmediatePropagation(); readBack(); } }

EKRANLAR.read = { ciz: renderRead, tus: okuTus, gerek: function (v) { return ['kartlar'].concat(parcalari(v.deck.cno)); }, geri: readBack };

export { ctxSrc, openRead };
