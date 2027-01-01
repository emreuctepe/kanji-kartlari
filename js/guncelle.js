// Çevrimdışı çalışma ve güncelleme. Yeni sürüm arkada bütün hâlde iner ve bekler (sw.js); kullanıcı bir şeyin ortasındayken geçilmez:
// uygulama açılırken ya da arka plandan dönüldüğünde, ana sayfadaysa geçilir ve sayfa yenilenir.
import { flushNow } from './kayit.js';
import { view } from './ekran.js';

var dokundu = false, gecilecek = false;
function gec(reg) {
  if (reg.waiting && navigator.serviceWorker.controller && view.name === 'home' && !dokundu && !document.querySelector('dialog[open]')) { gecilecek = true; reg.waiting.postMessage('gec'); }
}
function cevrimdisiKur() {
  if (!('serviceWorker' in navigator)) return;
  var vardi = !!navigator.serviceWorker.controller;
  document.addEventListener('pointerdown', function () { dokundu = true; }, true);
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (vardi && (gecilecek || view.name === 'home')) { flushNow(); location.reload(); } vardi = true; });
  navigator.serviceWorker.register('sw.js').then(function (reg) {
    gec(reg);
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; dokundu = false; gec(reg); reg.update().catch(function () {}); });
  }).catch(function () { /* çevrimdışı kopya alınamadı; uygulama ağdan çalışır */ });
  // ana ekrandan açılınca tarayıcıdan ilerlemeyi silmemesini iste
  if (matchMedia('(display-mode: standalone)').matches && navigator.storage && navigator.storage.persist) navigator.storage.persist();
}

export { cevrimdisiKur };
