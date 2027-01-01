// Kaydırma modu.
import { app, esc, hashOf, plainOf, shuffle, toast } from './araclar.js';
import { STATUS_TR, lsGet, lsSet, status } from './kayit.js';
import { prefs, savePrefs } from './ayarlar.js';
import { CARD, SENTS, WORDS, deckById } from './veri.js';
import { furiHTML, trHTML } from './cumle.js';
import { EKRANLAR, go, goBackTo, view } from './ekran.js';
import { GAP_CAP } from './gunluk.js';
import { SENT_BY_P, SFAVS, toggleSfav } from './begeni.js';
import { KW_OPEN, kanjiMates, kanjiOf, openWord } from './kelime.js';

// ---------- kaydırma modu ----------
// Tam ekran, dikey kaydırılan rastgele cümleler. Önde yalnızca cümle; dokununca arkası: furigana, çeviri, kelimeler ve ortak
// kanjili kelimeler. Kelimeye dokununca kelime sayfası açılır, geri dönünce aynı cümlede kalınır. Basış kaydedilmez
// (Adaptif furigana açıksa arkadaki cümlede kelimeye dokunmak her yerdeki gibi ✗ ekler).
// kk.sanla: { "düz cümle metni": [1 anladım | -1 anlamadım, an, üst üste kaç kez anlaşıldı] }. Anlaşılan cümle ANLA_GUN gün çıkmaz,
// her yeniden anlaşılışta süre ikiye katlanır; anlaşılmayan ANLAMA_GUN gün sonra, her üç cümleden birinde öncelikle döner.
// Kelimelerin rengine dokunmaz. ★ Beğendiklerim'e ekler (kk.sfavs). JSON indir/yükle ile taşınır.
var ANLA_GUN = 30, ANLAMA_GUN = 2, GUN = 86400000;
var SANLA = lsGet('kk.sanla', {});
function saveSanla() { if (!lsSet('kk.sanla', SANLA)) toast('Kayıt alanı doldu.'); }
function sentDue(p) { var x = SANLA[p]; return !x || Date.now() >= x[1] + GUN * (x[0] > 0 ? ANLA_GUN * Math.pow(2, Math.min(5, (x[2] || 1) - 1)) : ANLAMA_GUN); }

// Kaydırırken geçen süre günlük süreye eklenir (prefs.swSure). kk.kaysure: [[baş, son], …] saniye; iki hareket arası GAP_CAP'i
// geçerse mola sayılır ve kartlardaki gibi en fazla GAP_CAP eklenir. giris: ekran yeni açıldı, öncesi sayılmaz.
function swTick(giris) {
  if (!prefs.swSure) return;
  var l = lsGet('kk.kaysure', []), s = l[l.length - 1], n = Math.floor(Date.now() / 1000), cap = GAP_CAP / 1000;
  if (s && n < s[1]) return;
  if (s && n - s[1] <= cap) s[1] = n; else l.push([giris ? n : n - cap, n]);
  lsSet('kk.kaysure', l);
}
function addKaysure(gelen) {
  var l = lsGet('kk.kaysure', []).concat(gelen.filter(function (x) { return Array.isArray(x) && x[0] > 0 && x[1] >= x[0] && x[1] - x[0] < 86400; })), out = [];
  l.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) {
    var s = out[out.length - 1];
    if (s && x[0] <= s[1]) s[1] = Math.max(s[1], x[1]); else out.push([x[0], x[1]]);
  });
  lsSet('kk.kaysure', out);
}

// Konular: data/konular.js cümle özeti -> konu; orada olmayan cümle Genel (z)
var KONULAR = [['o', 'Okul, dil ve bilim'], ['i', 'İş ve para'], ['a', 'Aile ve arkadaşlar'], ['y', 'Yemek'], ['e', 'Ev ve günlük hayat'], ['s', 'Sağlık'], ['g', 'Yol ve gezi'],
  ['d', 'Doğa ve hava'], ['p', 'Spor ve eğlence'], ['t', 'Toplum ve haberler'], ['k', 'Edebiyat, tarih ve sanat'], ['u', 'Duygu ve düşünce'], ['z', 'Genel']];
var konuMap = null;
function konuOf(e) {
  if (!konuMap) {
    konuMap = new Map();
    Object.keys(window.KONU || {}).forEach(function (k) { KONU[k].split(' ').forEach(function (h) { konuMap.set(h, (konuMap.get(h) || '') + k); }); });
  }
  if (!e.konu) e.konu = konuMap.get(hashOf(e.p)) || 'z';
  return e.konu;
}
function konuPool(sec) { return sec.length ? SENTS.filter(function (e) { return sec.some(function (k) { return konuOf(e).indexOf(k) >= 0; }); }) : SENTS; }

// konu seçimi: hiçbiri seçili değilse Karışık (bütün cümleler); seçim prefs.konu içinde kalır
function renderKonu() {
  var say = {}; SENTS.forEach(function (e) { konuOf(e).split('').forEach(function (k) { say[k] = (say[k] || 0) + 1; }); });
  var sec = (prefs.konu || []).filter(function (k) { return say[k]; }), v = view;
  app.innerHTML = '<div class="wrap konu"><button class="back" id="back">← Bölümler</button><div class="deckhead"><h1>Kaydır</h1></div><p class="sub" id="konu-ne">Bir ya da birkaç konu seç.</p>' +
    '<div class="konular" role="group" aria-labelledby="konu-ne"><button class="konu-b" data-k="">Karışık<span class="tnum">' + SENTS.length + '</span></button>' +
    KONULAR.filter(function (x) { return say[x[0]]; }).map(function (x) { return '<button class="konu-b" data-k="' + x[0] + '">' + x[1] + '<span class="tnum">' + say[x[0]] + '</span></button>'; }).join('') +
    '</div><div class="konu-alt"><button class="btn primary" id="konu-go"></button></div></div>';
  var btns = app.querySelectorAll('.konu-b'), git = document.getElementById('konu-go');
  function ciz() {
    btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k ? sec.indexOf(b.dataset.k) >= 0 : !sec.length); });
    git.textContent = 'Başla · ' + konuPool(sec).length + ' cümle';
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.k, i = sec.indexOf(k);
      if (!k) sec = []; else if (i >= 0) sec.splice(i, 1); else sec.push(k);
      prefs.konu = sec; savePrefs(); ciz();
    });
  });
  ciz();
  document.getElementById('back').addEventListener('click', function () { goBackTo(v.back); });
  git.addEventListener('click', function () { startSwipe(null, v, konuPool(sec)); });
}
function swipePool(d) {
  if (!d || d.id === 'all') return SENTS;
  var seen = new Set(), out = [];
  (d.ids ? d.ids.map(deckById) : [d]).forEach(function (x) {
    x.sents.forEach(function (s) { var e = SENT_BY_P.get(plainOf(s.g)); if (e && !seen.has(e)) { seen.add(e); out.push(e); } });
  });
  return out;
}
function startSwipe(d, back, pool) {
  view.y = window.scrollY;
  go({ name: 'swipe', pool: pool || swipePool(d), back: back, list: [], bag: [], pos: 0, flip: {}, top: {}, oy: {}, once: {} });
}

// sıradaki cümle: vakti gelmemişler çıkmaz, torba bitene kadar tekrar yok; her üçüncü sırada vakti gelmiş bir anlaşılmayan
function swipeNext(v) {
  var last = v.list.slice(-30), ok = function (e) { return v.hepsi || !v.oy[e.p] && sentDue(e.p); };
  if (v.list.length % 3 === 2) {
    var zor = v.pool.filter(function (e) { return SANLA[e.p] && SANLA[e.p][0] < 0 && ok(e) && last.indexOf(e) < 0; });
    if (zor.length) return zor[Math.floor(Math.random() * zor.length)];
  }
  for (var tur = 0; tur < 2; tur++) {
    while (v.bag.length) { var e = v.bag.pop(); if (ok(e) && last.indexOf(e) < 0) return e; }
    v.bag = shuffle(v.pool.filter(ok));
    if (v.bag.length <= last.length) last = v.bag.length > 1 ? last.slice(-1) : [];
  }
  return v.bag.pop() || null;
}

// ✓/✗ yalnızca bu açılışta verilen cevabı gösterir (v.oy); önceki cevap v.once'de durur, geri alınca o döner
// 知 yalnız arka yüzde görünür (view.bil): açıkken cümledeki kelimeye dokunmak ✗ yerine ✓ ekler; akış kapanınca sıfırlanır.
// Dokunarak geçme açıkken (prefs.swTap) kart çevirme de burada bir düğmedir
function railHTML(e, i) {
  var r = view.oy[e.p] || 0, s = !!SFAVS[e.p];
  return '<button class="swb bil" data-act="bil" lang="ja" aria-pressed="' + !!view.bil + '" aria-label="Bildiklerimi işaretle" title="Bildiklerimi işaretle: açıkken cümlede dokunduğun kelimeye kırmızı yerine yeşil eklenir">知</button>' +
    (prefs.swTap ? '<button class="swb cevir" data-act="cevir" aria-pressed="' + !!view.flip[i] + '" aria-label="Çevir" title="Çevir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h13l-4-4M20 15H7l4 4"/></svg></button>' : '') +
    '<button class="swb up" data-act="up" aria-pressed="' + (r > 0) + '" aria-label="Anladım" title="Anladım: uzun süre çıkmaz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>' +
    '<button class="swb down" data-act="down" aria-pressed="' + (r < 0) + '" aria-label="Anlamadım" title="Anlamadım: birkaç gün sonra yeniden gelir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>' +
    '<button class="swb star" data-act="star" aria-pressed="' + s + '" aria-label="Beğendiklerime ekle" title="Beğendiklerime ekle">' + (s ? '★' : '☆') + '</button>';
}

// cümledeki kelimeler, cümledeki sırasıyla
function sentWords(e) {
  var at = {};
  e.ids.forEach(function (id) {
    deckById(id).cards.forEach(function (c) {
      if (e.gks.indexOf(c.gk) < 0 || c.gk in at) return;
      c.occ.forEach(function (oc) { if (!(c.gk in at) && plainOf(c.deck.sents[oc[0]].g) === e.p) at[c.gk] = oc[1]; });
    });
  });
  return e.gks.slice().sort(function (a, b) { return (at[a] || 0) - (at[b] || 0); });
}
function swipeBack(e) {
  return swJa() + furiHTML(e.g, 0, 0) + '</p>' + trHTML(e, 'p') +
    '<ul class="sww">' + sentWords(e).map(function (gk) {
      var w = WORDS.get(gk), c = CARD.get(w.decks[0] + '/' + gk);
      return '<li><button class="sww-w" data-gk="' + esc(gk) + '"><i class="dot ' + status(gk) + '" title="' + STATUS_TR[status(gk)] + '"></i><b lang="ja">' + esc(c.w) + '</b> <span class="r" lang="ja">' + esc(c.r) + '</span> <span class="m">' + esc(c.m) + '</span></button>' +
        kanjiOf(c.w).map(function (k) {
          var l = kanjiMates(k, gk, true);
          return l.length ? '<div class="krow"><span class="kk" lang="ja">' + k + '</span><div class="kws">' + l.map(function (x, i) {
            return '<button class="kw" data-gk="' + esc(x.gk) + '" data-k="' + k + '"' + (i < KW_OPEN ? '' : ' hidden') + ' title="' + STATUS_TR[x.st] + '"><i class="dot ' + x.st + '"></i><span lang="ja">' + esc(WORDS.get(x.gk).w) + '</span></button>';
          }).join('') + (l.length > KW_OPEN ? '<button class="kmore">+' + (l.length - KW_OPEN) + ' daha</button>' : '') + '</div></div>' : '';
        }).join('') + '</li>';
    }).join('') + '</ul>';
}

// dikey yazı (縦書き): kaydırma ekranının kendi düğmesi; hiç dokunulmadıysa genel Dikey ayarına uyar
function swTate() { return prefs.swTate === undefined ? prefs.tate : prefs.swTate; }
function swJa() { return '<p class="ja' + (swTate() ? ' tate' : '') + '" lang="ja">'; }
function swipeCard(v, i) {
  var e = v.list[i], on = v.flip[i];
  return '<section class="swc' + (on ? ' on' : '') + '" data-i="' + i + '"><div class="swi">' + (on ? swipeBack(e) : swJa() + esc(e.p) + '</p>') + '</div><div class="rail">' + railHTML(e, i) + '</div></section>';
}

// ön yüzdeki cümle ekrana sığmıyorsa punto sığana kadar küçülür (en az SIG_MIN px); o da yetmezse kayar
var SIG_MIN = 20;
function swSigdir(feed) { Array.prototype.forEach.call(feed.children, swSigdirTek); }
function swSigdirTek(sec) {
  var j = !sec.classList.contains('on') && sec.querySelector('.ja'); if (!j) return;
  var box = j.parentNode, tasar = function () { return j.classList.contains('tate') ? j.scrollWidth > j.clientWidth + 1 : box.scrollHeight > box.clientHeight + 1; };
  j.style.fontSize = '';
  for (var px = parseFloat(getComputedStyle(j).fontSize); tasar() && px > SIG_MIN;) j.style.fontSize = (px = Math.max(SIG_MIN, px * .94)) + 'px';
}
window.addEventListener('resize', function () { var f = view.name === 'swipe' && document.getElementById('feed'); if (f) swSigdir(f); });
function swipeMore(v, feed) {
  var h = '';
  while (v.list.length < v.pos + 6) {
    var e = swipeNext(v); if (!e) break;
    v.list.push(e); h += swipeCard(v, v.list.length - 1);
  }
  if (!h) return;
  var n = feed.children.length; feed.insertAdjacentHTML('beforeend', h);
  for (; n < feed.children.length; n++) swSigdirTek(feed.children[n]);
}
function swipeFlip(sec) {
  var v = view, i = +sec.dataset.i, box = sec.querySelector('.swi');
  if (v.flip[i]) delete v.flip[i]; else v.flip[i] = true;
  sec.classList.toggle('on', !!v.flip[i]);
  box.innerHTML = v.flip[i] ? swipeBack(v.list[i]) : swJa() + esc(v.list[i].p) + '</p>';
  box.scrollTop = 0; swSigdirTek(sec);
  var c = sec.querySelector('.cevir'); if (c) c.setAttribute('aria-pressed', !!v.flip[i]);
  swTick();
}

// dokunarak geçiş: kitap sayfası gibi, bekletmeden; art arda dokunuşlar kaybolmaz
function swipePage(i) {
  var v = view, feed = document.getElementById('feed'), sec = feed.children[i]; if (!sec) return;
  v.pos = i; feed.scrollTo({ top: sec.offsetTop, behavior: 'auto' }); swipeMore(v, feed);
}
function swipeGo(n) {
  var feed = document.getElementById('feed'), sec = feed.children[Math.max(0, view.pos + n)];
  if (sec) feed.scrollTo({ top: sec.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function swipeRate(sec, act) {
  var v = view, i = +sec.dataset.i, p = v.list[i].p;
  if (act === 'star') { if (!toggleSfav(p)) return; }
  else {
    var r = act === 'up' ? 1 : -1;
    if (!(p in v.once)) v.once[p] = SANLA[p] || null;
    var o = v.once[p];
    if (v.oy[p] === r) { delete v.oy[p]; if (o) SANLA[p] = o; else delete SANLA[p]; }
    else { v.oy[p] = r; SANLA[p] = r > 0 ? [1, Date.now(), o && o[0] > 0 ? (o[2] || 1) + 1 : 1] : [-1, Date.now()]; }
    saveSanla();
  }
  // aynı cümle akışta iki kez olabilir: hepsinin düğmeleri yenilenir
  app.querySelectorAll('.swc').forEach(function (s) {
    if (v.list[+s.dataset.i].p !== p) return;
    var tmp = document.createElement('div'); tmp.innerHTML = railHTML(v.list[i], +s.dataset.i);
    s.querySelectorAll('.swb').forEach(function (b, k) { b.setAttribute('aria-pressed', tmp.children[k].getAttribute('aria-pressed')); if (b.dataset.act === 'star') b.textContent = tmp.children[k].textContent; });
  });
  if (act !== 'star' && v.oy[p] && i === v.pos) setTimeout(function () { if (view === v && v.pos === i) swipeGo(1); }, 220);
}
function swipeBil() {
  var v = view; v.bil = !v.bil;
  app.querySelectorAll('.swb.bil').forEach(function (b) { b.setAttribute('aria-pressed', v.bil); });
  // adaptif furigana kapalıyken kelimeler yalnız bu kip açıkken dokunulabilir
  if (!prefs.adapt) app.querySelectorAll('.swc.on').forEach(function (s) { s.querySelector('.ja').outerHTML = swJa() + furiHTML(v.list[+s.dataset.i].g, 0, 0) + '</p>'; });
  toast(v.bil ? 'Dokunduğun kelimeye yeşil eklenir' : prefs.adapt ? 'Dokunduğun kelimeye kırmızı eklenir' : 'Kelime işaretleme kapandı');
}
function swipeExit() { swTick(); goBackTo(view.back); }
function renderSwipe() {
  var v = view;
  app.innerHTML = '<div class="swipe"><button class="swx" id="swx" aria-label="Kapat" title="Kapat">✕</button><button class="swx swt" id="swt" lang="ja" aria-pressed="' + !!swTate() + '" aria-label="Dikey yazı" title="Dikey yazı">縦</button><div class="feed" id="feed" tabindex="-1">' + v.list.map(function (_, i) { return swipeCard(v, i); }).join('') + '</div></div>';
  var feed = document.getElementById('feed');
  document.getElementById('swx').addEventListener('click', swipeExit);
  document.getElementById('swt').addEventListener('click', function () { prefs.swTate = !swTate(); savePrefs(); v.top = {}; renderSwipe(); });
  swipeMore(v, feed);
  if (!v.list.length) {
    feed.innerHTML = '<section class="swc"><div class="swi"><p class="muted">Buradaki cümleler şimdilik bitti; vakti gelince yeniden çıkarlar.</p><button class="btn" id="swall" style="margin-top:.8rem">Yine de göster</button></div></section>';
    document.getElementById('swall').addEventListener('click', function () { v.hepsi = true; renderSwipe(); });
    return;
  }
  swSigdir(feed);
  swTick(true);
  feed.scrollTop = feed.children[v.pos].offsetTop;
  var box = feed.children[v.pos].querySelector('.swi'); box.scrollTop = v.top[v.pos] || 0;
  feed.focus({ preventScroll: true });
  feed.addEventListener('scroll', function () {
    if (view !== v || !feed.clientHeight) return;
    var i = Math.round(feed.scrollTop / feed.clientHeight);
    if (i !== v.pos) { v.pos = i; swTick(); swipeMore(v, feed); }
  }, { passive: true });
  feed.addEventListener('click', function (ev) {
    var sec = ev.target.closest('.swc'), b = ev.target.closest('button'); if (!sec) return;
    swTick();
    if (b && b.dataset.act === 'cevir') { swipeFlip(sec); return; }
    if (b && b.dataset.act === 'bil') { swipeBil(); return; }
    if (b && b.dataset.act) { swipeRate(sec, b.dataset.act); return; }
    if (b && b.classList.contains('kmore')) {
      var hid = b.parentNode.querySelectorAll('.kw[hidden]');
      for (var i = 0; i < Math.min(12, hid.length); i++) hid[i].hidden = false;
      if (hid.length > 12) b.textContent = '+' + (hid.length - 12) + ' daha'; else b.remove();
      return;
    }
    if (b) { v.pos = +sec.dataset.i; v.top[v.pos] = sec.querySelector('.swi').scrollTop; openWord(b.dataset.gk, b.dataset.k); return; }
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && sec.contains(sel.anchorNode)) return; // metin seçerken çevrilmesin
    if (!prefs.swTap) { swipeFlip(sec); return; }
    if (ev.target.closest('.rail')) return; // düğmelerin arasına değen parmak sayfa çevirmesin
    var r = sec.getBoundingClientRect();
    swipePage(+sec.dataset.i + (ev.clientX - r.left < r.width * .33 ? -1 : 1));
  });
  var ipucu = prefs.swTap ? 3 : 2;
  if (lsGet('kk.swhint', 0) !== ipucu) { lsSet('kk.swhint', ipucu); toast(prefs.swTap ? 'Dokun: sonraki · sol kenar: önceki · ⇄ çevir' : 'Kaydır: sonraki · dokun: çevir · ✓ anladım · ✗ anlamadım'); }
}
function kaydirmaTus(e) {
  if (view.name !== 'swipe' || e.metaKey || e.ctrlKey || e.altKey) return;
  var onBtn = e.target.closest && e.target.closest('button');
  if (e.key === 'Escape') { e.stopImmediatePropagation(); swipeExit(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) swipeGo(e.key === 'ArrowDown' ? 1 : -1); }
  else if ((e.key === ' ' || e.key === 'Enter') && !onBtn) { e.preventDefault(); var s = document.getElementById('feed').children[view.pos]; if (s && view.list.length) swipeFlip(s); }
}

EKRANLAR.swipe = { ciz: renderSwipe, tus: kaydirmaTus };
EKRANLAR.konu = { ciz: renderKonu };

export { SANLA, addKaysure, renderKonu, renderSwipe, saveSanla, startSwipe, swipePool };
