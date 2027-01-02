// Cümlenin ve kelimenin ekrana yazılışı: furigana, adaptif gizleme, çeviri, dikey yazı.
import { HARD_D } from './sabitler.js';
import { app, esc, hashOf, plainOf, toast } from './araclar.js';
import { STATUS_TR, cur, record, stats, status, unrecord } from './kayit.js';
import { prefs } from './ayarlar.js';
import { DECKS, KELIME, ilkKart, kartOf } from './veri.js';
import { view } from './ekran.js';
import { SANLA } from './kaydirma.js';

// İngilizce çeviri (cümlede "e" varsa; şimdilik 第61–69回), Türkçe gibi ayardan aç/kapa
// 縦書き: ayar açıksa bütün kartlarda Japonca kelime, okunuş ve cümleler dikey
function tateC() { return prefs.tate ? ' tate' : ''; }

// 縦書き: dikey metinde Arap rakamları yan yatıp bozuk göründüğü için kanji rakama çevrilir (2050年 → 二〇五〇年,
// 1.29 → 一・二九, 1,000 → 一〇〇〇, % → ％). Yalnızca ekrandaki dikey kutularda; veri ve yatay görünüm değişmez.
var KANJI_DIG = '〇一二三四五六七八九';
function tateDigits(t) {
  return t.replace(/[0-9０-９](?:[0-9０-９]|[.,．，](?=[0-9０-９]))*/g, function (m) {
    return m.replace(/[,，]/g, '').replace(/[.．]/g, '・').replace(/[0-9０-９]/g, function (d) {
      var c = d.charCodeAt(0); return KANJI_DIG[c >= 0xff10 ? c - 0xff10 : c - 48];
    });
  }).replace(/%/g, '％');
}
function tateFix(root) {
  Array.prototype.forEach.call(root.querySelectorAll('.tate, .tatebox'), function (box) {
    var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (/[0-9０-９%]/.test(n.nodeValue)) n.nodeValue = tateDigits(n.nodeValue);
  });
}
function enHTML(x, tag) { return x.e ? '<' + tag + ' class="en" lang="en">' + esc(x.e) + '</' + tag + '>' : ''; }

// okunuş kanjilerin üstünde, kanji kanji (okunus.js); bölünemeyen (今日) bütün kalır
function rubyHTML(t, ok, sinif) {
  return KKOkunus.bol(t, ok).map(function (p) { return p[1] ? '<ruby' + (sinif ? ' class="' + sinif + '"' : '') + '>' + esc(p[0]) + '<rt>' + esc(p[1]) + '</rt></ruby>' : esc(p[0]); }).join('');
}
function sentenceHTML(g, a, b, furi) {
  var out = '', pos = 0;
  g.forEach(function (seg) {
    if (typeof seg === 'string') {
      var s = pos, e = pos + seg.length;
      var x1 = Math.max(s, Math.min(e, a)), x2 = Math.max(s, Math.min(e, b));
      out += esc(seg.slice(0, x1 - s));
      if (x2 > x1) out += '<mark>' + esc(seg.slice(x1 - s, x2 - s)) + '</mark>';
      out += esc(seg.slice(x2 - s));
      pos = e;
    } else {
      var base = seg[0], rt = seg[1], e2 = pos + base.length;
      var inner = furi ? rubyHTML(base, rt) : esc(base);
      out += (pos < b && e2 > a) ? '<mark>' + inner + '</mark>' : inner;
      pos = e2;
    }
  });
  return out.replace(/<\/mark><mark>/g, '');
}

// ---------- adaptif furigana ----------
// prefs.adapt: bilinen (yeşil) ve ✗ sayısı ✓ sayısını en az HARD_D geçen kelimelerin cümledeki okunuşu gizlenir; kartlarda olan her kelimeye
// dokunulabilir: ✗ eklenir (yeşilse FORGOT_W), okunuşu açılır, tekrar dokununca geri alınır. Kartlarda olmayan kelimenin okunuşu hep görünür.
var ISARET = null, bulKelime = null;
function hideFuri(gk) { var s = stats.get(gk); return !!s && (status(gk) === 'g' || s.r - s.g >= HARD_D); }

// cümle (g) -> içindeki kelimelerin yerleri [{ id: gk, a, b }]
function wordsIn(g) {
  if (!ISARET) {
    ISARET = new Map(); bulKelime = KKFurigana.kur(KELIME.map(function (k) { return [k.gk, k.w, k.r]; }));
    DECKS.forEach(function (d) { (d.asil ? [d.asil, d] : [d]).forEach(function (x) { x.occ.forEach(function (o, wi) {
      var id = KELIME[x.kel[wi]].gk;
      for (var j = 0; j < o.length; j += 3) {
        var v = x.cno[o[j]], l = ISARET.get(v), a = o[j + 1]; if (!l) ISARET.set(v, l = []);
        if (!l.some(function (y) { return y.id === id && y.a === a; })) l.push({ id: id, a: a, b: o[j + 2] });
      }
    }); }); });
  }
  if (g.cno === undefined) return bulKelime(g, []);
  var l = ISARET.get(g.cno) || [];
  if (!l.hazir) { l = bulKelime(g, l); l.hazir = true; ISARET.set(g.cno, l); }
  return l;
}

// a–b: kartın kendi kelimesi (<mark>). own: kartın gk'si; front: ön yüz, kendi kelimesinin okunuşu verilmez ve dokununca kart çevrilir.
// Arkada kendi kelimesine dokunmak yalnız okunuşu açar: cevabı zaten Öğrendim/Öğrenemedim ile veriliyor.
function adaptHTML(g, a, b, own, front) {
  var ws = wordsIn(g), taps = view.taps || {}, out = '', pos = 0, wi = 0, open = null, mk = false;
  function close() { if (mk) { out += '</mark>'; mk = false; } if (open) { out += '</span>'; open = null; } }
  function put(html, from, to) {
    while (wi < ws.length && ws[wi].b <= from) wi++;
    var w = wi < ws.length && ws[wi].a < to ? ws[wi] : null, m = from < b && to > a;
    if (w !== open || (mk && !m)) close();
    if (w && !open) {
      var hid = prefs.adapt && hideFuri(w.id), self = w.id === own, on = !!taps[w.id];
      out += front && self ? '<span>' : '<span class="aw' + (front ? ' tw' : '') + (hid ? ' gz' : '') + (self ? ' self' : '') + (on ? taps[w.id][2] ? ' on bil' : ' on' : '') + '" role="button" tabindex="0" data-gk="' + esc(w.id) + '" data-h="' + hashOf(plainOf(g)) + '"' + (self ? '' : ' aria-pressed="' + on + '"') + '>';
      open = w;
    }
    if (m && !mk) { out += '<mark>'; mk = true; }
    out += html;
  }
  g.forEach(function (seg) {
    var t = typeof seg === 'string' ? seg : seg[0], end = pos + t.length;
    if (typeof seg === 'string') {
      var cuts = [pos, end, a, b]; ws.forEach(function (w) { cuts.push(w.a, w.b); });
      cuts = cuts.filter(function (x, i) { return x >= pos && x <= end && cuts.indexOf(x) === i; }).sort(function (x, y) { return x - y; });
      for (var i = 0; i + 1 < cuts.length; i++) put(esc(t.slice(cuts[i] - pos, cuts[i + 1] - pos)), cuts[i], cuts[i + 1]);
    } else {
      // parça kelimeden uzunsa (ör. 研究計画 içinde 研究) okunuş birleşiğindir, gizlenmez
      var w = ws.find(function (x) { return x.a < end && x.b > pos; }), whole = w && w.a <= pos && w.b >= end, mine = front && (w && w.id === own || pos < b && end > a);
      put(mine ? esc(t) : rubyHTML(t, seg[1], w && !whole ? 'hep' : ''), pos, end);
    }
    pos = end;
  });
  close();
  return out;
}

// ---------- adaptif çeviri ----------
// prefs.trAdapt: büyük ihtimalle bilinen cümlenin Türkçesi ve İngilizcesi yerine "Çeviri" düğmesi çıkar, dokununca açılır.
// Kaydırmada cevaplanmış cümlede son cevap geçerlidir (✓ gizle, ✗ göster). Cevapsızda bütün kelimeler yeşil olmalı, hiçbirinin
// Fukushū beklemesi geçmemiş olmalı ve kartlarda olmayan kanjili parça kalmamalı. own: kartın kendi kelimesi; anlamı kartta
// zaten yazdığı için beklemesine bakılmaz.
function bilinenCumle(g, own) {
  var c = SANLA[plainOf(g)]; if (c) return c[0] > 0;
  var ws = wordsIn(g), pos = 0, simdi = Date.now();
  return ws.length > 0 && ws.every(function (w) { return status(w.id) === 'g' && (w.id === own || KKFukushu.gecikme(stats.get(w.id), simdi) < 1); }) &&
    g.every(function (x) {
      var t = typeof x === 'string' ? x : x[0], a = pos, b = pos += t.length;
      if (!/[\u3400-\u9fff々]/.test(t)) return true;
      for (var i = a; i < b; i++) if (/[\u3400-\u9fff々]/.test(t[i - a]) && !ws.some(function (w) { return w.a <= i && i < w.b; })) return false;
      return true;
    });
}
function trHTML(x, tag, own) {
  var giz = prefs.trAdapt && (prefs.tr || prefs.en && x.e) && bilinenCumle(x.g, own), k = giz ? ' cevk' : '';
  return (giz ? '<' + tag + ' class="cev"><button type="button" class="cevb" title="Büyük ihtimalle bildiğin cümle · dokun: çeviriyi göster">Çeviri</button></' + tag + '>' : '') +
    '<' + tag + ' class="tr' + k + '">' + esc(x.t) + '</' + tag + '>' + enHTML(x, tag).replace('class="en"', 'class="en' + k + '"');
}

// satırın ya da kartın kendi dokunuşu (kapatma, çevirme, sayfa geçme) çalışmasın diye yakalama aşamasında
function onCev(e) {
  var b = e.target.closest && e.target.closest('.cevb'); if (!b) return;
  e.stopPropagation(); if (e.type !== 'click') return;
  for (var n = b.parentNode.nextElementSibling; n && n.classList.contains('cevk'); n = n.nextElementSibling) n.classList.remove('cevk');
  b.parentNode.remove();
}
function furiHTML(g, a, b, own) { return prefs.adapt || view.bil ? adaptHTML(g, a, b, own, false) : sentenceHTML(g, a, b, true); }
function tapAny(el) {
  var gk = el.dataset.gk, taps = view.taps || (view.taps = {});
  if (el.classList.contains('self') && (view.name === 'study' || view.name === 'quiz')) { el.classList.toggle('on'); return; }
  var bil = !!view.bil, eski = taps[gk];
  if (eski) { unrecord(eski); delete taps[gk]; }
  if (eski && !!eski[2] === bil) toast((bil ? '✓' : '✗') + ' geri alındı');
  else { // öbür renkteyse yenisi onun yerine geçer
    var w = record(view.deck && kartOf(view.deck.id, gk) || ilkKart(gk), bil, 0, false, 0, { src: 'd', sent: el.dataset.h });
    taps[gk] = cur.e[cur.e.length - 1]; toast(w + (bil ? ' yeşil eklendi' : ' kırmızı eklendi'));
  }
  var on = !!taps[gk];
  app.querySelectorAll('.aw').forEach(function (x) { if (x.dataset.gk === gk) { x.classList.toggle('on', on); x.classList.toggle('bil', on && bil); if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', on); } });
  app.querySelectorAll('.sww [data-gk] > .dot').forEach(function (x) { if (x.parentNode.dataset.gk === gk) { x.className = 'dot ' + status(gk); x.title = STATUS_TR[status(gk)]; } });
}

// yakalama aşamasında: kelimeye dokunmak kartı çevirmesin, listede cümleyi kapatmasın
function onAw(e) {
  var el = e.target.closest && e.target.closest('.aw'); if (!el) return;
  if (e.type === 'keydown' ? e.key !== 'Enter' && e.key !== ' ' : false) return;
  var sel = window.getSelection && window.getSelection();
  if (e.type === 'click' && sel && !sel.isCollapsed && el.parentNode.contains(sel.anchorNode)) return;
  e.preventDefault(); e.stopPropagation(); if (!e.repeat) tapAny(el);
}

// ön yüzdeki cümle, ayar açıksa: cümlede geçen diğer kartların kelimeleri dokunulabilir düğme olur (dokununca ✗,
// tekrar dokununca geri). Furigana yok; çakışan aralıklarda uzun kelime öncelikli, kartın kendi kelimesi <mark>.
function ctxHTML(card, o, taps) {
  var d = card.deck, g = d.sents[o[0]].g;
  if (prefs.adapt) return adaptHTML(g, o[1], o[2], card.gk, true);
  if (!prefs.tapRed && !view.so) return sentenceHTML(g, o[1], o[2], false);
  var txt = g.map(function (seg) { return typeof seg === 'string' ? seg : seg[0]; }).join('');
  var own = new Array(txt.length).fill(null), MARK = {};
  for (var i = o[1]; i < o[2]; i++) own[i] = MARK;
  var rs = [];
  d.cards.forEach(function (c) {
    if (c.gk === card.gk) return;
    c.occ.forEach(function (oc) { if (oc[0] === o[0]) rs.push({ c: c, a: oc[1], b: oc[2] }); });
  });
  rs.sort(function (x, y) { return (y.b - y.a) - (x.b - x.a) || x.a - y.a; });
  rs.forEach(function (r) {
    for (var j = r.a; j < r.b; j++) if (own[j]) return;
    for (j = r.a; j < r.b; j++) own[j] = r;
  });
  var out = '', k = 0;
  while (k < txt.length) {
    var w = own[k], e = k + 1;
    while (e < txt.length && own[e] === w) e++;
    var part = esc(txt.slice(k, e));
    if (w === MARK) out += '<mark>' + part + '</mark>';
    else if (w) out += '<button type="button" class="tw' + (taps[w.c.gk] ? ' on' : '') + '" data-gk="' + esc(w.c.gk) + '" aria-pressed="' + !!taps[w.c.gk] + '" title="Bilmiyorsan dokun: ✗ eklenir, tekrar dokununca geri alınır">' + part + '</button>';
    else out += part;
    k = e;
  }
  return out;
}
function countsHTML(gk) {
  var s = stats.get(gk);
  if (!s) return '<span>Henüz çalışılmadı</span>';
  return '<span class="cg">✓ ' + s.g + '</span> · <span class="cr">✗ ' + s.r + '</span> · ' + (status(gk) === 'y' ? '<span class="cy">kısmen: ✓ sayısı ✗ sayısını geçince öğrenilmiş sayılır</span>' : 'son: ' + STATUS_TR[status(gk)]);
}
function barHTML(c, total) {
  var pg = total ? (c.g / total * 100) : 0, py = total ? (c.y / total * 100) : 0, pr = total ? (c.r / total * 100) : 0;
  return '<div class="bar" role="img" aria-label="' + c.g + ' öğrenildi, ' + c.y + ' kısmen, ' + c.r + ' öğrenilemedi, ' + c.n + ' yeni"><i class="bg" style="width:' + pg + '%"></i><i class="by" style="width:' + py + '%"></i><i class="br" style="width:' + pr + '%"></i></div>';
}

// okunuş kelimenin üstünde (furigana); kanasıyla aynı yazılan kelimede tekrar edilmez
function rubyW(w, r) { return w === r ? esc(w) : rubyHTML(w, r); }
app.addEventListener('click', onAw, true);
app.addEventListener('keydown', onAw, true);
app.addEventListener('click', onCev, true);
app.addEventListener('keydown', onCev, true);

// dikey kutular her çizimde (kart çevirme dahil) yeniden işlenir
new MutationObserver(function () { tateFix(app); }).observe(app, { childList: true, subtree: true });

export { barHTML, countsHTML, ctxHTML, enHTML, furiHTML, rubyW, sentenceHTML, tateC, trHTML };
