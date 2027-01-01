// Ekran testlerinin ortak parçaları: gzip'li yerel sunucu, gerçekçi çalışma kaydı, telefon boyları, sabit saat ve sabit rastgelelik.
// Ağa çıkmaz: yazı tipi ve bulut istekleri kesilir, böylece aynı kod her seferinde aynı görüntüyü verir.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const KOK = path.join(__dirname, '..', '..');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream', '.json': 'application/json' };
const SIMDI = new Date(2026, 11, 15, 10, 0, 0).getTime(); // testlerdeki "şimdi": salı

function sunucu(kok = KOK) {
  const bellek = new Map(), gunluk = [], bozuk = new Set(), yerine = new Map(); // yerine: yol → sunulacak başka içerik (yeni sürüm denemesi)
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(kok, p);
      if (yerine.has(p)) { const b = Buffer.from(yerine.get(p)); r.writeHead(200, { 'content-type': TUR[path.extname(p)] || 'text/plain', 'cache-control': 'no-cache' }); return r.end(b); }
      if (bozuk.has(p) || !f.startsWith(kok) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      let c = bellek.get(f);
      if (!c) { const b = fs.readFileSync(f); c = { z: zlib.gzipSync(b), e: '"' + require('crypto').createHash('sha1').update(b).digest('hex').slice(0, 12) + '"', t: TUR[path.extname(f)] || 'text/plain' }; bellek.set(f, c); }
      const h = { 'content-type': c.t, etag: c.e, 'cache-control': 'max-age=600' };
      if (q.headers['if-none-match'] === c.e) { gunluk.push([p, 304, 0]); r.writeHead(304, h); return r.end(); }
      gunluk.push([p, 200, c.z.length]); r.writeHead(200, { ...h, 'content-encoding': 'gzip', 'content-length': c.z.length }); r.end(c.z);
    }).listen(0, '127.0.0.1', () => ok({ adres: `http://127.0.0.1:${s.address().port}/`, gunluk, bozuk, yerine, kokDegis: y => { kok = y; bellek.clear(); }, kapat: () => { s.closeAllConnections?.(); s.close(); } }));
  });
}

let desteler = null;
function desteVerisi() {
  if (!desteler) { const w = {}; new Function('window', fs.readFileSync(path.join(KOK, 'data', 'decks.js'), 'utf8'))(w); desteler = w.DECK_DATA; }
  return desteler;
}
// n basışlık kayıt (kk.sessions), SIMDI'den geriye günde ~180 basış; hep aynı
function kayit(n, simdi = SIMDI) {
  const ck = [];
  for (const d of desteVerisi()) if (/^(\d+|gp\d+|jl\d+|j3d\d+)$/.test(d.id)) for (const x of d.words) ck.push(d.id + '/' + x[0] + '|' + x[1]);
  let r = 7; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const ses = {}, havuz = ck.map(c => [rnd(), c]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(400, n / 4 | 0)).map(x => x[1]);
  let k = 0;
  for (let g = Math.ceil(n / 180); g > 0 && k < n; g--) for (let o = 0; o < 3 && k < n; o++) {
    const s = { t0: simdi - g * 864e5 + o * 36e5, k: [], e: [] }, ix = new Map(); let t = 0;
    for (let i = 0; i < 60 && k < n; i++, k++) {
      const c = havuz[rnd() * havuz.length | 0]; if (!ix.has(c)) { ix.set(c, s.k.length); s.k.push(c); }
      t += 6000 + rnd() * 14000 | 0; s.e.push([t, ix.get(c), rnd() < .72 ? 1 : 0, 3000 + rnd() * 9000 | 0, 0, 1, 'k', '1abcde']);
    }
    ses['s' + g + '_' + o] = s;
  }
  return ses;
}
const BOYLAR = {
  kucuk: { width: 320, height: 568 }, dar: { width: 360, height: 640 }, iphone: { width: 390, height: 844 },
  katlanir: { width: 280, height: 653 }, yan: { width: 844, height: 390 }, genis: { width: 1280, height: 860 }
};
// saklanan: { 'kk.prefs': {...} }; sayfada sabit saat ve tohum(): rastgele sayıları baştan başlatır
async function sayfa(tarayici, adres, { boy = BOYLAR.iphone, saklanan = {}, koyu = false, telefon = true, saat = SIMDI, sw = false, yaziTipi = '' } = {}) {
  const c = await tarayici.newContext({ viewport: boy, deviceScaleFactor: 1, isMobile: telefon, hasTouch: telefon, colorScheme: koyu ? 'dark' : 'light', locale: 'tr-TR', timezoneId: 'Europe/Istanbul', reducedMotion: 'reduce', serviceWorkers: sw ? 'allow' : 'block' });
  await c.route(u => u.origin !== new URL(adres).origin, r => r.abort());
  await c.addInitScript(([s, saat, yaziTipi]) => {
    if (!sessionStorage.getItem('test-kuruldu')) { sessionStorage.setItem('test-kuruldu', '1'); for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); }
    let r = 1; window.tohum = (n = 1) => { r = n; }; Math.random = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
    if (saat) { const fark = saat - Date.now(), D = Date; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + fark); } static now() { return D.now() + fark; } }; }
    if (yaziTipi) addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = yaziTipi; });
  }, [saklanan, saat, yaziTipi]);
  const p = await c.newPage(); p.hatalar = [];
  p.on('pageerror', e => p.hatalar.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) p.hatalar.push(m.text()); });
  await p.goto(adres, { waitUntil: 'load' });
  return p;
}
// değişmeyen ayarlar: cevap beklemez, karıştırmaz, güne Fukushū ile başlatmaz
const SAKIN = { wait: false, shuffle: false, fkZor: false, ctxrot: false, scrollGate: false, gunKelime: false };
module.exports = { KOK, SIMDI, BOYLAR, SAKIN, sunucu, kayit, sayfa, desteVerisi };
