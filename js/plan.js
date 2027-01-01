// "Bugün ne çalışayım": tek Başla düğmesinin seçtiği kartlar. Önce vakti gelmiş tekrarlar (en çok TEKRAR_EN_COK), sonra kalınan destenin
// yeni kelimeleri; o deste biterse sıradaki. Liste bir basış yapılana kadar aynı kalır, ana sayfadaki kelime çıkacak ilk karttır.
import { lsGet, lsSet } from './depo.js';
import { dayKey, shuffle } from './araclar.js';
import { acik, adim, yol, yolAktif } from './yol.js';
import { prefs } from './ayarlar.js';
import { deckLast, kayitSurumu, stats, status } from './kayit.js';
import { ilkKart, kartOf } from './veri.js';
import { FOLDERS, HOME, leaves } from './klasorler.js';

var TEKRAR_EN_COK = 12, GUN_DESTE = { id: 'gun', title: 'Bugün', jt: 'Bugün', sents: [], cards: [], gks: [] };
// tanıtımda görünen klasörler: önce yalnız seçilen seviye, 7. adımda JLPT ve Bağlamda kanji, sonunda hepsi
function gorunenler(liste) {
  if (acik('hepsi')) return liste;
  if (acik('grup2')) return liste.filter(function (x) { return x.id === 'jlpt' || x.id === 'kic'; });
  return [FOLDERS[yol.grup] || FOLDERS.jl45 || liste[0]];
}
function adaylar() {
  var disi = { karef: 1, arsiv: 1 };
  return gorunenler(HOME).filter(function (x) { return !disi[x.id]; }).reduce(function (a, x) { return a.concat(leaves(x)); }, []);
}
function yenisi(d) { return d.gks.some(function (gk) { return status(gk) === 'n'; }); }
// en son çalışılan destede yeni kelime varsa o; bittiyse listede ondan sonraki ilk yeni kelimeli deste
function siradakiDeste() {
  var l = adaylar(), son = -1;
  l.forEach(function (d, i) { if (deckLast[d.id] && (son < 0 || deckLast[d.id] > deckLast[l[son].id])) son = i; });
  if (son < 0) { var g = FOLDERS[lsGet('kk.seviye', 'jl45')], ilk = g && leaves(g)[0]; son = ilk ? l.indexOf(ilk) : 0; }
  for (var n = 0; n < l.length; n++) { var d = l[(Math.max(0, son) + n) % l.length]; if (yenisi(d)) return d; }
  return l[Math.max(0, son)] || null;
}
function turBoyu() { return yolAktif() && adim() === 1 ? 10 : 20; }

var son = null;
function bugunkuTur() {
  var n = turBoyu(), anahtar = kayitSurumu() + '/' + adim() + '/' + (yol && yol.grup) + '/' + Math.floor(Date.now() / 36e5);
  if (son && son.anahtar === anahtar) return son;
  var d = siradakiDeste(), vakti = [], simdi = Date.now();
  if (acik('fk')) stats.forEach(function (s, gk) { if (KKFukushu.gecikme(s, simdi) >= 1 && ilkKart(gk)) vakti.push(gk); });
  else if (d) vakti = d.gks.filter(function (gk) { var s = status(gk); return s === 'r' || s === 'y'; });
  vakti = KKFukushu.sirala(vakti, function (gk) { return [stats.get(gk)]; }, simdi, function (a) { return shuffle(a.slice()); });
  var yeni = [], l = d ? adaylar() : [], i = l.indexOf(d), gorulen = new Set();
  for (var k = 0; k < l.length && yeni.length < n; k++) l[(i + k) % l.length].gks.forEach(function (gk) { if (yeni.length < n && !gorulen.has(gk) && status(gk) === 'n') { gorulen.add(gk); yeni.push([l[(i + k) % l.length].id, gk]); } });
  var t = Math.max(Math.min(vakti.length, Math.round(TEKRAR_EN_COK * n / 20)), Math.min(vakti.length, n - yeni.length));
  yeni = yeni.slice(0, n - t);
  return son = { anahtar: anahtar, deste: d, tekrar: vakti.slice(0, t), yeni: yeni };
}
function turKartlari(t) { return t.tekrar.map(ilkKart).concat(t.yeni.map(function (x) { return kartOf(x[0], x[1]); })); }

// ---------- günün kelimesi ----------
// Sade ana ekranda günde bir kez, günün kartlarından önce: şu an kırmızı olanlardan en çok ✗ alan kelime. Gün içinde değişmez.
// kk.gunkel: { gun, gk, i: son kontrol noktasındaki cümle, n: cümle sayısı, bitti }
function gunKelimesi() {
  if (!prefs.gunKelime) return null;
  var bugun = dayKey(Date.now()), x = lsGet('kk.gunkel', null);
  if (x && x.gun === bugun) { if (x.bitti) return null; if (ilkKart(x.gk)) return x; }
  var gk = null, en = null;
  stats.forEach(function (s, k) { if (status(k) === 'r' && (!en || s.r > en.r || s.r === en.r && s.lastAt < en.lastAt) && ilkKart(k)) { gk = k; en = s; } });
  if (!gk) return null;
  x = { gun: bugun, gk: gk, i: 0, n: 0 }; lsSet('kk.gunkel', x); return x;
}
function gunKelimesiYaz(ek) { lsSet('kk.gunkel', Object.assign({}, lsGet('kk.gunkel', {}), ek)); }

export { GUN_DESTE, bugunkuTur, gorunenler, gunKelimesi, gunKelimesiYaz, siradakiDeste, turBoyu, turKartlari };
