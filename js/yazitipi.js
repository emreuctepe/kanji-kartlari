// Rastgele yazı tipi.
import { esc } from './araclar.js';
import { lsGet, lsSet } from './kayit.js';
import { prefs } from './ayarlar.js';

// ---------- rastgele font ----------
// Japonya'da yaygın 10 yazı tipi (Google Fonts). Açıkken her oturumda kartların Japonca metni bunlardan biriyle
// gösterilir; amaç kanjiyi farklı biçimlerde de tanıyabilmek. Yalnızca seçilen fontun CSS'i yüklenir, tarayıcı da
// yalnızca gereken karakter parçalarını indirir (service worker saklar, sonra internetsiz de çalışır).
var FONTS = [
  { f: 'Noto Sans JP', q: 'Noto+Sans+JP:wght@400;700', k: 'gotik' },
  { f: 'Noto Serif JP', q: 'Noto+Serif+JP:wght@400;700', k: 'mincho' },
  { f: 'BIZ UDPGothic', q: 'BIZ+UDPGothic:wght@400;700', k: 'UD gotik' },
  { f: 'BIZ UDPMincho', q: 'BIZ+UDPMincho:wght@400;700', k: 'UD mincho' },
  { f: 'Zen Kaku Gothic New', q: 'Zen+Kaku+Gothic+New:wght@400;700', k: 'gotik' },
  { f: 'Shippori Mincho', q: 'Shippori+Mincho:wght@500;700', k: 'mincho' },
  { f: 'M PLUS Rounded 1c', q: 'M+PLUS+Rounded+1c:wght@400;700', k: 'yuvarlak gotik' },
  { f: 'Klee One', q: 'Klee+One:wght@400;600', k: 'ders kitabı / el yazısı' },
  { f: 'Yuji Syuku', q: 'Yuji+Syuku', k: 'fırça' },
  { f: 'Yomogi', q: 'Yomogi', k: 'kalem el yazısı' }
];
var fontLoaded = {}, nextFont = null, lastFont = lsGet('kk.font', null);
function loadFont(ft) {
  if (!ft || fontLoaded[ft.f]) return;
  fontLoaded[ft.f] = true;
  var l = document.createElement('link');
  l.rel = 'stylesheet'; l.crossOrigin = 'anonymous';
  l.href = 'https://fonts.googleapis.com/css2?family=' + ft.q + '&display=swap';
  document.head.appendChild(l);
}

// bir sonraki oturumun fontu önceden seçilip CSS'i yüklenir; son kullanılan font art arda gelmez
function pickNextFont() {
  var pool = FONTS.filter(function (x) { return x.f !== lastFont; });
  nextFont = pool[Math.floor(Math.random() * pool.length)];
  loadFont(nextFont);
}
function takeFont() {
  if (!prefs.rfont) return null;
  if (!nextFont) pickNextFont();
  var ft = nextFont;
  lastFont = ft.f; lsSet('kk.font', ft.f);
  pickNextFont();
  return ft;
}
function fontAttrs(v) {
  return v.font ? ' rf" style="--font-study:\'' + v.font.f + '\', var(--font-kanji)' : '';
}
function fontTag(v) {
  return v.font ? '<span class="fontname" title="Bu oturumun yazı tipi">' + esc(v.font.f) + ' · ' + v.font.k + '</span>' : '';
}

export { fontAttrs, fontTag, nextFont, pickNextFont, takeFont };
