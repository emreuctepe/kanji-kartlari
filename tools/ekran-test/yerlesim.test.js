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
// gerçek iPhone ölçüleri (Safari çubukları açık, ana ekrandan açılmış, SE) ve en küçükler: hiçbir sayfa kaymaz, kesilmez, düğmenin altına girmez
const OLCU = { safari: [390, 664, 0, 0], kurulu: [390, 844, 47, 34], se: [375, 548, 0, 0], kucuk: [320, 454, 0, 0], yan: [844, 340, 0, 21] };
test('günün kelimesi: her sayfa tek ekrana sığar', { concurrency: 5 }, async k => {
  await Promise.all(Object.entries(OLCU).flatMap(x => [[...x, false], [...x, true]]).map(([ad, [width, height, ust, alt], tate]) => k.test(ad + (tate ? ' dikey' : ''), async () => {
    const p = await sayfa(t, s.adres, { boy: { width, height }, saklanan: E.DOLU('sade', { gunKelime: true, en: true, tire: false, fs: 1.3, tate }), koyu: ad === 'kurulu' });
    try {
      const c = await p.context().newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: ust, bottom: alt } });
      await p.waitForSelector(E.HAZIR); const kirmizi = await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('kk.sessions')), m = new Map(); for (const s of Object.values(S).sort((a, b) => a.t0 - b.t0)) for (const e of s.e) m.set(s.k[e[1]].split('/').slice(1).join('/'), e[2]); return [...m].filter(x => !x[1]).map(x => x[0]).sort((a, b) => b.length - a.length); });
      const sorun = [], tur = new Set(); let enKucuk = 99;
      for (const gk of [...kirmizi.slice(0, 2), ...kirmizi.slice(-2)]) {
        await p.evaluate(gk => { const x = JSON.parse(localStorage.getItem('kk.gunkel')); localStorage.setItem('kk.gunkel', JSON.stringify({ gun: x.gun, gk, i: 0, n: 0 })); }, gk); await p.reload(); await p.waitForSelector(E.HAZIR); await p.waitForTimeout(150);
        const bak = async () => { const r = await p.evaluate(() => {
          const d = document.documentElement, k = document.querySelector('#card'), c = k.getBoundingClientRect(), b = (document.querySelector('.answerbar') || { getBoundingClientRect: () => ({ top: innerHeight, bottom: innerHeight }) }).getBoundingClientRect(), y = document.querySelector('.studytop').getBoundingClientRect(), ic = k.firstElementChild.getBoundingClientRect(), o = [];
          if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) o.push('sayfa kayıyor'); if (k.scrollHeight > k.clientHeight + 1 || k.scrollWidth > k.clientWidth + 1) o.push('kart taşıyor'); if (ic.top < c.top - 1 || ic.bottom > c.bottom + 1) o.push('içerik kesik'); if (b.bottom > innerHeight + 1 || b.top < c.bottom - 1 || y.bottom > c.top + 1) o.push('üst üste'); for (const e of k.querySelectorAll('.tatebox, .tate')) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) o.push('dikey yazı kayıyor');
          const yz = k.querySelector('.ex .ja, .ex .tr, .ex .en, .bigword'); let z = parseFloat(getComputedStyle(yz || k).fontSize); for (let e = yz; e && e !== k; e = e.parentElement) z *= +e.style.zoom || 1;
          return { o, z, t: k.className.split('s-')[1] || 'on' }; });
          tur.add(r.t); enKucuk = Math.min(enKucuk, r.z); for (const m of [...r.o, ...(height > 500 ? await p.evaluate(denetle) : []).filter(m => !/^dokunma.* a /.test(m))]) sorun.push(`${gk} ${r.t}: ${m}`); };
        await E.bas(p, '#basla', 60); await p.waitForSelector('#reveal'); await bak(); await E.bas(p, '#reveal', 40); await bak();
        while (!await p.$('#yes')) { if (await p.$('.kmore')) { await E.bas(p, '.kmore', 20); await bak(); } await p.keyboard.press(' '); await p.waitForTimeout(25); await bak(); }
      }
      assert.deepEqual(sorun, []); assert.deepEqual([...tur].sort(), ['cevap', 'ceviri', 'cumle', 'kelime', 'on', 'tavsan', 'tire']); assert.ok(enKucuk >= (height > 500 ? 14 : 11), 'çok küçüldü: ' + enKucuk); assert.deepEqual(p.hatalar, []);
    } finally { await p.context().close(); }
  })));
});
