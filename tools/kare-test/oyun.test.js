const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur, SEVIYE, BEN, BOT } = require('../../kare/oyun.js');
global.window = {}; require('../../data/decks.js'); require('../../data/exam.js');
const { romajidenKana } = require('../../oyun/oyun.js');
const satir = window.DECK_DATA.flatMap(d => d.words), s = sozlukKur(satir);
const rnd = t => () => (t = (t * 1103515245 + 12345) % 2147483648) / 2147483648;
const kur = t => new Oyun(s, rnd(t), romajidenKana);

test('tahta: 25 ayrı kanji, köşeler dolu, her karenin yeterli kelimesi var', () => {
  for (let t = 1; t < 50; t++) { const o = kur(t); a.equal(new Set(o.kareler.map(q => q.k)).size, 25); a.ok(o.kareler.every((_, i) => o.kalan(i).length >= 8)); a.equal(o.kareler[20].sahip, BEN); a.equal(o.kareler[4].sahip, BOT); }
});
test('temas: çapraz sayılır, uzak kare alınamaz', () => {
  const o = kur(1); a.deepEqual(o.kareler.map((_, i) => i).filter(i => o.alabilir(BEN, i)), [15, 16, 21]);
  a.equal(o.yaz(BEN, 12, o.kalan(12)[0].t).neden, 'uzak'); a.ok(o.yaz(BEN, 16, o.kalan(16)[0].t).w); a.ok(o.alabilir(BEN, 12));
});
test('tekrar yasağı yalnızca o karede; saldırı kareyi alır', () => {
  const o = kur(2); o.kareler[15].k = '日'; o.kareler[16].k = '本'; o.kareler[21].k = '学';
  a.equal(o.yaz(BEN, 15, '日本').w.t, '日本'); a.equal(o.yaz(BEN, 16, '日本').w.t, '日本');
  o.kareler[16].sahip = BOT; a.equal(o.yaz(BEN, 16, '日本').neden, 'kullanildi'); const r = o.yaz(BEN, 16, 'ほんとう'); a.equal(r.w.t, '本当'); a.equal(r.eski, BOT); a.equal(o.kareler[16].kelimeler.length, 2);
  a.equal(o.yaz(BEN, 21, '日本').neden, 'kanji'); a.equal(o.yaz(BEN, 21, 'ぬぬぬ').neden, 'yok'); a.equal(o.yaz(BEN, 21, 'gakusei').w.t, '学生');
});
test('bot: yalnızca kurala uygun hamle yapar', () => {
  for (const sv in SEVIYE) for (let t = 1; t < 30; t++) { const o = kur(t); for (let n = 0; n < 60 && !o.bitti; n++) { const once = o.kareler.map((_, i) => o.alabilir(BOT, i)), r = o.botOyna(sv); if (!r) break; a.ok(r.w && once[r.i] && r.w.k.includes(o.kareler[r.i].k)); } o.kareler.forEach(q => a.equal(new Set(q.kelimeler.map(x => x.w)).size, q.kelimeler.length)); }
});
test('sınav kelimeleriyle de tahta kurulur', t => {
  const e = new Set(Object.values(window.EXAM_DATA).flat()), z = sozlukKur(satir.filter(w => e.has(w[0] + '|' + w[1]))), o = new Oyun(z, rnd(3));
  a.equal(o.kareler.length, 25); const n = Math.min(...o.kareler.map((_, i) => o.kalan(i).length)); a.ok(n >= 2); t.diagnostic('en az ' + n + ' kelime');
});
test('botsuz: botun karesi yok, tahta dolunca biter', () => {
  const o = new Oyun(s, rnd(4), romajidenKana, false); a.equal(o.sayi(BOT), 0); a.equal(o.bitti, false); a.equal(o.botOyna('zor'), null);
  while (!o.bitti) { const i = o.kareler.findIndex((_, i) => o.alabilir(BEN, i)); a.ok(o.yaz(BEN, i, o.kalan(i)[0].t).w); }
  a.equal(o.sayi(BEN), 25);
});
