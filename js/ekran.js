// Görünüm değiştirme: hangi ekran açık, verisi indi mi, telefonun Geri tuşu, klavye.
//
// Her ekran kendini tanıtır, bu dosya hiçbirini tanımaz:
//   EKRANLAR.deck = { ciz(), gerek?(v) → inmesi beklenen dosyalar (yukle.js), tus?(olay), geri?() }
// gerek'te adı '?' ile başlayan dosya en çok 0,7 saniye beklenir, inmezse ekran onsuz çizilir.
// geri yoksa ekrandaki #back düğmesine basılmış sayılır. v.cizince: ekran ilk çizildiğinde bir kez çalışır.
import { app } from './araclar.js';
import { sade } from './ayarlar.js';
import { eksikler, yukle } from './yukle.js';

var EKRANLAR = {}, view = { name: 'home' };
var bekleyenYenileme = null; // yeni deste geldi: ana sayfaya dönünce sayfa yenilenir
function yenilenecek(f) { bekleyenYenileme = f; }

// ---------- çizim ----------
var sira = 0;
// beklendi: dosya inince yeniden çağrıldı. Gereken liste baştan sorulur; 'kartlar' inmeden kartın hangi cümle parçasını istediği bilinmez
function render(beklendi) {
  var v = view, x = EKRANLAR[v.name], l = x.gerek ? x.gerek(v) : [], no = ++sira;
  var e = eksikler(l.filter(function (a) { return a[0] !== '?'; })), iyi = eksikler(l.filter(function (a) { return a[0] === '?'; }).map(function (a) { return a.slice(1); }));
  function olunca() { if (view !== v || no !== sira) return; ciz(x, v); if (v.yy !== undefined) { window.scrollTo(0, v.yy); delete v.yy; } }
  if (e.length) { bekle(e, no, function () { if (view === v && no === sira) render(true); }); return; }
  if (!iyi.length) { if (beklendi === true) olunca(); else ciz(x, v); return; }
  var z = setTimeout(bitti, 700); yukle(iyi).then(bitti, bitti);
  function bitti() { clearTimeout(z); if (z) { z = 0; olunca(); } }
}
function ciz(x, v) {
  x.ciz(); geriHazirla();
  if (v.cizince) { var f = v.cizince; delete v.cizince; f(); }
}
// veri kısa sürede gelirse hiçbir şey görünmez; gecikirse bekleme, gelmezse hata ekranı
function bekle(adlar, no, olunca) {
  var z = setTimeout(function () { if (no === sira) app.innerHTML = '<div class="wrap bekle" role="status"><p>Yükleniyor…</p><p><button class="btn" id="back">← Vazgeç</button></p></div>', geriBagla(); }, 160);
  yukle(adlar).then(function () { clearTimeout(z); olunca(); }, function () {
    clearTimeout(z); if (no !== sira) return;
    app.innerHTML = '<div class="wrap bekle" role="alert"><h1>İndirilemedi</h1><p>Bu bölümün dosyası inmedi. İnternetini denetleyip yeniden dene. Kaydın duruyor.</p>' +
      '<p class="actions"><button class="btn primary" id="tekrar">Yeniden dene</button><button class="btn" id="back">← Bölümler</button></p></div>';
    geriBagla();
    document.getElementById('tekrar').addEventListener('click', function () { bekle(adlar, no, olunca); });
  });
}
function geriBagla() { var b = document.getElementById('back'); if (b) b.addEventListener('click', function () { go({ name: 'home' }); }); }
// dosyaları inince f çalışır; ekran bu arada değişirse çalışmaz
function hazirla(adlar, f) {
  var e = eksikler(adlar), v = view; if (!e.length) { f(); return; }
  var no = ++sira; bekle(e, no, function () { if (view === v) f(); });
}
function go(v) { view = v; if (v.name === 'home' && bekleyenYenileme) bekleyenYenileme(); delete v.yy; render(); window.scrollTo(0, 0); }
function goBackTo(b) { go(b); b.yy = b.y || 0; window.scrollTo(0, b.yy); }
// listeden açılan sayfaların döndüğü yer: klasikte ana sayfa, Sade'de Desteler
function anaListe() { return { name: sade() ? 'desteler' : 'home' }; }
function ilkGorunum(v) { view = v; }

// ---------- telefonun Geri tuşu ----------
// Ana sayfa dışında her zaman fazladan bir geçmiş adımı durur. Geri'ye basılınca o adım gider, açık pencere kapanır ya da ekranın kendi
// geri davranışı çalışır; hâlâ ana sayfada değilsek adım yeniden konur. Ana sayfada Geri uygulamadan çıkar.
var adim = false;
function acikPencere() { return document.querySelector('dialog[open], .sheet'); }
function geriHazirla() {
  var ic = view.name !== 'home' || !!acikPencere();
  if (ic && !adim) { adim = true; history.pushState({ kk: 1 }, ''); }
}
window.addEventListener('popstate', function () {
  adim = false;
  var p = acikPencere();
  if (p) { if (p.close) p.close(); else p.remove(); }
  else if (view.name !== 'home') {
    var x = EKRANLAR[view.name], b = document.getElementById('back');
    if (x.geri) x.geri(); else if (b) b.click(); else go({ name: 'home' });
  }
  geriHazirla();
});

// tek klavye dinleyicisi: tuşu açık olan ekran işler
document.addEventListener('keydown', function (e) { if (acikPencere()) return; var x = EKRANLAR[view.name]; if (x && x.tus) x.tus(e); });

export { EKRANLAR, anaListe, geriHazirla, go, goBackTo, hazirla, ilkGorunum, render, view, yenilenecek };
