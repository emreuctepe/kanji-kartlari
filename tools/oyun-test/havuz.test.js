const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur } = require('../../oyun/oyun.js');
const sinav = sozlukKur(require('./sozluk.js'));

const baglanabilir = [...sinav.yazi.values()].filter(w => w.k.some(k => sinav.kanji.get(k).length > 1));
const rast = t => n => (t = (t * 1103515245 + 12345) % 2147483648) % n;
test('havuz: yalnızca sınav kelimeleri, hepsi Türkçe anlamlı', () => {
  const liste = new Set(Object.values(window.EXAM_DATA).flat().map(x => x.split('|')[0]));
  a.deepEqual(new Set(sinav.yazi.keys()), liste);
  for (const w of sinav.yazi.values()) { a.ok(w.tr, w.t); a.ok(w.ok[0], w.t); a.ok(w.k.length, w.t); }
});
test('hiç takılmadan bağlanabilir bütün sınav kelimelerine ulaşılır', t => {
  for (let tohum = 1; tohum <= 8; tohum++) {
    const r = rast(tohum), o = new Oyun(sinav, baglanabilir[r(baglanabilir.length)].t); let ada = 0;
    for (;;) {
      if (o.bitti) { const d = o.devam(); if (!d) break; if (d.tur === 'ada') ada++; }
      const l = o._adaylar(o.secili); a.ok(l.length, 'seçilide yazılacak kelime olmalı');
      a.equal(o.dene(l[r(l.length)].t).tur, 'eklendi');
    }
    a.equal(o.dugumler.length, baglanabilir.length);
    if (tohum === 1) t.diagnostic(`${baglanabilir.length} / ${sinav.yazi.size} kelime, ${ada} ada, ${o.halka} halka`);
  }
});
test('her kelimenin ders cümlesi var, kelime cümlede doğru yerde', () => {
  for (const w of sinav.yazi.values()) {
    const { g, s, e, t } = w.cumle, p = g.map(x => typeof x === 'string' ? x : x[0]).join('');
    a.ok(t, w.t); a.equal(p.slice(s, e)[0], w.t[0], w.t);
  }
});
test('hep cevap göstertince de oyun biter', () => {
  for (let tohum = 1; tohum <= 6; tohum++) {
    const r = rast(tohum), o = new Oyun(sinav, baglanabilir[r(baglanabilir.length)].t);
    for (let n = 0; ; n++) {
      a.ok(n < 4000, 'sonsuz döngü');
      if (!o.tekrarSor() && o.bitti && !o.devam()) break;
      if (!o.aktifYardim) {
        const k = o.bitti ? o.kelime(o.secili).k.find(k => o.kalanKanji.has(k)) : o.aciklar()[0];
        a.ok(k, 'ipucu istenecek kanji olmalı'); a.ok(o.yardimAc(k, () => r(1000) / 1000));
      }
      if (r(3)) a.ok(o.cevap()); else a.equal(o.dene(o.aktifYardim.t).tur, 'eklendi');
      const acik = o.dugumler.flatMap((_, i) => o.aciklar(i)); a.equal(new Set(acik).size, acik.length);
    }
    a.equal(o.tekrar.length, 0);
  }
});
