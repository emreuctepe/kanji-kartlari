// Çalışma oturumu: kart, cevap, geri al.
import { CUMLE_ZORUNLU, REV_MIN, ROUND_MAX, TASK_TURS, WELL_D } from './sabitler.js';
import { lsGet, lsSet, lsSil } from './depo.js';
import { app, dayKey, esc, hashOf, plainOf, shuffle, toast } from './araclar.js';
import { acik } from './yol.js';
import { cur, flushNow, record, stats, status, unrecord } from './kayit.js';
import { prefs, savePrefs } from './ayarlar.js';
import { TT } from './trdil.js';
import { EXAM_POOL, KELIME, TATO, WORDS, deckById, ilkKart, kartOf } from './veri.js';
import { kartParcalari } from './yukle.js';
import { FOLDERS, unionDeck } from './klasorler.js';
import { fontAttrs, fontTag, takeFont } from './yazitipi.js';
import { countsHTML, ctxHTML, enHTML, furiHTML, rubyW, tateC, trHTML } from './cumle.js';
import { EKRANLAR, go, hazirla, render, view } from './ekran.js';
import { taskTurs } from './gunluk.js';
import { oku, sesHTML } from './ses.js';
import { SFAVS, toggleSfav } from './begeni.js';
import { renderYaz, yazAnlam, yazIleri, yazSonuc, yazTekrar, yazTur } from './yazma-ekran.js';
import { KW_OPEN, kanjiLinksHTML, openWord } from './kelime.js';
import { ctxSrc, openRead } from './oku.js';
import { saveDlg } from './kayit-penceresi.js';
import { GUN_DESTE, gunKelimesiYaz, turBoyu, turKartlari } from './plan.js';

// karttaki ön yüz: hangi cümle görünüyordu, gizli miydi (basışla birlikte kaydedilir)
function frontInfo(v) {
  var cx = v.cx && v.cx[v.pos];
  var yz = yazTur(v), ys = yz && v.ys[v.pos];
  return { src: yz ? (yz === 'ters' ? 't' : 'y') : v.so ? 'c' : 'k', pick: ys && !ys.ok ? ys.y.slice(0, 80) : undefined, sent: cx ? hashOf(cx.c.deck.sents[cx.o[0]].p) : '', hid: v.hid && v.hid[v.pos] || 0 };
}

// ön yüzdeki cümlede kelimeye dokunma: kart başına kelime başına bir ✗; ikinci dokunuş o basışı siler. Yalnızca istatistik.
function tapWord(btn) {
  var v = view; if (v.name !== 'study' || v.flipped) return;
  var c = kartOf(v.queue[v.pos].deck.id, btn.dataset.gk) || (v.cx[v.pos] && v.cx[v.pos].c.deck.bul(btn.dataset.gk)); if (!c) return;
  var taps = v.taps || (v.taps = {});
  if (taps[c.gk]) { unrecord(taps[c.gk]); delete taps[c.gk]; }
  else { record(c, false, 0, false, 0, Object.assign(frontInfo(v), { src: 'd', hid: 0 })); taps[c.gk] = cur.e[cur.e.length - 1]; }
  var on = !!taps[c.gk];
  app.querySelectorAll('.ctx .tw').forEach(function (b) {
    if (b.dataset.gk === c.gk) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  });
}

// Oturum hedefi ROUND_MAX kart: o kadar kart cevaplanınca oturum tamamlanmış sayılır (kk.rounds'a yazılır), ama
// kuyruk kesilmez; listenin sonuna kadar devam edilebilir, ✕ ile çıkınca yarıda sayılmaz.

// Karıştır kapalıyken sıra: cümle cümle tur. Her cümleden (kartın ilk geçtiği cümle) sırayla bir kelime alınır;
// bütün cümleler bitince başa dönülüp her cümlenin sıradaki kelimesi alınır. Böylece aynı cümle art arda gelmez.
function bySentenceTurns(cards) {
  var groups = [], at = new Map();
  cards.forEach(function (c) {
    var k = c.deck.id + '#' + (c.occ && c.occ.length ? c.occ[0][0] : 'w' + c.i);
    var g = at.get(k);
    if (!g) { g = []; at.set(k, g); groups.push(g); }
    g.push(c);
  });
  var out = [];
  for (var t = 0; out.length < cards.length; t++) groups.forEach(function (g) { if (t < g.length) out.push(g[t]); });
  return out;
}

// iyi bilinen: ✓ sayısı ✗ sayısından en az WELL_D fazla (kartta cümlesi önce gizlenir)
function wellKnown(gk) { var s = stats.get(gk); return !!s && s.g - s.r >= WELL_D; }

// Fukushū sırası fukushu.js'te: 20'lik dilimde 15 öncelikli (çok yanlış + süresi geçmiş), 5 rastgele.
// Liste düğmeye basınca bir kez kurulur, oturum boyunca değişmez. gks(item) → kelimeleri
function fkOrder(items, gks) { return KKFukushu.sirala(items, function (x) { return gks(x).map(function (gk) { return stats.get(gk); }); }, Date.now(), function (a) { return shuffle(a.slice()); }); }
// "Bugün" turu (plan.js): önce tekrarlar, sonra yeni kelimeler
function baslat(t) {
  hazirla(['kartlar'], function () {
    var q = turKartlari(t); if (!q.length) return;
    calis({ name: 'study', deck: GUN_DESTE, evden: true, queue: q, goal: q.length, pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: false });
  });
}

// Günün kelimesi (plan.js): tek kart, bütün cümleleri dokunarak geçilir. Kendi kaydını tutar; yarım kalan oturuma ve turlara karışmaz.
// Ön yüz cümlesi hep destenin kendi cümlesidir: sıra değişmesin, kontrol noktası aynı cümleyi göstersin
function gunKelimesiBasla(x) {
  hazirla(['kartlar'], function () {
    var c = ilkKart(x.gk), v = { name: 'study', deck: GUN_DESTE, evden: true, gkel: true, queue: [c], goal: 1, pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: false, cx: [{ c: c, o: c.occ[0] }] };
    if (x.i) { v.flipped = true; v.cm = { bas: x.i }; }
    go(v);
  });
}

// ---------- dokunarak geçme ----------
// Kartın arkasında cümleler tek tek gelir (prefs.scrollGate 'dokun' ve günün kelimesi). v.cm: { i: görünen cümle, en: görülen en ileri, n: sayısı }
function dokunarak(v) { return v.name === 'study' && !v.yaz && (!!v.gkel || prefs.scrollGate === 'dokun'); }
function cumleKilidi(v) { return v.cm.en + 1 < (v.gkel ? v.cm.n : Math.min(CUMLE_ZORUNLU, v.cm.n)); }
function cumleGec(yon) {
  var v = view, m = v.cm, i = m.i + yon; if (i < 0 || i >= m.n) return;
  if (v.gkel && !lsGet('kk.gunhint', 0)) lsSet('kk.gunhint', 1);
  if (v.gkel && m.sf[m.i].t === 'tire' && !prefs.tire) { prefs.tire = true; savePrefs(); }
  m.i = i;
  if (i > m.en) { m.en = i; var s = v.gkel && m.sf[i]; if (s && s.t === 'cumle' && (s.i + 1) % CUMLE_ZORUNLU === 0) gunKelimesiYaz({ i: s.i, n: m.cn }); }
  render(); window.scrollTo(0, 0);
}
function cumleDokun(e) {
  if (e.target.closest('button, a, summary, input, [role="button"], .aw') || String(window.getSelection())) return;
  var r = this.getBoundingClientRect(); cumleGec(e.clientX - r.left < r.width * .33 ? -1 : 1);
}

// ---------- yarım kalan oturum ----------
// Uygulama kapanırsa ya da Geri'ye basılırsa oturum aynı gün içinde kaldığı yerden sürer. kk.oturum: kartların sırası (başlarken bir kez
// yazılır), kk.oturumyer: kaçıncı kartta olduğu (her cevapta). ✕ ile çıkmak oturumu bitirir. Zorunlu Fukushū kendi kaydını kullanır.
var YARIM_EN_COK = 400;
function calis(v) { go(v); oturumYaz(v); }
function oturumYaz(v) {
  if (v.zor) return;
  lsSet('kk.oturum', { gun: dayKey(Date.now()), d: v.deck.id, q: v.queue.slice(0, YARIM_EN_COK).map(function (c) { return c.ck; }), goal: v.goal, fk: v.fk, yaz: v.yaz, evden: v.evden, so: v.so && v.so.slice(0, YARIM_EN_COK), sn: v.sn && v.sn.slice(0, YARIM_EN_COK), sk: v.sk });
  yerYaz(v);
}
function yerYaz(v) { if (!v.zor && !v.gkel && v.name === 'study') lsSet('kk.oturumyer', { pos: v.pos, g: v.g, r: v.r, done: !!v.done }); }
function oturumUnut() { lsSil('kk.oturum'); lsSil('kk.oturumyer'); }
function desteBul(id) { return id === 'rev' ? REV : id === 'gun' ? GUN_DESTE : id.indexOf('u-') === 0 ? FOLDERS[id.slice(2)] && unionDeck(FOLDERS[id.slice(2)]) : deckById(id); }
// yarım oturum varsa kartlarıyla birlikte görünümü, yoksa null. En az bir cevap verilmiş ve aynı gün olmalı
function yarim() {
  var o = lsGet('kk.oturum', null), y = lsGet('kk.oturumyer', null);
  if (!o || !y || o.gun !== dayKey(Date.now()) || !Array.isArray(o.q) || !(y.pos > 0) || y.pos >= o.q.length || y.done) return null;
  var d = desteBul(o.d), q = o.q.map(function (ck) { var i = ck.indexOf('/'); return kartOf(ck.slice(0, i), ck.slice(i + 1)); });
  if (!d || !q.every(Boolean)) return null;
  var v = { name: 'study', deck: d, queue: q, goal: o.goal, pos: y.pos, flipped: false, hist: [], g: y.g, r: y.r, fk: o.fk, evden: o.evden };
  if (o.yaz) Object.assign(v, { yaz: true, yk: {}, ys: {}, ip: {} });
  if (o.so) Object.assign(v, { so: o.so, sn: o.sn, sk: o.sk });
  return v;
}
function devamEt(v) { v.shownAt = Date.now(); v.font = takeFont(); go(v); }
// Geri tuşu: oturum bitmez, bekler
function oturumBirak() {
  var v = view; if (kilitli(v) || v.zor || v.gkel) { endRoundEarly(); return; }
  flushNow(); go(v.hist.length || v.evden || v.deck === REV ? { name: 'home' } : { name: 'deck', deck: v.deck });
  if (v.pos > 0 && !v.done) toast('Oturum bekliyor · kaldığın yerden devam edebilirsin');
}
function startRound(d, cards, fk) {
  if (!cards.length) return;
  var n = turBoyu();
  var q = fk ? fkOrder(cards, function (c) { return [c.gk]; }) : prefs.shuffle ? shuffle(cards.slice()) : bySentenceTurns(cards);
  if (!prefs.more) q = q.slice(0, n);
  calis({ name: 'study', deck: d, queue: q, goal: Math.min(n, q.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: !!fk });
}

// ---------- güne Fukushū ile başlama ----------
// Uygulama açılınca bugünün Fukushū görevi (TASK_TURS tur) bitmemişse doğrudan kelime Fukushū'su başlar ve görev bitene kadar
// çıkılamaz (prefs.fkZor). Yarım kalan tur kk.fkyarim'de durur, aynı gün açılınca kaldığı karttan sürer.
// En az ROUND_MAX kelime çalışılmamışsa başlamaz. Başka cihazda bitirilen turlar gelince kilit açılır.
function fkKalan() { return Math.max(0, TASK_TURS - taskTurs(['fk'], Date.now()).fk); }
function kilitli(v) { return !!v.zor && prefs.fkZor && fkKalan() > 0; }
function zorBasla(sonra) {
  var kalan = prefs.fkZor ? fkKalan() : 0; if (!kalan) return false;
  var by = new Map(), y = lsGet('kk.fkyarim', null);
  KELIME.forEach(function (k) { if (status(k.gk) !== 'n') by.set(k.gk, k); });
  if (by.size < ROUND_MAX) return false;
  var v = { name: 'study', deck: deckById('all'), goal: ROUND_MAX, pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: true, zor: true, tur: TASK_TURS - kalan + 1, sonra: sonra };
  if (y && y.gun === dayKey(Date.now()) && Array.isArray(y.q) && y.pos < y.q.length && y.q.every(function (gk) { return by.has(gk); })) {
    v.queue = y.q.map(ilkKart); v.pos = y.pos; v.g = y.g; v.r = y.r; v.goal = y.q.length;
  } else v.queue = fkOrder(Array.from(by.values()), function (k) { return [k.gk]; }).slice(0, ROUND_MAX).map(function (k) { return ilkKart(k.gk); });
  go(v);
  return true;
}
function zorYaz(v) { if (v.zor) lsSet('kk.fkyarim', { gun: dayKey(Date.now()), q: v.queue.map(function (c) { return c.gk; }), pos: v.pos, g: v.g, r: v.r }); }

// uygulama arka plandan dönünce (yeni gün) ana sayfadaysa yine başlar
document.addEventListener('visibilitychange', function () { if (!document.hidden && view.name === 'home' && !saveDlg) zorBasla(); });
function saveRound(v) {
  if (v.done) return;
  v.done = true;
  var rs = lsGet('kk.rounds', []);
  var rec = { t: Date.now(), d: v.deck.ids || [v.deck.id] };
  if (v.fk) rec.fk = 1;
  rs.push(rec);
  lsSet('kk.rounds', rs.filter(function (r) { return Date.now() - r.t < 400 * 86400000; }));
  KKBulut.degisti();
}
function endRound(v, early, lastW) {
  if (v.gkel) { gunKelimesiYaz({ bitti: 1 }); flushNow(); go({ name: 'home' }); toast('Günün kelimesi tamam'); return; }
  if (v.done) early = false;
  if (!v.zor) oturumUnut();
  if (!early) saveRound(v);
  flushNow();
  if (v.zor && !early) {
    lsSil('kk.fkyarim');
    if (zorBasla(v.sonra)) { toast('Fukushū ' + (view.tur - 1) + '/' + TASK_TURS + ' bitti ✓ ' + v.g + ' · ✗ ' + v.r + ' · sıradaki tur'); return; }
    go(v.sonra || { name: 'home' }); toast('Bugünün Fukushū\'su tamam ✓ ' + v.g + ' · ✗ ' + v.r); return;
  }
  go({ name: 'home' });
  toast((early ? 'Oturum yarıda bitti' : 'Oturum bitti') + ' · ✓ ' + v.g + ' · ✗ ' + v.r + (lastW > 1 ? ' · son kelimeye ' + lastW + ' kırmızı eklendi' : ''));
}

// ---------- ön yüzdeki cümle ----------
// prefs.ctxrot: kelimenin bütün destelerdeki cümlelerinden (Tatoeba dahil) biri; son gösterilen CTX_KEEP cümle hemen
// tekrar gelmez (kk.ctxseen: kelime -> cümle özetleri). Yeni kelimede önce destenin kendi cümlesi gelir. Dilbilgisi
// uygulaması ve sınav cümleleri destelerinde yalnızca destenin kendi cümleleri. Seçim kart başına bir kez yapılır.
var CTX_KEEP = 4;
function ctxPool(card) {
  var out = [], seen = new Set(), own = card.deck.virtual || EXAM_POOL && window.EXAM_GRAMMAR && EXAM_GRAMMAR[card.deck.id];
  [card].concat(own ? [] : WORDS.get(card.gk).decks.map(function (id) { return kartOf(id, card.gk); })).forEach(function (c) {
    c.occ.forEach(function (o) {
      var s = c.deck.sents[o[0]]; if (!s.var) return; // parçası henüz inmemiş cümle havuza girmez
      var p = s.p;
      if (!seen.has(p)) { seen.add(p); out.push({ c: c, o: o, h: hashOf(p) }); }
    });
  });
  return out;
}
function pickCtx(card) {
  var own = { c: card, o: card.occ[0] };
  if (!prefs.ctxrot) return own;
  var pool = ctxPool(card);
  if (pool.length < 2) return own;
  var all = lsGet('kk.ctxseen', {}), last = (all[card.gk] || []).slice(-Math.min(CTX_KEEP, pool.length - 1));
  var free = pool.filter(function (x) { return last.indexOf(x.h) < 0; });
  var x = status(card.gk) === 'n' ? pool[0] : free[Math.floor(Math.random() * free.length)];
  all[card.gk] = last.filter(function (h) { return h !== x.h; }).concat(x.h).slice(-CTX_KEEP);
  lsSet('kk.ctxseen', all);
  return x;
}

// kelimenin geçtiği tüm cümleler: (varsa) ön yüzde görülen cümle, destenin asıl cümlesi, destenin diğer cümleleri, diğer
// desteler; ilk EX_OPEN açık, kalanı katlanır. Destenin asıl cümlesi, ön yüzde başka cümle çıksa da hep üstte ve etiketli.
var EX_OPEN = 5;
function cumleListesi(card, front) {
  var list = [], seenG = new Set(), mainG = view.name === 'word' ? null : card.deck.sents[card.occ[0][0]].g;
  var frontG = front ? front.c.deck.sents[front.o[0]].g : null, head = frontG && frontG !== mainG ? 2 : 1;
  if (head === 2) [front, { c: card, o: card.occ[0] }].forEach(function (x) { seenG.add(x.c.deck.sents[x.o[0]].g); list.push({ d: x.c.deck, oc: x.o }); });
  // Tatoeba cümlesi başka destelerde ayrı "Ek örnek" kutusunda (yalnızca kırmızı basılmışsa) çıkar, burada tekrar edilmez
  [card.deck.id].concat(WORDS.get(card.gk).decks.filter(function (id) { return id !== card.deck.id && id !== TATO.id; })).forEach(function (id) {
    var c = kartOf(id, card.gk);
    c.occ.forEach(function (oc) {
      if (!c.deck.sents[oc[0]].var) return;
      var g = c.deck.sents[oc[0]].g;
      if (seenG.has(g)) return;
      seenG.add(g); list.push({ d: c.deck, oc: oc });
    });
  });
  return { l: list, head: head, mainG: mainG };
}
function cumleHTML(card, x, mainG, cevirisiz) {
    var s = x.d.sents[x.oc[0]];
    var lbl = s.from ? esc(s.from) : esc(x.d.title) + ' · ' + s.n + '. cümle' + (x.d === card.deck ? '' : ' · diğer deste');
    var cs = prefs.ctxlink ? ctxSrc(x.d, x.oc[0]) : null;
    if (cs) lbl = '<button class="ctxlink" data-cd="' + esc(cs[0]) + '" data-ci="' + cs[1] + '" title="Bu cümleyi destesinde önü ve arkasıyla oku">' + lbl + ' ↗</button>';
    var sp = plainOf(s.g), sf = SFAVS[sp];
    var star = !acik('fav') ? '' : '<button class="iconbtn sfav' + (sf ? ' on' : '') + '" data-p="' + esc(sp) + '" aria-pressed="' + !!sf + '" title="' + (sf ? 'Beğendiklerimden çıkar' : 'Cümleyi beğendiklerime ekle') + '">' + (sf ? '★' : '☆') + '</button>';
    var tag = s.g === mainG ? '<div class="extag">' + (view.deck === card.deck ? 'Bu destenin cümlesi' : 'Kartın destesindeki cümle') + '</div>' : '';
    return '<div class="ex">' + tag + '<div class="no">' + star + '<span class="yer">' + lbl +
      (s.tid ? ' · <a href="https://tatoeba.org/tr/sentences/show/' + encodeURIComponent(s.tid) + '" target="_blank" rel="noopener">#' + esc(s.tid) + '</a>' : '') + '</span>' + sesHTML(sp, 'Cümleyi seslendir') + '</div><p class="ja' + tateC() + '" lang="ja">' + furiHTML(s.g, x.oc[1], x.oc[2], card.gk) + '</p>' + (cevirisiz ? '' : trHTML(s, 'p', card.gk)) + '</div>';
}
function exsHTML(card, front) {
  var c = cumleListesi(card, front), list = c.l, head = c.head, one = function (x) { return cumleHTML(card, x, c.mainG); };
  var h = '<div class="exs">' + (list.length > 1 ? '<div class="exn">' + list.length + ' cümlede geçiyor</div>' : '');
  h += list.slice(0, head).map(one).join('') + kanjiLinksHTML(card) + list.slice(head, EX_OPEN).map(one).join('');
  if (list.length > EX_OPEN) h += '<details class="more"><summary>' + (list.length - EX_OPEN) + ' cümle daha göster</summary>' + list.slice(EX_OPEN).map(one).join('') + '</details>';
  return h + '</div>';
}
// dokunarak geçmede tek cümle; ilkinde tavşan deliği de var. ek: kartın ek örneği, en sona eklenir
function cumleSayfasi(v, card, front, ek) {
  var c = cumleListesi(card, front), m = v.cm || (v.cm = { i: 0, en: 0 }); if (ek) c.l.push(ek);
  m.n = c.l.length; m.i = Math.min(m.i, m.n - 1);
  var not = !cumleKilidi(v) && m.i < m.n - 1 ? ' · dokun: sonraki' : '';
  return '<div class="exs"><div class="exn cmn tnum">Cümle ' + (m.i + 1) + ' / ' + m.n + not + '</div>' + cumleHTML(card, c.l[m.i], c.mainG) + (m.i ? '' : kanjiLinksHTML(card)) + '</div>';
}
// ---------- günün kelimesinin sayfaları ----------
// Her parça kendi sayfasında, hiçbiri kaymaz: kelime, sonra her cümle ve çevirisi, tavşan deliği, en sonda cevap.
// v.cm burada sayfaları sayar: { i, en, n, sf: sayfalar, cn: cümle sayısı }; bas: kontrol noktasındaki cümle
function gunSayfalari(v, card, front, ek) {
  var c = cumleListesi(card, front), sf = [{ t: 'kelime' }], kw = kanjiLinksHTML(card), m = v.cm || (v.cm = { i: 0, en: 0 }); if (ek) c.l.push(ek);
  if (m.tire === undefined) m.tire = tireHTML(); // bir kez, ilk çeviriden sonra
  c.l.forEach(function (x, i) {
    var s = x.d.sents[x.oc[0]];
    sf.push({ t: 'cumle', i: i, x: x }); if (prefs.tr && s.t) sf.push({ t: 'ceviri', i: i, h: '<p class="tr">' + esc(s.t) + '</p>' }); if (prefs.en && s.e) sf.push({ t: 'ceviri', i: i, h: enHTML(s, 'p') });
    if (!i && m.tire) sf.push({ t: 'tire', h: m.tire });
  });
  if (kw) sf.push({ t: 'tavsan', h: kw });
  sf.push({ t: 'cevap' });
  m.sf = sf; m.n = sf.length; m.cn = c.l.length;
  if (m.bas !== undefined) { m.i = m.en = Math.max(0, sf.findIndex(function (x) { return x.t === 'cumle' && x.i === m.bas; })); delete m.bas; }
  m.i = Math.min(m.i, m.n - 1); m.mainG = c.mainG;
  return sf[m.i];
}
function renderGun(v, card, cx, ek) {
  var s = gunSayfalari(v, card, cx, ek), m = v.cm, son = s.t === 'cevap', h, kel = prefs.tate ? '<div class="tatebox"><div class="bigword" lang="ja">' + esc(card.w) + '</div><div class="reading" lang="ja">' + esc(card.r) + '</div></div>' : '<div class="bigword" lang="ja">' + rubyW(card.w, card.r) + '</div>';
  var say = s.t === 'cumle' || s.t === 'ceviri' ? '<span class="cmn">' + (s.t === 'cumle' ? 'Cümle ' : 'Çeviri ') + (s.i + 1) + ' / ' + m.cn + '</span>' : 'Günün kelimesi';
  if (s.t === 'kelime') h = '<div class="front">' + kel + '<div class="meaning">' + esc(card.m) + '</div><div class="counts">' + (prefs.adapt ? '' : countsHTML(card.gk)) + sesHTML(card.r, 'Kelimeyi seslendir') + '</div>' + (lsGet('kk.gunhint', 0) ? '' : '<div class="gunhint">Dokun: sonraki · sol kenar: önceki</div>') + '</div>';
  else if (s.t === 'cumle') h = '<div>' + cumleHTML(card, s.x, m.mainG, true) + '</div>';
  else if (s.t === 'ceviri') h = '<div><div class="ex">' + s.h + '</div></div>';
  else if (s.t === 'tavsan' || s.t === 'tire') h = '<div>' + s.h + '</div>';
  else h = '<div class="front">' + kel + '<div class="meaning">' + esc(card.m) + '</div></div>';
  v.extraShown = !!ek && m.en >= m.n - 1;
  app.innerHTML = '<div class="study gkel' + fontAttrs(v) + '"><div class="studytop"><button class="iconbtn" id="quit" aria-label="Ana ekrana dön">✕</button><span class="muted tnum">' + say + '</span><button class="iconbtn" id="onceki" aria-label="Önceki sayfa"' + (m.i ? '' : ' disabled') + '>←</button></div>' +
    '<div class="progress"><i style="width:' + ((m.i + 1) / m.n * 100) + '%"></i></div><div class="card revealed s-' + s.t + '" id="card">' + h + '</div>' +
    (son ? '<div class="answerbar"><button class="big good" id="yes">✓ Öğrendim<small class="kbd">1</small></button><button class="big bad" id="no">✗ Öğrenemedim<small class="kbd">2</small></button></div>'
      : '') + '</div>';
  var bas = function (id, f) { var b = document.getElementById(id); if (b) b.addEventListener('click', f); };
  bas('quit', endRoundEarly); bas('onceki', function () { cumleGec(-1); });
  bas('yes', function () { answer(true); }); bas('no', function () { answer(false); }); bas('card', cumleDokun);
  bas('tire-tamam', function () { cumleGec(1); });
  bindExs(); gunSigdirSon();
}
// Sayfa ekrana sığmıyorsa Japonca yazı küçülür, düğmeler aynı boyda kalır; o da yetmezse bütün sayfa küçülür.
// Dikey yazıda sütunların boyu kalan yer kadardır
function gunSigdir() {
  var k = document.querySelector('.gkel .card'), kutu = k && k.firstElementChild; if (!kutu) return;
  var tate = k.querySelector('.tatebox, .tate'), ic = k.querySelector('.ex .ja') || tate || kutu, st = getComputedStyle(k), yer = k.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) - 2, ek = 0;
  kutu.style.zoom = ic.style.zoom = '';
  if (tate) { tate.style.maxHeight = ''; ek = kutu.offsetHeight - tate.offsetHeight; }
  function tasar(e) { return e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1; }
  function kucult(e, en) {
    for (var z = 1; ; z -= .04) {
      e.style.zoom = z < 1 ? z.toFixed(2) : ''; if (tate) tate.style.display = 'none';
      if (e === tate) tate.style.maxHeight = Math.min(480, Math.max(60, yer - ek)) / z + 'px';
      if (tate) { void k.offsetHeight; tate.style.display = ''; } // dikey kutunun eni boyu değişince kendiliğinden yenilenmiyor
      if (z <= en || !tasar(k) && !(tate && tasar(tate))) return;
    }
  }
  kucult(ic, ic === kutu ? .3 : .4); if (ic !== kutu && tasar(k)) kucult(kutu, .3);
}
// yeni çizilen dikey kutu ilk ölçümde eski enini verebiliyor: ekrana gelmeden hemen önce bir kez daha ölçülür
function gunSigdirSon() { gunSigdir(); requestAnimationFrame(gunSigdir); }
window.addEventListener('resize', gunSigdir);
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', gunSigdir);

// çevirilerdeki tireler: uygulamayı yeni açana bir kez
function tireHTML() { return prefs.tire || !prefs.tr ? '' : '<p class="tire">Çevirideki tireler Türkçe ekleri ayırır: öğretmen-i, “öğretmeni” demektir. Japoncadaki を gibi eklerin yerini görmen için. <button class="btn" id="tire-tamam">Anladım</button></p>'; }
function renderStudy() {
  var v = view, d0 = v.deck, card = v.queue[v.pos], d = card.deck;
  // cx: bu kartın ön yüz cümlesi (çevirince, geri alınca aynı kalır); gizliyken seçilmez
  var cxs = v.cx || (v.cx = {}), yz = yazTur(v), hide = !v.so && !yz && prefs.ctx && prefs.ctxhide && !cxs[v.pos] && wellKnown(card.gk);
  if (!cxs[v.pos] && !v.flipped && !hide && (prefs.ctx || v.so || yz === 'ters')) cxs[v.pos] = v.so ? { c: card, o: v.so[v.pos] } : pickCtx(card);
  var cx = cxs[v.pos];
  if (hide && !v.flipped) (v.hid || (v.hid = {}))[v.pos] = 1;
  var dk = dokunarak(v) && v.flipped, st = stats.get(card.gk), ek = kartOf(TATO.id, card.gk), ex = ek && ek.deck.sents[ek.occ[0][0]], cm = '';
  var ekVar = v.flipped && !!(ex && ex.var && st && st.r > 0) && d !== TATO && !(cx && cx.c.deck === TATO);
  if (v.gkel && v.flipped) { renderGun(v, card, cx, ekVar && { d: ek.deck, oc: ek.occ[0] }); return; }
  if (dk) cm = cumleSayfasi(v, card, cx, ekVar && { d: ek.deck, oc: ek.occ[0] });
  var tek = dk && v.cm.i > 0; // kelime ve anlamı yalnız ilk sayfada
  var h = '<div class="study' + (v.gkel ? ' gkel' : '') + fontAttrs(v) + '">';
  h += '<div class="studytop"><button class="iconbtn" id="quit" aria-label="' + (kilitli(v) ? 'Fukushū bitmeden çıkılamaz' : 'Desteye dön') + '">' + (kilitli(v) ? '🔒' : '✕') + '</button>' +
    '<span class="title">' + (v.gkel ? '' : v.zor ? 'Fukushū ' + v.tur + '/' + TASK_TURS : v.yaz ? 'Yazma' : esc(d0.title)) + '</span><span class="muted tnum">' + (v.gkel ? 'Günün kelimesi' : v.done ? '✓ ' + (v.pos + 1) + ' / ' + v.queue.length : (v.pos + 1) + ' / ' + v.goal) + (v.sn ? ' · cümle ' + v.sn[v.pos] + '/' + v.sk : '') + '</span>' +
    '<span class="spacer"></span><span class="tally"><span class="g">✓ ' + v.g + '</span><span class="r">✗ ' + v.r + '</span></span>' +
    '<button class="iconbtn" id="undo"' + (v.hist.length ? '' : ' disabled') + ' title="Son cevabı geri al" aria-label="Son cevabı geri al">↶<span class="ga"> Geri al</span></button></div>';
  h += '<div class="progress' + (v.done ? ' done' : '') + '"><i style="width:' + (v.gkel ? 0 : v.done ? (v.pos / v.queue.length * 100) : (v.pos / v.goal * 100)) + '%"></i></div>' + fontTag(v);
  h += '<div class="card' + (v.flipped ? ' revealed' : '') + (tek ? ' tek' : '') + '" id="card"' + (v.flipped ? '' : ' role="button" tabindex="0" aria-label="Cevabı göster"') + '>';
  var tf = prefs.tate; // 縦書き: kelime, cümle ve okunuş sağdan sola dikey sütunlarda
  if (yz && !v.flipped) { renderYaz(v, card, cx, yz, h); return; }
  if (yz) h += yazSonuc(v, card, yz);
  if (!tek) {
  h += '<div class="front">' + (tf ? '<div class="tatebox">' : '') + '<div class="bigword" lang="ja">' + (v.flipped && !tf ? rubyW(card.w, card.r) : esc(card.w)) + '</div>';
  if (!v.flipped) {
    if (cx) h += '<div class="ctx" lang="ja">' + ctxHTML(cx.c, cx.o, v.taps || {}) + '</div>';
    if (tf) h += '</div>';
    if (hide) h += '<button class="btn" id="ctxshow">Cümleyi göster</button>';
    h += '<div class="hint">' + (v.so ? 'Cümledeki bilmediğin kelimeye dokun (✗), sonra kartı çevir' : 'Okunuşu ve anlamı düşün, sonra kartı çevir') + '</div>';
  } else {
    h += (tf ? '<div class="reading" lang="ja">' + esc(card.r) + '</div></div><div class="answer">' : '<div class="answer">') + '<div class="meaning">' + esc(cx ? cx.c.m : card.m) + '</div>' +
      (cx && cx.c.m !== card.m ? '<div class="meaning alt">bu kartta: ' + esc(card.m) + '</div>' : '') +
      '<div class="counts">' + (prefs.adapt ? '' : countsHTML(card.gk)) + sesHTML(card.r, 'Kelimeyi seslendir') + (d0 === REV ? (prefs.adapt ? '' : '<br>') + '<span>Deste: ' + esc(WORDS.get(card.gk).decks.map(function (id) { return deckById(id).title; }).join(', ')) + '</span>' : '') + '</div></div>';
  }
  h += '</div>';
  }
  if (v.flipped) {
    h += (tek ? '' : tireHTML()) + (dk ? cm : exsHTML(card, cx));
    v.extraShown = ekVar && (!dk || v.cm.en >= v.cm.n - 1);
    if (ekVar && !dk) {
      h += '<div class="extra"><div class="no"><span>Ek örnek · daha önce kırmızı bastığın için</span>' +
        '<a href="https://tatoeba.org/tr/sentences/show/' + encodeURIComponent(ex.tid) + '" target="_blank" rel="noopener">Tatoeba #' + esc(ex.tid) + '</a></div>' +
        '<p class="ja' + tateC() + '" lang="ja">' + furiHTML(ex.g, ek.occ[0][1], ek.occ[0][2], card.gk) + '</p>' + trHTML({ g: ex.g, t: ex.t }, 'p', card.gk) + '</div>';
    }
  }
  h += '</div>';
  if (!v.flipped) {
    h += '<div class="answerbar one"><button class="big reveal" id="reveal">Cevabı göster<small class="kbd">Boşluk</small></button></div>';
  } else if (yz && !yazAnlam(v, yz)) {
    h += '<div class="answerbar one"><button class="big reveal" id="ileri">Devam<small class="kbd">Enter</small></button></div>';
  } else if (dk && cumleKilidi(v)) {
    h += '<div class="answerbar one"><button class="big reveal" id="cumle-ileri">Sonraki cümle<small class="kbd">Boşluk</small></button></div>';
  } else {
    h += '<div class="answerbar"><button class="big good" id="yes">✓ Öğrendim<small class="kbd">' + (dk ? '1' : '1 veya ←') + '</small></button>' +
      '<button class="big bad" id="no">✗ Öğrenemedim<small class="kbd">' + (dk ? '2' : '2 veya →') + '</small></button></div>';
  }
  h += '</div>';
  app.innerHTML = h;
  document.getElementById('quit').addEventListener('click', endRoundEarly);
  document.getElementById('undo').addEventListener('click', undo);
  if (!v.flipped) {
    document.getElementById('card').addEventListener('click', function (e) {
      var tw = e.target.closest('.tw');
      if (tw) { e.stopPropagation(); tapWord(tw); return; }
      if (e.target.closest('#ctxshow')) { v.cx[v.pos] = pickCtx(card); v.hid[v.pos] = 2; render(); return; }
      flip();
    });
    document.getElementById('reveal').addEventListener('click', flip);
    if (v.gkel) gunSigdirSon();
    armReveal(v.queue[v.pos].ck + '#' + v.pos + '@' + v.shownAt);
  } else if (yz && !yazAnlam(v, yz)) {
    document.getElementById('ileri').addEventListener('click', yazIleri);
    var es = document.getElementById('yz-es'); if (es) es.addEventListener('click', function () { yazTekrar(v); });
    v.scrolled = true; bindExs();
  } else {
    if (dk) document.getElementById('card').addEventListener('click', cumleDokun);
    var ci = document.getElementById('cumle-ileri'); if (ci) ci.addEventListener('click', function () { cumleGec(1); });
    if (!ci) document.getElementById('no').addEventListener('click', function () { answer(false); });
    if (!ci) document.getElementById('yes').addEventListener('click', function () { answer(true); });
    checkGate(); setTimeout(checkGate, 300);
    bindExs();
    var tr = document.getElementById('tire-tamam'); if (tr) tr.addEventListener('click', function () { prefs.tire = true; savePrefs(); tr.parentNode.remove(); checkGate(); });
  }
}

// örnek cümle kutusundaki bağlantılar, yıldızlar ve ortak kanji düğmeleri (çalışma kartı ve kelime sayfası)
function bindExs() {
  app.querySelectorAll('.ctxlink').forEach(function (b) { b.addEventListener('click', function () { openRead(b.dataset.cd, +b.dataset.ci); }); });
  app.querySelectorAll('.sfav').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.dataset.p, on = !SFAVS[p];
      if (!toggleSfav(p)) return;
      app.querySelectorAll('.sfav').forEach(function (x) {
        if (x.dataset.p !== p) return;
        x.textContent = on ? '★' : '☆'; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on);
        x.title = on ? 'Beğendiklerimden çıkar' : 'Cümleyi beğendiklerime ekle';
      });
      toast(on ? '★ Cümle beğendiklerime eklendi' : 'Beğendiklerimden çıkarıldı');
    });
  });
  app.querySelectorAll('.kw').forEach(function (b) { b.addEventListener('click', function () { openWord(b.dataset.gk, b.dataset.k); }); });
  app.querySelectorAll('.kmore').forEach(function (b) {
    b.addEventListener('click', function () {
      if (view.gkel) { // sayfa uzamasın: sıradaki kelimeler öncekilerin yerine gelir
        var l = Array.prototype.slice.call(b.parentNode.querySelectorAll('.kw')), a = l.findIndex(function (x) { return !x.hidden; }) + KW_OPEN; if (a >= l.length) a = 0;
        l.forEach(function (x, i) { x.hidden = i < a || i >= a + KW_OPEN; }); b.textContent = (Math.floor(a / KW_OPEN) + 1) + ' / ' + Math.ceil(l.length / KW_OPEN) + ' ›'; gunSigdir(); return;
      }
      (view.kopen || (view.kopen = {}))[view.name === 'study' || view.name === 'quiz' ? view.pos + b.dataset.k : b.dataset.k] = true;
      var row = b.parentNode, first = row.querySelector('.kw[hidden]');
      row.querySelectorAll('.kw[hidden]').forEach(function (x) { x.hidden = false; });
      b.remove(); if (first) first.focus({ preventScroll: true });
      checkGate();
    });
  });
}

// ---------- ortak tekrar ----------
function reviewKeys() {
  var out = [];
  WORDS.forEach(function (w, gk) { var s = stats.get(gk); if (s && s.r >= REV_MIN && status(gk) === 'r') out.push(gk); });
  return out;
}

// Kartlar kelimenin ilk destesindeki kartıdır; ✓/✗ basışları normal kaydedilir (durum kelimeyle ortak)
var REV = { id: 'rev', title: TT('共通復習'), jt: '共通復習', sents: [], cards: [] };
function startReview() {
  var ks = fkOrder(reviewKeys(), function (gk) { return [gk]; });
  if (!prefs.more) ks = ks.slice(0, ROUND_MAX);
  if (!ks.length) return;
  calis({ name: 'study', deck: REV, queue: ks.map(ilkKart), goal: Math.min(ROUND_MAX, ks.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: false });
}

// Cevap bekletme: kart her ilk gösterildiğinde "Cevabı göster" prefs.waitSec saniye boyunca kapalı (buton, karta dokunma, Boşluk/Enter)
var revealAt = 0, revealKey = null, revealTimer = 0;
function armReveal(key) {
  if (!prefs.wait) { revealAt = 0; return; }
  if (key !== revealKey) { revealKey = key; revealAt = Date.now() + prefs.waitSec * 1000; }
  var b = document.querySelector('.big.reveal'), left = revealAt - Date.now();
  clearTimeout(revealTimer);
  if (!b || left <= 0) return;
  b.classList.add('wait'); b.setAttribute('aria-disabled', 'true');
  b.style.setProperty('--wait', left + 'ms');
  revealTimer = setTimeout(function () { b.classList.remove('wait'); b.removeAttribute('aria-disabled'); }, left);
}
function waiting() { return prefs.wait && Date.now() < revealAt; }

// Kaydırma kilidi: kart çevrilince Öğrendim/Öğrenemedim sayfa sonuna kadar kaydırılana dek kapalı (buton ve 1/2/←/→)
function gated() { if (dokunarak(view)) return view.flipped && cumleKilidi(view); return prefs.scrollGate && view.name === 'study' && view.flipped && !view.scrolled; }
function checkGate() {
  if (view.name !== 'study' || !view.flipped || view.scrolled || dokunarak(view)) return;
  var el = document.documentElement;
  if (!prefs.scrollGate || window.innerHeight + window.scrollY >= el.scrollHeight - 4) view.scrolled = true;
  document.querySelectorAll('.answerbar .big.good, .answerbar .big.bad').forEach(function (b) {
    b.classList.toggle('gate', !view.scrolled);
    if (view.scrolled) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
  });
}
window.addEventListener('scroll', checkGate, { passive: true });
window.addEventListener('resize', checkGate);
function flip() {
  if (view.name !== 'study' || view.flipped || waiting()) return;
  view.flipped = true; view.flippedAt = Date.now(); view.scrolled = false; view.cm = null;
  view.cizince = function () { var yes = document.getElementById('yes'); if (yes) yes.focus({ preventScroll: true }); };
  if (prefs.sesOto) oku(view.queue[view.pos].r);
  render();
}
function answer(ok) {
  var v = view; if (v.name !== 'study' || !v.flipped) return;
  if (gated()) { toast(dokunarak(v) ? 'Önce cümleleri gör' : 'Önce kartı sonuna kadar kaydır'); return; }
  var card = v.queue[v.pos];
  var w = record(card, ok, Date.now() - v.shownAt, v.extraShown, v.yaz ? 1 : 0, frontInfo(v)); // yazmada yanlış hep 1 kırmızı
  v.hist.push({ pos: v.pos, ok: ok, ev: cur.e[cur.e.length - 1] });
  v.taps = {};
  if (ok) v.g++; else v.r++;
  v.pos++; v.flipped = false; v.shownAt = Date.now();
  if (v.pos >= v.queue.length) { endRound(v, false, w); return; }
  zorYaz(v); yerYaz(v);
  var reached = !v.done && v.pos >= v.goal;
  if (reached) { saveRound(v); oturumUnut(); }
  render(); window.scrollTo(0, 0);
  if (reached) toast('Oturum tamamlandı ✓ · ' + v.goal + ' kart · istersen devam et, ✕ ile çık' + (w > 1 ? ' · ' + w + ' kırmızı eklendi' : ''));
  else if (w > 1) toast('Öğrendiğin kelimeyi unuttun · ' + w + ' kırmızı eklendi');
}
function undo() {
  var v = view; if (v.name !== 'study' || !v.hist.length) return;
  var last = v.hist.pop();
  unrecord(last.ev);
  v.taps = {};
  if (last.ok) v.g--; else v.r--;
  v.pos = last.pos; zorYaz(v); yerYaz(v); v.flipped = true; v.scrolled = true; v.cm = { i: 0, en: 1e9 }; v.shownAt = Date.now();
  render(); toast('Son cevap geri alındı');
}
function endRoundEarly() {
  var v = view;
  if (kilitli(v)) { toast('Önce bugünün Fukushū\'su: ' + fkKalan() + ' tur kaldı'); return; }
  if (v.gkel) { go({ name: 'home' }); return; }
  if (v.hist.length || v.pos) { endRound(v, true); return; } // pos: yarım kalmış oturum sürdürüldü, henüz yeni cevap yok
  if (!v.zor) oturumUnut();
  if (v.deck === REV || v.evden) go({ name: 'home' });
  else go({ name: 'deck', deck: v.deck });
}
function kartTus(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  var k = e.key;
  if (view.yaz && (!view.flipped || !yazAnlam(view, yazTur(view)))) { // yazarken tuşlar kutunundur; klavye dönüşümü sürerken Esc de
    if (e.isComposing || e.keyCode === 229) return;
    if (k === 'Escape') endRoundEarly();
    else if (view.flipped && (k === 'Enter' || k === ' ') && !e.repeat && !(e.target.closest && e.target.closest('button, a, summary'))) { e.preventDefault(); yazIleri(); }
    return;
  }
  if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('.tw, #ctxshow')) return; // kelime düğmesi kendi tıklamasını yapar
  if (view.flipped && dokunarak(view) && /^( |Enter|ArrowRight|ArrowLeft)$/.test(k)) { // oklar cümle gezer; cevap 1 ve 2
    if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('button, a, summary, [role="button"]')) return;
    e.preventDefault(); cumleGec(k === 'ArrowLeft' ? -1 : 1); return;
  }
  if (!view.flipped && (k === ' ' || k === 'Enter')) { e.preventDefault(); flip(); }
  else if (view.flipped && (k === '1' || k === 'ArrowLeft')) { e.preventDefault(); answer(true); }
  else if (view.flipped && (k === '2' || k === 'ArrowRight')) { e.preventDefault(); answer(false); }
  else if (k === 'z' || k === 'Z' || k === 'Backspace') { e.preventDefault(); undo(); }
  else if (k === 'Escape') { endRoundEarly(); }
}

function kartGerek(v) {
  if (v.gkel) return kartParcalari(v.queue[0], null, true).map(function (a) { return a.replace('?', ''); }); // hiçbir cümlesi eksik kalmasın
  return kartParcalari(v.queue[v.pos], v.so && [v.so[v.pos]], v.flipped);
}
EKRANLAR.study = { ciz: renderStudy, tus: kartTus, gerek: kartGerek, geri: oturumBirak };

export { REV, answer, baslat, bindExs, calis, devamEt, endRoundEarly, exsHTML, fkOrder, gunKelimesiBasla, reviewKeys, startReview, startRound, undo, yarim, zorBasla };
