// Tanıtım yolculuğu: 14 çalışma günü, her gün bir yenilik. Bir çalışma günü, GUN_KART kart cevaplanan gündür; ara veren bir şey kaçırmaz.
// Yalnız kk.yol yazılır: { b: başlangıç anı, a: açılmış adım (1–14), gor: tanıtılmış son adım, grup: seçilen deste grubu, oto: 1 uygulama ilk kez
// açıldığı için kendiliğinden başladı, son: bitiş anı }. Basışlar, desteler ve kk.prefs'e dokunulmaz: henüz açılmamış ayarlar maske() ile
// örtülür (ayarlar.js), tanıtım bitince ya da "Her şeyi aç" denince kişinin ayarları aynen geri gelir. Testi: tools/kare-test/yol.test.js
import { GUN_KART } from './sabitler.js';
import { lsGet, lsSet } from './depo.js';

var SON_ADIM = 14;
// özellik → açıldığı adım
var ACILIS = { ctx: 2, fk: 3, tapRed: 4, seri: 5, wait: 6, grup2: 7, fav: 7, kaydir: 8, ctxlink: 9, ctxrot: 9, yaz: 10, adapt: 11, oyun: 12, test: 13, trAdapt: 13, hepsi: 14 };
// ayar → [açıldığı adım, o güne kadarki değeri]
var MASKE = { ctx: [2, false], tapRed: [4, false], wait: [6, false], ctxlink: [9, false], ctxrot: [9, false], adapt: [11, false], trAdapt: [13, false],
  shuffle: [14, true], more: [14, false], ctxhide: [14, false], scrollGate: [14, false], lock: [14, false], recent: [14, false], exam: [14, false], rfont: [14, false], tate: [14, false], fkZor: [14, false], gunKelime: [14, false] };
// tanıtım ekranının metinleri; ayar: ekranda açılıp kapatılabilenler, dene: "Şimdi dene"nin gittiği yer
var ADIMLAR = [null,
  { ad: 'İlk kartlar', ne: 'Kelimeye bak, anlamını düşün, kartı çevir. Bildiysen Öğrendim, bilmediysen Öğrenemedim.' },
  { ad: 'Ön yüzde cümle', ne: 'Kelimeyi artık bir cümlenin içinde göreceksin. Anlamını cümleden çıkarmaya çalış, sonra kartı çevir.', ayar: ['ctx'], dene: 'bugun' },
  { ad: 'Tekrar (Fukushū)', ne: 'Çalışmana artık eski kelimeler de girer. Yanlış yaptıkların ve uzun süredir görmediklerin önce gelir.', dene: 'bugun' },
  { ad: 'Cümledeki kelimeye dokun', ne: 'Ön yüzdeki cümlede bilmediğin bir kelime varsa ona dokun. Yanlışlarına eklenir, sonra karşına çıkar. Tekrar dokunursan geri alınır.', ayar: ['tapRed'], dene: 'bugun' },
  { ad: 'Günlük hedef', ne: 'Her gün kaç dakika çalışmak istediğini seç. Hedefi üst üste tuttuğun günler serini oluşturur.', ayar: ['goal'], dene: 'gunluk' },
  { ad: 'Cevabı beklet', ne: 'Cevap düğmesi birkaç saniye sonra açılır. Bakmadan önce hatırlamaya çalışmak öğrenmeyi güçlendirir.', ayar: ['wait'], dene: 'bugun' },
  { ad: 'Yeni desteler ve Beğendiklerim', ne: 'Öteki seviyelerin desteleri de açıldı. Kartın arkasında ☆ işaretine dokunduğun cümleler Beğendiklerim\'de toplanır.', dene: 'desteler' },
  { ad: 'Kaydırma', ne: 'Cümleleri yukarı kaydırarak oku. Dokununca sonraki gelir, ⇄ ile çevirisi açılır. Anladım ya da anlamadım diyebilirsin.', ayar: ['swTap', 'swSure'], dene: 'kaydir' },
  { ad: 'Cümleler değişsin', ne: 'Kelime her seferinde başka bir cümleyle çıkar. Cümlenin adına dokununca, geçtiği metinde önünü ve arkasını okursun.', ayar: ['ctxrot', 'ctxlink'], dene: 'bugun' },
  { ad: 'Yazma', ne: 'Cevabı hafızandan yaz. Az bildiğin kelimede okunuşu, iyi bildiğinde Türkçesinden Japoncasını sorar.', dene: 'yaz' },
  { ad: 'Adaptif furigana', ne: 'Bildiğin kelimelerin okunuşu cümlelerde gizlenir. Okuyamadığına dokun: okunuşu açılır ve yanlışlarına eklenir.', ayar: ['adapt'], dene: 'bugun' },
  { ad: 'Oyunlar', ne: 'Kanji Kare\'de tahtadaki kanjiyi içeren kelimeleri yazarsın. Kanji Bağlantı\'da kelimeleri ortak kanjiyle birbirine bağlarsın.', dene: 'oyunlar' },
  { ad: 'Çeviri testi', ne: 'Çeviriyi beş şıktan seç. Adaptif çeviri açıkken de anladığın cümlelerin çevirisi gizlenir, istersen düğmeyle açarsın.', ayar: ['trAdapt'], dene: 'test' },
  { ad: 'Her şey açık', ne: 'Bütün desteler ve kalan ayarlar senin. Aklına takılanın ne yaptığı Ayarlar\'da altında yazar.', dene: 'ayarlar' }
];

var yol = lsGet('kk.yol', null);
function yolYaz(x) { yol = Object.assign({}, yol, x); lsSet('kk.yol', yol); }
function yolAktif() { return !!yol && !yol.son; }
function adim() { return yolAktif() ? yol.a || 1 : SON_ADIM; }
function acik(ozellik) { return adim() >= (ACILIS[ozellik] || 1); }
function maske() {
  var m = {}, a = adim(); if (!yolAktif()) return m;
  for (var k in MASKE) if (a < MASKE[k][0]) m[k] = MASKE[k][1];
  return m;
}
function yolBasla(oto) { yol = { b: Date.now(), a: 1, gor: 1 }; if (oto) yol.oto = 1; lsSet('kk.yol', yol); }
function yolBitir() { if (yolAktif()) yolYaz({ son: Date.now() }); }
// gunler: { günün anahtarı: o gün (başlangıçtan sonra) cevaplanan kart }; tamamlanan çalışma günü kadar adım açılır
function yolIlerlet(gunler) {
  if (!yolAktif()) return false;
  var n = Object.keys(gunler).filter(function (g) { return gunler[g] >= GUN_KART; }).length, a = Math.min(SON_ADIM, 1 + n);
  if (a <= adim()) return false; // geri alınan basış açılanı kapatmaz
  yolYaz({ a: a }); return true;
}
// tanıtılmayı bekleyen adım (birkaç gün birden açıldıysa sırayla)
function yenilik() { return yol && !yol.son && (yol.gor || 1) < (yol.a || 1) ? yol.gor + 1 : 0; }
function yenilikGoruldu(n) { yolYaz({ gor: n }); if (n >= SON_ADIM) yolBitir(); }

export { ADIMLAR, MASKE, SON_ADIM, acik, adim, maske, yenilik, yenilikGoruldu, yol, yolAktif, yolBasla, yolBitir, yolIlerlet, yolYaz };
