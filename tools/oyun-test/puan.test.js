const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur } = require('../../oyun/oyun.js');
const s = sozlukKur(['学生', '生活', '学校', '大学', '大人', '人生', '先生'].map((t, g) => [t, [t], '', '', g]));

test('ipucusuz kelime 10 puan, her ek bağlantı +5', () => {
  const o = new Oyun(s, '学生'); a.deepEqual(o.dene('大学').puan, { kelime: 10, ceza: 0, halka: 0, tekrar: false });
  o.dene('大人'); a.equal(o.puan, 20);
  const r = o.dene('人生'); a.equal(r.halka, 1); a.equal(r.puan.halka, 5); a.equal(o.puan, 35);
});
test('açılan her basamak 2 puan düşürür, aynı kanjiye dönmek yeniden düşürmez', () => {
  for (const [b, puan] of [[1, 8], [2, 6], [3, 4], [4, 2]]) {
    const o = new Oyun(s, '学生'); o.yardimAc('学');
    for (let n = 1; n < b; n++) a.ok(o.yardimIlerle());
    const t = o.aktifYardim.t; o.yardimAc('生'); o.yardimAc('学'); a.equal(o.aktifYardim.t, t); a.equal(o.aktifYardim.b, b);
    if (b === 4) a.equal(o.yardimIlerle(), null);
    a.equal(o.dene(t).puan.kelime, puan); a.equal(o.puan, puan);
  }
});
test('ipucu istenen değil başka kelime bulunursa ceza yok', () => {
  const o = new Oyun(s, '学生'); o.yardimAc('学'); o.yardimIlerle();
  const baska = ['学校', '大学'].find(t => t !== o.aktifYardim.t); a.equal(o.dene(baska).puan.kelime, 10);
});
test('tekrarda hatırlanan kelime 6 puan, ek basamaklar yine düşürür', () => {
  for (const [ek, puan] of [[0, 6], [1, 4], [3, 1]]) {
    const o = new Oyun(s, '学生'); o.yardimAc('学'); o.cevap(); const y = o.tekrarSor(true);
    for (let n = 0; n < ek; n++) o.yardimIlerle();
    const r = o.dene(y.t); a.equal(r.puan.kelime, puan); a.ok(r.puan.tekrar);
  }
});
test('kartla açılan kelime puan vermez', () => {
  const o = new Oyun(s, '学生'); o.kartlar = ['uc']; o.kartOyna(0); a.equal(o.dugumler.length, 4); a.equal(o.puan, 0);
});
test('cevaptan 6 kelime sonra sorulur', () => {
  const g = sozlukKur(Array.from('一二三四五六七八九', (c, i) => ['大' + c, ['x' + i], '', '', i])), o = new Oyun(g, '大一');
  o.yardimAc('大'); const t = o.cevap().w.t; let n = 0;
  for (const w of g.yazi.keys()) { if (w === t || w === '大一') continue; if (o.tekrarSor()) break; o.sec(0); a.equal(o.dene(w).tur, 'eklendi'); n++; }
  a.equal(n, 6);
});
