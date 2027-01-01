// Tanıtım yolculuğunun kuralları (js/yol.js)
const test = require('node:test'), a = require('node:assert/strict');
const depo = new Map(); globalThis.localStorage = { getItem: k => depo.has(k) ? depo.get(k) : null, setItem: (k, v) => depo.set(k, String(v)), removeItem: k => depo.delete(k) };
const gunler = (...n) => Object.fromEntries(n.map((x, i) => ['g' + i, x]));
test('tanıtım', async () => {
  const Y = await import('../../js/yol.js');
  a.equal(Y.yolAktif(), false); a.ok(Y.acik('hepsi') && Y.acik('oyun')); a.deepEqual(Y.maske(), {}); // tanıtım yoksa her şey açık, hiçbir ayar örtülmez
  depo.set('kk.prefs', '{"x":1}'); Y.yolBasla(false); a.equal(Y.adim(), 1); a.ok(!Y.acik('ctx') && !Y.acik('seri')); a.equal(Y.maske().ctx, false); a.equal(Y.maske().shuffle, true);
  a.equal(Y.yolIlerlet(gunler(19, 5)), false); a.equal(Y.adim(), 1); // 20 kart dolmayan gün sayılmaz
  a.equal(Y.yolIlerlet(gunler(20)), true); a.equal(Y.adim(), 2); a.equal(Y.yenilik(), 2); a.equal(Y.yolIlerlet(gunler(20, 3)), false);
  Y.yenilikGoruldu(2); a.equal(Y.yenilik(), 0); a.equal(Y.yolIlerlet(gunler(3)), false); a.equal(Y.adim(), 2); // geri alınan basış açılanı kapatmaz
  a.equal(Y.yolIlerlet(gunler(20, 20, 40, 25)), true); a.equal(Y.adim(), 5); a.deepEqual([Y.yenilik(), (Y.yenilikGoruldu(3), Y.yenilik())], [3, 4]); // biriken yenilikler sırayla
  Y.yolIlerlet(gunler(...Array(40).fill(20))); a.equal(Y.adim(), Y.SON_ADIM); a.deepEqual(Y.maske(), {}); Y.yenilikGoruldu(Y.SON_ADIM); a.equal(Y.yolAktif(), false);
  a.deepEqual([...depo.keys()].sort(), ['kk.prefs', 'kk.yol']); a.equal(depo.get('kk.prefs'), '{"x":1}'); // yalnız kk.yol yazılır
});
test('her adımın metni ve "Şimdi dene" yeri var; örtülen her ayar bir adımda açılır', async () => {
  const Y = await import('../../js/yol.js'); a.equal(Y.ADIMLAR.length, Y.SON_ADIM + 1);
  for (let n = 1; n <= Y.SON_ADIM; n++) { const x = Y.ADIMLAR[n]; a.ok(x.ad && x.ne, 'adım ' + n); if (n > 1) a.ok(x.dene); for (const k of x.ayar || []) if (Y.MASKE[k]) a.equal(Y.MASKE[k][0], n, `${k} ${n}. adımda tanıtılıyor ama açılmıyor`); }
  for (const k in Y.MASKE) a.ok(Y.MASKE[k][0] <= Y.SON_ADIM);
});
