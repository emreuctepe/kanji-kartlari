// Uygulamanın indirdiği veri: node tools/build_veri.mjs → data/v/*.json
// data/decks.js, extra.js, quiz.js ve konular.js kaynak olarak kalır ama telefona inmez (toplam 3,5 MB). Desteler, ek cümleler, test
// ya da konular değişince yeniden çalıştır; testi: tools/kare-test/veri.test.js (üretilen dosya kaynakla uyuşmuyorsa kalır).
//
//   dizin.json    ana sayfanın gördüğü: kelimeler ve hangi destede oldukları (açılışta beklenen tek veri dosyası)
//   kartlar.json  anlamlar, kelimelerin cümledeki yerleri, destelerin cümle numaraları
//   cumleN.json   cümleler: [furiganalı metin, Türkçe, İngilizce|0, Tatoeba no|0, konu harfleri]
//   test.json     çeviri testinin şıkları
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GU_KALIP } from '../js/kalip.js';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PARCA = 110000;
const duz = g => g.map(x => typeof x === 'string' ? x : x[0]).join('');
const ozet = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
// ardışık numaralar [baş, kaç tane] olur
const aralik = l => { const o = []; for (const x of l) { const s = o.at(-1); if (s && s[0] + s[1] === x) s[1]++; else o.push([x, 1]); } return o.flat(); };

export function uret() {
  const require = createRequire(import.meta.url), w = globalThis.window = {};
  for (const f of ['decks', 'extra', 'quiz', 'konular']) { const y = path.join(KOK, 'data', f + '.js'); delete require.cache[y]; require(y); }
  const { DECK_DATA, EXTRA_DATA, QUIZ_DATA, KONU } = w;
  const konu = new Map(); for (const k in KONU) for (const h of KONU[k].split(' ')) konu.set(h, (konu.get(h) || '') + k);
  const no = new Map(), kel = [], anlam = []; // kelime|okunuş -> sıra
  const cumle = [], cno = new Map(), ayni = {}, duzNo = new Map(); // aynı: metni aynı, yazılışı farklı cümlenin asıl numarası
  const cumleEkle = (g, t, e, tid) => {
    const j = JSON.stringify([g, t, e || 0, tid || 0]); if (cno.has(j)) return cno.get(j);
    const n = cumle.length, p = duz(g); cno.set(j, n);
    if (duzNo.has(p)) ayni[n] = duzNo.get(p); else duzNo.set(p, n);
    cumle.push([g, t, e || 0, tid || 0, konu.get(ozet(p)) || '']); return n;
  };
  const desteler = [], kartlar = [];
  const desteEkle = d => {
    const ks = [], occ = [], fark = {};
    for (const [i, x] of d.words.entries()) {
      const gk = x[0] + '|' + x[1]; if (!no.has(gk)) { no.set(gk, kel.length); kel.push(x[0] === x[1] ? x[0] : gk); anlam.push(x[2]); }
      const k = no.get(gk); ks.push(k); occ.push(x[3].flat()); if (anlam[k] !== x[2]) fark[i] = x[2];
      if (!x[3].length) throw new Error(`${d.id}: ${gk} hiçbir cümlede işaretli değil`);
    }
    const ilk = d.sents[0]?.n || 1; if (d.sents.some((s, i) => s.n !== ilk + i)) throw new Error(d.id + ': cümle numaraları sıralı değil');
    const cs = d.sents.map(s => cumleEkle(s.g, s.t, s.e, s.tid));
    desteler.push([d.id, d.title, d.p || 0, ks, d.sents.length]); kartlar.push([aralik(cs), ilk, occ, fark]);
  };
  DECK_DATA.forEach(desteEkle);
  // Tatoeba destesi: ek cümleler; her cümlede o cümlenin eklendiği kelime kart olur
  const tato = { id: 'tato', title: 'Tatoeba', sents: [], words: [] };
  for (const [gk, e] of Object.entries(EXTRA_DATA)) {
    if (!no.has(gk)) continue;
    const b = gk.indexOf('|'); tato.words.push([gk.slice(0, b), gk.slice(b + 1), anlam[no.get(gk)], [[tato.sents.length, e.h[0], e.h[1]]]]);
    tato.sents.push({ n: tato.sents.length + 1, g: e.g, t: e.t, tid: e.id });
  }
  desteEkle(tato);
  // dilbilgisi uygulaması: kalıbın geçtiği cümleler [deste sırası, cümle sırası] ve o cümlelerdeki kelimeler
  const kalip = GU_KALIP.map(k => {
    const gorulen = new Set(), cs = [], at = new Map(), ks = [], occ = [], anl = [];
    DECK_DATA.forEach((d, di) => {
      const yer = {}; d.sents.forEach((s, i) => { const p = duz(s.g); if (k.re.test(p) && !gorulen.has(p)) { gorulen.add(p); yer[i] = cs.length; cs.push([di, i]); } });
      for (const x of d.words) for (const o of x[3]) if (o[0] in yer) {
        const n = no.get(x[0] + '|' + x[1]); let a = at.get(n); if (a === undefined) { a = ks.length; at.set(n, a); ks.push(n); occ.push([]); anl.push(x[2] === anlam[n] ? 0 : x[2]); }
        occ[a].push(yer[o[0]], o[1], o[2]);
      }
    });
    return { id: k.id, ks, cs: cs.flat(), occ, fark: Object.fromEntries(anl.map((m, i) => [i, m]).filter(x => x[1])) };
  });
  const parcalar = [], bas = []; let boy = Infinity;
  for (const [i, c] of cumle.entries()) { const n = Buffer.byteLength(JSON.stringify(c)); if (boy + n > PARCA) { parcalar.push([]); bas.push(i); boy = 0; } parcalar.at(-1).push(c); boy += n; }
  const test = {}; for (const gk in QUIZ_DATA) if (no.has(gk)) test[gk] = QUIZ_DATA[gk];
  const cikti = {
    'dizin.json': { k: kel, d: desteler, v: kalip.map(x => [x.id, x.ks, x.cs.length / 2]), c: duzNo.size, n: cumle.length, p: bas, t: Object.keys(test).map(gk => no.get(gk)) },
    'kartlar.json': { m: anlam, d: kartlar, v: kalip.map(x => [x.cs, x.occ, x.fark]), a: ayni },
    'test.json': test
  };
  parcalar.forEach((p, i) => { cikti[`cumle${i}.json`] = p; });
  return Object.fromEntries(Object.entries(cikti).map(([a, v]) => [a, JSON.stringify(v)]));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const k = path.join(KOK, 'data', 'v'), { gzipSync } = await import('node:zlib'), v = uret(); fs.mkdirSync(k, { recursive: true });
  for (const f of fs.readdirSync(k)) if (!(f in v)) fs.unlinkSync(path.join(k, f));
  for (const [f, y] of Object.entries(v)) { fs.writeFileSync(path.join(k, f), y); console.log(f.padEnd(14), (Buffer.byteLength(y) / 1024).toFixed(0).padStart(5) + ' KB', (gzipSync(y).length / 1024).toFixed(0).padStart(5) + ' KB gzip'); }
}
