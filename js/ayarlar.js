// Kişinin ayarları (kk.prefs).
import { lsGet, lsSet } from './kayit.js';

var prefs = Object.assign({ ctx: true, shuffle: true, lock: false, recent: false, rfont: false, tr: true, en: false, tate: false, fs: 1, sentSort: 'abc', goal: 60, wait: true, waitSec: 3, scrollGate: true, tapRed: true, exam: false, trui: false, more: true, ctxlink: true, ctxrot: true, ctxhide: true, adapt: false, swTap: true, swSure: true, fkZor: true, trAdapt: false }, lsGet('kk.prefs', {}));
if (!(prefs.goal >= 60)) prefs.goal = 60;
var WAIT_MIN = 1, WAIT_MAX = 30;
prefs.waitSec = Math.min(WAIT_MAX, Math.max(WAIT_MIN, Math.round(+prefs.waitSec) || 3));
function savePrefs() { lsSet('kk.prefs', prefs); }

// cümle puntosu (ön yüzdeki cümle, arka yüzdeki furiganalı cümleler, Tüm cümleler) ve Türkçe çevirileri gizleme
var FS_MIN = 0.7, FS_MAX = 1.8, FS_STEP = 0.1;
function applyDisplay() {
  document.documentElement.style.setProperty('--sent-scale', prefs.fs);
  document.documentElement.classList.toggle('no-tr', !prefs.tr);
  document.documentElement.classList.toggle('no-en', !prefs.en);
}
applyDisplay();

export { FS_MAX, FS_MIN, FS_STEP, WAIT_MAX, WAIT_MIN, applyDisplay, prefs, savePrefs };
