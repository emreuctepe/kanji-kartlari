// Sade görünüm ("Tek iş"): ana sayfa, Desteler, deste, günlük, oyunlar ve ayarlar sayfaları. Öteki ekranlar iki görünümde aynı işaretlemeyi
// kullanır, farkı sade.css verir. Ayarlar › Görünüm'den klasiğe dönülür (prefs.gorunum).
import { GUN_KART } from './sabitler.js';
import { ICON, app, esc } from './araclar.js';
import { parcali } from './parcali.js';
import { acik, yolAktif } from './yol.js';
import { deckLast, stats, status } from './kayit.js';
import { prefs } from './ayarlar.js';
import { DECKS, KELIME, deckById } from './veri.js';
import { FOLDER, HOME, PARENT, byRecent, deckCounts, isLocked, leaves, locks, unionDeck } from './klasorler.js';
import { EKRANLAR, go, render, view } from './ekran.js';
import { bindStreak, bugunDk, streakHTML } from './gunluk.js';
import { startSwipe } from './kaydirma.js';
import { cumlesiVar, kelimeSatiri, openEntry, sentGroups, startSentRound } from './deste.js';
import { baslat, devamEt, gunKelimesiBasla, reviewKeys, startReview, startRound, yarim } from './oturum.js';
import { startYaz, yazKartlari } from './yazma-ekran.js';
import { quizCards, startQuiz } from './test.js';
import { openSave } from './kayit-penceresi.js';
import { bugunkuTur, gorunenler, gunKelimesi, siradakiDeste } from './plan.js';
import { GRUPLAR, HEPSI, ayarBagla, beklemeHTML, geziHTML, gorunumHTML, gorunur, hedefHTML, ornekHTML, puntoHTML, secHTML, tanitimTusuHTML, temaHTML } from './ayar-listesi.js';
import { bugunKart, yolSatiri, yolTuslari } from './tanitim.js';
import { yedekBagla, yedekHTML } from './yedek.js';

function ust(geri, baslik, alt) {
  return '<div class="s-ust">' + (geri ? '<button class="s-geri" id="back" aria-label="Geri">' + ICON.geri + '</button>' : '') + '</div>' + (baslik ? '<h1 class="s-bas">' + baslik + '</h1>' + (alt ? '<p class="s-alt tnum">' + alt + '</p>' : '') : '');
}
function geriye(f) { document.getElementById('back').addEventListener('click', f); }
function bagla(sec, f) { app.querySelectorAll(sec).forEach(function (b) { b.addEventListener('click', function () { f(b); }); }); }
function cubuk(oran) { return '<div class="s-cubuk"><i style="width:' + Math.max(0, Math.min(100, oran * 100)).toFixed(1) + '%"></i></div>'; }

// ---------- ana sayfa ----------
function renderSadeHome() {
  var gk = gunKelimesi(), y = gk ? null : yarim(), t = y || gk ? null : bugunkuTur(), ilk = y ? y.queue[y.pos] : null, seri = acik('seri'), n = yolAktif() ? bugunKart() : 0;
  var ilkGk = gk ? gk.gk : y ? ilk.gk : t.tekrar[0] || t.yeni[0] && t.yeni[0][1], kel = ilkGk ? ilkGk.split('|')[0] : '';
  var dk = seri ? bugunDk() : 0;
  var alt = gk ? 'Günün kelimesi · ' + (gk.i ? (gk.i + 1) + ' / ' + gk.n + ' cümle' : stats.get(gk.gk) ? stats.get(gk.gk).r + ' kez yanlış' : '') : y ? 'Yarım kaldı · ' + (y.pos + 1) + ' / ' + y.goal : [t.tekrar.length ? t.tekrar.length + ' tekrar' : '', t.yeni.length ? t.yeni.length + ' yeni' : ''].filter(Boolean).join(', ');
  app.innerHTML = '<div class="s-ana"><div class="s-ust"><button class="s-bugun tnum" id="gunluk"' + (seri ? '' : ' disabled') + '>' + (seri ? 'Bugün ' + dk + ' / ' + prefs.goal + ' dk' : 'Bugün ' + n + ' / ' + GUN_KART + ' kart') + '</button></div>' +
    cubuk(seri ? dk / prefs.goal : n / GUN_KART) + yedekHTML() +
    '<button class="s-orta" id="orta" aria-label="Başla"><span class="s-kel" lang="ja" style="--n:' + Math.max(2, kel.length) + '">' + esc(kel || '済') + '</span><span class="s-alt tnum">' + (alt || 'Bugünlük yeni ya da tekrar kartı kalmadı') + '</span></button>' +
    '<div class="alt"><button class="btn primary buyuk" id="basla">' + (y || gk && gk.i ? 'Devam et' : 'Başla') + '</button>' +
    (y ? '<button class="s-link" id="bastan">Baştan başla</button>' : '') +
    '<nav class="s-alt-nav"><button id="desteler">Desteler</button><button id="ara">Ara</button><button id="ayarlar">Ayarlar</button></nav>' +
    (yolAktif() ? '<p class="s-yol tnum">' + yolSatiri() + '</p>' : '') + '</div></div>';
  var git = function () { if (gk) gunKelimesiBasla(gk); else if (y) devamEt(y); else if (ilkGk) baslat(t); else go({ name: 'desteler' }); };
  bagla('#orta, #basla', git); bagla('#bastan', function () { baslat(bugunkuTur()); });
  bagla('#desteler', function () { go({ name: 'desteler' }); }); bagla('#ara', function () { go({ name: 'ara' }); }); bagla('#ayarlar', function () { go({ name: 'ayarlar' }); });
  bagla('#gunluk', function () { go({ name: 'gunluk' }); });
  yedekBagla(app);
}

// ---------- desteler ----------
function satir(ad, sayi, veri, ek) { return '<button class="s-satir' + (ek || '') + '" ' + veri + '><span class="ad">' + ad + '</span><span class="n tnum">' + sayi + '</span></button>'; }
function desteSatiri(d, lk) {
  var kilit = isLocked(lk, d), c = d.folder ? null : deckCounts(d);
  return satir(esc(d.title), kilit ? 'kilitli' : d.folder ? leaves(d).length : c.g === d.gks.length ? 'bitti' : c.g || c.y || c.r ? c.g + ' / ' + d.gks.length : d.gks.length, 'data-deck="' + d.id + '"', kilit ? ' kilit' : '');
}
function renderDesteler() {
  var lk = locks(), s = siradakiDeste(), h = '<div class="s-sayfa">' + ust(true, 'Desteler');
  if (s && deckLast[s.id]) h += satir(esc(s.title), 'kaldığın yer', 'data-deck="' + s.id + '"', ' kalin');
  h += byRecent(gorunenler(HOME)).map(function (d) { return desteSatiri(d, lk); }).join('');
  var ek = [];
  if (acik('hepsi')) ek.push(['all', 'Tüm kelimeler'], ['sents', 'Tüm cümleler']);
  if (acik('fav')) ek.push(['fav', 'Beğendiklerim']);
  if (acik('kaydir')) ek.push(['kaydir', 'Kaydır']);
  if (acik('yaz') && yazKartlari(KELIME).length) ek.push(['yaz', 'Yazma']);
  if (acik('fk') && reviewKeys().length) ek.push(['rev', 'Zorlandıkların']);
  if (acik('oyun')) ek.push(['oyunlar', 'Oyunlar']);
  if (ek.length) h += '<div class="s-ek">' + ek.map(function (x) { return '<button data-ek="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
  if (yolAktif()) h += '<p class="s-not">' + yolSatiri() + '. Öteki desteler tanıtım ilerledikçe açılır.</p><p><button class="btn" id="yol-ac">Her şeyi aç</button></p>';
  app.innerHTML = h + '</div>';
  geriye(function () { go({ name: 'home' }); });
  bagla('[data-deck]', function (b) { openEntry(b.dataset.deck); });
  bagla('[data-ek]', function (b) {
    var k = b.dataset.ek;
    if (k === 'kaydir') go({ name: 'konu', back: view }); else if (k === 'yaz') startYaz(deckById('all'), deckById('all').cards, true);
    else if (k === 'rev') startReview(); else if (k === 'oyunlar') go({ name: 'oyunlar' }); else openEntry(k);
  });
  yolTuslari(app);
}
function renderSadeFolder() {
  var f = view.f || FOLDER, up = PARENT[f.id], u = unionDeck(f), c = deckCounts(u), lk = locks();
  app.innerHTML = '<div class="s-sayfa">' + ust(true, esc(f.title), u.gks.length + ' kelimenin ' + c.g + ' tanesini öğrendin') + cubuk(c.g / Math.max(1, u.gks.length)) +
    satir('Hepsini birlikte çalış', '', 'id="union"', ' kalin') + byRecent(f.decks).map(function (d) { return desteSatiri(d, lk); }).join('') + '</div>';
  geriye(function () { go(up ? { name: 'folder', f: up } : { name: 'desteler' }); });
  bagla('#union', function () { go({ name: 'deck', deck: u }); });
  bagla('[data-deck]', function (b) { openEntry(b.dataset.deck); });
}

// ---------- deste ----------
function bicimler(d) {
  var due = d.cards.filter(function (x) { return status(x.gk) !== 'g'; }), red = d.cards.filter(function (x) { return status(x.gk) === 'r'; }), seen = d.cards.filter(function (x) { return status(x.gk) !== 'n'; });
  var l = [], yaz = acik('yaz') ? yazKartlari(d.cards) : [], test = acik('test') ? quizCards(d.cards) : [];
  if (due.length) l.push(['kart', 'Kart', due.length, function () { startRound(d, due); }]);
  if (due.length !== d.cards.length || !due.length) l.push(['hepsi', due.length ? 'Kart, öğrendiklerinle' : 'Kart', d.cards.length, function () { startRound(d, d.cards.slice()); }]);
  if (red.length && red.length !== due.length) l.push(['zor', 'Yalnız zorlar', red.length, function () { startRound(d, red); }]);
  if (d.id === 'all' && seen.length && acik('fk')) l.push(['fk', 'Tekrar (Fukushū)', seen.length, function () { startRound(d, seen, true); }]);
  if (acik('hepsi')) { var sg = sentGroups(d.id === 'all' ? DECKS : d.ids ? d.ids.map(deckById) : [d]); if (sg.length) l.push(['sfk', 'Cümle tekrarı', sg.length, function () { startSentRound(d, sg); }]); }
  if (yaz.length) l.push(['yaz', 'Yazma', yaz.length, function () { startYaz(d, d.cards); }]);
  if (test.length) l.push(['tr', 'Çeviri testi', test.length, function () { startQuiz('tr', test, d.title); }]);
  if (test.length && prefs.en) l.push(['en', 'Çeviri testi, İngilizce', test.length, function () { startQuiz('en', test, d.title); }]);
  if (acik('kaydir') && cumlesiVar(d)) l.push(['kay', 'Cümleleri kaydır', d.sents.length || '', function () { startSwipe(d, view); }]);
  return l;
}
function renderSadeDeck() {
  var v = view, d = v.deck, c = deckCounts(d), inFolder = d.union || PARENT[d.id], l = bicimler(d);
  var sec = l.filter(function (x) { return x[0] === v.bicim; })[0] || l[0];
  var h = '<div class="s-sayfa' + (v.liste ? '' : ' tam') + '">' + ust(true, esc(d.title), d.gks.length + ' kelimenin ' + c.g + ' tanesini öğrendin') + cubuk(c.g / Math.max(1, d.gks.length));
  if (d.p || d.exam) h += '<p class="s-not" lang="ja">' + esc([d.p, d.exam].filter(Boolean).join(' · ')) + '</p>';
  if (v.liste) h += '<ul class="words" id="words"></ul>' + (d.kare ? '<p><button class="btn" id="kare-del">Desteyi kaldır</button></p>' : '');
  else h += '<div class="s-bicim" role="radiogroup" aria-label="Çalışma biçimi">' + l.map(function (x) { return '<button role="radio" aria-checked="' + (x === sec) + '" data-b="' + x[0] + '"><span>' + x[1] + '</span><span class="n tnum">' + x[2] + '</span></button>'; }).join('') + '</div>' +
    '<div class="alt"><button class="btn primary buyuk" id="basla">Başla</button><button class="s-link" id="liste">Kelime listesi</button></div>';
  app.innerHTML = h + '</div>';
  geriye(function () { if (v.liste) { v.liste = false; v.kac = 0; render(); } else go(inFolder ? { name: 'folder', f: inFolder } : { name: 'desteler' }); });
  if (v.liste) { parcali(document.getElementById('words'), d.cards, kelimeSatiri, v); return; }
  bagla('[data-b]', function (b) { v.bicim = b.dataset.b; app.querySelectorAll('[data-b]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); });
  bagla('#basla', function () { var k = v.bicim || sec[0]; l.filter(function (x) { return x[0] === k; })[0][3](); });
  bagla('#liste', function () { v.liste = true; render(); window.scrollTo(0, 0); });
}

// ---------- günlük, oyunlar ----------
function renderGunluk() {
  var g = { g: 0, y: 0, r: 0, n: 0 }; KELIME.forEach(function (k) { g[status(k.gk)]++; });
  app.innerHTML = '<div class="s-sayfa">' + ust(true, 'Günlük çalışma') + '<div class="s-gun">' + streakHTML() + '</div>' +
    '<div class="s-ozet">' + [['g', 'öğrendim'], ['y', 'kısmen'], ['r', 'öğrenemedim'], ['n', 'yeni']].map(function (x) { return '<div><i class="dot ' + x[0] + '"></i><b class="tnum">' + g[x[0]] + '</b> ' + x[1] + '</div>'; }).join('') + '</div></div>';
  geriye(function () { go({ name: 'home' }); });
  bindStreak();
}
function renderOyunlar() {
  app.innerHTML = '<div class="s-sayfa">' + ust(true, 'Oyunlar') + '<a class="s-oyun" href="kare/"><b>Kanji Kare</b><span>5×5 tahtada 3 dakika. Kanjiyi içeren kelimeyi yaz, kareyi al.</span></a>' +
    '<a class="s-oyun" href="https://doomreader.com/oyunlar/baglanti/"><b>Kanji Bağlantı</b><span>Kelimeleri ortak kanjiyle birbirine bağla. doomreader\'da açılır, internet gerekir.</span></a></div>';
  geriye(function () { go({ name: 'desteler' }); });
}

// ---------- ayarlar ----------
function renderAyarlar() {
  app.innerHTML = '<div class="s-sayfa">' + ust(true, 'Ayarlar') + GRUPLAR.map(function (g) { return '<button class="s-grup" data-g="' + g[0] + '"><b>' + g[1] + '</b><span>' + g[2] + '</span></button>'; }).join('') +
    '<p class="s-tanitim">' + tanitimTusuHTML() + '</p></div>';
  geriye(function () { go({ name: 'home' }); });
  bagla('[data-g]', function (b) { if (b.dataset.g === 'kayit') openSave(); else go({ name: 'ayar', g: b.dataset.g }); });
  yolTuslari(app);
}
function ayarSatiri(a) {
  if (a.sec) return denetim(a.ad, esc(a.ac) + '.', secHTML(a.ad, a.k, a.sec));
  return '<label class="satir"><span><b>' + a.ad + '</b><small>' + esc(a.ac) + '.</small></span><input type="checkbox" class="anahtar" id="' + a.id + '" data-ayar="' + a.k + '"' + (prefs[a.k] ? ' checked' : '') + '></label>';
}
function denetim(ad, ne, ic) { return '<div class="satir dik"><span><b>' + ad + '</b>' + (ne ? '<small>' + ne + '</small>' : '') + '</span><div class="denetim">' + ic + '</div></div>'; }
function renderAyar() {
  var g = GRUPLAR.filter(function (x) { return x[0] === view.g; })[0], l = HEPSI.filter(function (a) { return a.g === g[0]; }), h = '';
  if (g[0] === 'gorunum') h += denetim('Görünüm', 'Klasik, uygulamanın ilk hâli. İstediğin an geri dönebilirsin.', gorunumHTML()) + denetim('Renk', 'Otomatik, cihazının ayarını izler.', temaHTML()) + denetim('Cümle puntosu', '', puntoHTML()) + ornekHTML();
  if (g[0] === 'gunluk') h += denetim('Günlük hedef', '', hedefHTML('opt-goal')) + denetim('Gezi tarihi', 'Kalan gün günlük bölümünde yazar. Boşsa görünmez.', geziHTML());
  h += l.filter(gorunur).map(ayarSatiri).join('');
  if (g[0] === 'kart' && gorunur({ k: 'wait' })) h += ayarSatiri({ k: 'wait', id: 'opt-wait', ad: 'Cevabı beklet', ac: 'Kart açıldıktan sonra Cevabı göster seçilen süre boyunca kapalı kalır' }) + denetim('Bekleme süresi', '', beklemeHTML());
  var gizli = l.filter(function (a) { return !gorunur(a); }).length + (g[0] === 'kart' && !gorunur({ k: 'wait' }) ? 1 : 0);
  if (gizli) h += '<p class="s-not">' + gizli + ' ayar daha var, tanıtım ilerledikçe açılır.</p>';
  app.innerHTML = '<div class="s-sayfa">' + ust(true, g[1]) + h + '</div>';
  geriye(function () { go({ name: 'ayarlar' }); });
  ayarBagla(app);
}

EKRANLAR.desteler = { ciz: renderDesteler };
EKRANLAR.gunluk = { ciz: renderGunluk };
EKRANLAR.oyunlar = { ciz: renderOyunlar };
EKRANLAR.ayarlar = { ciz: renderAyarlar };
EKRANLAR.ayar = { ciz: renderAyar };

export { renderSadeDeck, renderSadeFolder, renderSadeHome };
