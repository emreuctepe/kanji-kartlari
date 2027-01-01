// Ortak küçük işler: metin, karıştırma, bildirim.

// ---------- rendering helpers ----------
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

// tüm cümleler: aynı metin birden çok destede geçiyorsa tek satır; gks = cümlede geçen kartların kelimeleri
function plainOf(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[0]; }).join(''); }
function kanaOf(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[1]; }).join(''); }
function plainG(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[0]; }).join(''); }

// ---------- tüm cümleler ----------
// arama: kanji, okunuş (hiragana/katakana fark etmez), Türkçe çeviri (ekler arasındaki - yok sayılır) ve deste adı
function hira(s) { return s.replace(/[ァ-ヶ]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); }); }
function norm(s) { return hira(String(s).normalize('NFKC').toLocaleLowerCase('tr')).replace(/-/g, ''); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function hashOf(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }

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
  set: icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>')
};

export { ICON, ago, app, esc, hashOf, iso, kanaOf, norm, plainG, plainOf, shuffle, toast };
