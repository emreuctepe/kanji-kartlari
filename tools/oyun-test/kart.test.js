const test = require('node:test'), a = require('node:assert');
const { Oyun, KARTLAR, sozlukKur } = require('../../oyun/oyun.js');
const { tamamla, adim } = require('../../oyun/yerlesim.js');
const s = sozlukKur(require('./sozluk.js'));
const uret = t => () => (t = (t * 1103515245 + 12345) % 2147483648) / 2147483648;
const oyun = (...kartlar) => { const o = new Oyun(s, '合意'); o.kartlar = kartlar; return o; };

test('kart %80 şansla düşer, destede en fazla 3 olur', () => {
  const r = uret(5), sayi = {}; let n = 0;
  for (let i = 0; i < 20000; i++) { const k = oyun().kartDus(r); if (k) { n++; sayi[k] = (sayi[k] || 0) + 1; } }
  a.ok(n > 15700 && n < 16300, String(n)); for (const k of KARTLAR) a.ok(sayi[k] > n / 4, k);
  const o = oyun('uc', 'uc'); a.ok(o.kartDus(() => 0)); a.equal(o.kartDus(() => 0), null); a.equal(o.kartlar.length, 3);
});
test('üç kelime aç', () => {
  const o = oyun('uc'), r = o.kartOyna(0, uret(1));
  a.equal(r.yeni.length, 3); a.equal(o.dugumler.length, 4); a.equal(o.kartlar.length, 0);
  a.ok(r.yeni.every(i => o.kelime(i).k.some(k => '合意'.includes(k)) && o.dugumler[i].kart));
});
test('ipucu kartı bütün basamakları cezasız açar', () => {
  const o = oyun('ipucu', 'ipucu'); a.ok(o.kartOyna(0, uret(1)));
  const y = o.aktifYardim; a.equal(y.b, 4); a.equal(o.kartOyna(0), null); a.equal(o.kartlar.length, 1);
  a.equal(new Oyun(s, null, JSON.parse(JSON.stringify(o.kayit()))).aktifYardim.t, y.t);
  const r = o.dene(y.t); a.equal(r.puan.kelime, 10); a.equal(r.puan.ceza, 0); a.ok(!o.yardimli(r.i));
});
test('rastgele kelime bağımsızdır, boş yere konur, seçilir', () => {
  for (let t = 1; t < 30; t++) {
    const o = oyun('uc', 'rastgele'); o.kartOyna(0, uret(t));
    const konum = []; tamamla(konum, o.baglar, 4); for (let i = 0; i < 200; i++) adim(konum, o.baglar, 1);
    const i = o.kartOyna(0, uret(t)).yeni[0]; tamamla(konum, o.baglar, 5);
    a.equal(o.secili, i); a.ok(!o.baglar.some(b => b.a === i || b.b === i));
    a.ok(o.kelime(i).k.every(k => !o.dugumler.slice(0, i).some(d => k in d.uc)));
    a.ok(konum.slice(0, i).every(p => Math.hypot(p.x - konum[i].x, p.y - konum[i].y) > 100));
  }
});
test('yardımla gelen kelimeler işaretli kalır', () => {
  const o = oyun('uc'); o.yardimAc('意', uret(1));
  const t = o.aktifYardim.t, baska = o._adaylar(0).find(w => w.t !== t).t;
  a.ok(!o.yardimli(o.dene(baska).i)); o.sec(0); a.ok(o.yardimli(o.dene(t).i));
  o.kartOyna(0, uret(2));
  const p = new Oyun(s, null, JSON.parse(JSON.stringify(o.kayit())));
  a.deepEqual(p.dugumler.map((_, i) => p.yardimli(i)), [false, false, true, true, true, true]);
});
test('eski kayıt kartsız açılır', () => {
  const { dugumler, baglar, gosterilen, secili } = oyun().kayit(), o = new Oyun(s, null, { dugumler, baglar, gosterilen, secili });
  a.deepEqual(o.kartlar, []); a.equal(o.puan, 0); a.equal(o.aktifYardim, null);
});
test('kartlarla uzun oyunda kurallar bozulmaz', () => {
  for (let t = 1; t <= 15; t++) {
    const r = uret(t), o = oyun();
    for (let n = 0; n < 60 && !o.bitti; n++) {
      const l = o._kalan(o.aciklar()[0]);
      if (n % 5 === 4) { o.kartlar = [KARTLAR[n % 3]]; const kalan = o.kartOyna(0, r) ? 0 : 1; a.equal(o.kartlar.length, kalan); }
      else a.equal(o.dene(l[Math.floor(r() * l.length)].t).tur, 'eklendi');
      const g = o.dugumler.map(d => s.yazi.get(d.t).grup); a.equal(new Set(g).size, g.length);
      const acik = o.dugumler.flatMap((_, i) => o.aciklar(i)); a.equal(new Set(acik).size, acik.length);
      a.ok(o.bitti || o.aciklar().length);
    }
  }
});
