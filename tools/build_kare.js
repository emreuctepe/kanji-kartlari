// Kanji Kare'nin küçük sözlüğü ve cümle bankası: node tools/build_kare.js → kare/sozluk.js, kare/cumleler.js
// data/decks.js 2,8 MB (cümleler, açıklamalar); oyuna yalnız kelime, okunuş ve anlam gerek. Desteler ya da sınav listesi değişince yeniden çalıştır.
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..');
global.window ||= {};
for (const f of ['decks', 'exam', 'exam_gramer']) require(path.join(kok, 'data', f + '.js'));
const { DECK_DATA, EXAM_DATA, EXAM_GRAMMAR } = window;
const gk = w => w[0] + '|' + w[1], sinav = new Set([...Object.values(EXAM_DATA).flat(), ...Object.values(EXAM_GRAMMAR).flatMap(d => d.words).map(gk)]);
const kelimeler = new Map(), ekle = (w, ek) => { if (!kelimeler.has(gk(w)) && /[㐀-䶿一-鿿]/.test(w[0])) kelimeler.set(gk(w), [w[0], w[1], w[2], ...ek]); };
// dördüncü alan: 1 sınavda da var, 2 yalnız sınavda (destelerde yok)
for (const w of DECK_DATA.flatMap(d => d.words)) ekle(w, sinav.has(gk(w)) ? [1] : []);
for (const w of Object.values(EXAM_GRAMMAR).flatMap(d => d.words)) ekle(w, [2]);
// Cümle bankası: ["漢字[かんじ]を…", Türkçe, [kelime sırası (sozluk.js'teki), …], 1: Kanji in Context sınav destesinden]; aynı cümle bir kez
const sira = new Map([...kelimeler.keys()].map((k, i) => [k, i])), cumleler = new Map();
for (const d of DECK_DATA) d.sents.forEach((c, n) => {
  const duz = c.g.map(x => typeof x === 'string' ? x : x[0]).join(''); if (!c.t || !/[㐀-䶿一-鿿]/.test(duz)) return;
  if (!cumleler.has(duz)) cumleler.set(duz, [c.g.map(x => typeof x === 'string' ? x : x[0] + '[' + x[1] + ']').join('\u200b'), c.t.replace(/(\p{L})-(?=\p{L})/gu, '$1'), new Set()]);
  if (/^\d+$/.test(d.id) && EXAM_DATA[d.id]) cumleler.get(duz)[3] = 1;
  for (const w of d.words) if ((w[3] || []).some(y => y[0] === n) && sira.has(gk(w))) cumleler.get(duz)[2].add(sira.get(gk(w)));
});
const cumleYazi = '// tools/build_kare.js üretir, elle değiştirme.\nwindow.KARE_CUMLE = ' + JSON.stringify([...cumleler.values()].map(c => [c[0], c[1], [...c[2]], ...(c[3] ? [1] : [])])) + ';\n';
// Sınav modu: Kanji in Context destelerinin (第N回, kimliği sayı) sınav kelimeleri, sozluk.js'teki sıralarıyla
const kic = Object.keys(EXAM_DATA).filter(id => /^\d+$/.test(id)).flatMap(id => EXAM_DATA[id]).map(k => sira.get(k)).filter(i => i !== undefined);
const yazi = '// tools/build_kare.js üretir, elle değiştirme.\nwindow.KARE_SOZLUK = ' + JSON.stringify({ desteler: DECK_DATA.map(d => d.id), sinav: [...new Set(kic)], kelimeler: [...kelimeler.values()] }) + ';\n';
if (require.main === module) { fs.writeFileSync(path.join(kok, 'kare', 'sozluk.js'), yazi); fs.writeFileSync(path.join(kok, 'kare', 'cumleler.js'), cumleYazi); console.log(`${cumleler.size} cümle, ${Math.round(Buffer.byteLength(cumleYazi) / 1024)} KB`); console.log(`${kelimeler.size} kelime, ${Math.round(Buffer.byteLength(yazi) / 1024)} KB`); }
module.exports = { yazi, cumleYazi };
