const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur, renkler, tahtaSec, SEVIYE, BEN, BOT } = require('../../kare/oyun.js');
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

const gkler = [...new Set(satir.map(w => w[0] + '|' + w[1]))];
test('renkler: son ✗ kırmızı, ✓ çoğunluktaysa yeşil, yoksa sarı; oturum sırası ve ağırlık sayılır', () => {
  const m = renkler({ b: { t0: 100, k: ['1/a|a', '2/b|b'], e: [[0, 0, 1, 9], [1, 1, 1, 9]] }, a: { t0: 0, k: ['1/a|a', '1/b|b', '1/c|c'], e: [[0, 0, 0, 9, 0, 3], [1, 2, 1, 9], [2, 2, 0, 9]] } });
  a.deepEqual([m.get('a|a'), m.get('b|b'), m.get('c|c'), m.get('d|d')], ['y', 'g', 'r', undefined]); a.equal(renkler(null).size, 0);
});
test('tahta her büyüklükteki kayda uyar; yeterince çalışılmışsa hiç çalışılmamış kanji çıkmaz', t => {
  for (const n of [0, 1, 10, 60, 300, 800, 3000, gkler.length]) for (const [ad, sec] of [['karışık', r => 'ggyr'[Math.floor(r * 4)]], ['hepsi yeşil', () => 'g'], ['hepsi kırmızı', () => 'r']]) {
    const r = rnd(n + 7), m = new Map(gkler.slice(0, n).map(g => [g, sec(r())])), z = sozlukKur(satir, m), o = new Oyun(z, r);
    a.equal(new Set(o.kareler.map(q => q.k)).size, 25); a.ok(o.kareler.every((_, i) => o.kalan(i).length >= 2));
    const cal = o.kareler.filter(q => z.kanji.get(q.k).some(w => w.renk)).length; if (n >= 60) a.equal(cal, 25, ad + n);
    if (n >= 300 && ad === 'karışık') { const [g, k] = [15, 16, 21].reduce(([g, k], i) => { const w = z.kanji.get(o.kareler[i].k); return [g + w.filter(x => x.renk === 'g').length, k + w.filter(x => 'yr'.includes(x.renk || '-')).length]; }, [0, 0]); a.ok(g > k); t.diagnostic(n + ' kelime: ilk 3 kare ' + g + ' yeşil, ' + k + ' zayıf'); }
  }
});
test('bot önce sarı ve kırmızıları yazar; kolayda zayıf kanjileri bırakır, zorda kapar', () => {
  const r = rnd(9), z = sozlukKur(satir, new Map(gkler.slice(0, 900).map(g => [g, 'ggyr'[Math.floor(r() * 4)]]))), ort = {};
  for (const sv of ['kolay', 'zor']) { let t = 0, n = 0; for (let x = 0; x < 80; x++) { const o = new Oyun(z, r); for (let h = 0; h < 5; h++) { const vardi = o.kareler.map((_, i) => o.kalan(i).some(w => 'yr'.includes(w.renk || '-'))), s = o.botOyna(sv); a.equal('yr'.includes(s.w.renk || '-'), vardi[s.i]); t += o.zayiflik(s.i); n++; } a.ok(o.zayiflar(BOT).every(w => 'yr'.includes(w.renk))); } ort[sv] = t / n; }
  a.ok(ort.zor > ort.kolay + .1, JSON.stringify(ort));
});
