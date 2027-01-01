// Açılış: dizin iner, ana sayfa çizilir, kalan veri arkada gelir.
import { bozuklar, lsGet, lsSet } from './depo.js';
import { toast } from './araclar.js';
import { yol, yolAktif, yolBitir } from './yol.js';
import { cur, flushNow, oturumlariOku, sessions, tohumEkle, tohumGerek } from './kayit.js';
import { sade } from './ayarlar.js';
import { KELIME, deckById } from './veri.js';
import { arkadaYukle, betik, dizinYukle } from './yukle.js';
import { klasorKur } from './klasorler.js';
import { go, hazirla, ilkGorunum, render, view, yenilenecek } from './ekran.js';
import { sfavsOku } from './begeni.js';
import { sanlaOku } from './kaydirma.js';
import { sentsHazirla } from './cumleler.js';
import { baslat, zorBasla } from './oturum.js';
import { startYaz, yazKartlari } from './yazma-ekran.js';
import { quizCards, startQuiz } from './test.js';
import { bugunkuTur, siradakiDeste } from './plan.js';
import { dene } from './tanitim.js';
import { cevrimdisiKur } from './guncelle.js';
import './anasayfa.js'; import './deste.js'; import './ara.js'; import './seviye.js'; import './kaydirma.js'; import './kelime.js'; import './oku.js'; import './test.js'; // ekranlar kendini tanıtır

// Buluttan gelen kayıt (bulut.js) localStorage'a yazıldı: bellektekiler tazelenir. Yeni deste gelirse ana ekranda sayfa yenilenir.
var hazir = false, yenileZ = 0;
function sayfayiYenile() {
  clearTimeout(yenileZ);
  yenileZ = setTimeout(function () { if (view.name !== 'home') return; if (KKBulut.durum.calisiyor) sayfayiYenile(); else { flushNow(); location.reload(); } }, 400);
}
KKBulut.acikOturum(function () { return cur.id; }, flushNow);
document.addEventListener('kk:bulut-geldi', function (e) {
  if (!hazir) return;
  if (e.detail.has('oturum')) { oturumlariOku(); tanidik(); }
  if (e.detail.has('begeni')) sfavsOku();
  if (e.detail.has('sanla')) sanlaOku();
  if (e.detail.has('deste') || e.detail.has('kare')) { yenilenecek(sayfayiYenile); if (view.name === 'home') { sayfayiYenile(); return; } }
  if (view.name === 'home' || view.name === 'study' && view.zor && e.detail.has('tur')) render(); // görev öteki cihazda bitmiş olabilir: kilit açılır
});
// öteki sekmede değişen beğeniler ve kaydırma cevapları: buradaki eski liste üstüne yazmasın
window.addEventListener('storage', function (e) { if (e.key === 'kk.sfavs') sfavsOku(); if (e.key === 'kk.sanla') sanlaOku(); });
document.addEventListener('visibilitychange', function () { if (document.hidden) flushNow(); });
window.addEventListener('pagehide', flushNow);

// tanıtım ekranındaki "Şimdi dene"
Object.assign(dene, {
  bugun: function () { baslat(bugunkuTur()); }, gunluk: function () { go({ name: sade() ? 'gunluk' : 'home' }); }, desteler: function () { go({ name: sade() ? 'desteler' : 'home' }); },
  kaydir: function () { go({ name: 'konu', back: { name: 'home' } }); }, oyunlar: function () { go({ name: sade() ? 'oyunlar' : 'home' }); }, ayarlar: function () { go({ name: sade() ? 'ayarlar' : 'home' }); },
  yaz: function () { var d = deckById('all'); if (yazKartlari(KELIME).length) hazirla(['kartlar'], function () { startYaz(d, d.cards, true); }); else go({ name: 'home' }); },
  test: function () { hazirla(['kartlar', 'test'], function () { var d = siradakiDeste(), q = d ? quizCards(d.cards) : []; if (!q.length) q = quizCards(deckById('all').cards); go({ name: 'home' }); startQuiz('tr', q, 'Çeviri testi'); }); }
});
// yeni cihazda hesaba girildi ve eski kayıt geldi: bu kişi yeni değil, kendiliğinden başlamış tanıtım biter. ESKI: tanıtımın yayına girdiği gün;
// ondan önce çalışmış olan kişinin haftalık görevleri, gezi tarihi ve en az 60 dakikalık hedefi yeni cihazında da görünür
var ESKI = Date.UTC(2027, 0, 3), ESKI_KART = 100;
function tanidik() {
  if (!yolAktif() || !yol.oto) return;
  var n = 0, ilk = Infinity; sessions.forEach(function (s) { if (s.t0 < yol.b) { n += s.e.length; ilk = Math.min(ilk, s.t0); } });
  if (n < ESKI_KART) return;
  yolBitir();
  if (ilk < ESKI) lsSet('kk.prefs', Object.assign(lsGet('kk.prefs', {}), { gorev: true, gezi: '2027-01-15', goal: 60, goalMin: true, tire: true }));
  flushNow(); location.reload();
}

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
