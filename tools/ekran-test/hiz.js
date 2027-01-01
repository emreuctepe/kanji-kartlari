// Hız ölçümü: node tools/ekran-test/hiz.js [klasör]  (klasör verilmezse bu depo). Telefon gibi yavaşlatılmış işlemci, yavaş 4G.
// Üç koşunun ortancası. Hedefler: ikinci açılış < 500 ms, yavaş 4G ilk ziyaret < 2500 ms, hiçbir düğme > 300 ms.
const { chromium } = require('playwright'), { sunucu, kayit, sayfa, SAKIN, KOK } = require('./ortak.js');
const orta = l => l.sort((a, b) => a - b)[l.length >> 1], N = +process.env.BASIS || 10000, CPU = 4;
const hazir = p => p.waitForFunction(() => document.querySelector('.decks .deck .meta, #basla, .seviye') && !/…/.test(document.querySelector('.decks .deck .meta')?.textContent || ''), null, { polling: 'raf', timeout: 60000 });
const yavasla = async (p, ag) => { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: CPU }); if (ag) await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 75e4 / 8 }); return c; };
(async () => {
  const s = await sunucu(process.argv[2] ? require('path').resolve(process.argv[2]) : KOK), t = await chromium.launch(), sonuc = {};
  const not = (ad, ms) => (sonuc[ad] ??= []).push(ms);
  // iki akış yan yana: ilk ziyaret ve kullanım (ayrı sunucu, ayrı tarayıcı bağlamı)
  const s2 = await sunucu(process.argv[2] ? require('path').resolve(process.argv[2]) : KOK);
  const ilk = async () => { for (let i = 0; i < 3; i++) {
    const c = await t.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await c.newPage(); await c.route(u => u.hostname !== '127.0.0.1', r => r.abort()); await yavasla(p, true); s2.gunluk.length = 0; const a = Date.now(); await p.goto(s2.adres, { waitUntil: 'commit' }); await hazir(p); not('ilk ziyaret, yavaş 4G', Date.now() - a); if (!i) console.log('ilk ziyarette ana sayfa için inen:', Math.round(s2.gunluk.reduce((n, x) => n + x[2], 0) / 1024), 'KB,', s2.gunluk.length, 'istek'); await c.close();
  } };
  const kullan = async () => { for (let i = 0; i < 3; i++) {
    const p = await sayfa(t, s.adres, { saklanan: { 'kk.sessions': kayit(N), 'kk.seeded': '1', 'kk.prefs': { ...SAKIN, shuffle: true, ctxrot: true } }, sw: true });
    await hazir(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(600); await yavasla(p);
    { const a = Date.now(); await p.reload({ waitUntil: 'commit' }); await hazir(p); not(`ikinci açılış (${N} basış)`, Date.now() - a); }
    await p.waitForTimeout(1500);
    const bas = async (ad, sec, sonra) => { await p.waitForSelector(sec, { state: 'attached' }); const ms = await p.evaluate(([sec, sonra]) => new Promise(ok => { const el = document.querySelector(sec), a = performance.now(); el.click(); const bak = () => { if (document.querySelector(sonra)) { const c = new MessageChannel(); requestAnimationFrame(() => { c.port1.onmessage = () => ok(performance.now() - a); c.port2.postMessage(0); }); } else requestAnimationFrame(bak); }; bak(); }), [sec, sonra]); not(ad, ms); await p.waitForTimeout(150); };
    await bas('Tüm kelimeler', '[data-deck="all"]', '.words li');
    await bas('çalışmaya başla', '#study-due', '#reveal'); await bas('kartı çevir (ilk)', '#reveal', '#yes'); await bas('cevap', '#yes', '#reveal'); await bas('kartı çevir', '#reveal', '#yes'); await bas('cevap', '#yes', '#reveal');
    await bas('oturumu bitir', '#quit', '[data-deck="all"]'); await bas('Tüm cümleler (ilk)', '[data-deck="sents"]', '.sents li'); await bas('ana sayfaya dön', '#back', '[data-deck="all"]');
    await bas('Kaydır (konular)', '#swipe', '#konu-go'); await bas('Kaydır', '#konu-go', '.swc'); await p.context().close();
  } };
  await Promise.all([ilk(), kullan()]); s2.kapat();
  for (const [ad, l] of Object.entries(sonuc)) console.log(ad.padEnd(32), Math.round(orta(l)) + ' ms');
  await t.close(); s.kapat();
})();
