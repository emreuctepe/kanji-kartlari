// Ana sayfa.
import { REV_MIN } from './sabitler.js';
import { ICON, app, esc } from './araclar.js';
import { acik, yolAktif } from './yol.js';
import { stats, status } from './kayit.js';
import { prefs, sade } from './ayarlar.js';
import { TRUI, TT } from './trdil.js';
import { ALL, DECKS, KELIME, WORDS, cumleSayisi, deckById } from './veri.js';
import { HOME, byRecent, locks } from './klasorler.js';
import { nextFont, pickNextFont } from './yazitipi.js';
import { EKRANLAR, go, view } from './ekran.js';
import { bindStreak, streakHTML } from './gunluk.js';
import { favHomeHTML } from './begeni.js';
import { bindDecks, deckItemHTML } from './deste.js';
import { REV, devamEt, reviewKeys, startReview, yarim } from './oturum.js';
import { startYaz, yazKartlari } from './yazma-ekran.js';
import { openSave, saveLine } from './kayit-penceresi.js';
import { gorunenler } from './plan.js';
import { ayarBagla, klasikPanelHTML } from './ayar-listesi.js';
import { yolDenetle, yolSatiri, yolTuslari } from './tanitim.js';
import { yedekBagla, yedekHTML } from './yedek.js';
import { renderSadeHome } from './sade.js';

var settingsOpen = false;
function renderHome() {
  var tot = { g: 0, y: 0, r: 0, n: 0 }, presses = { g: 0, r: 0 };
  WORDS.forEach(function (w, gk) { tot[status(gk)]++; var s = stats.get(gk); if (s) { presses.g += s.g; presses.r += s.r; } });
  var h = '<div class="wrap">';
  // başlık satırı: sağda Kayıt ve Ayarlar; ayarlar paneli başlığın altında açılır, kaydın durumu alt satırda yazar
  h += '<div class="hd"><h1>' + (TRUI ? 'Kanji dersi' : '<span class="jp">漢字の授業</span>') + ' · Kelime kartları</h1><span class="hd-act">' +
    '<button class="rbtn" id="ara-btn" aria-label="Kelime ara" title="Kelime ara">' + ICON.ara + '</button>' +
    '<button class="rbtn" id="save-btn" aria-label="Kayıt" title="Kayıt">' + ICON.save + '</button>' +
    '<button class="rbtn" id="settings-btn" aria-expanded="' + settingsOpen + '" aria-controls="settings" aria-label="Ayarlar" title="Ayarlar">' + ICON.set + '</button></span></div>';
  h += '<div class="settings" id="settings"' + (settingsOpen ? '' : ' hidden') + '>' + klasikPanelHTML() + '</div>';
  h += '<p class="sub">' + DECKS.length + ' bölüm · ' + WORDS.size + ' kelime · <span id="save-line" role="status"></span></p>' + yedekHTML();
  if (yolAktif()) h += '<p class="yol-satir tnum">' + yolSatiri() + '</p>';
  h += '<div class="summary">' +
    '<div class="stat g"><b>' + tot.g + '</b><span>Öğrendim</span></div>' +
    '<div class="stat y"><b>' + tot.y + '</b><span>Kısmen</span></div>' +
    '<div class="stat r"><b>' + tot.r + '</b><span>Öğrenemedim</span></div>' +
    '<div class="stat"><b>' + tot.n + '</b><span>Yeni</span></div>' +
    '<div class="stat"><b>' + (presses.g + presses.r) + '</b><span>Toplam basış</span></div></div>';
  if (acik('seri')) h += streakHTML();
  var ym = yarim();
  if (ym) h += '<ul class="decks"><li><button class="deck" id="devam"><span class="t">Devam et</span><span class="n tnum">' + (ym.pos + 1) + ' / ' + ym.goal + '</span><span class="meta">Yarım kalan oturum · ' + esc(ym.deck.title) + '</span></button></li></ul>';
  var rk = reviewKeys();
  if (acik('fk')) h += '<ul class="decks"><li><button class="deck" id="rev" style="border-color:var(--bad)"' + (rk.length ? '' : ' disabled') + '>' +
    '<span class="t">' + esc(REV.title) + '</span><span class="n tnum">' + rk.length + ' kart</span>' +
    '<span class="meta">' + 'Tüm destelerden en az ' + REV_MIN + ' kez kırmızı basılmış ve son cevabı kırmızı olan kelimeler · karışık · ✓/✗ kaydedilir, ✓ basınca listeden çıkar' + '</span></button></li></ul>';
  var lk = locks();
  h += '<p class="to-top-row"><button class="btn jump" id="to-bottom" aria-label="En alta git" title="En alta git">↓</button></p>';
  h += '<ul class="decks">';
  if (acik('fav')) h += favHomeHTML();
  byRecent(gorunenler(HOME)).concat(acik('hepsi') ? [ALL] : []).forEach(function (d) { h += deckItemHTML(d, lk); });
  if (acik('hepsi')) h += '<li><button class="deck" data-deck="sents"><span class="t">' + TT('すべての文') + '</span><span class="n tnum">' + cumleSayisi() + ' cümle</span>' +
    '<span class="meta">Ara · alfabetik ya da en çok yanlış yapılan kelimeye göre sırala · cümleye dokununca furigana ve çeviri</span></button></li>';
  var nYaz = yazKartlari(KELIME).length;
  if (nYaz && acik('yaz')) h += '<li><button class="deck" id="yaz"><span class="t">Yazma</span><span class="n tnum">' + nYaz + ' kelime</span>' +
    '<span class="meta">Cevabı hafızandan yaz · az bildiğin kelimede okunuşu, iyi bildiğinde Türkçesinden Japoncası</span></button></li>';
  if (acik('kaydir')) h += '<li><button class="deck" id="swipe"><span class="t">Kaydır</span><span class="n tnum">' + cumleSayisi() + ' cümle</span>' +
    '<span class="meta">Rastgele cümleleri yukarı kaydır · dokun: kelimeleri ve ortak kanjili kelimeler · ✓ anladım, ✗ anlamadım, ★ beğendim</span></button></li>';
  if (acik('oyun')) h += '<li><a class="deck" href="https://doomreader.com/oyunlar/baglanti/"><span class="t">Kanji Bağlantı</span><span class="n">oyun</span>' +
    '<span class="meta">Ortak kanjiyle kelimeleri birbirine bağla · doomreader\'da açılır, internet gerekir</span></a></li>';
  if (acik('oyun')) h += '<li><a class="deck" href="kare/"><span class="t">Kanji Kare</span><span class="n">oyun</span>' +
    '<span class="meta">5×5 tahtada 3 dakika, bota karşı ya da tek başına · kanjiyi içeren kelimeyi yaz, kareyi al</span></a></li>';
  h += '</ul>';
  h += '<p class="to-top-row"><button class="btn jump" id="to-top" aria-label="En üste git" title="En üste git">↑</button></p>';
  h += '</div>';
  app.innerHTML = h;
  var revBtn = document.getElementById('rev');
  if (revBtn) revBtn.addEventListener('click', startReview);
  var yzb = document.getElementById('yaz');
  if (yzb) yzb.addEventListener('click', function () { var d = deckById('all'); startYaz(d, d.cards, true); });
  var dv = document.getElementById('devam'); if (dv) dv.addEventListener('click', function () { devamEt(ym); });
  var swb = document.getElementById('swipe'); if (swb) swb.addEventListener('click', function () { view.y = window.scrollY; go({ name: 'konu', back: view }); });
  bindDecks();
  bindStreak();
  document.getElementById('to-bottom').addEventListener('click', function () { window.scrollTo(0, document.documentElement.scrollHeight); });
  document.getElementById('to-top').addEventListener('click', function () { window.scrollTo(0, 0); });
  document.getElementById('settings-btn').addEventListener('click', function (e) {
    settingsOpen = !settingsOpen;
    e.currentTarget.setAttribute('aria-expanded', settingsOpen);
    document.getElementById('settings').hidden = !settingsOpen;
  });
  if (prefs.rfont && !nextFont) pickNextFont();
  ayarBagla(document.getElementById('settings')); yolTuslari(app); yedekBagla(app);
  document.getElementById('ara-btn').addEventListener('click', function () { view.y = window.scrollY; go({ name: 'ara', back: view }); });
  document.getElementById('save-btn').addEventListener('click', openSave);
  saveLine();
}

EKRANLAR.home = { ciz: function () { if (yolDenetle()) return; if (sade()) renderSadeHome(); else renderHome(); } };
