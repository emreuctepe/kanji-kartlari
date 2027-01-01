// Sesli okuma: cihazın kendi Japonca sesi (speechSynthesis). Ağ kullanılmaz, kayıt yapılmaz.
import { ICON, esc, toast } from './araclar.js';
import { prefs } from './ayarlar.js';

function sesVar() { return prefs.ses && 'speechSynthesis' in window; }
function oku(metin) {
  if (!('speechSynthesis' in window)) return;
  var l = speechSynthesis.getVoices(), v = l.filter(function (x) { return /^ja/i.test(x.lang); });
  if (l.length && !v.length) { toast('Bu cihazda Japonca ses yok. Cihazın dil ayarlarından eklenebilir.'); return; }
  speechSynthesis.cancel();
  var u = new SpeechSynthesisUtterance(metin); u.lang = 'ja-JP'; u.rate = .9; if (v.length) u.voice = v.filter(function (x) { return x.localService; })[0] || v[0];
  speechSynthesis.speak(u);
}
function sesHTML(metin, ne) { return sesVar() ? '<button class="iconbtn ses" data-oku="' + esc(metin) + '" aria-label="' + ne + '" title="' + ne + '">' + ICON.ses + '</button>' : ''; }
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-oku]'); if (b) { e.stopPropagation(); oku(b.dataset.oku); } }, true);

export { oku, sesHTML };
