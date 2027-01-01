// Açılış.
import { cur, flushNow, lsGet, lsSet, oturumlariOku, recompute, sessions, store } from './kayit.js';
import { deckById } from './veri.js';
import { ilkGorunum, render, view, yenilenecek } from './ekran.js';
import { sfavsOku } from './begeni.js';
import { renderStudy, zorBasla } from './oturum.js';
import './anasayfa.js'; import './deste.js'; import './cumleler.js'; import './kaydirma.js'; import './kelime.js'; import './oku.js'; import './test.js'; // ekranlar kendini tanıtır

// Buluttan gelen kayıt (bulut.js) localStorage'a yazıldı: bellektekiler tazelenir. Yeni deste gelirse ana ekranda sayfa yenilenir.
var decksCame = false;
KKBulut.acikOturum(function () { return cur.id; });
document.addEventListener('kk:bulut-geldi', function (e) {
  if (e.detail.has('oturum')) {
    oturumlariOku();
  }
  if (e.detail.has('begeni')) sfavsOku();
  if (e.detail.has('deste') || e.detail.has('kare')) { decksCame = true; yenilenecek(reloadSoon); }
  if (view.name === 'study' && view.zor && e.detail.has('tur')) renderStudy(); // görev öteki cihazda bitmiş olabilir: kilit açılır
  if (view.name === 'home') { if (decksCame) reloadSoon(); else render(); }
});
function reloadSoon() { clearTimeout(reloadSoon.t); reloadSoon.t = setTimeout(function () { if (view.name === 'home' && !KKBulut.durum.calisiyor) location.reload(); else if (view.name === 'home') reloadSoon(); }, 400); }

// öteki sekmede değişen beğeniler: buradaki eski liste üstüne yazmasın
window.addEventListener('storage', function (e) { if (e.key === 'kk.sfavs') sfavsOku(); });
function initStore() {
  var all = lsGet('kk.sessions', {});
  // data/progress.js (eski hesaptan taşınan ilerleme) artık her açılışta eklenmez: siteyi ilk kez açan sıfırdan başlar.
  // Bu tarayıcıda zaten çalışılmışsa (kayıt varsa) taşınan oturumlar bir kez kalıcı olarak buraya yazılır, ilerleme kaybolmaz.
  if (!localStorage.getItem('kk.seeded')) {
    var seed = window.SEED_SESSIONS || {};
    var used = Object.keys(all).length || lsGet('kk.ping', []).length || lsGet('kk.rounds', []).length;
    if (used) {
      Object.keys(seed).forEach(function (id) { if (!all[id] || all[id].e.length < seed[id].e.length) all[id] = seed[id]; });
      lsSet('kk.sessions', all);
    }
    lsSet('kk.seeded', used ? 1 : 0);
  }
  Object.keys(all).forEach(function (id) { if (id !== cur.id) sessions.set(id, all[id]); });
  store.ready = true; recompute(); render();
}
document.addEventListener('visibilitychange', function () { if (document.hidden) flushNow(); });
window.addEventListener('pagehide', flushNow);

// Kanji Kare'den gelen bağlantı (#deste=kare…) desteyi doğrudan açar
(function () {
  var m = location.hash.match(/^#deste=(kare\w+)$/), d = m && deckById(m[1]);
  if (m) history.replaceState(null, '', location.pathname + location.search);
  if (d) ilkGorunum({ name: 'deck', deck: d });
})();
recompute();
render();
initStore();
zorBasla(view.name === 'home' ? null : view);
