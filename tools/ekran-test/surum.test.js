// Çevrimdışı çalışma ve sürüm geçişi, gerçek service worker ile: node --test tools/ekran-test/surum.test.js
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const { chromium } = require('playwright'), { sunucu, sayfa, KOK } = require('./ortak.js'), { DOLU } = require('./ekranlar.js');
let t; const ac = []; before(async () => { t = await chromium.launch(); }); after(async () => { await t.close(); ac.forEach(s => s.kapat()); });
// sayfada eşzamansız koşul olana kadar bekler (sayfa bu sırada yenilenebilir)
const olana = async (p, f, arg, ms = 15000) => { const son = Date.now() + ms; for (;;) { if (await p.evaluate(f, arg).catch(() => false)) return; if (Date.now() > son) throw new Error('beklenen olmadı: ' + f); await new Promise(r => setTimeout(r, 100)); } };
const kurulu = p => olana(p, async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r?.active && !r.installing && (await caches.keys()).some(k => k.startsWith('kk-s-')); });
const depoAdi = p => p.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('kk-s-')));
// yeni sürüm: style.css'e bir satır eklenmiş gibi
function yeniSurum(s, ek) {
  const css = fs.readFileSync(path.join(KOK, 'style.css'), 'utf8') + ek, h = createHash('sha256').update(css).digest('hex').slice(0, 16), sw = fs.readFileSync(path.join(KOK, 'sw.js'), 'utf8');
  s.yerine.set('/style.css', css); s.yerine.set('/sw.js', sw.replace(/'style\.css': '\w+'/, `'style.css': '${h}'`).replace(/SURUM = '\w+'/, `SURUM = '${h}'`)); return 'kk-s-' + h;
}
test('sürüm', { concurrency: 3 }, async k => {
  await Promise.all([
    k.test('bir kez açılan uygulama internetsiz de açılır ve çalışılır', async () => {
      const s = await sunucu(); ac.push(s); const p = await sayfa(t, s.adres, { sw: true, saklanan: DOLU('sade') }); await p.waitForSelector('.s-ana'); await kurulu(p); s.kapat();
      await p.reload(); await p.waitForSelector('.s-ana', { timeout: 8000 }); await p.click('#basla'); await p.click('#reveal'); await p.waitForSelector('.ex .ja'); assert.deepEqual(p.hatalar, []); await p.context().close();
    }),
    k.test('yeni sürüm: kart çalışırken sayfa yenilenmez, sonraki açılışta bütünüyle yenisi gelir, kayıt durur', async () => {
      const s = await sunucu(); ac.push(s); const p = await sayfa(t, s.adres, { sw: true, saklanan: DOLU('klasik') }); await p.waitForSelector('.decks'); await kurulu(p); const [eski] = await depoAdi(p);
      const yeni = yeniSurum(s, '\n.yeni-surum{color:red}'); await p.click('[data-deck="all"]'); await p.click('#study-due'); await p.waitForSelector('.study'); await p.evaluate(() => { window.isaret = 1; return navigator.serviceWorker.getRegistration().then(r => r.update()); });
      await olana(p, async () => !!(await navigator.serviceWorker.getRegistration()).waiting); assert.equal(await p.evaluate(() => window.isaret), 1); assert.ok(await p.$('.study'));
      await p.reload(); await olana(p, async y => (await caches.keys()).includes(y) && (await caches.keys()).filter(k => k.startsWith('kk-s-')).length === 1 && document.querySelector('.decks') && [...document.styleSheets].some(x => { try { return [...x.cssRules].some(r => r.selectorText === '.yeni-surum'); } catch { return false; } }), yeni);
      assert.notEqual(eski, yeni); assert.equal(await p.evaluate(() => Object.keys(JSON.parse(localStorage['kk.sessions'])).length > 20), true); assert.deepEqual(p.hatalar, []); s.kapat(); await p.context().close();
    }),
    k.test('yarım yüklenmiş yayın kurulmaz: eskisi çalışmayı sürdürür', async () => {
      const s = await sunucu(); ac.push(s); const p = await sayfa(t, s.adres, { sw: true, saklanan: DOLU('klasik') }); await p.waitForSelector('.decks'); await kurulu(p); const eski = await depoAdi(p);
      yeniSurum(s, '\n.y{}'); s.yerine.set('/style.css', 'başka bir sürümün içeriği'); await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()).catch(() => {})); await p.waitForTimeout(2500);
      assert.equal(await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting), false); assert.deepEqual((await depoAdi(p)).filter(x => eski.includes(x)), eski); await p.reload(); await p.waitForSelector('.decks', { timeout: 8000 }); s.kapat(); await p.context().close();
    })
  ]);
});
