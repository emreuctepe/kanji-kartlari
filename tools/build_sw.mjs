// Sürüm listesi: node tools/build_sw.mjs → sw.js içindeki dosya özetleri ve index.html'deki modül önyüklemeleri.
// Uygulamaya giren herhangi bir dosya (js/, style.css, data/v/, kare/ …) değişince çalıştır. Unutulursa surum.test.js kalır.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), oku = f => fs.readFileSync(path.join(KOK, f)), ls = (d, re) => fs.readdirSync(path.join(KOK, d)).filter(f => re.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(f => d + '/' + f);
const ozet = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
export function uret() {
  const js = ls('js', /\.js$/), isaret = (t, ad, ic) => t.replace(new RegExp(`(${ad[0]}\\n)[\\s\\S]*?(${ad[1]})`), (_, a, b) => a + ic + b);
  const html = isaret(oku('index.html').toString(), ['<!-- modüller:.*-->', '<!-- /modüller -->'], js.filter(f => f !== 'js/ana.js').map(f => `<link rel="modulepreload" href="${f}">\n`).join(''));
  const dosya = {}; dosya['index.html'] = ozet(html);
  for (const f of ['style.css', 'sade.css', 'okunus.js', 'furigana.js', 'fukushu.js', 'yazma.js', 'bulut.js', 'manifest.webmanifest', ...js, ...ls('data/v', /\.json$/), 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png']) dosya[f] = ozet(oku(f));
  const sonra = Object.fromEntries([...ls('kare', /\.(js|html|bin|css)$/), 'data/exam.js', 'data/exam_gramer.js'].map(f => [f, ozet(oku(f))]));
  const yaz = o => '{\n' + Object.entries(o).map(([f, h]) => `  '${f}': '${h}'`).join(',\n') + '\n}';
  const sw = isaret(oku('sw.js').toString(), ['/\\* liste \\*/', '/\\* /liste \\*/'], `var SURUM = '${ozet(JSON.stringify([dosya, sonra]))}';\nvar DOSYA = ${yaz(dosya)};\nvar SONRA = ${yaz(sonra)};\n`);
  return { 'index.html': html, 'sw.js': sw };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const c = uret(); for (const f in c) fs.writeFileSync(path.join(KOK, f), c[f]); console.log(c['sw.js'].match(/SURUM = '(\w+)'/)[1]); }
