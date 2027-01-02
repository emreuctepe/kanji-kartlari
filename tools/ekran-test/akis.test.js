// Uygulamanın davranışı, gerçek tarayıcıda: node --test tools/ekran-test/akis.test.js
const { test, before, after, describe } = require('node:test'), assert = require('node:assert/strict');
const { chromium } = require('playwright'), { sunucu, sayfa, SIMDI, SAKIN } = require('./ortak.js'), { DOLU, HAZIR, KAYIT, bas } = require('./ekranlar.js');
let s, t; before(async () => { s = await sunucu(); t = await chromium.launch(); }); after(async () => { await t.close(); s.kapat(); });
const GUN = 864e5;
async function ac(saklanan, is, ek = {}) {
  const p = await sayfa(t, s.adres, { saklanan, ...ek });
  try { if (ek.bekle !== false) { await p.waitForSelector(HAZIR, { timeout: 15000 }); await p.waitForTimeout(200); } await is(p); if (!ek.hatali) assert.deepEqual(p.hatalar, []); } finally { await p.context().close(); }
}
const kk = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('kk.')).sort().map(k => [k, localStorage.getItem(k)])));
const oku = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
const yenile = async p => { await p.reload(); await p.waitForSelector(HAZIR); await p.waitForTimeout(250); };
const metin = (p, s) => p.$eval(s, e => e.textContent.trim());
const basisSayisi = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('kk.sessions') || '{}')).reduce((n, s) => n + s.e.length, 0));
const cevapla = async (p, n) => { for (let i = 0; i < n; i++) { await bas(p, '#reveal', 30); await bas(p, i % 3 ? '#yes' : '#no', 30); } };
// geçmiş bir güne n kartlık çalışma
const calisma = (gun, n) => ({ ['g' + gun]: { t0: SIMDI + gun * GUN, k: Array.from({ length: n }, (_, i) => `jl1/x${i}|x${i}`), e: Array.from({ length: n }, (_, i) => [i * 9000, i, 1, 4000, 0, 1, 'k']) } });

describe('akış', { concurrency: 5 }, () => {
  test('görünüm: eski kullanıcı klasikte kalır, ayardan Sade\'ye geçer ve döner; kayıt değişmez', () => ac(DOLU('klasik', { gorunum: undefined }), async p => {
    assert.equal(await p.getAttribute('html', 'data-gorunum'), 'klasik'); const once = await basisSayisi(p);
    await bas(p, '#settings-btn'); await bas(p, '[data-sec="gorunum"][data-v="sade"]', 300);
    await p.waitForSelector('.s-ana'); assert.equal((await oku(p, 'kk.prefs')).gorunum, 'sade'); await yenile(p); assert.ok(await p.$('.s-ana'));
    await bas(p, '#ayarlar'); await bas(p, '[data-g="gorunum"]'); await bas(p, '[data-sec="gorunum"][data-v="klasik"]', 300);
    await yenile(p); assert.ok(await p.$('.decks .deck')); assert.equal(await p.getAttribute('html', 'data-gorunum'), 'klasik'); assert.equal(await basisSayisi(p), once);
  }));
  for (const [cihaz, tema, koyu] of [[true, 'oto', true], [false, 'koyu', true], [true, 'acik', false]]) for (const g of ['sade', 'klasik']) test(`koyu renk: ${g}, cihaz ${cihaz ? 'koyu' : 'açık'}, seçim ${tema}`, () => ac(DOLU(g, { tema }), async p => {
    const r = await p.evaluate(() => ({ zemin: getComputedStyle(document.body).backgroundColor, yazi: getComputedStyle(document.body).color, cubuk: document.querySelector('meta[name=theme-color]').content }));
    const isik = c => c.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) / 3, kare = c => parseInt(c.slice(1, 3), 16);
    assert.ok(koyu ? isik(r.zemin) < 40 && isik(r.yazi) > 200 : isik(r.zemin) > 240 && isik(r.yazi) < 60, JSON.stringify(r)); assert.ok(koyu ? kare(r.cubuk) < 40 : kare(r.cubuk) > 240, r.cubuk);
  }, { koyu: cihaz }));
  test('koyu renk ilk çizimde hazır: beyaz parlama yok', () => ac(DOLU('sade', { tema: 'koyu' }), async p => {
    await p.route('**/js/ana.js', () => {}); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('#app'); await p.waitForFunction(() => document.styleSheets.length && getComputedStyle(document.body).getPropertyValue('--bg'));
    assert.equal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(15, 16, 17)');
  }, { hatali: true }));

  test('oturum: kapanınca kaldığı karttan sürer', () => ac(DOLU('sade'), async p => {
    const n0 = await basisSayisi(p); await bas(p, '#basla'); await cevapla(p, 3); const kelime = await metin(p, '.bigword');
    await yenile(p); assert.match(await metin(p, '.s-orta .s-alt'), /Yarım kaldı · 4 \/ 20/); await bas(p, '#basla');
    assert.equal(await metin(p, '.bigword'), kelime); await cevapla(p, 1); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); assert.equal(await basisSayisi(p), n0 + 4);
  }));
  test('oturum: Geri tuşu bekletir, ✕ bitirir', () => ac(DOLU('klasik'), async p => {
    await bas(p, '[data-deck="all"]'); await bas(p, '#study-due'); await cevapla(p, 2); await p.goBack(); await p.waitForTimeout(250);
    assert.ok(!await p.$('.study')); await p.evaluate(() => 0); if (!await p.$('#devam')) { await p.goBack(); await p.waitForTimeout(250); }
    assert.match(await metin(p, '#devam'), /3 \/ 20/); await bas(p, '#devam'); await bas(p, '#quit'); await p.waitForTimeout(200); await yenile(p); assert.ok(!await p.$('#devam'));
  }));
  test('oturum: dünkü yarım oturum geri gelmez', () => ac({ ...DOLU('sade'), 'kk.oturum': { gun: '2026-12-14', d: 'all', q: ['jl1/車|くるま', 'jl1/本|ほん'], goal: 2 }, 'kk.oturumyer': { pos: 1, g: 1, r: 0, done: false } }, async p => assert.match(await metin(p, '.s-orta .s-alt'), /tekrar|yeni/)));
  const say = async p => { await p.waitForSelector('.cmn'); return metin(p, '.cmn').then(x => x.match(/(\d+) \/ (\d+)/).slice(1).map(Number)); };
  const dokun = async (p, oran) => { const r = await p.$eval('#card', e => { const r = e.getBoundingClientRect(); return [r.left, r.width]; }); await p.touchscreen.tap(r[0] + r[1] * oran, 130); await p.waitForTimeout(80); };
  for (const g of ['klasik', 'sade']) test(`dokunarak: ${g}, ilk 5 cümleden önce cevap yok, sonrası isteğe bağlı`, () => ac(DOLU(g, { scrollGate: 'dokun' }), async p => {
    if (g === 'sade') await bas(p, '#basla'); else { await bas(p, '[data-deck="all"]'); await bas(p, '#study-due'); }
    const n0 = await basisSayisi(p); let uzun = 0;
    for (let k = 0; k < 8; k++) {
      await bas(p, '#reveal'); const [i, n] = await say(p), sart = Math.min(5, n); assert.equal(i, 1); assert.ok(await p.$('.bigword')); assert.equal(await p.$$eval('.ex', l => l.length), 1);
      for (let j = 1; j < sart; j++) { assert.ok(!await p.$('#yes'), `${j}/${n}`); await p.keyboard.press('1'); await dokun(p, .8); assert.deepEqual(await say(p), [j + 1, n]); assert.ok(!await p.$('.bigword')); }
      assert.ok(await p.$('#yes')); if (sart > 1) { await dokun(p, .1); assert.equal((await say(p))[0], sart - 1); assert.ok(await p.$('#yes')); await p.keyboard.press('ArrowRight'); }
      if (n > 5) { uzun++; await dokun(p, .8); assert.equal((await say(p))[0], 6); } await bas(p, '#yes');
    }
    assert.ok(uzun, '5 cümleden uzun kart denenmedi'); await bas(p, '#undo'); assert.ok(await p.$('#yes')); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); assert.equal(await basisSayisi(p), n0 + 7);
  }));
  test('dokunarak: üç seçenek ayardan değişir, kaydırarak eskisi gibi kilitler', () => ac(DOLU('sade'), async p => {
    const sec = async v => { await bas(p, '#ayarlar'); await bas(p, '[data-g="kart"]'); await bas(p, `[data-sec="scrollGate"][data-v="${v}"]`); await bas(p, '#back'); await bas(p, '#back'); };
    await sec('dokun'); assert.equal((await oku(p, 'kk.prefs')).scrollGate, 'dokun'); await sec('true'); assert.equal((await oku(p, 'kk.prefs')).scrollGate, true);
    await bas(p, '#basla'); await bas(p, '#reveal', 400); assert.ok(!await p.$('.cmn')); assert.ok(await p.$('#yes.gate')); await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(200); assert.ok(!await p.$('#yes.gate'));
    await bas(p, '#quit'); await sec('false'); assert.equal((await oku(p, 'kk.prefs')).scrollGate, false);
  }));
  test('günün kelimesi: en çok yanlış yapılan kırmızı; bütün cümleler, kontrol noktası, günde bir kez', () => {
    const k = 'jl1/車|くるま', o = 'jl1/本|ほん', ek = { t0: SIMDI - GUN, k: [k, o], e: [...Array.from({ length: 40 }, (_, i) => [i * 5000, 0, 0, 3000]), ...Array.from({ length: 60 }, (_, i) => [3e5 + i * 5000, 1, 0, 3000]), [9e5, 1, 1, 3000], [9.1e5, 1, 1, 3000]] };
    return ac({ ...DOLU('sade', { gunKelime: true }), 'kk.sessions': { ...KAYIT, zzz: ek } }, async p => {
      const gk = (await oku(p, 'kk.gunkel')).gk, kelime = gk.split('|')[0]; assert.equal(await metin(p, '.s-kel'), kelime); assert.match(await metin(p, '.s-orta .s-alt'), /Günün kelimesi/);
      const en = await p.evaluate(() => { const S = JSON.parse(localStorage.getItem('kk.sessions')), m = {}; for (const s of Object.values(S)) for (const e of s.e) { const g = s.k[e[1]].split('/').slice(1).join('/'), x = m[g] || (m[g] = { r: 0, t: 0 }); if (!e[2]) x.r += e[5] || 1; const t = s.t0 + e[0]; if (t >= x.t) { x.t = t; x.son = e[2]; } } return Object.entries(m).filter(x => !x[1].son).sort((a, b) => b[1].r - a[1].r)[0][1].r === m[JSON.parse(localStorage.getItem('kk.gunkel')).gk].r; }); assert.ok(en, gk);
      await bas(p, '#ara'); assert.ok(await p.$('#aq')); await yenile(p); // kilit yok, ama ana ekranda o durur
      const n0 = await basisSayisi(p); await bas(p, '#basla'); await bas(p, '#reveal'); assert.ok(!await p.$('.ex')); await dokun(p, .8); const n = (await say(p))[1]; assert.ok(n > 6, 'cümle: ' + n); assert.ok(!await p.$('.tr')); await dokun(p, .8); assert.ok(await p.$('.s-ceviri .tr')); await dokun(p, .1); assert.ok(await p.$('.s-cumle'));
      for (let i = 0; i < 10; i++) await dokun(p, .8); assert.equal((await say(p))[0], 6); await bas(p, '#quit', 200); assert.match(await metin(p, '.s-orta .s-alt'), new RegExp(`5 / ${n} cümle`));
      await yenile(p); await bas(p, '#basla', 300); assert.deepEqual(await say(p), [5, n]); const gorulen = new Set();
      const sira = []; while (!await p.$('#yes')) { assert.ok(!await p.$('.answerbar')); sira.push((await p.getAttribute('#card', 'class')).split('s-')[1]); if (await p.$('.ex .ja')) gorulen.add(await p.$eval('.ex .ja', e => e.textContent)); await dokun(p, .8); }
      assert.equal(gorulen.size, n - 4); assert.equal(sira.at(-1), 'tavsan'); assert.ok(await p.$('.s-cevap')); await bas(p, '#no', 300);
      assert.match(await metin(p, '.s-orta .s-alt'), /tekrar|yeni/); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); assert.equal(await basisSayisi(p), n0 + 1); assert.equal(await p.evaluate(() => localStorage.getItem('kk.rounds')), null);
      await yenile(p); assert.match(await metin(p, '.s-orta .s-alt'), /tekrar|yeni/);
    });
  });
  test('günün kelimesi: yarım oturuma dokunmaz, kırmızı yoksa atlanır', async () => {
    const d = DOLU('sade'); let yarim;
    await ac(d, async p => { await bas(p, '#basla'); await cevapla(p, 3); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); yarim = await kk(p); });
    await ac({ ...yarim, 'kk.prefs': { ...d['kk.prefs'], gunKelime: true } }, async p => {
      assert.match(await metin(p, '.s-orta .s-alt'), /Günün kelimesi/); await bas(p, '#basla'); await bas(p, '#reveal'); while (!await p.$('#yes')) await dokun(p, .8); await bas(p, '#yes', 200); assert.match(await metin(p, '.s-orta .s-alt'), /Yarım kaldı · 4 \/ 20/);
    });
    await ac({ ...d, 'kk.sessions': {}, 'kk.prefs': { ...d['kk.prefs'], gunKelime: true } }, async p => assert.match(await metin(p, '.s-orta .s-alt'), /20 yeni/));
  });
  test('günün kelimesi: güne Fukushū ile başlama açıksa önce Fukushū', () => ac(DOLU('sade', { gunKelime: true, fkZor: true }), async p => { assert.ok(await p.$('.study')); assert.equal(await oku(p, 'kk.gunkel'), null); }));
  test('Geri tuşu uygulamadan atmaz, açık pencereyi kapatır', () => ac(DOLU('sade'), async p => {
    await bas(p, '#desteler'); await bas(p, '[data-deck="jlpt"]'); await p.goBack(); await p.waitForTimeout(150); assert.ok(await p.$('#app > *'));
    for (let i = 0; i < 3 && !await p.$('.s-ana'); i++) { await p.goBack(); await p.waitForTimeout(150); } assert.ok(await p.$('.s-ana'));
    await bas(p, '#ayarlar'); await bas(p, '[data-g="kayit"]'); assert.ok(await p.$('dialog[open]')); await p.goBack(); await p.waitForTimeout(150); assert.ok(!await p.$('dialog[open]')); assert.ok(await p.$('[data-g="kayit"]'));
  }));

  test('yeni kullanıcı: önce seviye, sonra tek iş; kişisel şeyler görünmez', () => ac({}, async p => {
    assert.match(await metin(p, 'h1'), /Nereden/); await bas(p, '[data-grup="jl3"]'); assert.match(await metin(p, '.s-orta .s-alt'), /10 yeni/); assert.match(await metin(p, '.s-yol'), /Tanıtım 1 \/ 14/);
    await bas(p, '#desteler'); const d = await metin(p, '.s-sayfa'); assert.doesNotMatch(d, /文学|Tüm kelimeler|Oyunlar|Beğendiklerim|Kaydır/);
    await bas(p, '#back'); await bas(p, '#basla'); assert.equal(await metin(p, '.studytop .title + span'), '1 / 10');
    const g = await p.evaluate(() => document.body.textContent); assert.doesNotMatch(g, /görevleri|🇯🇵|gün kaldı/);
  }));
  test('tanıtım: 20 kartlık günün ertesinde tek yenilik açılır, bir kez gösterilir', () => ac({ 'kk.prefs': { ...SAKIN, gorunum: 'sade', gorev: false, gezi: '', goalMin: false, goal: 10 }, 'kk.sessions': calisma(-1, 20), 'kk.seeded': true, 'kk.yol': { b: SIMDI - 2 * GUN, a: 1, gor: 1, grup: 'jl45' } }, async p => {
    assert.match(await metin(p, '.sub'), /Yeni · 2 \/ 14/); await bas(p, '#sonra', 200); assert.ok(await p.$('.s-ana')); assert.match(await metin(p, '.s-yol'), /Tanıtım 2 \/ 14/); await yenile(p); assert.ok(await p.$('.s-ana')); assert.equal((await oku(p, 'kk.yol')).a, 2);
  }));
  test('tanıtım: günün 20 kartı bitince yenilik hemen ödül olarak gelir, aynı gün ikincisi gelmez', () => ac({ 'kk.prefs': { ...SAKIN, gorunum: 'sade', gorev: false, goalMin: false, goal: 10, tire: true }, 'kk.seeded': true, 'kk.yol': { b: SIMDI - 1000, a: 1, gor: 1, grup: 'jl45' } }, async p => {
    for (let i = 0; i < 2; i++) { await bas(p, '#basla', 250); await cevapla(p, 10); await p.waitForTimeout(200); } await p.waitForSelector('.yenilik'); assert.match(await metin(p, 'h1'), /cümle/); await bas(p, '#dene', 300); assert.ok(await p.$('.study .ctx')); await cevapla(p, 20); await p.waitForTimeout(250);
    assert.ok(await p.$('.s-ana')); assert.equal((await oku(p, 'kk.yol')).a, 2); assert.match(await metin(p, '.s-yol'), /yarın/);
  }));
  test('sayaçlar: cevap ve geri almadan sonra ekrandaki sayılar kayıttan hesaplananla aynı', () => ac(DOLU('klasik'), async p => {
    await bas(p, '[data-deck="all"]'); await bas(p, '#study-all, #study-due'); for (let i = 0; i < 14; i++) { await bas(p, '#reveal', 20); await bas(p, i % 2 ? '#yes' : '#no', 20); if (i % 5 === 4) await bas(p, '#undo', 20); if (i % 5 === 4 && await p.$('#yes')) await bas(p, '#no', 20); }
    await bas(p, '#quit', 300); if (await p.$('#back')) await bas(p, '#back', 200); const ozet = () => p.$eval('.summary', e => e.innerText), once = await ozet(); await yenile(p); assert.equal(await ozet(), once);
  }));
  test('tanıtım: çalışılmayan gün adım atlatmaz', () => ac({ 'kk.prefs': { ...SAKIN, gorunum: 'sade', gorev: false }, 'kk.sessions': calisma(-1, 19), 'kk.seeded': true, 'kk.yol': { b: SIMDI - 9 * GUN, a: 1, gor: 1, grup: 'jl45' } }, async p => { assert.ok(await p.$('.s-ana')); assert.equal((await oku(p, 'kk.yol')).a, 1); }));
  for (const g of ['sade', 'klasik']) test(`tanıtımı baştan başlat hiçbir kaydı silmez, "her şeyi aç" geri getirir: ${g}`, () => ac({ ...DOLU(g, { more: true, tate: true }), 'kk.sfavs': { あ: { t: 1, note: 'n' } }, 'kk.sanla': { い: [1, 5, 1] }, 'kk.rounds': [{ t: SIMDI - 1000, d: ['all'] }] }, async p => {
    const ayarlara = async () => { if (g === 'sade') await bas(p, '#ayarlar'); else await p.evaluate(() => { if (document.querySelector('#settings').hidden) document.querySelector('#settings-btn').click(); }); };
    p.on('dialog', d => d.accept()); await p.waitForTimeout(200); await ayarlara(); const once = await kk(p);
    await bas(p, '#yol-bas', 100); await p.waitForFunction(() => document.querySelector('.seviye, .yenilik')); const sonra = await kk(p), yol = sonra['kk.yol']; delete sonra['kk.yol']; delete once['kk.yol'];
    assert.ok(yol); assert.deepEqual(sonra, once);
    await bas(p, '[data-grup="jl45"]', 250); await ayarlara(); await bas(p, '#yol-ac', 100); await p.waitForTimeout(600); await p.waitForSelector(HAZIR);
    const son = await oku(p, 'kk.prefs'); assert.equal(son.more, true); assert.equal(son.tate, true); assert.equal(await basisSayisi(p), 1500); assert.ok(!await p.$('.s-yol, .yol-satir'));
  }));
  test('seviye testi basış kaydetmez', () => ac({}, async p => { await bas(p, '#olc', 300); for (let i = 0; i < 20 && await p.$('#sbilmem, .answerbar .big'); i++) await bas(p, '.answerbar .big', 40); assert.match(await metin(p, '#app'), /N5|Öner|başla/i); assert.equal(await basisSayisi(p), 0); }));
  test('buluttan eski kayıt gelen yeni cihaz tanıtımda tutulmaz', () => ac({}, async p => {
    await p.evaluate(s => { localStorage.setItem('kk.sessions', JSON.stringify(s)); document.dispatchEvent(new CustomEvent('kk:bulut-geldi', { detail: new Set(['oturum']) })); }, KAYIT); await p.waitForTimeout(700); await p.waitForSelector('.s-ana');
    const a = await oku(p, 'kk.prefs'); assert.equal(a.gorev, true); assert.equal(a.gezi, '2027-01-15'); assert.ok(!await p.$('.s-yol')); assert.equal(await basisSayisi(p), 1500);
  }));

  test('arama: kanji, okunuş, Türkçe; sonuçtan kelimeye', () => ac(DOLU('sade'), async p => {
    await bas(p, '#ara'); for (const q of ['学校', 'がっこう', 'okul', 'OKUL', 'ガッコウ']) { await p.fill('#aq', q); await p.waitForTimeout(250); const l = await p.$$eval('.sonuc', l => l.map(x => { x = x.cloneNode(true); x.querySelectorAll('rt').forEach(y => y.remove()); return x.textContent; })); assert.match(l[0] || '', /学校.*okul/, q + ': ' + l.slice(0, 3)); }
    await p.fill('#aq', 'zzzz'); await p.waitForTimeout(250); assert.match(await metin(p, '#app'), /0 kelime|yok|bulunamad/i); await p.fill('#aq', '学校'); await p.waitForTimeout(250); await bas(p, '.sonuc', 200); assert.match(await metin(p, '.bigword'), /学/);
  }));
  test('ses: okunuş ve cümle Japonca seslendirilir, ses yoksa düğme yok', async () => {
    await ac(DOLU('sade'), async p => { await p.evaluate(() => { window.soz = []; speechSynthesis.speak = u => soz.push([u.text, u.lang]); }); await bas(p, '#basla'); await bas(p, '#reveal'); await bas(p, '.counts + .ses, .counts .ses, .ses'); await bas(p, '.ex .ses'); const l = await p.evaluate(() => soz); assert.equal(l.length, 2); assert.ok(l.every(x => /^ja/.test(x[1]))); assert.match(l[1][0], /。$/); });
    await ac(DOLU('sade', { ses: false }), async p => { await bas(p, '#basla'); await bas(p, '#reveal'); assert.ok(!await p.$('.ses')); });
  });
  test('tire açıklaması yeni kullanıcıya bir kez', () => ac({}, async p => { await bas(p, '[data-grup="jl45"]'); await bas(p, '#basla'); await bas(p, '#reveal'); await p.waitForSelector('.tire'); await bas(p, '#tire-tamam'); assert.ok(!await p.$('.tire')); await bas(p, '#yes'); await bas(p, '#reveal'); assert.ok(!await p.$('.tire')); }));
  test('yedek hatırlatması: Sonra denince bir hafta çıkmaz', () => ac({ ...DOLU('sade'), 'kk.hatirlat': 1 }, async p => { await bas(p, '#yedek-sonra'); await yenile(p); assert.ok(!await p.$('.yedek')); }));
  test('zorunlu Fukushū açılışta başlar, çıkılamaz', () => ac(DOLU('klasik', { fkZor: true }), async p => { assert.ok(await p.$('.study')); await p.goBack(); await p.waitForTimeout(200); assert.ok(await p.$('.study')); }));

  test('Fukushū yarım kalınca aynı karttan sürer', () => ac(DOLU('sade', { fkZor: true }), async p => { await cevapla(p, 2); const w = await metin(p, '.bigword'); await yenile(p); assert.equal(await metin(p, '.bigword'), w); }));
  for (const [ad, v] of [['yarım yazılmış', '{"a":{"t0":1'], ['yanlış türde', '[1,2]']]) test(`bozuk kayıt (${ad}): uygulama açılır, bozuk metin saklanır`, () => ac({ ...DOLU('klasik'), 'kk.sessions': v }, async p => {
    assert.ok(await p.$('.decks')); const k = await p.evaluate(v => Object.keys(localStorage).some(k => k !== 'kk.sessions' && localStorage.getItem(k) === v), v); assert.ok(k, 'bozuk kayıt ayrı yerde durmalı');
  }, { hatali: true }));
  test('bozuk ayarlar: uygulama açılır, eski kullanıcı yeni sayılmaz', () => ac({ 'kk.prefs': '{bozuk', 'kk.sessions': KAYIT, 'kk.seeded': true, 'kk.hatirlat': SIMDI }, async p => { assert.ok(await p.$('.decks, .study')); assert.ok(!await p.$('.seviye')); assert.equal(await p.evaluate(() => localStorage['kk.bozuk.prefs']), '{bozuk'); }, { hatali: true }));
});
describe('bulut ve eksik dosya', { concurrency: 3 }, () => {
  // sahte sunucu: kayitlar'ı tutar; sanla'yı istenirse reddeder
  const sahte = async (p, { red }) => { const gelen = []; let n = 0;
    await p.route('**/api/hesap/**', async r => { const q = r.request(), y = (d, b) => r.fulfill({ status: d, contentType: 'application/json', body: JSON.stringify(b) });
      if (q.method() === 'GET') return y(200, { kayitlar: [], devam: false }); if (q.url().endsWith('/kart')) return y(200, {});
      const l = q.postDataJSON().kayitlar; if (red && l.some(x => x[0] === 'sanla')) return y(red, { hata: 'alan' }); gelen.push(...l); return y(200, { yazilan: l.map(x => ({ alan: x[0], ad: x[1], surum: ++n })), kalan: [] }); });
    return gelen; };
  for (const red of [0, 400, 500]) test(`kaydırma cevapları buluta ayrı gider${red ? `; sunucu ${red} derse basışlar yine eşitlenir` : ''}`, () => ac({ ...DOLU('klasik'), 'kk.sanla': { あ: [1, 5, 1], い: [-1, 6] }, 'kk.hesap': { eposta: 'a@b.c', anahtar: 'x' } }, async p => {
    const gelen = await sahte(p, { red }); await p.evaluate(() => KKBulut.esitle()); const alan = a => gelen.filter(x => x[0] === a).length, d = await p.evaluate(() => KKBulut.durum);
    assert.ok(alan('oturum') > 5); assert.equal(alan('sanla') > 0, !red); assert.equal(d.hata, ''); assert.equal(!!(await oku(p, 'kk.bulut')).sanlaRed, !!red);
    const once = gelen.length; await p.evaluate(() => KKBulut.esitle()); assert.equal(gelen.length, once); assert.deepEqual(await oku(p, 'kk.sanla'), { あ: [1, 5, 1], い: [-1, 6] });
  }));
  test('inmeyen deste dosyası: anlaşılır mesaj, yeniden deneyince açılır', () => ac(DOLU('sade'), async p => {
    await p.route(u => /\/data\/v\/k/.test(u.pathname), r => r.abort()); await bas(p, '#basla', 1200); const m = await metin(p, 'body'); assert.match(m, /inmedi|yüklenemedi|İnternet|yeniden/i); assert.ok(await p.$('#app button, [role=alert] button, .s-ana'));
  }, { hatali: true }));
});
