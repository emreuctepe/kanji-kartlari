// Çizim tanıma kalıplarına çizgileri ekler: node tools/build_kalip.js <kanjivg.xml> → kare/kanji-kalip.bin
// Çizgi verisi KanjiVG'den (© Ulrich Apel, CC BY-SA 3.0, https://kanjivg.tagaini.net); üretilen dosya da aynı lisansladır.
// Dosya: ad uzunluğu (2 bayt) · kanjiler · kanji başına 128 bayt özellik · kanji başına çizgi sayısı (1 bayt) · çizgi başına 9 bayt (6 nokta, eksen başına 6 bit).
const fs = require('fs'), path = require('path'), C = require('../kare/cizim.js'), hedef = path.join(__dirname, '..', 'kare', 'kanji-kalip.bin');
// SVG yolu (yalnız M m C c S s; KanjiVG'de başkası yok) → noktalar
function yol(d) {
  const p = [], t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g); let i = 0, k = '', x = 0, y = 0, cx = 0, cy = 0; const say = () => +t[i++];
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) k = t[i++]; const g = k === k.toLowerCase(), a = g ? x : 0, b = g ? y : 0;
    if (/m/i.test(k)) { x = a + say(); y = b + say(); cx = x; cy = y; p.push([x, y]); k = g ? 'l' : 'L'; }
    else if (/l/i.test(k)) { x = a + say(); y = b + say(); cx = x; cy = y; p.push([x, y]); }
    else if (/[cs]/i.test(k)) {
      let x1 = 2 * x - cx, y1 = 2 * y - cy; if (/c/i.test(k)) { x1 = a + say(); y1 = b + say(); }
      const x2 = a + say(), y2 = b + say(), x3 = a + say(), y3 = b + say();
      for (let n = 1; n <= 12; n++) { const u = n / 12, v = 1 - u; p.push([v ** 3 * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * x3, v ** 3 * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * y3]); }
      cx = x2; cy = y2; x = x3; y = y3;
    } else throw new Error('bilinmeyen yol komutu ' + k);
  }
  return p;
}
function oku(xml) {
  const m = new Map(); for (const [, id, ic] of xml.matchAll(/<kanji id="kvg:kanji_([0-9a-f]+)">([\s\S]*?)<\/kanji>/g)) m.set(String.fromCodePoint(parseInt(id, 16)), [...ic.matchAll(/<path [^>]*\bd="([^"]+)"/g)].map(x => yol(x[1]))); return m;
}
module.exports = { oku };
if (require.main === module) {
  const vg = oku(fs.readFileSync(process.argv[2], 'utf8')), k = C.ac(fs.readFileSync(hedef)), cizgi = k.kanjiler.map(x => vg.get(x) || []);
  // özellik: yazı tipinin iskeleti ile el yazısı biçiminin ortalaması (yalnız ilk kez; yeniden çalıştırınca bir daha karışmaz)
  const dizi = k.dizi.map((d, i) => { if (!cizgi[i].length || k.cizgi) return d; const v = C.ozellik(C.noktala(cizgi[i])); return C.birle(d.map((x, n) => x + v[n])); });
  fs.writeFileSync(hedef, C.paketle(k.kanjiler, dizi, cizgi));
  console.log(`${k.kanjiler.length} kanji, çizgisi olmayan: ${k.kanjiler.filter((_, i) => !cizgi[i].length).join('') || 'yok'}, ${Math.round(fs.statSync(hedef).size / 1024)} KB`);
}
