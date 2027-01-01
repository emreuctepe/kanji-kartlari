// Her ekran, iki görünümde, telefon boylarında: yana taşma yok, yazılar düğmesine sığıyor, dokunulan yerler yeterli, hata yok.
// node --test tools/ekran-test/yerlesim.test.js
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { chromium } = require('playwright'), { sunucu, sayfa, BOYLAR } = require('./ortak.js'), E = require('./ekranlar.js'), denetle = require('./denetle.js');
let s, t; before(async () => { s = await sunucu(); t = await chromium.launch(); }); after(async () => { await t.close(); s.kapat(); });
for (const [ad, L] of [['klasik', E.KLASIK], ['sade', E.SADE]]) test(ad, { concurrency: 5 }, async k => {
  await Promise.all(Object.entries(L).map(([e, [saklanan, git]], i) => k.test(e, async () => {
    const p = await sayfa(t, s.adres, { boy: BOYLAR.iphone, saklanan, koyu: i % 2 === 1 }); // açık ve koyu sırayla
    try {
      await p.waitForSelector(E.HAZIR, { timeout: 15000 }); await p.waitForTimeout(250); await git(p); const sorun = [];
      for (const b of ['iphone', 'dar', 'kucuk', 'katlanir', 'yan']) { await p.setViewportSize(BOYLAR[b]); await p.waitForTimeout(120); for (const m of await p.evaluate(denetle)) sorun.push(`${b}: ${m}`); }
      assert.deepEqual(sorun, []); assert.deepEqual(p.hatalar, []);
    } finally { await p.context().close(); }
  })));
});
test('Kanji Kare: tahta ve klavye her boyda sığar', { concurrency: 3 }, async k => {
  await Promise.all(['katlanir', 'kucuk', 'iphone'].map(b => k.test(b, async () => {
    const p = await sayfa(t, s.adres + 'kare/', { boy: BOYLAR[b], saklanan: E.DOLU('klasik', { tema: 'koyu' }) });
    try {
      await p.waitForSelector('#seviye button'); assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'koyu'); await p.click('#seviye button'); await p.waitForTimeout(700);
      const r = await p.evaluate(() => ({ tasma: document.documentElement.scrollWidth - innerWidth, sekme: [...document.querySelectorAll('#serit button')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), n: document.querySelectorAll('#serit button').length }));
      assert.ok(r.n >= 3); assert.deepEqual([r.tasma, r.sekme], [0, []]); assert.deepEqual(p.hatalar, []);
    } finally { await p.context().close(); }
  })));
});
