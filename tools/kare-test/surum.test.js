// Üretilen dosyalar güncel mi: bir dosyayı değiştirip `node tools/build_sw.mjs` ya da `node tools/build_veri.mjs` çalıştırmayı unutunca kalır.
const test = require('node:test'), a = require('node:assert/strict'), fs = require('fs'), path = require('path'), KOK = path.join(__dirname, '..', '..');
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');
test('sw.js ve index.html listeleri güncel: node tools/build_sw.mjs', async () => { const c = (await import('../build_sw.mjs')).uret(); for (const f in c) a.ok(c[f] === oku(f), `${f} eski: node tools/build_sw.mjs çalıştır`); });
test('data/v kaynaklarla aynı: node tools/build_veri.mjs', async () => {
  const c = (await import('../build_veri.mjs')).uret(); a.deepEqual(fs.readdirSync(path.join(KOK, 'data/v')).sort(), Object.keys(c).sort());
  for (const f in c) a.ok(c[f] === oku('data/v/' + f), `data/v/${f} eski: node tools/build_veri.mjs çalıştır`);
});
test('sürüm listesindeki her dosya depoda ve sayfanın istediği her betik listede', () => {
  const sw = oku('sw.js'), l = [...sw.matchAll(/^ {2}'([^']+)': '/gm)].map(x => x[1]); for (const f of l) a.ok(fs.existsSync(path.join(KOK, f)), f);
  for (const [, f] of oku('index.html').matchAll(/(?:src|href)="([^":]+\.(?:js|css|webmanifest))"/g)) a.ok(l.includes(f), f + ' sw.js listesinde yok');
  for (const f of fs.readdirSync(path.join(KOK, 'js'))) for (const [, g] of oku('js/' + f).matchAll(/from '\.\/([\w-]+\.js)'/g)) a.ok(l.includes('js/' + g), `${f} → ${g}`);
});
