// Her kanjinin kelimelerde geçen okunuşları: node tools/build_okunus.js [ek kelime dosyası, …] → okunus.js
// Furigananın kanji kanji bölünmesi için (著名人 → 著ちょ 名めい 人じん). Okunuşlar destelerdeki ve cümlelerdeki kelime–okunuş çiftlerinden
// istatistikle öğrenilir (EM); en az iki ayrı kelimede geçmeyen okunuş alınmaz, öyle kelimenin okunuşu bütün kalır (今日, 大人).
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '..');
const { parcala, KANA_BOL } = require('./okunus-govde.js');
global.window ||= {}; require(path.join(kok, 'data', 'decks.js'));
const KANJI = /^[㐀-䶿一-鿿]+$/, ciftler = new Map(), ekle = (t, o) => { for (const [y, r] of KANA_BOL(t, o)) if (r && KANJI.test(y) && /^[ぁ-ゖー]+$/.test(r)) ciftler.set(y + '|' + r, [[...y], r]); };
for (const d of window.DECK_DATA) { for (const w of d.words) ekle(w[0], w[1]); for (const s of d.sents) for (const x of s.g) if (Array.isArray(x)) ekle(x[0], x[1]); }
for (const f of process.argv.slice(2)) { const l = new Function(fs.readFileSync(f, 'utf8') + ';return KELIMELER')(); for (const w of l) for (const o of w[1]) ekle(w[0], o); }
const EN = 4, OLMAZ = /^[んっゃゅょぁぃぅぇぉー]/, l = [...ciftler.values()].filter(([k, r]) => k.length <= 6 && r.length >= k.length);
let P = new Map(); const p = (k, r) => P.size ? P.get(k + r) || 1e-7 : 1 / r.length;
// Bir çiftin bütün bölünmeleri ileri–geri toplamla; her parçanın beklenen payı
function say([k, r], f) {
  const n = k.length, m = r.length, A = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), B = A.map(x => new Float64Array(m + 1)); A[0][0] = 1; B[n][m] = 1;
  const git = (i, j, g) => { for (let u = 1; u <= EN + (n === 1 ? 2 : 0) && j + u <= m; u++) { const o = r.slice(j, j + u); if (!OLMAZ.test(o)) g(j + u, o); } };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (A[i][j]) git(i, j, (z, o) => { A[i + 1][z] += A[i][j] * p(k[i], o); });
  if (!A[n][m]) return;
  for (let i = n - 1; i >= 0; i--) for (let j = 0; j < m; j++) git(i, j, (z, o) => { B[i][j] += p(k[i], o) * B[i + 1][z]; });
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (A[i][j]) git(i, j, (z, o) => { const w = A[i][j] * p(k[i], o) * B[i + 1][z] / A[n][m]; if (w > 1e-6) f(k[i], o, w); });
}
let S;
for (let t = 0; t < 25; t++) { S = new Map(); const T = new Map(); for (const c of l) say(c, (k, o, w) => { S.set(k + o, (S.get(k + o) || 0) + w); T.set(k, (T.get(k) || 0) + w); }); P = new Map([...S].map(([a, w]) => [a, w / (T.get(a[0]) + .5)])); }
// Kendi başına yazılan kanjinin okunuşu (ör. 著る değil 山 やま) tek örnekle de geçerli
const tek = new Set(l.filter(c => c[0].length === 1).map(c => c[0][0] + c[1])), tablo = new Map();
for (const [a, w] of [...S].sort((x, y) => y[1] - x[1])) if (w >= 1.6 || (tek.has(a) && w >= .5)) { const k = a[0]; if (!tablo.has(k)) tablo.set(k, []); tablo.get(k).push(a.slice(1)); }
const yazi = [...tablo].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, o]) => k + o.join(',')).join(' ');
const govde = fs.readFileSync(path.join(__dirname, 'okunus-govde.js'), 'utf8');
fs.writeFileSync(path.join(kok, 'okunus.js'), '// tools/build_okunus.js üretir, elle değiştirme; kodu tools/okunus-govde.js içinde.\n' + govde.replace("'TABLO'", JSON.stringify(yazi)));
const { bol } = require(path.join(kok, 'okunus.js')), cok = l.filter(c => c[0].length > 1), bolunen = cok.filter(([k, r]) => bol(k.join(''), r).length > 1);
console.log(`${tablo.size} kanji, ${Math.round(Buffer.byteLength(yazi) / 1024)} KB · ${cok.length} birleşik kelimenin ${bolunen.length} tanesi bölündü`);
