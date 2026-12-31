// data/konular.js içinde konusu olmayan cümleleri listeler: node tools/konu_eksik.js
// Çıktı: özet <sekme> cümle. Özeti konular.js'te uygun konunun satırına ekle (birden çok konuya da olabilir).
global.window = {};
['decks', 'extra', 'konular'].forEach(f => require('../data/' + f + '.js'));
const ozet = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }; // app.js hashOf ile aynı
const etiketli = new Set(Object.values(window.KONU).join(' ').split(' ')), cum = new Set();
window.DECK_DATA.forEach(d => d.sents.forEach(s => cum.add(s.g.map(x => typeof x === 'string' ? x : x[0]).join(''))));
Object.values(window.EXTRA_DATA).forEach(x => cum.add(x.g.map(y => typeof y === 'string' ? y : y[0]).join(''))); // Tatoeba örnekleri
const eksik = [...cum].filter(p => !etiketli.has(ozet(p)));
eksik.forEach(p => console.log(ozet(p) + '\t' + p));
console.error(cum.size + ' cümle, konusu olmayan ' + eksik.length);
