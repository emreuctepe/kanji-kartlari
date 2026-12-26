// tools/quiz/*.txt → data/quiz.js: çeviri testinin şıkları. Kullanım: node tools/build_quiz.js
// Satır: kelime[|okunuş]: doğruTR=doğruEN ; çeldiriciTR=çeldiriciEN ; … (en az 4 çeldirici; okunuş yalnızca kelime birden
// çok okunuşla kart olduğunda gerekir). data/quiz.js: "kelime|okunuş" -> [[tr…],[en…]], ilk şık doğru; sırayı uygulama karıştırır.
// Hangi destelerin kapsandığı DONE'da; yeni desteler için dosya ekleyip DONE'u genişletmek yeter.
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..'), dir = path.join(__dirname, 'quiz');
var DONE = function (id) { return +id >= 60 && +id <= 70; };
// çevirisi zaten kendi adı olan özel adlar sorulmaz
var SKIP = new Set(['日本', '日本語', '日本人', '京都', '東京', '沖縄', '徳川家康', '桜島', '幸子', '田中', '成田', '九州', '立山', '名古屋', '後楽園']);
global.window = {};
require(path.join(root, 'data', 'decks.js'));
var need = new Map(), all = new Map();
window.DECK_DATA.forEach(function (d) {
  d.words.forEach(function (w) {
    var gk = w[0] + '|' + w[1];
    if (DONE(d.id)) { need.set(gk, w); if (!all.has(w[0])) all.set(w[0], new Set()); all.get(w[0]).add(gk); }
  });
});
var out = {}, err = [];
fs.readdirSync(dir).filter(function (f) { return /\.txt$/.test(f); }).sort().forEach(function (f) {
  fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach(function (l, i) {
    if (!l.trim() || l.indexOf('//') === 0) return;
    var at = f + ':' + (i + 1) + ' ', c = l.indexOf(':'), k = l.slice(0, c).trim();
    var gks = k.indexOf('|') > 0 ? [k] : Array.from(all.get(k) || []);
    if (gks.length !== 1 || !need.has(gks[0])) { err.push(at + k + ': kart ' + (gks.length > 1 ? 'belirsiz ' + gks.join(', ') : 'yok')); return; }
    if (out[gks[0]]) err.push(at + k + ': iki kez');
    var ps = l.slice(c + 1).split(' ; ').map(function (x) { return x.trim().split('='); });
    if (ps.length < 5 || ps.some(function (p) { return p.length !== 2 || !p[0] || !p[1]; })) err.push(at + k + ': eksik şık');
    [0, 1].forEach(function (j) {
      if (new Set(ps.map(function (p) { return p[j].toLowerCase(); })).size !== ps.length) err.push(at + k + ': aynı şık iki kez');
    });
    out[gks[0]] = [ps.map(function (p) { return p[0]; }), ps.map(function (p) { return p[1]; })];
  });
});
need.forEach(function (w, gk) { if (!out[gk] && !SKIP.has(w[0])) err.push('şıkkı yok: ' + gk + ' (' + w[2] + ')'); });
if (err.length) { console.error(err.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(root, 'data', 'quiz.js'), '// tools/build_quiz.js ile üretildi; elle düzenleme\nwindow.QUIZ_DATA = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out).length + ' kelime');
