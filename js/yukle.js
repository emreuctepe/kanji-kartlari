// Veri dosyalarının indirilmesi. Her dosya bir kez istenir; kopan istek bir kez daha denenir, yine olmazsa sonraki istekte baştan.
//   'kartlar'  anlamlar ve kelimelerin cümledeki yerleri     'cumle3'  üçüncü cümle parçası
//   'test'     çeviri testinin şıkları                       'hepsi'   kartlar + bütün cümleler (SENTS kurulu)
import { lsGet } from './depo.js';
import { HAZIR, WORDS, cumleParcasi, cumlelerKur, kartOf, kartlarKur, veriKur } from './veri.js';

var YOL = 'data/v/', PARCA = [], istek = {}, hazir = new Set(), QUIZ = {};
function al(ad) {
  var f = function () { return fetch(YOL + ad + '.json').then(function (r) { if (!r.ok) throw new Error(ad + ' inmedi: ' + r.status); return r.json(); }); };
  return f().catch(function () { return new Promise(function (ok) { setTimeout(ok, 1200); }).then(f); });
}
function betik(yol) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = yol; s.onload = ok; s.onerror = function () { no(new Error(yol + ' inmedi')); }; document.head.appendChild(s); }); }
function tek(ad) {
  if (hazir.has(ad)) return Promise.resolve();
  if (istek[ad]) return istek[ad];
  var s = ad === 'hepsi' ? yukle(['kartlar'].concat(PARCA.map(function (_, i) { return 'cumle' + i; }))).then(cumlelerKur)
    : al(ad).then(function (v) { if (ad === 'kartlar') kartlarKur(v); else if (ad === 'test') QUIZ = v; else cumleParcasi(PARCA[+ad.slice(5)], v); });
  return istek[ad] = s.then(function () { hazir.add(ad); delete istek[ad]; }, function (e) { delete istek[ad]; throw e; });
}
function yukle(adlar) { return Promise.all(adlar.map(tek)); }
function eksikler(adlar) { return adlar.filter(function (a) { return !hazir.has(a); }); }
// cümle numaralarının bulunduğu parçalar
function parcalari(nolar) {
  var s = new Set();
  nolar.forEach(function (v) { if (v >= HAZIR || v === undefined) return; var a = 0, b = PARCA.length - 1; while (a < b) { var o = (a + b + 1) >> 1; if (PARCA[o] <= v) a = o; else b = o - 1; } s.add('cumle' + a); });
  return Array.from(s);
}
// açık karta gerekenler: kendi destesindeki cümleler şart, öteki destelerdekiler inmişse gösterilir
function kartParcalari(c, yerler, arka) {
  if (eksikler(['kartlar']).length) return ['kartlar'];
  return parcalari((yerler || c.occ).map(function (o) { return c.deck.cno[o[0]]; })).concat(arka ? kelimeParcalari(c.gk) : []);
}
// açılış: dizin (index.html önceden ister) ve sınav modundaysa sınav listeleri
function dizinYukle() {
  var sinav = lsGet('kk.prefs', {}).exam ? Promise.all([betik('data/exam.js'), betik('data/exam_gramer.js')]).then(function () { return { kelimeler: window.EXAM_DATA, gramer: window.EXAM_GRAMMAR }; }) : null;
  return Promise.all([al('dizin'), sinav]).then(function (x) { PARCA = x[0].p; veriKur(x[0], x[1]); });
}
// ana sayfa çizildikten sonra kalan parçalar sırayla iner; ekranın istediği dosya sıra beklemez
function arkadaYukle() {
  var l = ['kartlar'].concat(PARCA.map(function (_, i) { return 'cumle' + i; })), i = 0;
  return new Promise(function (ok) { (function sonraki() { if (i < l.length) tek(l[i++]).catch(function () {}).then(function () { setTimeout(sonraki, 30); }); else ok(); })(); });
}
// kelimenin bütün destelerdeki cümleleri için gereken dosyalar (kelime sayfası, kart arkası)
function kelimeParcalari(gk) {
  if (eksikler(['kartlar']).length) return ['kartlar'];
  return ['kartlar'].concat(parcalari(WORDS.get(gk).decks.flatMap(function (id) { var c = kartOf(id, gk); return c.occ.map(function (o) { return c.deck.cno[o[0]]; }); })).map(function (a) { return '?' + a; }));
}

export { QUIZ, arkadaYukle, betik, dizinYukle, eksikler, kartParcalari, kelimeParcalari, parcalari, yukle };
