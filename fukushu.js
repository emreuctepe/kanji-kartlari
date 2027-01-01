// Fukushū sırası. Her 20'lik dilim: COK yer en çok yanlış yapılanlara, GEC yer süresi en çok geçenlere, kalan 5 yer bütün
// kelimelerden rastgele. Dilimin içi karışıktır. Testi: tools/kare-test/fukushu.test.js
//
// Bekleme: art arda (en az ARA arayla) bilindikçe uzar: 1, 3, 7, 16, 35, 90 gün; yanlışta YANLIS güne döner. Süresi dolmamış
// kelime ilk 15 yere girmez, yalnız rastgele yerlerde ya da öncelikli kelime bitince çıkar.
// "Çok yanlış": ✗ sayısı ✓ sayısından fazla olan; önce fark en büyük olan gelir.
(function (root) {
  'use strict';
  var GUN = 864e5, ARA = GUN / 2, YANLIS = 0.5, BEKLE = [1, 3, 7, 16, 35, 90], DILIM = 20, COK = 10, GEC = 5;
  // s: { g, r, art: art arda biliş, lastAt }. Basışta art'ı günceller (aynı gün art arda ✓ bir sayılır).
  // kaynak: yazarak bilmek iki adım uzatır; şıktan seçmek tanımaktır, uzatmaz.
  function bas(s, dogru, t, kaynak) {
    if (dogru && (kaynak === 'tr' || kaynak === 'en')) return;
    if (!dogru) { s.art = 0; s.artAt = 0; }
    else if (!s.art || t - s.artAt >= ARA) { s.art = (s.art || 0) + (kaynak === 'y' || kaynak === 't' ? 2 : 1); s.artAt = t; }
  }
  // 1 = süresi şimdi doldu, 2 = beklemenin iki katı geçti …
  function gecikme(s, simdi) { return (simdi - s.lastAt) / (GUN * (s.art ? BEKLE[Math.min(s.art, BEKLE.length) - 1] : YANLIS)); }
  // items: herhangi bir şey; durum(item) → s dizisi (kelimede tek, cümlede kelimelerinin hepsi); karistir: dizi karıştırıcı
  function sirala(items, durum, simdi, karistir) {
    var hepsi = karistir(items.map(function (x) {
      var d = durum(x);
      return { x: x, fark: Math.max.apply(null, d.map(function (s) { return s.r - s.g; })), gec: Math.max.apply(null, d.map(function (s) { return gecikme(s, simdi); })) };
    }));
    var vakti = hepsi.filter(function (o) { return o.gec >= 1; });
    var cok = vakti.filter(function (o) { return o.fark > 0; }).sort(function (a, b) { return b.fark - a.fark || b.gec - a.gec; });
    var gec = vakti.slice().sort(function (a, b) { return b.gec - a.gec; });
    var out = [], iC = [0], iG = [0], iR = [0];
    function al(l, i, n, dilim) { while (n > 0 && i[0] < l.length) { var o = l[i[0]++]; if (!o.alindi) { o.alindi = true; dilim.push(o.x); n--; } } return n; }
    while (out.length < hepsi.length) {
      var dilim = [], kalan = al(cok, iC, COK, dilim);
      kalan = al(gec, iG, GEC + kalan, dilim);
      kalan = al(cok, iC, kalan, dilim);
      al(hepsi, iR, DILIM - dilim.length, dilim);
      out = out.concat(karistir(dilim));
    }
    return out;
  }
  var api = { bas: bas, gecikme: gecikme, sirala: sirala };
  if (typeof module !== 'undefined') module.exports = api; else root.KKFukushu = api;
})(this);
