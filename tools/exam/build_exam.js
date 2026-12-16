// Sınav kelimeleri (tools/exam/kanji-kelimeler.json: Kanji in Context III. bölüm altı çizili kelimeler) →
// data/exam.js: her deste için (第12–23回 = A seti, 第63–74回 = B seti) sınav kelimesine karşılık gelen kartlar.
// Listede çekimli biçim (押さえて), destede sözlük biçimi (押さえる) olabildiği için kart, cümlede sınav kelimesinin
// geçtiği yerle örtüşüyorsa seçilir. Kullanım: node tools/exam/build_exam.js
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..', '..');
global.window = {};
require(path.join(root, 'data', 'decks.js'));
var D = window.DECK_DATA, E = require('./kanji-kelimeler.json');
var SETS = { A: [12, 23], B: [63, 74] }, KANA = /[぀-ヿ]/;
function plain(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[0]; }).join(''); }
// x: deste kelimesi [kelime, okunuş, anlam, geçişler], o: bir geçiş [cümle, başlangıç, bitiş], p: cümle metni, e: sınav kelimesi
function hit(x, o, p, e) {
  var w = e.kelime, er = e.okunus, cr = x[1];
  if (x[0] === w) return true;
  for (var i = p.indexOf(w); i >= 0; i = p.indexOf(w, i + 1)) {
    var s = i, t = i + w.length;
    if (o[1] >= s && o[2] <= t) return true;                       // kart, sınav kelimesinin içinde (ya da aynısı)
    if (o[1] < t && o[2] > s) {                                    // örtüşme: okunuş da uyuşmalı
      if (w.length > 1 && (cr.indexOf(er) >= 0 || (cr.length >= 2 && er.indexOf(cr.slice(0, -1)) === 0))) return true;
      // tek kanji (的 → 的を射る): kart o kanjiyle başlayıp kanayla devam ediyorsa
      if (w.length === 1 && o[1] === s && cr.indexOf(er) === 0 && KANA.test(x[0][1] || '')) return true;
    }
  }
  return false;
}
var out = {}, miss = [];
Object.keys(SETS).forEach(function (k) {
  var ws = E[k].kelimeler, r = SETS[k], used = new Set();
  D.filter(function (d) { return /^\d+$/.test(d.id) && +d.id >= r[0] && +d.id <= r[1]; }).forEach(function (d) {
    var P = d.sents.map(function (s) { return plain(s.g); });
    out[d.id] = d.words.filter(function (x) {
      var ok = false;
      x[3].forEach(function (o) { ws.forEach(function (e) { if (hit(x, o, P[o[0]], e)) { ok = true; used.add(e.kelime); } }); });
      return ok;
    }).map(function (x) { return x[0] + '|' + x[1]; });
  });
  ws.forEach(function (e) { if (!used.has(e.kelime)) miss.push(k + ': ' + e.kelime); });
});
fs.writeFileSync(path.join(root, 'data', 'exam.js'),
  '// tools/exam/build_exam.js ile üretildi; elle düzenleme\nwindow.EXAM_DATA = ' + JSON.stringify(out) + ';\n');
var n = Object.keys(out).reduce(function (a, k) { return a + out[k].length; }, 0);
console.log(n + ' kart, ' + Object.keys(out).length + ' deste' + (miss.length ? '; kartı olmayan: ' + miss.join(', ') : ''));
