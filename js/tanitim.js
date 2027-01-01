// Tanıtım ekranları: günün yeniliği ve ana sayfadaki ilerleme satırı. Kurallar yol.js'te.
import { GUN_KART } from './sabitler.js';
import { app, dayKey, esc } from './araclar.js';
import { ADIMLAR, SON_ADIM, adim, yenilik, yenilikGoruldu, yol, yolAktif, yolBasla, yolBitir, yolIlerlet } from './yol.js';
import { flushNow } from './kayit.js';
import { prefs, prefsKur } from './ayarlar.js';
import { EKRANLAR, go, view } from './ekran.js';
import { gunKartlari } from './gunluk.js';
import { ayar, ayarBagla, hedefHTML } from './ayar-listesi.js';

// ana sayfa çizilmeden önce: bugünün kartları sayılır, yeni adım açıldıysa tanıtım ekranı gelir. true dönerse ana sayfa çizilmez
function yolDenetle() {
  if (!yolAktif()) return false;
  if (yolIlerlet(gunKartlari(yol.b))) prefsKur();
  if (!yol.grup) { go({ name: 'seviye' }); return true; }
  if (yenilik()) { go({ name: 'yenilik', n: yenilik() }); return true; }
  return false;
}
function bugunKart() { return gunKartlari(yol.b)[dayKey(Date.now())] || 0; }
// "Tanıtım 3 / 14 · bugün 12 / 20 kart"; gün tamamlandıysa yarın ne olacağı
function yolSatiri() {
  var n = bugunKart();
  return 'Tanıtım ' + adim() + ' / ' + SON_ADIM + ' · ' + (n >= GUN_KART ? 'bugünlük tamam, yarın yeni bir şey açılacak' : 'bugün ' + n + ' / ' + GUN_KART + ' kart');
}

function renderYenilik() {
  var n = view.n, x = ADIMLAR[n], son = n === SON_ADIM;
  app.innerHTML = '<div class="wrap yenilik"><p class="sub tnum">' + (son ? 'Tanıtım bitti' : 'Yeni · ' + n + ' / ' + SON_ADIM) + '</p><h1>' + esc(x.ad) + '</h1><p class="yen-ne">' + esc(x.ne) + '</p>' +
    (x.ayar ? '<div class="yen-ayar">' + x.ayar.map(function (k) {
      if (k === 'goal') return '<label class="satir"><span>Günlük hedef</span>' + hedefHTML('opt-goal') + '</label>';
      if (k === 'wait') return '<label class="satir"><span>Cevabı beklet</span><input type="checkbox" class="anahtar" id="opt-wait" data-ayar="wait"' + (prefs.wait ? ' checked' : '') + '></label>';
      var a = ayar(k); return '<label class="satir"><span>' + a.ad + '</span><input type="checkbox" class="anahtar" id="' + a.id + '" data-ayar="' + k + '"' + (prefs[k] ? ' checked' : '') + '></label>';
    }).join('') + '</div>' : '') +
    '<div class="alt"><button class="btn primary buyuk" id="dene">Şimdi dene</button><button class="btn buyuk ikinci" id="sonra">Ana sayfa</button></div></div>';
  ayarBagla(app);
  function kapat() { yenilikGoruldu(n); prefsKur(); }
  document.getElementById('dene').addEventListener('click', function () { kapat(); dene[x.dene](); });
  document.getElementById('sonra').addEventListener('click', function () { kapat(); go({ name: 'home' }); });
}
var dene = {}; // yer adı → oraya götüren işlev; ekranlar kaydeder (ana.js)

function yolTuslari(kok) {
  var b = kok.querySelector('#yol-bas'), a = kok.querySelector('#yol-ac');
  if (b) b.addEventListener('click', function () {
    if (!confirm('Tanıtım baştan başlasın mı? Basışların, destelerin ve ayarların silinmez; yalnız birer birer yeniden açılırlar. İstediğin an "Her şeyi aç" ile çıkabilirsin.')) return;
    flushNow(); yolBasla(false); location.reload();
  });
  if (a) a.addEventListener('click', function () { flushNow(); yolBitir(); location.reload(); });
}
EKRANLAR.yenilik = { ciz: renderYenilik, geri: function () { yenilikGoruldu(view.n); prefsKur(); go({ name: 'home' }); } };

export { bugunKart, dene, yolDenetle, yolSatiri, yolTuslari };
