// Ortak küçük işler: metin, karıştırma, bildirim.

// ---------- rendering helpers ----------
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

// furiganalı metnin ([['漢字','かんじ'],'を']) düz hâli ve okunuşu
function plainOf(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[0]; }).join(''); }
function kanaOf(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[1]; }).join(''); }

// ---------- tüm cümleler ----------
// arama: kanji, okunuş (hiragana/katakana fark etmez), Türkçe çeviri (ekler arasındaki - yok sayılır) ve deste adı
function hira(s) { return s.replace(/[ァ-ヶ]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); }); }
function norm(s) { return hira(String(s).normalize('NFKC').toLocaleLowerCase('tr')).replace(/-/g, ''); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function hashOf(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }

// gün 04:00'te başlar
var DAY_SHIFT = 4 * 3600000;
function dayKey(t) { var d = new Date(t - DAY_SHIFT); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

// ---------- export ----------
function iso(t) { return new Date(t).toISOString(); }
function ago(t) {
  var m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'az önce' : m < 60 ? m + ' dakika önce' : m < 1440 ? Math.round(m / 60) + ' saat önce' : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}

// ---------- views ----------
var app = document.getElementById('app');
var toastTimer = null;
function toast(msg) {
  var el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 2800);
}
function icon(p) { return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
var ICON = {
  save: icon('<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.02A4 4 0 0 1 17.5 18.5z"/>'),
  ses: icon('<path d="M5 9.5v5h3.2L13 18.5v-13L8.2 9.5z"/><path d="M16 9.2a4 4 0 0 1 0 5.6M18.4 6.8a7.4 7.4 0 0 1 0 10.4"/>'),
  ara: icon('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  geri: icon('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  set: icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>')
};

export { DAY_SHIFT, ICON, ago, app, dayKey, esc, hashOf, iso, kanaOf, norm, plainOf, shuffle, toast };
