// Yedek hatırlatması: buluta girilmemişse ve son bir haftada dosya da indirilmediyse, haftada bir ana sayfada tek satır. kk.hatirlat: son gösterim kapatıldı
import { lsGet, lsSet } from './depo.js';
import { stats } from './kayit.js';
import { openSave } from './kayit-penceresi.js';

var HAFTA = 7 * 86400000, EN_AZ = 50;
function yedekGerek() {
  var d = KKBulut.durum; if (d.eposta && !d.bitti) return false;
  var ilk = Infinity; if (stats.size < EN_AZ) return false;
  stats.forEach(function (s) { if (s.firstAt < ilk) ilk = s.firstAt; });
  var simdi = Date.now(); return simdi - Math.max(ilk, lsGet('kk.indirme', 0), lsGet('kk.hatirlat', 0)) > HAFTA;
}
function yedekHTML() { return yedekGerek() ? '<div class="yedek" role="note"><span>Kaydın yalnız bu cihazda. Tarayıcı verisi silinirse gider.</span><button class="btn" id="yedekle">Yedekle</button><button class="btn" id="yedek-sonra">Sonra</button></div>' : ''; }
function yedekBagla(kok) {
  var k = kok.querySelector('.yedek'); if (!k) return;
  k.querySelector('#yedekle').addEventListener('click', openSave);
  k.querySelector('#yedek-sonra').addEventListener('click', function () { lsSet('kk.hatirlat', Date.now()); k.remove(); });
}

export { yedekBagla, yedekHTML };
