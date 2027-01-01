// Kişinin ayarları (kk.prefs). prefs: şu an geçerli olanlar. Tanıtım sürerken henüz açılmamış ayarlar örtülüdür (yol.js maske);
// örtülü değer kk.prefs'e hiç yazılmaz. Ayarların adı ve açıklaması ayar-listesi.js'te.
import { lsGet, lsSet } from './depo.js';
import { maske, yolBasla } from './yol.js';

var VARSAYILAN = { ctx: true, shuffle: true, lock: false, recent: false, rfont: false, tr: true, en: false, tate: false, fs: 1, sentSort: 'abc', goal: 60, wait: true, waitSec: 3, scrollGate: true, tapRed: true, exam: false, trui: false, more: true, ctxlink: true, ctxrot: true, ctxhide: true, adapt: false, swTap: true, swSure: true, fkZor: true, trAdapt: false,
  gorunum: 'klasik', tema: 'oto', gorev: true, gezi: '2027-01-15', goalMin: true, ses: true, sesOto: false, tire: true, gunKelime: true };
// uygulamayı ilk kez açanda farklı başlayanlar: görünüm sade, kişisel plan boş, güne zorunlu Fukushū kapalı
var YENI = { gorunum: 'sade', trui: true, goal: 10, goalMin: false, gorev: false, gezi: '', fkZor: false, tire: false, gunKelime: false };
function hicKayitYok() {
  try { for (var i = 0; i < localStorage.length; i++) if (/^kk\.(prefs|sessions|acik\.|rounds|ping|yol|sfavs|hesap)/.test(localStorage.key(i))) return false; return true; } catch (e) { return false; }
}
if (hicKayitYok()) { lsSet('kk.prefs', YENI); yolBasla(true); }

var kisi = Object.assign({}, VARSAYILAN, lsGet('kk.prefs', {})), prefs = {};
var WAIT_MIN = 1, WAIT_MAX = 30, FS_MIN = 0.7, FS_MAX = 1.8, FS_STEP = 0.1, HEDEFLER = [10, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240], HEDEF_EN_AZ = 60;
function prefsKur() {
  Object.keys(prefs).forEach(function (k) { delete prefs[k]; });
  Object.assign(prefs, kisi, maske());
  if (!(prefs.goal >= (prefs.goalMin ? HEDEF_EN_AZ : HEDEFLER[0]))) prefs.goal = prefs.goalMin ? HEDEF_EN_AZ : HEDEFLER[0];
  prefs.waitSec = Math.min(WAIT_MAX, Math.max(WAIT_MIN, Math.round(+prefs.waitSec) || 3));
}
function savePrefs() {
  var m = maske();
  Object.keys(prefs).forEach(function (k) { if (!(k in m)) kisi[k] = prefs[k]; });
  lsSet('kk.prefs', kisi);
}
function hedefler() { return HEDEFLER.filter(function (g) { return !prefs.goalMin || g >= HEDEF_EN_AZ; }); }
function sade() { return prefs.gorunum === 'sade'; }

// puntoyu, çevirileri, görünümü ve açık/koyu rengi sayfaya uygular. index.html'deki küçük betik görünümü ve rengi ilk çizimden önce koyar.
var cihazKoyu = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
function applyDisplay() {
  var k = document.documentElement, koyu = prefs.tema === 'koyu' || prefs.tema !== 'acik' && cihazKoyu.matches;
  k.style.setProperty('--sent-scale', prefs.fs);
  k.classList.toggle('no-tr', !prefs.tr); k.classList.toggle('no-en', !prefs.en);
  k.dataset.gorunum = sade() ? 'sade' : 'klasik';
  k.toggleAttribute('data-koyu', koyu);
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(k).getPropertyValue('--bg').trim() || m.content;
  if (sade() && !document.getElementById('sade-yazi')) { // Sade'nin yazı tipi: inene kadar sistem yazısı, ekranı bekletmez
    var l = document.createElement('link'); l.id = 'sade-yazi'; l.rel = 'stylesheet'; l.crossOrigin = 'anonymous';
    l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&display=swap'; document.head.appendChild(l);
  }
}
if (cihazKoyu.addEventListener) cihazKoyu.addEventListener('change', applyDisplay);
prefsKur(); applyDisplay();

export { FS_MAX, FS_MIN, FS_STEP, WAIT_MAX, WAIT_MIN, applyDisplay, hedefler, prefs, prefsKur, sade, savePrefs };
