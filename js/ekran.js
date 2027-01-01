// Görünüm değiştirme.

// Her ekran kendini buraya yazar: EKRANLAR.deck = { ciz, tus?, geri? }. Böylece ekran.js hiçbir ekranı tanımak zorunda kalmaz.
var EKRANLAR = {};
var view = { name: 'home' };
var bekleyenYenileme = null; // yeni deste geldi: ana sayfaya dönünce sayfa yenilenir
function yenilenecek(f) { bekleyenYenileme = f; }
function ilkGorunum(v) { view = v; }
function render() { EKRANLAR[view.name].ciz(); }
function go(v) { view = v; if (v.name === 'home' && bekleyenYenileme) bekleyenYenileme(); render(); window.scrollTo(0, 0); }
function goBackTo(b) { go(b); window.scrollTo(0, b.y || 0); }
// tek klavye dinleyicisi: tuşu açık olan ekran işler
document.addEventListener('keydown', function (e) { var x = EKRANLAR[view.name]; if (x.tus) x.tus(e); });

export { EKRANLAR, go, goBackTo, ilkGorunum, render, view, yenilenecek };
