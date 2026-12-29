const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur, renkler, tahtaSec, KOLAY, SEVIYE, BEN, BOT } = require('../../kare/oyun.js');
global.window = {}; require('../../data/decks.js'); require('../../data/exam.js');
const { romajidenKana } = require('../../kare/kana.js');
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
test('kare/sozluk.js ve cumleler.js güncel (değilse: node tools/build_kare.js)', () => {
  const oku = f => require('fs').readFileSync(require('path').join(__dirname, '../../kare', f), 'utf8'), y = require('../build_kare.js');
  a.ok(oku('sozluk.js') === y.yazi); a.ok(oku('cumleler.js') === y.cumleYazi);
});
test('görüş: herkes yalnız kendi karelerini ve onlara değenleri görür', () => {
  const o = kur(5), gor = kim => o.kareler.map((_, i) => i).filter(i => o.gorur(kim, i));
  a.deepEqual(gor(BEN), [15, 16, 20, 21]); a.deepEqual(gor(BOT), [3, 4, 8, 9]);
  o.yaz(BEN, 16, o.kalan(16)[0].t); a.ok(o.gorur(BEN, 12)); o.kareler[16].sahip = BOT; a.ok(!o.gorur(BEN, 12) && o.gorur(BEN, 16));
});
test('kolay: tahta 1. ve 2. sınıf kanjilerinden kurulur, sınav kelimeleriyle de', () => {
  const e = new Set(Object.values(window.EXAM_DATA).flat()), r = rnd(11), m = new Map(gkler.slice(0, 900).map(g => [g, 'ggyr'[Math.floor(r() * 4)]]));
  for (const z of [s, sozlukKur(satir, m), sozlukKur(satir.filter(w => e.has(w[0] + '|' + w[1])))]) for (let t = 1; t < 30; t++) {
    const k = tahtaSec(z.kanji, rnd(t), true); a.equal(new Set(k).size, 25); a.ok(k.every(c => KOLAY.has(c)), k.join(''));
  }
});
test('kare seçmeden yazma: kelimenin uyduğu alınabilir kareler', () => {
  const o = kur(2); o.kareler[15].k = '日'; o.kareler[16].k = '本'; o.kareler[21].k = '学'; o.kareler[0].k = '生';
  a.deepEqual(o.adaylar(BEN, '日本'), [15, 16]); a.deepEqual(o.adaylar(BEN, 'gakusei'), [21]); a.deepEqual(o.adaylar(BEN, 'ぬぬぬ'), []); a.deepEqual(o.adaylar(BEN, ''), []);
  o.yaz(BEN, 15, '日本'); a.deepEqual(o.adaylar(BEN, '日本'), [16]);
});
test('kayıt: oyun aynen açılır, bozuk kayıt açılmaz', () => {
  const o = kur(6), n8 = 8;
  for (let n = 0; n < n8; n++) { if (n % 2) o.botOyna('zor'); else { const i = o.kareler.findIndex((_, i) => o.alabilir(BEN, i)); o.yaz(BEN, i, o.kalan(i)[0].t); } }
  const d = JSON.parse(JSON.stringify(o.kaydet())), y = Oyun.ac(d, s, rnd(1), romajidenKana);
  a.deepEqual(y.kareler, o.kareler); a.deepEqual(y.hamleler, o.hamleler); a.deepEqual(y.gorulen, o.gorulen);
  a.equal(Oyun.ac(null, s), null); a.equal(Oyun.ac({ ...d, h: [[1, 'ぬぬ', BEN]] }, s), null);
});
test('güç: kanji sayısı + nadir; güçlü alır, eşitlik kareyi boşa düşürür, kendi karesi güçlendirilir', () => {
  const o = kur(2), w = t => s.yazi.get(t); a.equal(w('日本').guc, 2); a.ok(w('一人一人').guc >= 4);
  a.ok([...s.yazi.values()].every(x => x.guc >= 1 && (x.nadir === x.k.some(c => s.kanji.get(c).length <= 2))));
  o.kareler[16].k = '日'; const k = (kim, t) => { o._koy(kim, 16, w(t)); return o.kareler[16].sahip; };
  a.equal(k(BOT, '日本'), BOT); a.equal(k(BEN, '日'), BOT); a.equal(o.guc(BEN, 16), 1);
  a.equal(k(BEN, '日'), ''); a.equal(k(BEN, '日'), BEN); // 2-2 boşa düşer, 3-2 alır
  a.ok(o.yazilir(BEN, 16) && !o.alabilir(BEN, 16)); a.ok(!o.adaylar(BEN, '毎日').includes(16)); const r = o.yaz(BEN, 16, '毎日'); a.equal(r.yeni, BEN); a.equal(o.guc(BEN, 16), 5);
  a.equal(o.guc(BEN, 20), 2); a.equal(o.guc(BOT, 4), 2);
});
test('kaçanlar: yalnız önüne gelen kanjiler; yazılan ve yeşil girmez, kırmızı ve sarılar önde', () => {
  const r = rnd(3), z = sozlukKur(satir, new Map(gkler.slice(0, 1500).map(g => [g, 'ggyr'[Math.floor(r() * 4)]]))), o = new Oyun(z, r); for (let n = 0; n < 5; n++) { const i = o.kareler.findIndex((_, i) => o.alabilir(BEN, i)); o.yaz(BEN, i, o.kalan(i)[0].t); }
  const l = o.kacanlar(), k = new Set([...o.gorulen].map(i => o.kareler[i].k)), yaz = new Set(o.hamleler.map(h => h.w)); a.ok(l.length > 3 && l.length <= 12);
  a.ok(l.every(w => w.renk !== 'g' && !yaz.has(w) && w.k.some(c => k.has(c)))); a.deepEqual(l.map(w => 'ry'.indexOf(w.renk || '-') < 0 ? 2 : 'ry'.indexOf(w.renk)), l.map(w => 'ry'.indexOf(w.renk || '-') < 0 ? 2 : 'ry'.indexOf(w.renk)).sort());
});
test('bot: kolayda zayıf, zorda güçlü kelimeler yazar', () => {
  const ort = {}; for (const sv of ['kolay', 'zor']) { let t = 0, n = 0; for (let x = 1; x < 60; x++) { const o = kur(x); for (let h = 0; h < 4; h++) { t += o.botOyna(sv).w.guc; n++; } } ort[sv] = t / n; }
  a.ok(ort.zor > ort.kolay + 1, JSON.stringify(ort));
});
test('geri gelen: kanjisi tahtada, ilk yazışta +2, bot yazmaz, kayıttan aynı açılır', () => {
  const g = [['方針', '針', 0], ['政府', '府', 1], ['日本', '本', 0]];
  for (let t = 1; t < 30; t++) {
    const o = new Oyun(s, rnd(t), romajidenKana, true, false, g); a.equal(o.geri.size, 3); a.equal(new Set(o.kareler.map(q => q.k)).size, 25);
    for (const [, k] of g) a.ok(o.kareler.some(q => q.k === k));
    for (let n = 0; n < 6; n++) o.botOyna('zor'); a.ok(!o.hamleler.some(h => o.geri.has(h.w)));
  }
  const o = new Oyun(s, rnd(5), romajidenKana, true, false, g), w = s.yazi.get('日本'); o.kareler[15].k = '日'; const i = o.kareler.findIndex(q => q.k === '本'); a.equal(o.geriBekleyen(i), w);
  a.equal(o.yaz(BEN, 15, '日本').guc, w.guc + 2); a.equal(o.geriBekleyen(i), null); o._koy(BEN, i, w); a.equal(o.hamleler.at(-1).guc, w.guc);
  const y = Oyun.ac(JSON.parse(JSON.stringify(o.kaydet())), s, rnd(9), romajidenKana); a.deepEqual(y.kareler, o.kareler); a.deepEqual(y.geri, o.geri);
  const l = o.sonrakiGeri(g); a.deepEqual(l.slice(0, 2), [['方針', '針', 1], ['政府', '府', 2]]); a.equal(l.length, 3); a.ok(!l.some(x => x[0] === '日本')); a.equal(new Set(l.map(x => x[1])).size, 3);
  a.ok(!o.sonrakiGeri([['政府', '府', 2]]).some(x => x[0] === '政府')); // üç oyunda yazılmadı: bırakılır
  a.equal(new Oyun(s, rnd(1), romajidenKana, true, true, g).geri.size, 1); // kolay tahta: yalnız 本
  a.equal(new Oyun(s, rnd(1), romajidenKana, true, false, [['yok', '本', 0]]).geri.size, 0);
});
test('sınav modu: yalnız iyi bilinmeyen sınav kelimeleri yazılır, dışarıdakinin nedeni söylenir, güç değişmez', () => {
  const { sinavSozluk, bilinenler } = require('../../kare/oyun.js'), e = new Set(Object.values(window.EXAM_DATA).flat()), sl = satir.filter(w => e.has(w[0] + '|' + w[1])), gk = w => w[0] + '|' + w[1];
  const [p, q] = sl.filter(w => w[0].length === 2), bas = (w, g, r) => ({ t0: 1, k: ['1/' + gk(w)], e: [...Array(r).fill([0, 0, 0]), ...Array(g).fill([1, 0, 1])] });
  const b = bilinenler({ a: bas(p, 4, 1), b: bas(q, 3, 1) }); a.ok(b.has(gk(p))); a.ok(!b.has(gk(q)));
  const z = sinavSozluk(s, sl, b), o = new Oyun(z, rnd(5), romajidenKana), k = w => [...w[0]].find(c => /[㐀-鿿]/.test(c)); a.ok(z.yeter); a.ok(!z.yazi.has(p[0]));
  for (const w of z.yazi.values()) a.equal(w.guc, s.yazi.get(w.t).guc);
  o.kareler[16].k = k(p); a.equal(o.yaz(BEN, 16, p[0]).neden, 'bilinen'); o.kareler[16].k = k(q); a.equal(o.yaz(BEN, 16, q[0]).w.t, q[0]);
  const dis = [...s.yazi.values()].find(w => !e.has(w.t + '|' + w.ok[0]) && !sl.some(x => x[0] === w.t)); o.kareler[15].k = dis.k[0]; a.equal(o.yaz(BEN, 15, dis.t).neden, 'sinavdisi'); a.equal(o.yaz(BEN, 15, 'ぬぬぬ').neden, 'yok');
  for (let t = 1; t < 20; t++) { const x = new Oyun(z, rnd(t), romajidenKana); for (let n = 0; n < 40 && !x.bitti; n++) { const r = x.botOyna('zor'); if (!r) break; a.ok(z.yazi.has(r.w.t)); } }
  a.equal(sinavSozluk(s, sl, new Set(sl.slice(5).map(gk))).yeter, false);
});
test('cümle bankası: her sınav kelimesinin sınav destelerinden cümlesi var', () => {
  require('../../kare/sozluk.js'); require('../../kare/cumleler.js'); const { sinav, kelimeler } = window.KARE_SOZLUK, var_ = new Set(window.KARE_CUMLE.filter(c => c[3]).flatMap(c => c[2]));
  a.ok(sinav.length > 500); a.deepEqual(sinav.filter(i => !var_.has(i)).map(i => kelimeler[i][0]), []);
});
test('oda: aynı günlük iki tarafta aynı sonucu verir, geçersiz hamleler ikisinde de atlanır', () => {
  for (let t = 1; t < 25; t++) {
    const k = kur(t).kareler.map(q => q.k), r = rnd(t * 7), ac = l => Oyun.ac({ k: l, botlu: true, h: [] }, s, r, romajidenKana), x = ac(k), y = ac([...k].reverse()), kul = [];
    for (let n = 0; n < 80 && !x.bitti; n++) {
      const kim = Math.floor(r() * 2), i = Math.floor(r() * 25), w = r() < .1 && kul.length ? kul[Math.floor(r() * kul.length)] : x.s.kanji.get(k[i])[Math.floor(r() * x.s.kanji.get(k[i]).length)].t; kul.push(w);
      const p = x.uygula(kim ? BOT : BEN, i, w), q = y.uygula(kim ? BEN : BOT, 24 - i, w); a.equal(!!p, !!q); a.equal(p?.guc, q?.guc);
    }
    const ters = { [BEN]: BOT, [BOT]: BEN, '': '' }; a.deepEqual(x.kareler.map(q => q.sahip), y.kareler.map(q => ters[q.sahip]).reverse()); a.equal(x.sayi(BEN), y.sayi(BOT)); a.equal(x.bitti, y.bitti);
  }
});
