// JSON indir ve yükle.
import { lsGet, lsSet } from './depo.js';
import { hashOf, iso, plainOf, toast } from './araclar.js';
import { SRC, STATUS_TR, allEvents, evRow, flushNow, liveDeckId, oturumEkle, recompute, stats, status } from './kayit.js';
import { rawT } from './trdil.js';
import { DECKS, TATO, VDECKS, WORDS, deckById, kareList, kartOf } from './veri.js';
import { deckCounts } from './klasorler.js';
import { hazirla, render } from './ekran.js';
import { SFAVS, saveSfavs } from './begeni.js';
import { SANLA, addKaysure, saveSanla } from './kaydirma.js';
import { fileSaved } from './kayit-penceresi.js';

var FIXES = ["1.8 九: きゅう→く", "2.11 人: にん→じん", "7.16 人: にん→じん", "9.8 人: にん→じん", "60.7 人: にん→じん", "60.10 人: にん→じん", "6.4 来: く→きた", "51.11 日: ひ→び", "51.15 日: ひ→び", "57.6 日: ひ→び", "60.19 日: ひ→び", "55.4 訳: わけ→やく", "5.5 一: いち→ひと", "5.12 間: あいだ→ま", "8.11 入: はい→い", "10.12 止: と→ど", "51.8 頃: ころ→ごろ", "57.6 頃: ころ→ごろ", "4.2 何も: なん→なに", "4.12 何も: なん→なに", "6.2 何か: なん→なに", "54.6 何も: なん→なに", "54.9 何が: なん→なに", "60.19 何も: なん→なに"];

// başka cihazdan indirilen JSON'un basışları: zaten olanlar (aynı an + aynı kelime) atlanır, kalanlar yeni bir oturum olur
function importEvents(evs) {
  var have = new Set(allEvents().map(function (ev) { return ev.t + ' ' + ev.ck.slice(ev.ck.indexOf('/') + 1); }));
  var byTitle = {};
  DECKS.concat(VDECKS).forEach(function (d) { byTitle[d.title] = d.id; if (d.jt) byTitle[d.jt] = d.id; });
  var add = [];
  evs.forEach(function (x) {
    var t = Date.parse(x && x.at), gk = x && x.word + '|' + x.reading;
    if (!t || !x.word || !x.reading || have.has(t + ' ' + gk)) return;
    have.add(t + ' ' + gk);
    var deckId = byTitle[x.deck] || (WORDS.has(gk) ? WORDS.get(gk).decks[0] : 'x');
    var src = typeof x.source === 'string' ? x.source.slice(0, 40) : '';
    add.push({ t: t, ck: deckId + '/' + gk, res: x.result === 'green' ? 1 : 0, ms: x.ms || 0, x: x.extraShown ? 1 : 0, w: x.weight > 1 ? x.weight : 1,
      src: Object.keys(SRC).find(function (c) { return SRC[c] === src; }) || src, sent: typeof x.sentence === 'string' ? x.sentence.slice(0, 12) : '',
      hid: x.sentenceHidden ? (x.sentenceHidden === 'opened' ? 2 : 1) : 0, pick: typeof x.picked === 'string' ? x.picked.slice(0, 80) : undefined });
  });
  if (!add.length) return 0;
  add.sort(function (a, b) { return a.t - b.t; });
  var s = { t0: add[0].t, k: [], e: [] }, kidx = new Map();
  add.forEach(function (a) {
    var i = kidx.get(a.ck);
    if (i === undefined) { i = s.k.length; s.k.push(a.ck); kidx.set(a.ck, i); }
    s.e.push(evRow(a.t - s.t0, i, a));
  });
  var id = 'imp' + Date.now().toString(36);
  oturumEkle(id, s);
  return add.length;
}

// kişisel desteler: aynı id varsa yenisiyle değişir; eklenen ya da değişen deste sayısı döner (sonra sayfa yenilenir)
function importDecks(list) {
  if (!Array.isArray(list)) return 0;
  var cur = lsGet('kk.userdecks', []), n = 0;
  list.forEach(function (d) {
    if (!d || !d.id || !d.title || !Array.isArray(d.sents) || !Array.isArray(d.words)) return;
    var at = cur.findIndex(function (x) { return x.id === d.id; });
    if (at >= 0 && JSON.stringify(cur[at]) === JSON.stringify(d)) return;
    if (at >= 0) cur[at] = d; else cur.push(d);
    n++;
  });
  if (n && !lsSet('kk.userdecks', cur)) { toast('Kayıt alanı doldu.'); return 0; }
  return n;
}

// Kanji Kare desteleri: bu cihazda olmayanlar eklenir
function importKare(list) {
  if (!Array.isArray(list)) return 0;
  var cur = kareList(), n = 0;
  list.forEach(function (d) {
    if (!d || !/^kare\w+$/.test(d.id) || !Array.isArray(d.k) || cur.some(function (x) { return x.id === d.id; })) return;
    cur.push({ id: d.id, t: +d.t || Date.now(), k: d.k.filter(function (k) { return typeof k === 'string'; }) }); n++;
  });
  if (n && !lsSet('kk.karedecks', cur)) { toast('Kayıt alanı doldu.'); return 0; }
  return n;
}
function importFile(f) {
  f.text().then(function (txt) {
    var data = JSON.parse(txt);
    var nd = importDecks(data && data.userDecks) + importKare(data && data.kareDecks);
    if (!data || (!Array.isArray(data.events) && !nd)) throw new Error('events yok');
    var n = Array.isArray(data.events) ? importEvents(data.events) : 0;
    if (data.favoriteSentences && typeof data.favoriteSentences === 'object') {
      Object.keys(data.favoriteSentences).forEach(function (gk) {
        var x = data.favoriteSentences[gk]; if (!x || !x.t) return;
        var y = SFAVS[gk];
        if (!y) SFAVS[gk] = { t: x.t, note: x.note || '' };
        else if (x.note && x.note !== y.note) y.note = y.note ? y.note + (y.note.indexOf(x.note) < 0 ? '\n' + x.note : '') : x.note;
      });
      saveSfavs();
    }
    if (Array.isArray(data.swipeTime)) addKaysure(data.swipeTime);
    if (data.sentenceUnderstood && typeof data.sentenceUnderstood === 'object') {
      Object.keys(data.sentenceUnderstood).forEach(function (p) {
        var x = data.sentenceUnderstood[p];
        if (Array.isArray(x) && (x[0] === 1 || x[0] === -1) && x[1] > 0 && !(SANLA[p] && SANLA[p][1] >= x[1])) SANLA[p] = x[0] > 0 ? [1, x[1], x[2] > 0 ? x[2] : 1] : [-1, x[1]];
      });
      saveSanla();
    }
    if (Array.isArray(data.rounds)) {
      var rs = lsGet('kk.rounds', []), have = new Set(rs.map(function (r) { return r.t + ' ' + r.d.join(','); }));
      data.rounds.forEach(function (r) { if (r && r.t && Array.isArray(r.d) && !have.has(r.t + ' ' + r.d.join(','))) { rs.push(r); have.add(r.t + ' ' + r.d.join(',')); } });
      lsSet('kk.rounds', rs);
    }
    if (KKBulut.durum.eposta) KKBulut.esitle().catch(function () {});
    if (nd) { flushNow(); toast(nd + ' deste eklendi' + (n ? ', ' + n + ' yeni basış' : '')); setTimeout(function () { location.reload(); }, 900); return; }
    render();
    toast(n ? n + ' yeni basış eklendi' : 'Yeni basış yok; hepsi zaten bu cihazda');
  }).catch(function () { toast('Dosya okunamadı. Bu uygulamadan indirilen JSON dosyasını seç.'); });
}

// basışlardaki cümle özetlerinin metni (yalnızca kullanılanlar); metni artık bulunmayan özet listede yer almaz
function sentenceTexts(evs) {
  var need = new Set(evs.map(function (e) { return e.sent; }).filter(Boolean)), out = {}, decks = new Set();
  function add(s) { var p = plainOf(s.g), h = hashOf(p); if (need.has(h)) out[h] = p; }
  if (!need.size) return out;
  DECKS.concat(VDECKS).forEach(function (d) { decks.add(d); if (d.asil) decks.add(d.asil); });
  decks.forEach(function (d) { d.sents.forEach(add); });
  Object.keys(window.EXAM_GRAMMAR || {}).forEach(function (id) { EXAM_GRAMMAR[id].sents.forEach(add); });
  return out;
}
function buildExport() {
  recompute();
  var evs = allEvents();
  var words = [];
  var tot = { g: 0, y: 0, r: 0, n: 0 };
  WORDS.forEach(function (w, gk) {
    var s = stats.get(gk);
    tot[status(gk)]++;
    words.push({
      word: w.w, reading: w.r, meaning: w.m, decks: w.decks.map(function (id) { return rawT(deckById(id)); }),
      status: STATUS_TR[status(gk)],
      extraSentence: kartOf(TATO.id, gk) ? 'tatoeba:' + TATO.sents[kartOf(TATO.id, gk).occ[0][0]].tid : null,
      green: s ? s.g : 0, red: s ? s.r : 0,
      firstAt: s ? iso(s.firstAt) : null, lastAt: s ? iso(s.lastAt) : null,
      byDeck: s ? Object.keys(s.byDeck).reduce(function (o, id) { var x = deckById(id); o[x ? rawT(x) : id] = { green: s.byDeck[id].g, red: s.byDeck[id].r }; return o; }, {}) : {}
    });
  });
  var days = {};
  function localDay(t) { var x = new Date(t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  evs.forEach(function (ev) { var day = localDay(ev.t); days[day] = days[day] || { green: 0, red: 0 }; days[day][ev.res ? 'green' : 'red']++; });
  return {
    app: '漢字の授業 214–342 · kelime kartları',
    exportedAt: new Date().toISOString(),
    timezone: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return null; } })(),
    storage: 'tarayıcı',
    rounds: lsGet('kk.rounds', []),
    userDecks: lsGet('kk.userdecks', []),
    kareDecks: kareList(),
    favoriteSentences: SFAVS,
    swipeTime: lsGet('kk.kaysure', []), // kaydırma modunda geçen süre: [[baş, son], …] saniye
    sentenceUnderstood: SANLA, // kaydırma modu: cümle -> [1 anladım | -1 anlamadım, an, üst üste kaç kez anlaşıldı]
    notes: 'status = kelimenin son cevabı (kırmızı=öğrenemedim; yeşil ise toplam yeşil > toplam kırmızı → öğrendim, değilse kısmen). Aynı kelime birden çok bölümde geçiyorsa sayaçlar kelime başına toplanır, byDeck bölüm kırılımını verir. events[].ms = kart gösterildikten cevaba kadar geçen süre. events[].extraShown = cevap verilirken kartta Tatoeba ek cümlesi görünüyordu (yalnızca daha önce kırmızı basılmış kelimelerde gösterilir). events[].weight = 3: öğrenilmiş (yeşil) kelime unutulup kırmızıya basıldı, kırmızı sayaçlarına 3 olarak eklendi; summary.redPresses basış sayısıdır, words[].red ve decks[].redPresses ağırlıklı toplamdır. events[].source = basışın kaynağı (yoksa eski kayıt, bilinmiyor); events[].sentence = cevaplanırken ön yüzde görünen cümlenin özeti, metni sentences içinde; events[].sentenceHidden = hidden: cümle gizliydi, opened: gizliydi ama açıldı; events[].picked = çeviri testinde seçilen yanlış şık (boş metin = Bilmiyorum).',
    summary: {
      words: WORDS.size, cards: DECKS.concat(VDECKS).reduce(function (n, d) { return n + d.kel.length; }, 0), learned: tot.g, partial: tot.y, notLearned: tot.r, new: tot.n,
      greenPresses: evs.filter(function (e) { return e.res; }).length,
      redPresses: evs.filter(function (e) { return !e.res; }).length,
      firstActivity: evs.length ? iso(evs[0].t) : null,
      lastActivity: evs.length ? iso(evs[evs.length - 1].t) : null,
      byDay: days
    },
    decks: DECKS.map(function (d) {
      var c = deckCounts(d);
      return { id: d.id, title: rawT(d), cards: d.gks.length, learned: c.g, partial: c.y, notLearned: c.r, new: c.n, greenPresses: c.pg, redPresses: c.pr };
    }),
    words: words,
    events: evs.map(function (ev) {
      var slash = ev.ck.indexOf('/'), gk = ev.ck.slice(slash + 1), d = deckById(liveDeckId(ev.ck.slice(0, slash), gk)), bar = gk.indexOf('|');
      var o = { at: iso(ev.t), deck: d ? rawT(d) : ev.ck.slice(0, slash), word: gk.slice(0, bar), reading: gk.slice(bar + 1), result: ev.res ? 'green' : 'red', ms: ev.ms, extraShown: !!ev.x };
      if (ev.w > 1) o.weight = ev.w;
      if (ev.src) o.source = SRC[ev.src] || ev.src;
      if (ev.sent) o.sentence = ev.sent;
      if (ev.hid) o.sentenceHidden = ev.hid === 2 ? 'opened' : 'hidden';
      if (typeof ev.pick === 'string') o.picked = ev.pick;
      return o;
    }),
    sentences: sentenceTexts(evs),
    furiganaFixes: FIXES
  };
}
function downloadJSON() { flushNow(); hazirla(['hepsi'], jsonIndir); }
function jsonIndir() {
  var data = JSON.stringify(buildExport(), null, 2);
  var name = 'kanji-kartlari-' + new Date().toISOString().slice(0, 10) + '.json';
  // telefonda paylaşım menüsü (Dosyalar'a kaydet, AirDrop, mesaj…); ana ekran uygulamasında indirme bağlantısı takılabiliyor
  var file = typeof File === 'function' ? new File([data], name, { type: 'application/json' }) : null;
  if (file && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).then(function () { fileSaved(); toast('JSON paylaşıldı'); }, function (e) {
      if (!e || e.name !== 'AbortError') saveBlob(data, name);
    });
    return;
  }
  saveBlob(data, name);
}
function saveBlob(data, name) {
  try {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    fileSaved(); toast('JSON indirildi');
  } catch (e) { showJson(data); }
}
function showJson(data) {
  var el = document.createElement('div');
  el.className = 'sheet';
  el.innerHTML = '<div class="panel" role="dialog" aria-label="JSON verisi"><strong>JSON verisi</strong><p class="sub">Bu görünümde dosya indirilemedi. Metni kopyalayıp bir .json dosyasına yapıştırabilirsin.</p><textarea id="json-text" readonly></textarea><div class="actions" style="margin:0"><button class="btn primary" id="json-copy">Kopyala</button><button class="btn" id="json-close">Kapat</button></div></div>';
  document.body.appendChild(el);
  var ta = el.querySelector('#json-text'); ta.value = data;
  el.querySelector('#json-close').addEventListener('click', function () { el.remove(); });
  el.addEventListener('click', function (e) { if (e.target === el) el.remove(); });
  el.querySelector('#json-copy').addEventListener('click', function () {
    var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(data) : Promise.reject();
    p.then(function () { toast('Kopyalandı'); }, function () { ta.focus(); ta.select(); toast('Metin seçildi, kopyalayabilirsin'); });
  });
}

export { downloadJSON, importFile };
