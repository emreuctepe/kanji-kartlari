// Yazma kartı.
import { ROUND_MAX } from './sabitler.js';
import { app, esc, plainOf } from './araclar.js';
import { stats } from './kayit.js';
import { prefs } from './ayarlar.js';
import { KELIME } from './veri.js';
import { takeFont } from './yazitipi.js';
import { sentenceHTML } from './cumle.js';
import { render, view } from './ekran.js';
import { answer, calis, endRoundEarly, fkOrder, undo } from './oturum.js';

// ---------- yazma ----------
// Cevap hafızadan yazılır, uygulama denetler (yazma.js). Zorluk kelimenin yeşil basış sayısına göre artar: 1–2 okunuşu yaz, 3 ve üstü
// Türkçesinden ve boşluklu cümleden Japoncasını yaz; kelime sonradan kırmızı olsa da düşmez. Hiç yeşili olmayan kelime ve dilbilgisi
// kalıpları girmez. Sıra Fukushū'yla aynı. view.yaz; v.yk: kartın türü, v.ys: { y: yazılan, ok }, v.ip: ipucu açık
function yazKartlari(cards) { return cards.filter(function (c) { var s = stats.get(c.gk); return s && KKYazma.tur(c, s.g); }); }
function startYaz(d, cards, evden) {
  var q = fkOrder(yazKartlari(cards), function (c) { return [c.gk]; }); if (!q.length) return;
  if (!prefs.more) q = q.slice(0, ROUND_MAX);
  calis({ name: 'study', yaz: true, evden: evden, yk: {}, ys: {}, ip: {}, deck: d, queue: q, goal: Math.min(ROUND_MAX, q.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: false });
}
function yazTur(v) {
  if (!v.yaz) return null;
  var c = v.queue[v.pos]; return v.yk[v.pos] || (v.yk[v.pos] = KKYazma.tur(c, stats.get(c.gk).g));
}

// okunuş doğruysa anlamı kullanıcı değerlendirir; öbür durumlarda sonuç bellidir
function yazAnlam(v, yz) { return yz === 'oku' && !!v.ys[v.pos] && v.ys[v.pos].ok; }
function yazIleri() { view.scrolled = true; answer(view.ys[view.pos].ok); }
function yazTekrar(v) { delete v.ys[v.pos]; v.ip[v.pos] = 'Başka bir kelime aranıyor.'; v.flipped = false; render(); }
function boslukHTML(x) {
  var t = plainOf(x.c.deck.sents[x.o[0]].g), h = '', p = 0; // kelime cümlede birkaç kez geçebilir: hepsi boşluk
  x.c.occ.filter(function (o) { return o[0] === x.o[0]; }).sort(function (m, n) { return m[1] - n[1]; }).forEach(function (o) {
    if (o[1] < p) return;
    h += esc(t.slice(p, o[1])) + '<span class="bosluk" role="img" aria-label="boşluk"></span>'; p = o[2];
  });
  return h + esc(t.slice(p));
}
function renderYaz(v, card, cx, yz, h) {
  var ters = yz === 'ters', tf = prefs.tate, s = cx && cx.c.deck.sents[cx.o[0]], r = KKYazma.sade(card.r);
  h += '<div class="front">';
  if (ters) h += '<div class="yz-m">' + esc(cx ? cx.c.m : card.m) + '</div>' + (cx ? '<div' + (tf ? ' class="tatebox"' : '') + '><div class="ctx" lang="ja">' + boslukHTML(cx) + '</div></div><div class="yz-t">' + esc(s.t) + '</div>' : '');
  else h += '<div' + (tf ? ' class="tatebox"' : '') + '><div class="bigword" lang="ja">' + esc(card.w) + '</div>' + (cx ? '<div class="ctx" lang="ja">' + sentenceHTML(s.g, cx.o[1], cx.o[2], false) + '</div>' : '') + '</div>';
  h += '<form class="yz" id="yz"><label for="yz-in">' + (ters ? 'Japoncasını yaz · sözlük hâliyle' : 'Okunuşunu kanayla yaz') + '</label>' +
    '<input id="yz-in" lang="ja" type="text" maxlength="40" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">' +
    '<p class="yz-not" id="yz-not" role="status">' + (v.ip[v.pos] ? esc(v.ip[v.pos]) + ' İpucu: <b lang="ja">' + esc(r[0]) + '○'.repeat(r.length - 1) + '</b>' : '') + '</p>' +
    '<div class="yz-d"><button type="button" class="btn" id="yz-yok">Bilmiyorum</button><button class="btn primary">Denetle</button></div></form></div></div></div>';
  app.innerHTML = h;
  var inp = document.getElementById('yz-in');
  document.getElementById('quit').addEventListener('click', endRoundEarly);
  document.getElementById('undo').addEventListener('click', undo);
  function bitir(y, ok) { v.ys[v.pos] = { y: y, ok: ok }; v.flipped = true; v.flippedAt = Date.now(); v.scrolled = false; v.cizince = function () { window.scrollTo(0, 0); var b = document.getElementById('ileri') || document.getElementById('yes'); if (b) b.focus({ preventScroll: true }); }; render(); }
  document.getElementById('yz-yok').addEventListener('click', function () { bitir('', false); });
  document.getElementById('yz').addEventListener('submit', function (e) {
    e.preventDefault();
    var y = inp.value.trim(), not = document.getElementById('yz-not');
    var s = ters ? KKYazma.ters({ w: card.w, r: card.r, m: cx ? cx.c.m : card.m }, y, cx ? KKYazma.yuzey(cx.c.deck.sents[cx.o[0]].g, cx.o[1], cx.o[2]) : [], KELIME) : KKYazma.okunus(card, y);
    if (s === 'dogru' || s === 'yanlis') { bitir(y, s === 'dogru'); return; }
    if (s === 'es') { yazTekrar(v); return; }
    not.textContent = s === 'bos' ? 'Bir şey yaz ya da Bilmiyorum\'a dokun.' : s === 'kana' ? 'Kanjiyle değil, okunuşunu kanayla yaz.' : 'Japonca klavyeyle yaz.'; inp.focus();
  });
  inp.focus({ preventScroll: true });
}
function yazSonuc(v, card, yz) {
  var s = v.ys[v.pos], f = function (l) { return l.map(function (x) { return x[1] ? esc(x[0]) : '<i>' + esc(x[0]) + '</i>'; }).join(''); };
  if (s.ok) return '<div class="yz-s ok">✓ Doğru <span lang="ja">' + esc(s.y) + '</span></div>';
  if (!s.y) return '<div class="yz-s no">✗ Bilmiyorum</div>';
  var kana = /^[ぁ-ゖー]+$/.test(KKYazma.sade(s.y)), k = kana && KKYazma.fark(s.y, card.r);
  return '<div class="yz-s no">✗ Yanlış<dl><dt>Sen</dt><dd lang="ja">' + (k ? f(k.yazilan) : esc(s.y)) + '</dd><dt>Doğrusu</dt><dd lang="ja">' + (k ? f(k.dogru) : esc(card.w)) + '</dd></dl>' +
    (yz === 'ters' && !v.ip[v.pos] ? '<button class="btn" id="yz-es" title="Yanlış sayılmaz; ipucuyla yeniden sorulur">Eş anlamlısını yazdım</button>' : '') + '</div>';
}

export { renderYaz, startYaz, yazAnlam, yazIleri, yazKartlari, yazSonuc, yazTekrar, yazTur };
