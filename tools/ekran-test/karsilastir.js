// Klasik görünüm bozuldu mu? İki kod sürümünü aynı kayıtla aynı ekranlara götürür, görüntüleri nokta nokta karşılaştırır.
//   git worktree add /tmp/eski <commit> && node tools/ekran-test/karsilastir.js /tmp/eski [çıktı klasörü]
// Fark varsa çıktı klasörüne <ekran>-eski.png, -yeni.png ve -fark.png yazar.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { sunucu, kayit, sayfa, BOYLAR, SAKIN, KOK } = require('./ortak.js');
const eski = process.argv[2], cikti = process.argv[3] || path.join(require('os').tmpdir(), 'ekran-fark');
if (!eski) { console.error('kullanım: node tools/ekran-test/karsilastir.js <eski sürümün klasörü> [çıktı]'); process.exit(2); }
const bas = async (p, s) => { await p.waitForSelector(s, { state: 'visible' }); await p.evaluate(s => { tohum(); document.querySelector(s).click(); }, s); await p.waitForTimeout(120); };
const desteye = async (p, ...yol) => { for (const d of yol) await bas(p, `[data-deck="${d}"]`); };
const ANA = { 'kk.sessions': kayit(1500), 'kk.seeded': true, 'kk.hatirlat': require('./ortak.js').SIMDI }, TEMEL = ek => ({ ...ANA, 'kk.prefs': { ...SAKIN, ...ek } });
const EKRANLAR = {
  bos: [{ 'kk.prefs': { gorunum: 'klasik' } }, async () => {}],
  ana: [TEMEL(), async () => {}],
  anaDar: [TEMEL({ smin: true }), async () => {}],
  ayarlar: [TEMEL({ setOpen: true }), async p => { await p.evaluate(() => { const b = document.querySelector('#set-tog, [aria-controls="settings"], .rbtn[aria-expanded]'); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); }); }],
  klasor: [TEMEL(), p => desteye(p, 'jlpt')],
  deste: [TEMEL(), p => desteye(p, 'all')],
  kartOn: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '#study-due'); }],
  kartArka: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '#study-due'); await bas(p, '#reveal'); }],
  dikey: [TEMEL({ tate: true }), async p => { await desteye(p, 'all'); await bas(p, '#study-due'); await bas(p, '#reveal'); }],
  adaptif: [TEMEL({ adapt: true, trAdapt: true }), async p => { await desteye(p, 'all'); await bas(p, '#study-due'); await bas(p, '#reveal'); }],
  turkce: [TEMEL({ trui: true }), async () => {}],
  kelime: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '#study-due'); await bas(p, '#reveal'); await bas(p, '.kw'); }],
  yazma: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '#yaz'); }],
  test: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '[data-quiz="tr"]'); }],
  testSonuc: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '[data-quiz="tr"]'); await bas(p, '#qskip'); }],
  cumleler: [TEMEL(), p => desteye(p, 'sents')],
  kaydir: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '#swipe'); }],
  kaydirArka: [TEMEL(), async p => { await desteye(p, 'all'); await bas(p, '#swipe'); await bas(p, '.cevir'); }],
  favori: [{ ...TEMEL() }, p => desteye(p, 'fav')]
};
(async () => {
  fs.mkdirSync(cikti, { recursive: true });
  const A = await sunucu(path.resolve(eski)), B = await sunucu(KOK), t = await chromium.launch(), k = await (await t.newContext()).newPage(); let kotu = 0;
  // eski sürümün görüntüleri bir kez çekilir, sonraki çalıştırmalarda diskten okunur (anahtar: klasör + commit)
  const surum = require('child_process').execSync('git rev-parse HEAD', { cwd: eski }).toString().trim().slice(0, 10), depo = path.join(require('os').tmpdir(), 'ekran-eski-' + surum); fs.mkdirSync(depo, { recursive: true });
  const secim = process.env.EKRAN ? process.env.EKRAN.split(',') : Object.keys(EKRANLAR);
  const isler = []; for (const e of secim) for (const [boy, koyu] of [['iphone', false], ['kucuk', true], ['genis', false]]) isler.push([e, boy, koyu]);
  // önce bir kez aç: uygulama açılmıyorsa ekranları tek tek bekleme
  { const p = await sayfa(t, B.adres, { saklanan: TEMEL() }); const ok = await p.waitForSelector('.decks', { timeout: 8000 }).catch(() => null); if (!ok) { console.error('uygulama açılmadı', p.hatalar); process.exit(1); } await p.context().close(); }
  const cek = async (adres, [saklanan, git], boy, koyu) => { const p = await sayfa(t, adres, { boy: BOYLAR[boy], koyu, telefon: boy !== 'genis', saklanan }); try { await p.waitForSelector('.decks', { timeout: 8000 }); await p.waitForTimeout(400); await git(p); await p.waitForTimeout(250); return [await p.screenshot(), p.hatalar.slice()]; } finally { await p.context().close(); } };
  const isci = async () => {
    for (let is; (is = isler.shift());) {
      const [e, boy, koyu] = is, ad = `${e}-${boy}${koyu ? '-koyu' : ''}`;
      try {
        const [[a], [b, h]] = await Promise.all([(async () => { const f = path.join(depo, ad + '.png'); if (fs.existsSync(f)) return [fs.readFileSync(f)]; const r = await cek(A.adres, EKRANLAR[e], boy, koyu); fs.writeFileSync(f, r[0]); return r; })(), cek(B.adres, EKRANLAR[e], boy, koyu)]);
        const r = a.equals(b) ? { n: 0 } : await k.evaluate(async ([a, b]) => {
          const yukle = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [c, x]; };
          const [ca, xa] = await yukle(a), [cb, xb] = await yukle(b), w = ca.width, h = Math.min(ca.height, cb.height), da = xa.getImageData(0, 0, w, h), db = xb.getImageData(0, 0, w, h); let n = 0, ust = h, alt = 0;
          for (let i = 0; i < da.data.length; i += 4) { const f = Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]); if (f > 24) { n++; const y = i / 4 / w | 0; ust = Math.min(ust, y); alt = Math.max(alt, y); da.data[i] = 255; da.data[i + 1] = 0; da.data[i + 2] = 80; } else da.data[i + 3] = 70; }
          xa.putImageData(da, 0, 0); return { n, oran: n / w / h, ust, alt, png: ca.toDataURL().split(',')[1] };
        }, [a.toString('base64'), b.toString('base64')]);
        if (r.n) { kotu++; fs.writeFileSync(path.join(cikti, ad + '-eski.png'), a); fs.writeFileSync(path.join(cikti, ad + '-yeni.png'), b); fs.writeFileSync(path.join(cikti, ad + '-fark.png'), Buffer.from(r.png, 'base64')); }
        console.log(`${r.n ? 'FARK ' : 'aynı '} ${ad}${r.n ? `  %${(r.oran * 100).toFixed(2)} (y ${r.ust}–${r.alt})` : ''}${h.length ? '  HATA ' + h[0] : ''}`);
      } catch (x) { kotu++; console.log('OLMADI ' + ad + '  ' + x.message.split('\n')[0]); }
    }
  };
  await Promise.all(Array.from({ length: +process.env.ISCI || 6 }, isci));
  console.log(kotu ? `${kotu} ekranda fark var → ${cikti}` : 'bütün ekranlar aynı'); await t.close(); A.kapat(); B.kapat(); process.exitCode = kotu ? 1 : 0;
})();
