// Yazma: yazılan cevabın denetimi. Testi: tools/kare-test/yazma.test.js
(function (root) {
  'use strict';
  function hira(s) { return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }); }
  function sade(s) { return hira(String(s).normalize('NFKC')).replace(/[\s。、.,!?！？「」・~〜～]/g, ''); }
  var KANA = /^[ぁ-ゖー]+$/, JA = /[ぁ-ゖー\u3400-\u9fff々]/;
  function anlamlar(m) { return String(m).toLocaleLowerCase('tr').replace(/\([^)]*\)/g, '').split(/[,;\/]/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; }); }
  function yakin(a, b) { var l = anlamlar(b); return anlamlar(a).some(function (x) { return l.indexOf(x) >= 0; }); }
  // Yazılabilir kart: dilbilgisi kalıbı (〜たい) değil. Tür: yeşil basış sayısına göre; şu an kırmızı olsa da zorluk düşmez.
  function tur(c, yesil) {
    if (!yesil || !sade(c.w) || /[~〜～…]/.test(c.w)) return null;
    return yesil >= 3 || KANA.test(sade(c.w)) ? 'ters' : 'oku';
  }
  // Okunuş: yalnız kana; uzun ünlü, küçük っ, ten-ten hepsi önemli. Döner: dogru | yanlis | kana (kanjiyle yazılmış) | klavye (Japonca değil)
  function okunus(c, yazi) {
    var y = sade(yazi); if (!y) return 'bos';
    return y === sade(c.r) ? 'dogru' : KANA.test(y) ? 'yanlis' : JA.test(y) ? 'kana' : 'klavye';
  }
  // Türkçeden: sözlük hâli ya da cümledeki hâli, kanjiyle ya da kanayla. kelimeler: [{ w, r, m }] (eş anlamlıyı tanımak için)
  // Döner: dogru | es (aynı anlamda başka kelime) | yanlis | klavye
  function ters(c, yazi, yuzey, kelimeler) {
    var y = sade(yazi); if (!y) return 'bos';
    if (!JA.test(y)) return 'klavye';
    if ([c.w, c.r].concat(yuzey || []).some(function (x) { return sade(x) === y; })) return 'dogru';
    var l = kelimeler.filter(function (k) { return (sade(k.w) === y || sade(k.r) === y) && yakin(k.m, c.m); });
    return l.some(function (k) { return sade(k.r) === sade(c.r); }) ? 'dogru' : l.length ? 'es' : 'yanlis';
  }
  // Cümlede a–b arasındaki kelimenin yazılışı ve okunuşu
  function yuzey(g, a, b) {
    var t = '', r = '', p = 0;
    g.forEach(function (s) {
      var x = typeof s === 'string' ? s : s[0], i = Math.max(0, a - p), j = Math.min(x.length, b - p);
      if (i < j) { t += x.slice(i, j); r += typeof s === 'string' ? x.slice(i, j) : s[1]; }
      p += x.length;
    });
    return [t, r];
  }
  // Doğru okunuşla karşılaştırma: [[harfler, tutuyor mu]] yazılan için, ortak altdizinin dışında kalanlar işaretlenir
  function fark(yazilan, dogru) {
    var a = Array.from(sade(yazilan)), b = Array.from(sade(dogru)), L = [], i, j, x = [], y = [];
    for (i = a.length; i >= 0; i--) { L[i] = []; for (j = b.length; j >= 0; j--) L[i][j] = i === a.length || j === b.length ? 0 : a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); }
    for (i = 0, j = 0; i < a.length || j < b.length;) {
      if (i < a.length && j < b.length && a[i] === b[j]) { x.push([a[i++], true]); y.push([b[j++], true]); }
      else if (j >= b.length || i < a.length && L[i + 1][j] >= L[i][j + 1]) x.push([a[i++], false]);
      else y.push([b[j++], false]);
    }
    return { yazilan: x, dogru: y };
  }
  var api = { tur: tur, okunus: okunus, ters: ters, yuzey: yuzey, fark: fark, sade: sade };
  if (typeof module !== 'undefined') module.exports = api; else root.KKYazma = api;
})(this);
