// Bölünmüş veri (data/v) asıl verinin tamamını taşıyor mu: js/veri.js'in kurduğu desteler data/decks.js ile tek tek karşılaştırılır.
const test = require('node:test'), a = require('node:assert/strict'), fs = require('fs'), path = require('path'), KOK = path.join(__dirname, '..', '..');
const v = f => JSON.parse(fs.readFileSync(path.join(KOK, 'data/v', f + '.json'), 'utf8'));
// modüller açılırken sayfaya dokunur; burada her şeye boş cevap veren bir sayfa yeter
const sahte = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : sahte, apply: () => sahte, set: () => true });
test('kelimeler, anlamlar, yerler ve cümleler asıl verinin aynısı', async () => {
  const w = globalThis.window = {}; require('../../data/decks.js'); globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.document = globalThis.getComputedStyle = globalThis.addEventListener = sahte;
  const V = await import('../../js/veri.js'), d = v('dizin'); V.veriKur(d, null); V.kartlarKur(v('kartlar')); d.p.forEach((p, i) => V.cumleParcasi(p, v('cumle' + i))); V.cumlelerKur?.();
  let cumle = 0, kart = 0;
  for (const x of w.DECK_DATA) {
    const y = V.deckById(x.id); a.ok(y, x.id); a.equal(y.title, x.title); a.equal(y.sents.length, x.sents.length, x.id);
    x.sents.forEach((s, i) => { const z = y.sents[i]; if (z.n !== s.n || JSON.stringify(z.g) !== JSON.stringify(s.g) || z.t !== s.t) a.fail(`${x.id} cümle ${s.n}`); cumle++; });
    x.words.forEach(([k, r, m, o], i) => { const c = y.butunKartlar[i]; if (c.w !== k || c.r !== r || c.m !== m || JSON.stringify(c.occ.map(q => [...q])) !== JSON.stringify(o.map(q => q.slice(0, 3)))) a.fail(`${x.id} ${k}: ${JSON.stringify([c.w, c.r, c.m, c.occ])}`); kart++; });
  }
  a.ok(cumle > 5000 && kart > 20000, `${cumle} cümle, ${kart} kart`);
});
