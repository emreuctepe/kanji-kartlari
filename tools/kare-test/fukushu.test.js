const test = require('node:test'), assert = require('node:assert'), F = require('../../fukushu.js');
const G = 864e5, simdi = 1e12, kar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const kel = (ad, g, r, art, gun) => ({ ad, g, r, art, lastAt: simdi - gun * G }), sirala = l => F.sirala(l, x => [x], simdi, kar);
test('bekleme: aynı gün tekrar sayılmaz, yanlış sıfırlar', () => {
  const s = {}; F.bas(s, 1, 0); F.bas(s, 1, 1000); assert.equal(s.art, 1); F.bas(s, 1, G); assert.equal(s.art, 2); F.bas(s, 0, 2 * G); assert.equal(s.art, 0); F.bas(s, 1, 2 * G + 5); assert.equal(s.art, 1);
  F.bas(s, 1, 4 * G, 'tr'); assert.equal(s.art, 1); F.bas(s, 1, 5 * G, 't'); assert.equal(s.art, 3);
});
test('ilk dilim: 10 en çok yanlış, 5 en gecikmiş, 5 rastgele', () => {
  const l = [];
  for (let i = 0; i < 40; i++) l.push(kel('y' + i, 0, 1 + i, 0, 2));
  for (let i = 0; i < 40; i++) l.push(kel('g' + i, 9, 0, 1, 5 + i));
  for (let i = 0; i < 200; i++) l.push(kel('b' + i, 9, 0, 4, 1));
  const q = sirala(l), d = new Set(q.slice(0, 20).map(x => x.ad));
  assert.equal(q.length, l.length); assert.equal(new Set(q).size, l.length);
  for (let i = 30; i < 40; i++) assert(d.has('y' + i)); for (let i = 35; i < 40; i++) assert(d.has('g' + i));
  const d2 = new Set(q.slice(20, 40).map(x => x.ad)); let n = 0; for (let i = 20; i < 30; i++) n += d2.has('y' + i) || d.has('y' + i); assert.equal(n, 10);
});
test('az önce yanlış yapılan hemen öne geçmez, ertesi gün geçer', () => {
  const l = [...Array(300)].map((_, i) => kel('b' + i, 9, 0, 4, 1)); let once = 0;
  for (let k = 0; k < 200; k++) once += sirala(l.concat(kel('x', 0, 20, 0, 0.1))).findIndex(x => x.ad === 'x') < 20;
  assert(once < 40); for (let k = 0; k < 50; k++) assert(sirala(l.concat(kel('x', 0, 20, 0, 1))).findIndex(x => x.ad === 'x') < 20);
});
test('az kelime, boş liste', () => { assert.equal(sirala([kel('a', 1, 0, 1, 0)]).length, 1); assert.deepEqual(sirala([]), []); });
