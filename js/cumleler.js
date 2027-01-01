// Tüm cümleler sayfası.
import { app, esc, kanaOf, norm, shuffle, toast } from './araclar.js';
import { parcali } from './parcali.js';
import { stats, status } from './kayit.js';
import { prefs, savePrefs } from './ayarlar.js';
import { TRUI, TT } from './trdil.js';
import { DECKS, SENTS } from './veri.js';
import { furiHTML, trHTML } from './cumle.js';
import { EKRANLAR, anaListe, go, view } from './ekran.js';
import { bindQuiz, quizBtns, sentCards } from './test.js';

// Arama metni ve alfabetik sıra. Cümleler indikten sonra boş zamanda dilim dilim hazırlanır (sentsHazirla); sayfa ondan önce
// açılırsa kalanı o an biter.
var hazirN = 0, parca = [], sentsReady = false, DILIM = 400;
var col = window.Intl && Intl.Collator ? new Intl.Collator('ja') : null;
function abcSira(a, b) { return col ? col.compare(a.key, b.key) : (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); }
function dilim() {
  var l = SENTS.slice(hazirN, hazirN + DILIM);
  l.forEach(function (e) {
    var kana = kanaOf(e.g);
    e.key = kana.replace(/^[^\p{L}\p{N}]+/u, '');
    e.hay = norm([e.p, kana, e.t, e.e || '', e.src.join(' ')].join('\n'));
  });
  parca = parca.concat(l.sort(abcSira)); hazirN += l.length;
}
function sentsInit() {
  if (sentsReady) return;
  while (hazirN < SENTS.length) dilim();
  // alfabetik = okunuşa göre gojūon sırası; dilimler kendi içinde sıralı olduğu için bu son sıralama kısadır
  parca.sort(abcSira).forEach(function (e, i) { e.abc = i; });
  parca = null; sentsReady = true;
}
function sentsHazirla() {
  var bos = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 4000 }); } : function (f) { setTimeout(f, 60); };
  bos(function sonraki() { if (sentsReady || !SENTS.length) return; if (hazirN < SENTS.length) { dilim(); bos(sonraki); } else sentsInit(); });
}

// cümlenin yanlış puanı: içindeki kelimelerin en yüksek ✗ sayısı, eşitse toplam ✗
function sentRed(e) {
  var mx = 0, sum = 0;
  e.gks.forEach(function (gk) { var s = stats.get(gk), r = s ? s.r : 0; if (r > mx) mx = r; sum += r; });
  return [mx, sum];
}
function renderSents() {
  sentsInit();
  var v = view, red = prefs.sentSort === 'red';
  var h = '<div class="wrap">';
  h += '<button class="back" id="back">← Bölümler</button>';
  h += '<div class="deckhead"><h1>' + TT('すべての文') + '</h1><span class="muted tnum">' + SENTS.length + ' cümle · ' + DECKS.length + ' desteden</span></div>';
  h += '<div class="sfind"><input type="search" id="sq" value="' + esc(v.q) + '" placeholder="' + (TRUI ? 'Ara: kanji, kana ya da Türkçe' : 'Ara: 漢字, かな ya da Türkçe') + '" aria-label="Cümlelerde ara" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
    '<div class="seg" role="group" aria-label="Sıralama">' +
    '<button class="btn' + (red ? '' : ' on') + '" data-sort="abc" aria-pressed="' + !red + '">Alfabetik</button>' +
    '<button class="btn' + (red ? ' on' : '') + '" data-sort="red" aria-pressed="' + red + '">En çok yanlış</button></div>' +
    '<button class="btn" id="rand10" title="Arama varsa bulunan cümlelerden">Rastgele 10</button></div>';
  h += '<div class="actions" id="squiz" style="margin:.2rem 0 .6rem"></div>';
  h += '<p class="sub tnum" id="scount" aria-live="polite"></p>';
  h += '<ul class="sents" id="slist"></ul></div>';
  app.innerHTML = h;
  document.getElementById('back').addEventListener('click', function () { go(anaListe()); });
  var q = document.getElementById('sq'), timer = null;
  q.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { v.q = q.value; v.kac = 0; fillSents(); }, 120);
  });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') q.blur(); });
  app.querySelectorAll('.seg [data-sort]').forEach(function (b) {
    b.addEventListener('click', function () {
      prefs.sentSort = b.dataset.sort; savePrefs();
      app.querySelectorAll('.seg [data-sort]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      v.kac = 0; fillSents();
    });
  });
  document.getElementById('rand10').addEventListener('click', showRandomSents);
  var list = document.getElementById('slist');
  list.addEventListener('click', function (e) {
    var el = e.target.closest('.sent'); if (!el) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) return; // metin seçerken kapanmasın
    toggleSent(el);
  });
  list.addEventListener('keydown', function (e) {
    var el = e.target.closest('.sent');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleSent(el); }
  });
  fillSents();
}
function fillSents() {
  var v = view, red = prefs.sentSort === 'red';
  var terms = norm(v.q).split(/\s+/).filter(Boolean);
  var list = terms.length ? SENTS.filter(function (e) { return terms.every(function (t) { return e.hay.indexOf(t) >= 0; }); }) : SENTS.slice();
  list.forEach(function (e) { e.sc = red ? sentRed(e) : null; });
  list.sort(red ? function (a, b) { return b.sc[0] - a.sc[0] || b.sc[1] - a.sc[1] || a.abc - b.abc; } : function (a, b) { return a.abc - b.abc; });
  document.getElementById('scount').textContent = (terms.length ? list.length + ' / ' + SENTS.length + ' cümle bulundu' : SENTS.length + ' cümle') +
    ' · ' + (red ? 'en çok ✗ alan kelimenin cümlesi üstte' : 'okunuşa göre alfabetik') + ' · dokun: furigana ve çeviri';
  var qc = sentCards(list);
  document.getElementById('squiz').innerHTML = quizBtns(qc);
  bindQuiz(function () { return qc; }, TT('すべての文'));
  var ul = document.getElementById('slist');
  if (!list.length) { parcali(ul, [], null, v); ul.innerHTML = '<li class="empty">Bu aramayla cümle yok.</li>'; return; }
  parcali(ul, list, function (e) {
    var open = v.open.has(e.i);
    return '<li><div class="sent' + (open ? ' open' : '') + '" role="button" tabindex="0" aria-expanded="' + open + '" data-i="' + e.i + '">' + sentInner(e, open) + '</div></li>';
  }, v);
}

// rastgele 10 cümle, furiganasız düz metin, alt alta (arama varsa bulunanlardan); Yenile yeni 10 cümle çeker.
// Dağılım: 1 JLPT N3, 1 JLPT N2, 1 第1–70回, 3 2年文法, kalan 4'ü herhangi bir desteden; bir grupta cümle yoksa
// (ör. aramadan dolayı) eksik kalan yer rastgele cümleyle dolar. Sonuç karıştırılır.
var RAND_MIX = [
  [1, function (id) { return /^j3d\d+$/.test(id); }],
  [1, function (id) { return /^j2d\d+$/.test(id); }],
  [1, function (id) { return /^\d+$/.test(id) && +id >= 1 && +id <= 70; }],
  [3, function (id) { return /^gp\d+$/.test(id); }]
];
function pickMix(pool, n) {
  var used = new Set(), out = [];
  RAND_MIX.forEach(function (m) {
    shuffle(pool.filter(function (e) { return !used.has(e) && e.ids.some(m[1]); })).slice(0, m[0])
      .forEach(function (e) { used.add(e); out.push(e); });
  });
  shuffle(pool.filter(function (e) { return !used.has(e); })).slice(0, n - out.length).forEach(function (e) { out.push(e); });
  return shuffle(out);
}
function showRandomSents() {
  var terms = norm(view.q || '').split(/\s+/).filter(Boolean);
  var pool = terms.length ? SENTS.filter(function (e) { return terms.every(function (t) { return e.hay.indexOf(t) >= 0; }); }) : SENTS;
  if (!pool.length) { toast('Bu aramayla cümle yok'); return; }
  var el = document.createElement('div');
  el.className = 'sheet';
  el.innerHTML = '<div class="panel" role="dialog" aria-label="Rastgele 10 cümle"><strong>Rastgele 10 cümle</strong><textarea id="rand-text" class="ja-plain" lang="ja" readonly></textarea><div class="actions" style="margin:0"><button class="btn primary" id="rand-copy">Kopyala</button><button class="btn" id="rand-new">Yenile</button><button class="btn" id="rand-close">Kapat</button></div></div>';
  document.body.appendChild(el);
  var ta = el.querySelector('#rand-text');
  function fill() { ta.value = pickMix(pool, 10).map(function (e) { return e.p; }).join('\n'); ta.scrollTop = 0; }
  fill();
  el.querySelector('#rand-new').addEventListener('click', fill);
  el.querySelector('#rand-close').addEventListener('click', function () { el.remove(); });
  el.addEventListener('click', function (e) { if (e.target === el) el.remove(); });
  el.querySelector('#rand-copy').addEventListener('click', function () {
    var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(ta.value) : Promise.reject();
    p.then(function () { toast('Kopyalandı'); }, function () { ta.focus(); ta.select(); toast('Metin seçildi, kopyalayabilirsin'); });
  });
}
function sentInner(e, open) {
  var h = '<span class="ja" lang="ja">' + (open ? furiHTML(e.g, 0, 0) : esc(e.p)) + '</span>';
  h += e.sc && e.sc[0] ? '<span class="sx tnum" title="Cümledeki kelimelerin en yüksek ✗ sayısı">✗' + e.sc[0] + '</span>' : '<span></span>';
  if (!open) return h;
  h += trHTML(e, 'span');
  var ws = e.gks.map(function (gk) { return { gk: gk, s: stats.get(gk) }; })
    .filter(function (x) { return x.s && x.s.r; }).sort(function (a, b) { return b.s.r - a.s.r; });
  if (ws.length) h += '<span class="sw">' + ws.map(function (x) {
    return '<span><i class="dot ' + status(x.gk) + '"></i><span lang="ja">' + esc(x.gk.slice(0, x.gk.indexOf('|'))) + '</span> <span class="cr">✗' + x.s.r + '</span></span>';
  }).join('') + '</span>';
  return h + '<span class="src">' + esc(e.src.join(' / ')) + '</span>';
}
function toggleSent(el) {
  var e = SENTS[+el.dataset.i], open = !view.open.has(e.i);
  if (open) view.open.add(e.i); else view.open.delete(e.i);
  el.classList.toggle('open', open); el.setAttribute('aria-expanded', open);
  el.innerHTML = sentInner(e, open);
}

EKRANLAR.sents = { ciz: renderSents, gerek: function () { return ['hepsi']; } };

export { sentsHazirla };
