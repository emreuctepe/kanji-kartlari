// Açılış: dizin iner, ana sayfa çizilir, kalan veri arkada gelir.
import { cevrimdisiKur } from './guncelle.js';
import { bozuklar } from './depo.js';
import { toast } from './araclar.js';
import { cur, flushNow, oturumlariOku, tohumEkle, tohumGerek } from './kayit.js';
import { deckById } from './veri.js';
import { arkadaYukle, betik, dizinYukle } from './yukle.js';
import { klasorKur } from './klasorler.js';
import { ilkGorunum, render, view, yenilenecek } from './ekran.js';
import { sfavsOku } from './begeni.js';
import { sentsHazirla } from './cumleler.js';
import { zorBasla } from './oturum.js';
import './anasayfa.js'; import './deste.js'; import './kaydirma.js'; import './kelime.js'; import './oku.js'; import './test.js'; // ekranlar kendini tanıtır

// Buluttan gelen kayıt (bulut.js) localStorage'a yazıldı: bellektekiler tazelenir. Yeni deste gelirse ana ekranda sayfa yenilenir.
var hazir = false, yenileZ = 0;
function sayfayiYenile() {
  clearTimeout(yenileZ);
  yenileZ = setTimeout(function () { if (view.name !== 'home') return; if (KKBulut.durum.calisiyor) sayfayiYenile(); else { flushNow(); location.reload(); } }, 400);
}
KKBulut.acikOturum(function () { return cur.id; }, flushNow);
document.addEventListener('kk:bulut-geldi', function (e) {
  if (!hazir) return;
  if (e.detail.has('oturum')) oturumlariOku();
  if (e.detail.has('begeni')) sfavsOku();
  if (e.detail.has('deste') || e.detail.has('kare')) { yenilenecek(sayfayiYenile); if (view.name === 'home') { sayfayiYenile(); return; } }
  if (view.name === 'home' || view.name === 'study' && view.zor && e.detail.has('tur')) render(); // görev öteki cihazda bitmiş olabilir: kilit açılır
});
// öteki sekmede değişen beğeniler: buradaki eski liste üstüne yazmasın
window.addEventListener('storage', function (e) { if (e.key === 'kk.sfavs') sfavsOku(); });
document.addEventListener('visibilitychange', function () { if (document.hidden) flushNow(); });
window.addEventListener('pagehide', flushNow);

function ac() {
  klasorKur(); oturumlariOku();
  // Kanji Kare'den gelen bağlantı (#deste=kare…) desteyi doğrudan açar
  var m = location.hash.match(/^#deste=(kare\w+)$/), d = m && deckById(m[1]);
  if (m) history.replaceState(null, '', location.pathname + location.search);
  if (d) ilkGorunum({ name: 'deck', deck: d });
  hazir = true;
  if (!zorBasla(d ? view : null)) render();
  window.KK_ACILDI = true;
  if (bozuklar.length) toast('Kaydın bir bölümü okunamadı; kopyası ayrıldı');
  // kalan veri arkada iner, sonra çevrimdışı kopya alınır (aynı dosyalar tarayıcı önbelleğinden gelir, iki kez inmez)
  setTimeout(function () { arkadaYukle().then(function () { cevrimdisiKur(); sentsHazirla(); }); }, 50);
}
var tohum = tohumGerek() ? betik('data/progress.js').then(function () { tohumEkle(window.SEED_SESSIONS || {}); }, function () { /* bir sonraki açılışta yeniden denenir */ }) : null;
Promise.all([dizinYukle(), tohum]).then(ac).catch(function (e) { window.KK_HATA(e); });
