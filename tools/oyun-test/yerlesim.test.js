const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur } = require('../../oyun/oyun.js');
const { tamamla, adim, kesisir } = require('../../oyun/yerlesim.js');
const s = sozlukKur(require('./sozluk.js'));

// tekrarlanabilir rastgele oyun: rastgele bir kelimeden rastgele bir komşuya
function oyna(tohum, sayi, herKelimede) {
  const r = n => (tohum = (tohum * 1103515245 + 12345) % 2147483648) % n;
  const o = new Oyun(s, '合意');
  for (let deneme = 0; o.dugumler.length < sayi && deneme < 5000; deneme++) {
    if (r(3) === 0) o.sec(r(o.dugumler.length));
    const k = o.kelime(o.secili).k, l = s.kanji.get(k[r(k.length)]);
    if (o.dene(l[r(l.length)].t).tur === 'eklendi') herKelimede(o);
  }
  return o;
}
function kesisenler(konum, baglar) {
  let agac = 0, halka = 0;
  baglar.forEach((e, i) => baglar.slice(i + 1).forEach(f => {
    if ([f.a, f.b].some(n => n === e.a || n === e.b)) return;
    if (kesisir(konum[e.a], konum[e.b], konum[f.a], konum[f.b])) e.halka || f.halka ? halka++ : agac++;
  }));
  return { agac, halka };
}
const olcu = (konum, baglar) => {
  const u = baglar.filter(b => !b.halka).map(b => Math.hypot(konum[b.a].x - konum[b.b].x, konum[b.a].y - konum[b.b].y)).sort((x, y) => x - y);
  let yakin = Infinity; konum.forEach((p, i) => konum.slice(i + 1).forEach(q => yakin = Math.min(yakin, Math.hypot(p.x - q.x, p.y - q.y))));
  return `cizgi ${u[0] | 0}/${u[u.length >> 1] | 0}/${u.at(-1) | 0} enyakin ${yakin | 0}`;
};

test('çizgiler kesişmez: oynarken ve kayıttan açılınca', t => {
  for (let tohum = 1; tohum <= 6; tohum++) {
    const konum = [];
    const o = oyna(tohum, 50, o => {
      tamamla(konum, o.baglar, o.dugumler.length);
      for (let i = 1; i > .02; i *= .985) adim(konum, o.baglar, i);
      a.equal(kesisenler(konum, o.baglar).agac, 0);
    });
    const k2 = []; tamamla(k2, o.baglar, o.dugumler.length);
    for (let i = 1; i > .02; i *= .985) adim(k2, o.baglar, i);
    a.equal(kesisenler(k2, o.baglar).agac, 0);
    a.ok(konum.concat(k2).every(p => Number.isFinite(p.x + p.y)));
    t.diagnostic(`${o.dugumler.length} kelime, ${o.halka} halka | oynarken ${olcu(konum, o.baglar)} halkakes ${kesisenler(konum, o.baglar).halka} | kayıttan ${olcu(k2, o.baglar)} halkakes ${kesisenler(k2, o.baglar).halka}`);
  }
});

test('halka haritayı oynatmaz', () => {
  const o = oyna(3, 30, () => {}); a.ok(o.halka > 0);
  const yer = baglar => { const k = []; tamamla(k, baglar, o.dugumler.length); for (let i = 1; i > .02; i *= .985) adim(k, baglar, i); return k; };
  a.deepEqual(yer(o.baglar), yer(o.baglar.filter(b => !b.halka)));
});
