const { test } = require('node:test'), a = require('node:assert/strict');
const { topla, yerlestir, isle, bekleyen, basislar, kartOzeti, ozetle } = require('../../bulut.js');
const { renkler } = require('../../kare/oyun.js');

// Sunucunun küçük bir benzeri: worker/hesap.js ile aynı sürüm kuralı
function bulut() {
  const m = new Map(); let s = 0;
  return { m, al: son => [...m].map(([k, v]) => ({ alan: k.slice(0, k.indexOf(':')), ad: k.slice(k.indexOf(':') + 1), ...v })).filter(x => x.surum > son).sort((x, y) => x.surum - y.surum),
    yaz(l) { const y = [], kalan = []; for (const [alan, ad, veri, onceki] of l) { const k = `${alan}:${ad}`, e = m.get(k); if ((e?.surum || 0) !== onceki) { if (e) kalan.push({ alan, ad, ...e }); continue; } m.set(k, { veri, surum: ++s }); y.push({ alan, ad, surum: s }); } return { y, kalan }; } };
}
function cihaz(kayit = {}) {
  const ls = new Map(Object.entries(kayit).map(([k, v]) => [k, JSON.stringify(v)])), d = { son: 0, b: {} };
  const oku = k => ls.has(k) ? JSON.parse(ls.get(k)) : null, yaz = (k, v) => ls.set(k, JSON.stringify(v));
  const al = (g, acik) => { const deg = isle(topla(oku), d.b, g, acik, 1e12); if (deg.size) yerlestir(oku, yaz, deg); };
  return { ls, d, oku, yaz, esitle(b, acik = '') {
    for (let i = 0; i < 5; i++) {
      const g = b.al(d.son); al(g, acik); if (g.length) d.son = g.at(-1).surum;
      const { l, sorunlu } = bekleyen(topla(oku), d.b, oku, acik); if (sorunlu) d.son = 0; if (!l.length && !sorunlu) return i;
      const { y, kalan } = b.yaz(l); for (const x of y) { const v = l.find(q => q[0] === x.alan && q[1] === x.ad)[2]; d.b[`${x.alan}:${x.ad}`] = [x.surum, v === null || v === '{"t0":0,"k":[],"e":[]}' ? '' : ozetle(v)]; }
      al(kalan, acik);
    }
    throw new Error('eşitleme oturmadı');
  } };
}
const ot = (t0, n, kel = 'a') => ({ t0, k: [`1/${kel}|${kel}`], e: Array.from({ length: n }, (_, i) => [i * 10, 0, 1, 5]) });

test('iki dolu cihaz birleşir, ikisinden de basış eksilmez', () => {
  const b = bulut(), x = cihaz({ 'kk.sessions': { s1: ot(1, 3), s2: ot(500, 2) } }), y = cihaz({ 'kk.sessions': { s3: ot(900, 4, 'b') }, 'kk.sfavs': { '文。': { t: 5, note: 'n' } }, 'kk.rounds': [{ t: 999999999999, d: ['1'] }] });
  x.esitle(b); y.esitle(b); x.esitle(b);
  for (const c of [x, y]) { a.deepEqual(Object.keys(c.oku('kk.sessions')).sort(), ['s1', 's2', 's3']); a.equal(basislar(c.oku('kk.sessions')).length, 9); a.equal(c.oku('kk.sfavs')['文。'].note, 'n'); a.equal(c.oku('kk.rounds').length, 1); }
  a.equal(x.esitle(b), 0);
});
test('boş cihaz ya da silinmiş tarayıcı kaydı buluttakini silmez, geri alır', () => {
  const b = bulut(), x = cihaz({ 'kk.sessions': { s1: ot(1, 3) }, 'kk.karedecks': [{ id: 'kare1', t: 1, k: ['a|a'] }], 'kk.sfavs': { c: { t: 1, note: '' } } });
  x.esitle(b); x.ls.clear(); x.esitle(b);
  a.equal(x.oku('kk.sessions').s1.e.length, 3); a.equal(x.oku('kk.karedecks').length, 1); a.ok(x.oku('kk.sfavs').c);
  const y = cihaz(); y.esitle(b); a.equal(y.oku('kk.sessions').s1.e.length, 3);
});
test('Kare destesi ve beğeni silinince öteki cihazda da silinir; orada not değiştiyse kalır', () => {
  const b = bulut(), x = cihaz({ 'kk.karedecks': [{ id: 'kare1', t: 1, k: ['a|a'] }], 'kk.sfavs': { c: { t: 1, note: '' }, d: { t: 1, note: '' } } }), y = cihaz();
  x.esitle(b); y.esitle(b);
  x.yaz('kk.karedecks', []); x.yaz('kk.sfavs', {}); y.yaz('kk.sfavs', { c: { t: 1, note: '' }, d: { t: 1, note: 'yeni' } });
  x.esitle(b); y.esitle(b); x.esitle(b);
  a.deepEqual(y.oku('kk.karedecks'), []); for (const c of [x, y]) a.deepEqual(c.oku('kk.sfavs'), { d: { t: 1, note: 'yeni' } });
});
test('açık oturum büyür, basışı geri alınır; notlar iki yanda değişirse ikisi de kalır', () => {
  const b = bulut(), x = cihaz({ 'kk.sessions': { s: ot(1, 1) }, 'kk.sfavs': { c: { t: 1, note: 'bir' } } }), y = cihaz();
  x.esitle(b, 's'); y.esitle(b); x.yaz('kk.sessions', { s: ot(1, 5) }); x.esitle(b, 's'); y.esitle(b); a.equal(y.oku('kk.sessions').s.e.length, 5);
  x.yaz('kk.sessions', {}); x.esitle(b, 's'); y.esitle(b); a.equal(basislar(y.oku('kk.sessions')).length, 0); a.equal(y.esitle(b), 0);
  x.yaz('kk.sfavs', { c: { t: 1, note: 'iki' } }); y.yaz('kk.sfavs', { c: { t: 1, note: 'üç' } }); x.esitle(b); y.esitle(b); x.esitle(b);
  a.match(x.oku('kk.sfavs').c.note, /iki/); a.match(x.oku('kk.sfavs').c.note, /üç/); a.deepEqual(x.oku('kk.sfavs'), y.oku('kk.sfavs'));
});
test('aynı basış JSON ile de gelmişse bir kez sayılır; Bağlantı özeti ve Kare renkleri de öyle', () => {
  const o = { s: { t0: 0, k: ['1/a|a'], e: [[1, 0, 0, 9, 0, 3], [2, 0, 1, 9]] }, imp: { t0: 1, k: ['7/a|a'], e: [[0, 0, 0, 9, 0, 3], [1, 0, 1, 9]] } };
  a.deepEqual(kartOzeti(o), { 'a|a': [1, 3, '31', 0] });
  a.equal(renkler({ s: { t0: 0, k: ['1/a|a'], e: [[1, 0, 1, 9], [2, 0, 0, 9], [3, 0, 1, 9]] }, i: { t0: 0, k: ['1/a|a'], e: [[1, 0, 1, 9]] } }).get('a|a'), 'g');
});
test('bozuk parça kayda yazılmaz', () => {
  const x = cihaz(); x.esitle({ al: s => s ? [] : [{ alan: 'oturum', ad: 'q', veri: '{"t0":1,"k":[],"e":[[0,5,1,1]]}', surum: 1 }, { alan: 'deste', ad: 'w', veri: '{bozuk', surum: 2 }], yaz: () => ({ y: [], kalan: [] }) });
  a.equal(x.ls.size, 0);
});
test('kaydırma cevapları: 64 küme, sıradan bağımsız özet, çakışmada yeni tarihli kalır, geri alınan cevap silinir', () => {
  const B = require('../../bulut.js'), o = {}; for (let i = 0; i < 300; i++) o['文' + i] = i % 3 ? [1, 1000 + i, 1] : [-1, 1000 + i];
  const depo = v => { const d = { 'kk.sanla': v }; return [k => d[k] ?? null, (k, v) => { d[k] = v; }, d]; };
  const [ok1] = depo(o), [ok2] = depo(Object.fromEntries(Object.entries(o).reverse())), p = B.topla(ok1); a.ok(p.size <= 64 && p.size > 50); a.deepEqual(B.topla(ok2), p);
  // boş cihaza iner, ikinci eşitlemede gönderilecek bir şey kalmaz
  const [o3, y3, d3] = depo(null), b = {}, gelen = [...p].map(([k, veri], i) => ({ alan: 'sanla', ad: k.split(':')[1], veri, surum: i + 1 }));
  B.yerlestir(o3, y3, B.isle(B.topla(o3), b, gelen, '')); a.deepEqual(d3['kk.sanla'], o); a.equal(B.bekleyen(B.topla(o3), b, o3, '').l.length, 0);
  // iki cihazda farklı cevap: cümle başına yenisi
  const c = '文1', k = [...p].find(([, v]) => c in JSON.parse(v))[0], uzak = { ...JSON.parse(p.get(k)), [c]: [-1, 9000] }; d3['kk.sanla'] = { ...o, [Object.keys(uzak).find(x => x !== c)]: [1, 8000, 2] };
  B.yerlestir(o3, y3, B.isle(B.topla(o3), b, [{ alan: 'sanla', ad: k.split(':')[1], veri: JSON.stringify(uzak), surum: 99 }], '')); a.deepEqual(d3['kk.sanla'][c], [-1, 9000]); a.deepEqual(d3['kk.sanla'][Object.keys(uzak).find(x => x !== c)], [1, 8000, 2]); a.equal(Object.keys(d3['kk.sanla']).length, 300);
  // kümedeki tek cevap geri alınınca boş küme gider
  const [o4, , d4] = depo({ あ: [1, 5, 1] }), b4 = {}; for (const [k, v] of B.topla(o4)) b4[k] = [1, B.ozetle(v)]; d4['kk.sanla'] = {}; const g = B.bekleyen(B.topla(o4), b4, o4, ''); a.equal(g.sorunlu, false); a.deepEqual(g.l.map(x => x[2]), ['{}']);
  a.equal(B.isle(new Map(), {}, [{ alan: 'sanla', ad: '1', veri: '{"x":[5,1]}', surum: 1 }], '').size, 0); // biçimsiz veri alınmaz
});
