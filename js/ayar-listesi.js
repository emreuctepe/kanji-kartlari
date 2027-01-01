// Bütün ayarlar tek listede: adı, ne işe yaradığı, hangi grupta olduğu. Klasik paneldeki kutular, Sade'nin Ayarlar sayfası ve tanıtım buradan çizilir.
// sec: açık/kapalı yerine seçenekler [değer, ad]. k: prefs alanı, id: kutunun kimliği, g: grup, sonra: değişince ne olur ('gor' görünüm, 'ciz' ekran yeniden, 'yenile' sayfa yeniden)
import { CUMLE_ZORUNLU, FORGOT_W, HARD_D, ROUND_MAX, TASK_TURS, WELL_D } from './sabitler.js';
import { esc, toast } from './araclar.js';
import { MASKE, adim, yolAktif } from './yol.js';
import { flushNow } from './kayit.js';
import { FS_MAX, FS_MIN, FS_STEP, WAIT_MAX, WAIT_MIN, applyDisplay, hedefler, prefs, savePrefs } from './ayarlar.js';
import { TRUI, TT } from './trdil.js';
import { locks } from './klasorler.js';
import { pickNextFont } from './yazitipi.js';
import { sentenceHTML } from './cumle.js';
import { go, render } from './ekran.js';

var GRUPLAR = [['kart', 'Kart', 'Cümle, karıştırma, cevabı bekletme'], ['okunus', 'Okunuş ve çeviri', 'Furigana, Türkçe, İngilizce, ses'], ['gorunum', 'Görünüm', 'Sade ya da klasik, açık ya da koyu, punto'],
  ['desteler', 'Desteler', 'Kilit, sıralama, sınav modu'], ['gunluk', 'Günlük çalışma', 'Hedef, görevler, gezi tarihi'], ['kaydirma', 'Kaydırma', 'Dokunarak geçme, süre'], ['kayit', 'Kayıt ve bulut', 'Hesap, dosya olarak yedek']];
var AYARLAR = [
  { k: 'shuffle', id: 'opt-shuffle', g: 'kart', ad: 'Karıştır', ac: 'Kartlar karışık sırayla gelir. Kapalıyken destedeki cümle sırası izlenir' },
  { k: 'ctx', id: 'opt-ctx', g: 'kart', ad: 'Ön yüzde cümle', ac: 'Kelime kartın önünde bir örnek cümleyle birlikte görünür' },
  { k: 'ctxrot', id: 'opt-ctxrot', g: 'kart', ad: 'Ön yüzdeki cümleyi değiştir', ac: 'Ön yüzde her seferinde kelimenin cümlelerinden bir başkası çıkar (diğer desteler ve Tatoeba dahil); yeni kelimede önce destenin kendi cümlesi. Destenin cümlesi kartın arkasında hep işaretli durur' },
  { k: 'ctxhide', id: 'opt-ctxhide', g: 'kart', ad: 'İyi bilinen kelimede cümleyi gizle', ac: '✓ sayısı ✗ sayısından en az ' + WELL_D + ' fazla olan kelimeler önce cümlesiz çıkar; Cümleyi göster ile açılır' },
  { k: 'more', id: 'opt-more', g: 'kart', ad: ROUND_MAX + ' karttan sonra devam', ac: ROUND_MAX + ' kart cevaplanınca oturum tamamlanmış sayılır; açıkken listenin sonuna kadar devam edilir, kapalıyken ana ekrana dönülür' },
  { k: 'ctxlink', id: 'opt-ctxlink', g: 'kart', ad: 'Bağlamda oku', ac: 'Karttaki örnek cümlenin etiketine dokununca cümle destesinde önü ve arkasıyla açılır' },
  { k: 'lock', id: 'opt-lock', g: 'desteler', ad: 'Kilit', ac: 'Desteler sırayla açılır: bir destenin tamamı yeşil olunca sıradaki açılır', sonra: 'ciz' },
  { k: 'rfont', id: 'opt-rfont', g: 'gorunum', ad: 'Rastgele font', ac: 'Her oturumda kartlardaki Japonca metin 10 yaygın yazı tipinden biriyle gösterilir' },
  { k: 'recent', id: 'opt-recent', g: 'desteler', ad: 'Son çalışılan üstte', ac: 'Desteleri ve klasörlerin içini en son çalışılandan eskiye sıralar', sonra: 'ciz' },
  { k: 'tr', id: 'opt-tr', g: 'okunus', ad: 'Türkçe çeviriler', ac: 'Kelime anlamları ve cümle çevirileri', sonra: 'gor' },
  { k: 'tate', id: 'opt-tate', g: 'gorunum', ad: 'Dikey yazı' + (TRUI ? '' : ' <span lang="ja">縦書き</span>'), ac: 'Bütün kartlarda Japonca kelime, okunuş ve cümleler yukarıdan aşağı, sağdan sola yazılır' + (TRUI ? '' : ' (縦書き)') },
  { k: 'swTap', id: 'opt-swtap', g: 'kaydirma', ad: 'Kaydırmada dokunarak geç', ac: 'Kaydırma modunda ekrana dokununca sonraki, sol kenara dokununca önceki cümle gelir; kart ⇄ düğmesiyle çevrilir. Kapalıyken dokunmak kartı çevirir' },
  { k: 'fkZor', id: 'opt-fkzor', g: 'gunluk', ad: 'Güne Fukushū ile başla', ac: 'Uygulama açılınca günün ' + TASK_TURS + ' Fukushū turu bitmemişse doğrudan Fukushū başlar; bitmeden çıkılamaz' },
  { k: 'swSure', id: 'opt-swsure', g: 'kaydirma', ad: 'Kaydırma süreye sayılsın', ac: 'Kaydırma modunda geçen zaman günlük süreye eklenir' },
  { k: 'en', id: 'opt-en', g: 'okunus', ad: 'İngilizce çeviriler', ac: 'Cümlelerin İngilizce çevirileri (şimdilik ' + TT('第61–69回').replace('. dersler', '. ders') + ' desteleri)', sonra: 'gor' },
  { k: 'scrollGate', id: 'opt-gate', g: 'kart', ad: 'Cevaptan önce cümleleri gör', sec: [[false, 'Kapalı'], [true, 'Kaydırarak'], ['dokun', 'Dokunarak']],
    ac: 'Kaydırarak: kartın arkası sonuna kadar kaydırılmadan Öğrendim/Öğrenemedim basılamaz. Dokunarak: kelime kartının arkasında cümleler tek tek gelir; ekrana dokun sonraki, sol kenara dokun önceki. İlk ' + CUMLE_ZORUNLU + ' cümle görülünce cevap düğmeleri çıkar, kalanı isteğe bağlıdır' },
  { k: 'adapt', id: 'opt-adapt', g: 'okunus', ad: 'Adaptif furigana', ac: 'Bildiğin (yeşil) ve ✗ sayısı ✓ sayısını en az ' + HARD_D + ' geçen kelimelerin okunuşu cümlelerde gizlenir. Okuyamadığın kelimeye dokun: okunuşu açılır, yeşilse ' + FORGOT_W + ', değilse 1 kırmızı eklenir; tekrar dokununca geri alınır. Kartlardaki ✓/✗ sayıları da gizlenir' },
  { k: 'trAdapt', id: 'opt-tradapt', g: 'okunus', ad: 'Adaptif çeviri', ac: 'Büyük ihtimalle bildiğin cümlelerin Türkçe ve İngilizce çevirisi gizlenir, Çeviri düğmesiyle açılır: kaydırmada anladım dediklerin ve bütün kelimeleri yeşil, yakın zamanda doğrulanmış cümleler' },
  { k: 'tapRed', id: 'opt-tapred', g: 'kart', ad: 'Cümledeki kelimeye dokununca ✗', ac: 'Kart çevrilmeden önce ön yüzdeki cümlede bilmediğin kelimeye dokun: o kelimeye bir ✗ eklenir, tekrar dokununca geri alınır' },
  { k: 'exam', id: 'opt-exam', g: 'desteler', ad: 'Sınav için', ac: (TRUI ? '12–23. ve 63–74. ders' : '第12–23回 ve 第63–74回') + ' destelerinde yalnızca sınav kelimeleri, ' + (TRUI ? '2. sınıf dilbilgisi' : '2年文法') + ' 11–24 destelerinde yalnızca sınav cümleleri sorulur', sonra: 'yenile' },
  { k: 'trui', id: 'opt-trui', g: 'gorunum', ad: 'Türkçe arayüz', ac: 'Klasör, deste ve ekran başlıkları Türkçe gösterilir; kartlardaki Japonca kelime ve cümleler değişmez', sonra: 'yenile' }
];
// klasik panelde alta eklenen yeni ayarlar
var YENI_AYARLAR = [
  { k: 'ses', id: 'opt-ses', g: 'okunus', ad: 'Sesli okuma düğmesi', ac: 'Kartın arkasındaki hoparlöre dokununca kelimeyi ya da cümleyi cihazın Japonca sesi okur' },
  { k: 'sesOto', id: 'opt-sesoto', g: 'okunus', ad: 'Kart çevrilince kelimeyi oku', ac: 'Cevabı gösterince kelime kendiliğinden seslendirilir' },
  { k: 'gunKelime', id: 'opt-gunkelime', g: 'gunluk', ad: 'Günün kelimesi', ac: 'Sade görünümün ana ekranında her gün önce en çok yanlış yaptığın kırmızı kelime gelir; bütün cümleleri okunup cevaplanınca günün kartları açılır. Her ' + CUMLE_ZORUNLU + ' cümlede bir yerin kaydedilir' },
  { k: 'gorev', id: 'opt-gorev', g: 'gunluk', ad: 'Haftalık görevler', ac: 'Haftanın gününe göre çalışılacak desteler ve tamamlanan turlar günlük bölümünde görünür', sonra: 'ciz' },
  { k: 'goalMin', id: 'opt-goalmin', g: 'gunluk', ad: 'Hedef 60 dakikanın altına inmesin', ac: 'Kapatınca 10 dakikadan başlayan hedefler de seçilebilir', sonra: 'ciz' }
];
var HEPSI = AYARLAR.concat(YENI_AYARLAR);
function ayar(k) { return HEPSI.filter(function (a) { return a.k === k; })[0]; }
// tanıtımda henüz açılmamış ayar gösterilmez
function gorunur(a) { return !yolAktif() || !(MASKE[a.k] && adim() < MASKE[a.k][0]); }

function secHTML(ad, k, secenek) {
  return '<div class="sec" role="group" aria-label="' + ad + '">' + secenek.map(function (s) {
    return '<button class="btn' + (prefs[k] === s[0] ? ' on' : '') + '" data-sec="' + k + '" data-v="' + s[0] + '" aria-pressed="' + (prefs[k] === s[0]) + '">' + s[1] + '</button>';
  }).join('') + '</div>';
}
function gorunumHTML() { return secHTML('Görünüm', 'gorunum', [['sade', 'Sade'], ['klasik', 'Klasik']]); }
function temaHTML() { return secHTML('Renk', 'tema', [['oto', 'Otomatik'], ['acik', 'Açık'], ['koyu', 'Koyu']]); }
function beklemeHTML() {
  return '<button class="iconbtn" id="wait-dn" aria-label="Süreyi azalt"' + (prefs.waitSec <= WAIT_MIN ? ' disabled' : '') + '>−</button>' +
    '<b class="tnum" id="wait-val">' + prefs.waitSec + ' sn</b>' +
    '<button class="iconbtn" id="wait-up" aria-label="Süreyi arttır"' + (prefs.waitSec >= WAIT_MAX ? ' disabled' : '') + '>+</button>';
}
function puntoHTML() {
  return '<button class="iconbtn" id="fs-dn" aria-label="Küçült"' + (prefs.fs <= FS_MIN + 1e-9 ? ' disabled' : '') + '>A−</button>' +
    '<b class="tnum" id="fs-val">' + Math.round(prefs.fs * 100) + '%</b>' +
    '<button class="iconbtn" id="fs-up" aria-label="Büyüt"' + (prefs.fs >= FS_MAX - 1e-9 ? ' disabled' : '') + '>A+</button>' +
    '<button class="iconbtn" id="fs-reset"' + (prefs.fs === 1 ? ' hidden' : '') + '>Sıfırla</button>';
}
function ornekHTML() { return '<p class="fsdemo" lang="ja">' + sentenceHTML([['漢字', 'かんじ'], 'を', ['勉強', 'べんきょう'], 'する。'], 0, 0, true) + '</p>'; }
function hedefHTML(id) { return '<select id="' + id + '" data-hedef aria-label="Günlük hedef">' + hedefler().map(function (g) { return '<option value="' + g + '"' + (g === prefs.goal ? ' selected' : '') + '>' + g + ' dk</option>'; }).join('') + '</select>'; }
function geziHTML() { return '<input type="date" id="opt-gezi" value="' + esc(prefs.gezi || '') + '">'; }

// ---------- klasik panel ----------
function kutuHTML(a) {
  if (a.sec) return '<span class="fsctl" title="' + esc(a.ac) + '">' + a.ad + ' ' + secHTML(a.ad, a.k, a.sec) + '</span>';
  return '<label class="toggle" title="' + esc(a.ac) + '"><input type="checkbox" id="' + a.id + '" data-ayar="' + a.k + '"' + (prefs[a.k] ? ' checked' : '') + '> ' + a.ad + '</label>';
}
function klasikPanelHTML() {
  var h = AYARLAR.filter(gorunur).map(kutuHTML).join('');
  if (gorunur({ k: 'wait' })) h += '<span class="fsctl" role="group" aria-label="Cevap bekletme"><label class="toggle" title="Kart açıldıktan sonra Cevabı göster seçilen süre boyunca kapalı kalır"><input type="checkbox" id="opt-wait" data-ayar="wait"' + (prefs.wait ? ' checked' : '') + '> Cevabı beklet</label>' + beklemeHTML() + '</span>';
  h += '<span class="fsctl" role="group" aria-label="Cümle puntosu"><span>Cümle puntosu</span>' + puntoHTML() + '</span>' + ornekHTML();
  h += '<div class="ayar-ek">' + YENI_AYARLAR.filter(gorunur).map(kutuHTML).join('') + '<label class="toggle">Gezi tarihi ' + geziHTML() + '</label></div>';
  h += '<div class="ayar-ek"><span class="fsctl">Görünüm ' + gorunumHTML() + '</span><span class="fsctl">Renk ' + temaHTML() + '</span></div>';
  h += '<div class="ayar-ek">' + tanitimTusuHTML() + '</div>';
  var l = HEPSI.filter(gorunur);
  h += '<details class="ayar-ne"><summary>Ayarlar ne yapar?</summary><dl>' + l.map(function (a) { return '<dt>' + a.ad + '</dt><dd>' + esc(a.ac) + '.</dd>'; }).join('') + '</dl></details>';
  return h;
}
function tanitimTusuHTML() {
  return yolAktif() ? '<button class="btn" id="yol-ac">Her şeyi aç</button>' : '<button class="btn" id="yol-bas">Tanıtımı baştan başlat</button>';
}

// ---------- olaylar (iki görünümde aynı) ----------
function degisti(a) {
  if (a.k === 'rfont' && prefs.rfont) { pickNextFont(); toast('Rastgele font açık · her deste açılışında farklı bir yazı tipi'); }
  if (a.sonra === 'yenile') { flushNow(); location.reload(); }
  else if (a.sonra === 'gor') applyDisplay();
  else if (a.sonra === 'ciz') {
    render(); var el = document.getElementById(a.id); if (el) el.focus({ preventScroll: true });
    var b = a.k === 'lock' && prefs.lock && locks().blocker;
    if (a.k === 'lock' && prefs.lock) toast(b ? 'Kilit açık · sıradaki deste ' + b.title + ' tamamen yeşil olunca açılır' : 'Kilit açık · bütün desteler yeşil');
  }
}
function ayarBagla(kok) {
  var id = function (x) { return kok.querySelector('#' + x); }, bas = function (x, f) { var b = id(x); if (b) b.addEventListener('click', f); };
  kok.querySelectorAll('[data-ayar]').forEach(function (el) {
    el.addEventListener('change', function () { prefs[el.dataset.ayar] = el.checked; savePrefs(); degisti(ayar(el.dataset.ayar) || { k: el.dataset.ayar }); });
  });
  kok.querySelectorAll('[data-sec]').forEach(function (b) {
    b.addEventListener('click', function () {
      var deger = { 'true': true, 'false': false }[b.dataset.v]; if (deger === undefined) deger = b.dataset.v;
      if (prefs[b.dataset.sec] === deger) return;
      prefs[b.dataset.sec] = deger; savePrefs(); applyDisplay();
      if (b.dataset.sec === 'gorunum') { toast(b.dataset.v === 'sade' ? 'Sade görünüm açık' : 'Klasik görünüm açık'); go({ name: 'home' }); return; }
      kok.querySelectorAll('[data-sec="' + b.dataset.sec + '"]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    });
  });
  kok.querySelectorAll('[data-hedef]').forEach(function (s) { s.addEventListener('change', function () { prefs.goal = +s.value; savePrefs(); render(); }); });
  var gz = id('opt-gezi'); if (gz) gz.addEventListener('change', function () { prefs.gezi = gz.value; savePrefs(); });
  function bekle(x) {
    prefs.waitSec = Math.min(WAIT_MAX, Math.max(WAIT_MIN, x)); savePrefs();
    id('wait-val').textContent = prefs.waitSec + ' sn'; id('wait-dn').disabled = prefs.waitSec <= WAIT_MIN; id('wait-up').disabled = prefs.waitSec >= WAIT_MAX;
  }
  bas('wait-dn', function () { bekle(prefs.waitSec - 1); }); bas('wait-up', function () { bekle(prefs.waitSec + 1); });
  function punto(x) {
    prefs.fs = Math.round(Math.min(FS_MAX, Math.max(FS_MIN, x)) * 10) / 10; savePrefs(); applyDisplay();
    id('fs-val').textContent = Math.round(prefs.fs * 100) + '%'; id('fs-dn').disabled = prefs.fs <= FS_MIN + 1e-9; id('fs-up').disabled = prefs.fs >= FS_MAX - 1e-9; id('fs-reset').hidden = prefs.fs === 1;
  }
  bas('fs-dn', function () { punto(prefs.fs - FS_STEP); }); bas('fs-up', function () { punto(prefs.fs + FS_STEP); }); bas('fs-reset', function () { punto(1); });
}

export { GRUPLAR, HEPSI, ayar, ayarBagla, beklemeHTML, geziHTML, gorunumHTML, gorunur, hedefHTML, klasikPanelHTML, ornekHTML, puntoHTML, secHTML, tanitimTusuHTML, temaHTML };
