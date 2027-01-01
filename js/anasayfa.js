// Ana sayfa.
import { ICON, app, esc, toast } from './araclar.js';
import { FORGOT_W, stats, status, store } from './kayit.js';
import { FS_MAX, FS_MIN, FS_STEP, WAIT_MAX, WAIT_MIN, applyDisplay, prefs, savePrefs } from './ayarlar.js';
import { TRUI, TT } from './trdil.js';
import { ALL, DECKS, SENTS, WORDS, deckById } from './veri.js';
import { HOME, byRecent, locks } from './klasorler.js';
import { nextFont, pickNextFont } from './yazitipi.js';
import { HARD_D, sentenceHTML } from './cumle.js';
import { EKRANLAR, go, render, view } from './ekran.js';
import { TASK_TURS, bindStreak, streakHTML } from './gunluk.js';
import { favHomeHTML } from './begeni.js';
import { bindDecks, deckItemHTML } from './deste.js';
import { REV, REV_MIN, ROUND_MAX, WELL_D, reviewKeys, startReview } from './oturum.js';
import { startYaz, yazKartlari } from './yazma-ekran.js';
import { openSave, saveLine } from './kayit-penceresi.js';

var settingsOpen = false;
function renderHome() {
  var tot = { g: 0, y: 0, r: 0, n: 0 }, presses = { g: 0, r: 0 };
  WORDS.forEach(function (w, gk) { tot[status(gk)]++; var s = stats.get(gk); if (s) { presses.g += s.g; presses.r += s.r; } });
  var loading = !store.ready;
  var h = '<div class="wrap">';
  // başlık satırı: sağda Kayıt ve Ayarlar; ayarlar paneli başlığın altında açılır, kaydın durumu alt satırda yazar
  h += '<div class="hd"><h1>' + (TRUI ? 'Kanji dersi' : '<span class="jp">漢字の授業</span>') + ' · Kelime kartları</h1><span class="hd-act">' +
    '<button class="rbtn" id="save-btn" aria-label="Kayıt" title="Kayıt">' + ICON.save + '</button>' +
    '<button class="rbtn" id="settings-btn" aria-expanded="' + settingsOpen + '" aria-controls="settings" aria-label="Ayarlar" title="Ayarlar">' + ICON.set + '</button></span></div>';
  h += '<div class="settings" id="settings"' + (settingsOpen ? '' : ' hidden') + '>' +
    '<label class="toggle"><input type="checkbox" id="opt-shuffle"' + (prefs.shuffle ? ' checked' : '') + '> Karıştır</label>' +
    '<label class="toggle"><input type="checkbox" id="opt-ctx"' + (prefs.ctx ? ' checked' : '') + '> Ön yüzde cümle</label>' +
    '<label class="toggle" title="Ön yüzde her seferinde kelimenin cümlelerinden bir başkası çıkar (diğer desteler ve Tatoeba dahil); yeni kelimede önce destenin kendi cümlesi. Destenin cümlesi kartın arkasında hep işaretli durur"><input type="checkbox" id="opt-ctxrot"' + (prefs.ctxrot ? ' checked' : '') + '> Ön yüzdeki cümleyi değiştir</label>' +
    '<label class="toggle" title="✓ sayısı ✗ sayısından en az ' + WELL_D + ' fazla olan kelimeler önce cümlesiz çıkar; Cümleyi göster ile açılır"><input type="checkbox" id="opt-ctxhide"' + (prefs.ctxhide ? ' checked' : '') + '> İyi bilinen kelimede cümleyi gizle</label>' +
    '<label class="toggle" title="' + ROUND_MAX + ' kart cevaplanınca oturum tamamlanmış sayılır; açıkken listenin sonuna kadar devam edilir, kapalıyken ana ekrana dönülür"><input type="checkbox" id="opt-more"' + (prefs.more ? ' checked' : '') + '> ' + ROUND_MAX + ' karttan sonra devam</label>' +
    '<label class="toggle" title="Karttaki örnek cümlenin etiketine dokununca cümle destesinde önü ve arkasıyla açılır"><input type="checkbox" id="opt-ctxlink"' + (prefs.ctxlink ? ' checked' : '') + '> Bağlamda oku</label>' +
    '<label class="toggle" title="Desteler sırayla açılır: bir destenin tamamı yeşil olunca sıradaki açılır"><input type="checkbox" id="opt-lock"' + (prefs.lock ? ' checked' : '') + '> Kilit</label>' +
    '<label class="toggle" title="Her oturumda kartlardaki Japonca metin 10 yaygın yazı tipinden biriyle gösterilir"><input type="checkbox" id="opt-rfont"' + (prefs.rfont ? ' checked' : '') + '> Rastgele font</label>' +
    '<label class="toggle" title="Desteleri ve klasörlerin içini en son çalışılandan eskiye sıralar"><input type="checkbox" id="opt-recent"' + (prefs.recent ? ' checked' : '') + '> Son çalışılan üstte</label>' +
    '<label class="toggle" title="Kelime anlamları ve cümle çevirileri"><input type="checkbox" id="opt-tr"' + (prefs.tr ? ' checked' : '') + '> Türkçe çeviriler</label>' +
    '<label class="toggle" title="Bütün kartlarda Japonca kelime, okunuş ve cümleler yukarıdan aşağı, sağdan sola yazılır' + (TRUI ? '' : ' (縦書き)') + '"><input type="checkbox" id="opt-tate"' + (prefs.tate ? ' checked' : '') + '> Dikey yazı' + (TRUI ? '' : ' <span lang="ja">縦書き</span>') + '</label>' +
    '<label class="toggle" title="Kaydırma modunda ekrana dokununca sonraki, sol kenara dokununca önceki cümle gelir; kart ⇄ düğmesiyle çevrilir. Kapalıyken dokunmak kartı çevirir"><input type="checkbox" id="opt-swtap"' + (prefs.swTap ? ' checked' : '') + '> Kaydırmada dokunarak geç</label>' +
    '<label class="toggle" title="Uygulama açılınca günün ' + TASK_TURS + ' Fukushū turu bitmemişse doğrudan Fukushū başlar; bitmeden çıkılamaz"><input type="checkbox" id="opt-fkzor"' + (prefs.fkZor ? ' checked' : '') + '> Güne Fukushū ile başla</label>' +
    '<label class="toggle" title="Kaydırma modunda geçen zaman günlük süreye eklenir"><input type="checkbox" id="opt-swsure"' + (prefs.swSure ? ' checked' : '') + '> Kaydırma süreye sayılsın</label>' +
    '<label class="toggle" title="Cümlelerin İngilizce çevirileri (şimdilik ' + TT('第61–69回').replace('. dersler', '. ders') + ' desteleri)"><input type="checkbox" id="opt-en"' + (prefs.en ? ' checked' : '') + '> İngilizce çeviriler</label>' +
    '<label class="toggle" title="Kart çevrildikten sonra sayfa sonuna kadar kaydırılmadan Öğrendim/Öğrenemedim basılamaz"><input type="checkbox" id="opt-gate"' + (prefs.scrollGate ? ' checked' : '') + '> Sonuna kadar kaydırmadan cevaplama</label>' +
    '<label class="toggle" title="Bildiğin (yeşil) ve ✗ sayısı ✓ sayısını en az ' + HARD_D + ' geçen kelimelerin okunuşu cümlelerde gizlenir. Okuyamadığın kelimeye dokun: okunuşu açılır, yeşilse ' + FORGOT_W + ', değilse 1 kırmızı eklenir; tekrar dokununca geri alınır. Kartlardaki ✓/✗ sayıları da gizlenir"><input type="checkbox" id="opt-adapt"' + (prefs.adapt ? ' checked' : '') + '> Adaptif furigana</label>' +
    '<label class="toggle" title="Büyük ihtimalle bildiğin cümlelerin Türkçe ve İngilizce çevirisi gizlenir, Çeviri düğmesiyle açılır: kaydırmada anladım dediklerin ve bütün kelimeleri yeşil, yakın zamanda doğrulanmış cümleler"><input type="checkbox" id="opt-tradapt"' + (prefs.trAdapt ? ' checked' : '') + '> Adaptif çeviri</label>' +
    '<label class="toggle" title="Kart çevrilmeden önce ön yüzdeki cümlede bilmediğin kelimeye dokun: o kelimeye bir ✗ eklenir, tekrar dokununca geri alınır"><input type="checkbox" id="opt-tapred"' + (prefs.tapRed ? ' checked' : '') + '> Cümledeki kelimeye dokununca ✗</label>' +
    '<label class="toggle" title="' + (TRUI ? '12–23. ve 63–74. ders' : '第12–23回 ve 第63–74回') + ' destelerinde yalnızca sınav kelimeleri, ' + (TRUI ? '2. sınıf dilbilgisi' : '2年文法') + ' 11–24 destelerinde yalnızca sınav cümleleri sorulur"><input type="checkbox" id="opt-exam"' + (prefs.exam ? ' checked' : '') + '> Sınav için</label>' +
    '<label class="toggle" title="Klasör, deste ve ekran başlıkları Türkçe gösterilir; kartlardaki Japonca kelime ve cümleler değişmez"><input type="checkbox" id="opt-trui"' + (prefs.trui ? ' checked' : '') + '> Türkçe arayüz</label>' +
    '<span class="fsctl" role="group" aria-label="Cevap bekletme"><label class="toggle" title="Kart açıldıktan sonra Cevabı göster seçilen süre boyunca kapalı kalır"><input type="checkbox" id="opt-wait"' + (prefs.wait ? ' checked' : '') + '> Cevabı beklet</label>' +
    '<button class="iconbtn" id="wait-dn" aria-label="Süreyi azalt"' + (prefs.waitSec <= WAIT_MIN ? ' disabled' : '') + '>−</button>' +
    '<b class="tnum" id="wait-val">' + prefs.waitSec + ' sn</b>' +
    '<button class="iconbtn" id="wait-up" aria-label="Süreyi arttır"' + (prefs.waitSec >= WAIT_MAX ? ' disabled' : '') + '>+</button></span>' +
    '<span class="fsctl" role="group" aria-label="Cümle puntosu"><span>Cümle puntosu</span>' +
    '<button class="iconbtn" id="fs-dn" aria-label="Küçült"' + (prefs.fs <= FS_MIN + 1e-9 ? ' disabled' : '') + '>A−</button>' +
    '<b class="tnum" id="fs-val">' + Math.round(prefs.fs * 100) + '%</b>' +
    '<button class="iconbtn" id="fs-up" aria-label="Büyüt"' + (prefs.fs >= FS_MAX - 1e-9 ? ' disabled' : '') + '>A+</button>' +
    '<button class="iconbtn" id="fs-reset"' + (prefs.fs === 1 ? ' hidden' : '') + '>Sıfırla</button></span>' +
    '<p class="fsdemo" lang="ja">' + sentenceHTML([['漢字', 'かんじ'], 'を', ['勉強', 'べんきょう'], 'する。'], 0, 0, true) + '</p>' +
    '</div>';
  h += '<p class="sub">' + DECKS.length + ' bölüm · ' + WORDS.size + ' kelime · <span id="save-line" role="status"></span></p>';
  h += '<div class="summary">' +
    '<div class="stat g"><b>' + (loading ? '…' : tot.g) + '</b><span>Öğrendim</span></div>' +
    '<div class="stat y"><b>' + (loading ? '…' : tot.y) + '</b><span>Kısmen</span></div>' +
    '<div class="stat r"><b>' + (loading ? '…' : tot.r) + '</b><span>Öğrenemedim</span></div>' +
    '<div class="stat"><b>' + (loading ? '…' : tot.n) + '</b><span>Yeni</span></div>' +
    '<div class="stat"><b>' + (loading ? '…' : (presses.g + presses.r)) + '</b><span>Toplam basış</span></div></div>';
  h += streakHTML();
  var rk = loading ? [] : reviewKeys();
  h += '<ul class="decks"><li><button class="deck" id="rev" style="border-color:var(--bad)"' + (rk.length ? '' : ' disabled') + '>' +
    '<span class="t">' + esc(REV.title) + '</span><span class="n tnum">' + rk.length + ' kart</span>' +
    '<span class="meta">' + (loading ? 'yükleniyor…' : 'Tüm destelerden en az ' + REV_MIN + ' kez kırmızı basılmış ve son cevabı kırmızı olan kelimeler · karışık · ✓/✗ kaydedilir, ✓ basınca listeden çıkar') + '</span></button></li></ul>';
  var lk = locks();
  h += '<p class="to-top-row"><button class="btn jump" id="to-bottom" aria-label="En alta git" title="En alta git">↓</button></p>';
  h += '<ul class="decks">';
  h += favHomeHTML();
  byRecent(HOME).concat([ALL]).forEach(function (d) { h += deckItemHTML(d, lk, loading); });
  h += '<li><button class="deck" data-deck="sents"><span class="t">' + TT('すべての文') + '</span><span class="n tnum">' + SENTS.length + ' cümle</span>' +
    '<span class="meta">Ara · alfabetik ya da en çok yanlış yapılan kelimeye göre sırala · cümleye dokununca furigana ve çeviri</span></button></li>';
  var nYaz = yazKartlari(deckById('all').cards).length;
  if (nYaz) h += '<li><button class="deck" id="yaz"><span class="t">Yazma</span><span class="n tnum">' + nYaz + ' kelime</span>' +
    '<span class="meta">Cevabı hafızandan yaz · az bildiğin kelimede okunuşu, iyi bildiğinde Türkçesinden Japoncası</span></button></li>';
  h += '<li><button class="deck" id="swipe"><span class="t">Kaydır</span><span class="n tnum">' + SENTS.length + ' cümle</span>' +
    '<span class="meta">Rastgele cümleleri yukarı kaydır · dokun: kelimeleri ve ortak kanjili kelimeler · ✓ anladım, ✗ anlamadım, ★ beğendim</span></button></li>';
  h += '<li><a class="deck" href="https://doomreader.com/oyunlar/baglanti/"><span class="t">Kanji Bağlantı</span><span class="n">oyun</span>' +
    '<span class="meta">Ortak kanjiyle kelimeleri birbirine bağla · doomreader\'da açılır, internet gerekir</span></a></li>';
  h += '<li><a class="deck" href="kare/"><span class="t">Kanji Kare</span><span class="n">oyun</span>' +
    '<span class="meta">5×5 tahtada 3 dakika, bota karşı ya da tek başına · kanjiyi içeren kelimeyi yaz, kareyi al</span></a></li>';
  h += '</ul>';
  h += '<p class="to-top-row"><button class="btn jump" id="to-top" aria-label="En üste git" title="En üste git">↑</button></p>';
  h += '</div>';
  app.innerHTML = h;
  var revBtn = document.getElementById('rev');
  if (revBtn) revBtn.addEventListener('click', startReview);
  var yzb = document.getElementById('yaz');
  if (yzb) yzb.addEventListener('click', function () { var d = deckById('all'); startYaz(d, d.cards, true); });
  document.getElementById('swipe').addEventListener('click', function () { view.y = window.scrollY; go({ name: 'konu', back: view }); });
  bindDecks();
  bindStreak();
  document.getElementById('to-bottom').addEventListener('click', function () { window.scrollTo(0, document.documentElement.scrollHeight); });
  document.getElementById('to-top').addEventListener('click', function () { window.scrollTo(0, 0); });
  document.getElementById('settings-btn').addEventListener('click', function (e) {
    settingsOpen = !settingsOpen;
    e.currentTarget.setAttribute('aria-expanded', settingsOpen);
    document.getElementById('settings').hidden = !settingsOpen;
  });
  document.getElementById('opt-rfont').addEventListener('change', function (e) {
    prefs.rfont = e.target.checked; savePrefs();
    if (prefs.rfont) { pickNextFont(); toast('Rastgele font açık · her deste açılışında farklı bir yazı tipi'); }
  });
  if (prefs.rfont && !nextFont) pickNextFont();
  document.getElementById('opt-shuffle').addEventListener('change', function (e) { prefs.shuffle = e.target.checked; savePrefs(); });
  document.getElementById('opt-ctx').addEventListener('change', function (e) { prefs.ctx = e.target.checked; savePrefs(); });
  document.getElementById('opt-ctxrot').addEventListener('change', function (e) { prefs.ctxrot = e.target.checked; savePrefs(); });
  document.getElementById('opt-ctxhide').addEventListener('change', function (e) { prefs.ctxhide = e.target.checked; savePrefs(); });
  document.getElementById('opt-more').addEventListener('change', function (e) { prefs.more = e.target.checked; savePrefs(); });
  document.getElementById('opt-ctxlink').addEventListener('change', function (e) { prefs.ctxlink = e.target.checked; savePrefs(); });
  document.getElementById('opt-exam').addEventListener('change', function (e) { prefs.exam = e.target.checked; savePrefs(); location.reload(); });
  document.getElementById('opt-trui').addEventListener('change', function (e) { prefs.trui = e.target.checked; savePrefs(); location.reload(); });
  document.getElementById('opt-tradapt').addEventListener('change', function (e) { prefs.trAdapt = e.target.checked; savePrefs(); });
  document.getElementById('opt-adapt').addEventListener('change', function (e) { prefs.adapt = e.target.checked; savePrefs(); });
  document.getElementById('opt-tapred').addEventListener('change', function (e) { prefs.tapRed = e.target.checked; savePrefs(); });
  document.getElementById('opt-gate').addEventListener('change', function (e) { prefs.scrollGate = e.target.checked; savePrefs(); });
  document.getElementById('opt-wait').addEventListener('change', function (e) { prefs.wait = e.target.checked; savePrefs(); });
  function setWait(x) {
    prefs.waitSec = Math.min(WAIT_MAX, Math.max(WAIT_MIN, x)); savePrefs();
    document.getElementById('wait-val').textContent = prefs.waitSec + ' sn';
    document.getElementById('wait-dn').disabled = prefs.waitSec <= WAIT_MIN;
    document.getElementById('wait-up').disabled = prefs.waitSec >= WAIT_MAX;
  }
  document.getElementById('wait-dn').addEventListener('click', function () { setWait(prefs.waitSec - 1); });
  document.getElementById('wait-up').addEventListener('click', function () { setWait(prefs.waitSec + 1); });
  document.getElementById('opt-tr').addEventListener('change', function (e) { prefs.tr = e.target.checked; savePrefs(); applyDisplay(); });
  document.getElementById('opt-swtap').addEventListener('change', function (e) { prefs.swTap = e.target.checked; savePrefs(); });
  document.getElementById('opt-fkzor').addEventListener('change', function (e) { prefs.fkZor = e.target.checked; savePrefs(); });
  document.getElementById('opt-swsure').addEventListener('change', function (e) { prefs.swSure = e.target.checked; savePrefs(); });
  document.getElementById('opt-tate').addEventListener('change', function (e) { prefs.tate = e.target.checked; savePrefs(); });
  document.getElementById('opt-en').addEventListener('change', function (e) { prefs.en = e.target.checked; savePrefs(); applyDisplay(); });
  var setFs = function (x) {
    prefs.fs = Math.round(Math.min(FS_MAX, Math.max(FS_MIN, x)) * 10) / 10; savePrefs(); applyDisplay();
    document.getElementById('fs-val').textContent = Math.round(prefs.fs * 100) + '%';
    document.getElementById('fs-dn').disabled = prefs.fs <= FS_MIN + 1e-9;
    document.getElementById('fs-up').disabled = prefs.fs >= FS_MAX - 1e-9;
    document.getElementById('fs-reset').hidden = prefs.fs === 1;
  };
  document.getElementById('fs-dn').addEventListener('click', function () { setFs(prefs.fs - FS_STEP); });
  document.getElementById('fs-up').addEventListener('click', function () { setFs(prefs.fs + FS_STEP); });
  document.getElementById('fs-reset').addEventListener('click', function () { setFs(1); });
  document.getElementById('opt-lock').addEventListener('change', function (e) {
    prefs.lock = e.target.checked; savePrefs(); render();
    document.getElementById('opt-lock').focus({ preventScroll: true });
    var b = locks().blocker;
    if (prefs.lock) toast(b ? 'Kilit açık · sıradaki deste ' + b.title + ' tamamen yeşil olunca açılır' : 'Kilit açık · bütün desteler yeşil');
  });
  document.getElementById('opt-recent').addEventListener('change', function (e) {
    prefs.recent = e.target.checked; savePrefs(); render();
    document.getElementById('opt-recent').focus({ preventScroll: true });
  });
  document.getElementById('save-btn').addEventListener('click', openSave);
  saveLine();
}

EKRANLAR.home = { ciz: renderHome };

export { renderHome };
