// Ekranların görüntüsünü çeker, bakmak için: node tools/ekran-test/resim.js <çıktı.png> <sade|klasik> [ekran,ekran…] [boy] [koyu]
// Görüntüler yan yana tek resimde birleşir.
const { chromium } = require('playwright'), { sunucu, sayfa, BOYLAR } = require('./ortak.js'), E = require('./ekranlar.js');
const [cikti, gorunum, secim, boy = 'iphone', koyu] = process.argv.slice(2);
(async () => {
  const L = gorunum === 'sade' ? E.SADE : E.KLASIK, adlar = secim && secim !== '-' ? secim.split(',') : Object.keys(L), s = await sunucu(), t = await chromium.launch(), out = [], kuyruk = adlar.map((a, i) => [a, i]);
  await Promise.all(Array.from({ length: 5 }, async () => { for (let x; (x = kuyruk.shift());) { const [a, i] = x, [saklanan, git] = L[a]; const p = await sayfa(t, s.adres, { boy: BOYLAR[boy], koyu: !!koyu, saklanan, telefon: boy !== 'genis' });
    try { await p.waitForSelector(E.HAZIR, { timeout: 8000 }); await p.waitForTimeout(350); await git(p); await p.waitForTimeout(250); } catch (e) { console.log(a, 'OLMADI', e.message.split('\n')[0]); } if (p.hatalar.length) console.log(a, p.hatalar[0]); out[i] = [a, (await p.screenshot()).toString('base64')]; await p.context().close(); } }));
  const k = await (await t.newContext({ viewport: { width: Math.min(out.length, 6) * (BOYLAR[boy].width + 16) + 16, height: 600 } })).newPage();
  await k.setContent(`<body style="margin:8px;background:#777;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:16px 16px">${out.map(([a, b]) => `<div><div style="color:#fff">${a}</div><img src="data:image/png;base64,${b}" style="display:block"></div>`).join('')}`);
  await k.screenshot({ path: cikti, fullPage: true }); await t.close(); s.kapat();
})();
