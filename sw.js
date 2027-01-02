// Çevrimdışı çalışma. Bir sürümün bütün dosyaları birlikte iner ve özetleri tutuyorsa kurulur; eski sürüm o ana kadar eksiksiz durur,
// böylece iki sürümün dosyaları karışmaz. Değişmeyen dosya yeniden inmez, eski sürümün önbelleğinden kopyalanır.
// Aşağıdaki listeyi `node tools/build_sw.mjs` yazar: uygulamadaki herhangi bir dosya değişince çalıştır (testi: surum.test.js).
/* liste */
var SURUM = 'a66d28603f51e053';
var DOSYA = {
  'index.html': '183e56c4671fab97',
  'style.css': 'fa228199c8f81dd3',
  'sade.css': '80f0a08a9a2e36a7',
  'okunus.js': '128f1e1fc95f9a99',
  'furigana.js': '3e0c48c07e9e897e',
  'fukushu.js': 'e58bf171bb86fce1',
  'yazma.js': '30044a5c6e9c5f9c',
  'bulut.js': '48bc785ef89571c1',
  'manifest.webmanifest': '6d765e09963b1c1d',
  'js/aktar.js': 'c1eecbe46f4935c2',
  'js/ana.js': '472ae1da0b9587b3',
  'js/anasayfa.js': 'a14238c9989df73e',
  'js/ara.js': 'ef4287e59060387a',
  'js/araclar.js': '2fe1121ac8a17f20',
  'js/ayar-listesi.js': '2b58a9006fd21b87',
  'js/ayarlar.js': 'ae3a71ad9615fc14',
  'js/begeni.js': 'add029da82ee6c75',
  'js/cumle.js': '0d21e56aff38a256',
  'js/cumleler.js': '23c1e098cdbda603',
  'js/depo.js': '7362f1942d9ebd72',
  'js/deste.js': '78c11ccbb550ed62',
  'js/ekran.js': '2e0a9274ec5d14bb',
  'js/guncelle.js': '60464ae1de3e4f03',
  'js/gunluk.js': '7fade4295435ad14',
  'js/kalip.js': 'f1a548098bcbf48c',
  'js/kaydirma.js': 'db4eb7cb90aaa966',
  'js/kayit-penceresi.js': 'ffe6d33f4e9e9108',
  'js/kayit.js': 'e5798854566d7138',
  'js/kelime.js': '7a9fe736ef851355',
  'js/klasorler.js': 'b09cdd71ab574495',
  'js/oku.js': 'ba275fcf38ec78f9',
  'js/oturum.js': '893f2e54214f3747',
  'js/parcali.js': 'e2d30cc4274af970',
  'js/plan.js': '8b46e091d4395c41',
  'js/sabitler.js': 'fa51aba6b26fd9d5',
  'js/sade.js': 'a6b501471252df22',
  'js/ses.js': 'a5535c84bf80fba5',
  'js/seviye.js': '1d744599d29afdf6',
  'js/tanitim.js': '578ee44cbcffed3b',
  'js/test.js': '2a4067a2e0b86a62',
  'js/trdil.js': '5c6ff2dc8043e99c',
  'js/veri.js': '4e43084d3af76fc0',
  'js/yazitipi.js': 'abcdb535354c2231',
  'js/yazma-ekran.js': '0794a45caa27d4a1',
  'js/yedek.js': '5d0477e94172b21a',
  'js/yol.js': '98e952f7a10d2162',
  'js/yukle.js': '0692639fa80e363b',
  'data/v/cumle0.json': 'b98e91f65c57abde',
  'data/v/cumle1.json': 'c9b08ed94884e762',
  'data/v/cumle2.json': '3ed217c822690316',
  'data/v/cumle3.json': '2d3697c0912a61c7',
  'data/v/cumle4.json': '87e6b9a72197d3b5',
  'data/v/cumle5.json': '352d15e87d90c1eb',
  'data/v/cumle6.json': '717990ae8f8fa136',
  'data/v/cumle7.json': '43f20e8504450114',
  'data/v/cumle8.json': '69977ef16ad1e7e5',
  'data/v/cumle9.json': '5b3b6452a9bd8e6a',
  'data/v/cumle10.json': '143f2be336e7659e',
  'data/v/cumle11.json': '9ab0fa0b460a7ce6',
  'data/v/cumle12.json': 'c0a83cfc588030e8',
  'data/v/cumle13.json': 'aa2a20f4fa417127',
  'data/v/cumle14.json': 'a6a4c211ed9921a0',
  'data/v/cumle15.json': '3a193f98e744b2d7',
  'data/v/cumle16.json': 'e218d5c2daa190e3',
  'data/v/cumle17.json': 'bf80f4b40ae9f3ff',
  'data/v/dizin.json': 'fa0899d7f356bade',
  'data/v/kartlar.json': '421fe51bea130c9a',
  'data/v/test.json': 'f1d0c0c26caa8ac9',
  'icons/icon-192.png': '119b0da7668ebdbc',
  'icons/apple-touch-icon.png': '45824ba288e53ea2',
  'icons/favicon-32.png': '13423e713b5f5376'
};
var SONRA = {
  'kare/arayuz.js': '26b1f1618448a72f',
  'kare/banka.js': '4555fa0a77dbda35',
  'kare/cizim.js': '3c4d4f41fbc2b69b',
  'kare/cumleler.js': '39d3375e3c4dd05d',
  'kare/index.html': '7746fe271df3861a',
  'kare/kana.js': '623d22813c6a0b94',
  'kare/kanji-kalip.bin': 'b4e6789c322f8c02',
  'kare/klavye.js': 'eb6170e378f00391',
  'kare/oda.js': '79b78d1cd4ed4289',
  'kare/oyun.js': '6c09a357dd20eeb4',
  'kare/sozluk.js': '0fc2511eebcb1f6d',
  'data/exam.js': 'e0841d08771e58d9',
  'data/exam_gramer.js': 'e47ddfa31f0c40ed'
};
/* /liste */
var AD = 'kk-s-' + SURUM, SONRA_AD = 'kk-sonra', YAZI_AD = 'kk-fonts-v1';

function ozet(b) { return crypto.subtle.digest('SHA-256', b).then(function (h) { return Array.from(new Uint8Array(h)).slice(0, 8).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }); }
// dosyayı önce eldeki önbelleklerden, yoksa ağdan alır; özeti tutmayan içerik kabul edilmez
async function getir(f, h, depolar) {
  for (var d of depolar) { var r = await d.match(f, { ignoreSearch: true }); if (r && await ozet(await r.clone().arrayBuffer()) === h) return r; }
  for (var nasil of ['default', 'reload']) {
    var y = await fetch(f, { cache: nasil }); if (!y.ok) throw new Error(f + ': ' + y.status);
    var b = await y.arrayBuffer(); if (await ozet(b) === h) return new Response(b, { headers: { 'content-type': y.headers.get('content-type') || '' } });
  }
  throw new Error(f + ' beklenen sürüm değil');
}
async function eskiler() { var l = await caches.keys(); return Promise.all(l.filter(function (k) { return k.indexOf('kk-') === 0 && k !== YAZI_AD; }).map(function (k) { return caches.open(k); })); }
async function kur() {
  var c = await caches.open(AD), depolar = await eskiler(), l = Object.keys(DOSYA);
  await Promise.all(Array.from({ length: 6 }, async function () { for (var f; (f = l.shift());) if (!await c.match(f)) await c.put(f, await getir(f, DOSYA[f], depolar)); }));
  // SONRA: oyunun (2,4 MB) ve sınav modunun dosyaları ilk kurulumda inmez, ilk istendiğinde saklanır; eskiden saklanmış ve değişmemiş olanlar korunur
  var o = await caches.open(SONRA_AD);
  for (var f of Object.keys(SONRA)) for (var d of depolar) { var r = await d.match(f, { ignoreSearch: true }); if (r && await ozet(await r.clone().arrayBuffer()) === SONRA[f]) { await o.put(f + '?' + SONRA[f], r); break; } }
}
self.addEventListener('install', function (e) { e.waitUntil(kur()); });
self.addEventListener('message', function (e) { if (e.data === 'gec') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    for (var k of await caches.keys()) if (k !== AD && k !== SONRA_AD && k !== YAZI_AD) await caches.delete(k);
    var o = await caches.open(SONRA_AD), gecerli = new Set(Object.keys(SONRA).map(function (f) { return new URL(f + '?' + SONRA[f], self.registration.scope).href; }));
    for (var r of await o.keys()) if (!gecerli.has(r.url)) await o.delete(r);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url); if (req.method !== 'GET') return;
  if (url.hostname === 'fonts.googleapis.com') { e.respondWith(yaziCss(req, e)); return; }
  // font parçaları (unicode-range) değişmez; görülen her parça bir kez indirilip saklanır
  if (url.hostname === 'fonts.gstatic.com') { e.respondWith(saklanan(YAZI_AD, req, req)); return; }
  if (url.href.indexOf(self.registration.scope) !== 0) return;
  var f = decodeURI(url.href.slice(self.registration.scope.length).split(/[?#]/)[0]); if (!f || f.slice(-1) === '/') f += 'index.html';
  if (f in DOSYA) e.respondWith(saklanan(AD, f, req, DOSYA[f]));
  else if (f in SONRA) e.respondWith(saklanan(SONRA_AD, f + '?' + SONRA[f], req, SONRA[f]));
});
// önbellekte varsa oradan; yoksa (tarayıcı silmiş) ağdan, beklenen sürümse saklanır
async function saklanan(ad, anahtar, req, h) {
  var c = await caches.open(ad), r = await c.match(anahtar); if (r) return r;
  var y = await fetch(req); if (!y.ok && y.type !== 'opaque') return y;
  if (h) { var k = y.clone(); if (await ozet(await k.arrayBuffer()) !== h) return y; }
  await c.put(anahtar, y.clone()).catch(function () {}); return y;
}
async function yaziCss(req, e) {
  var c = await caches.open(YAZI_AD), r = await c.match(req), net = fetch(req.url, { cache: 'no-cache' }).then(function (y) { if (y.ok || y.type === 'opaque') c.put(req, y.clone()); return y; });
  if (!r) return net; e.waitUntil(net.catch(function () {})); return r;
}
