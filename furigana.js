// Adaptif furigana: cümledeki her kelimeyi kartlardaki karşılığıyla eşleştirir. Önce cümlenin destelerinde işaretli yerler (occ), kalan
// kanjili parçalar için bütün kelimelere bakılır: yazılış ve okunuş birlikte tutmalı, fiil ve sıfatın çekimli hâli de sayılır.
(function (root) {
  var KANA = /[ぁ-ゖァ-ヺー]/;
  // sözlük hâlinin son hecesi çekimde neye dönüşebilir; る'nin ichidan hâlinde gövdeden sonra her şey gelebilir
  var CEKIM = { う: 'わいえおっ', く: 'かきけこい', ぐ: 'がぎげごい', す: 'さしせそ', つ: 'たちてとっ', ぬ: 'なにねのん', ぶ: 'ばびべぼん', む: 'まみめもん', い: 'くかけさそき', る: 'らりれろったてなまよずさちとばつそ' };
  var ILERI = 5; // bir kelime en çok kaç parçaya yayılır

  // kelimeler: [[anahtar, yazılış, okunuş]] -> bul(g, isaretli) işlevi
  function kur(kelimeler) {
    var dizin = new Map();
    function koy(t, r, x) { var k = t + '|' + r, l = dizin.get(k); if (l) l.push(x); else dizin.set(k, [x]); }
    kelimeler.forEach(function (k) {
      var w = k[1], r = k[2], a = 0, b = 0;
      while (a < w.length && KANA.test(w[a]) && w[a] === r[a]) a++;
      while (b < w.length - a && b < r.length - a && KANA.test(w[w.length - 1 - b]) && w[w.length - 1 - b] === r[r.length - 1 - b]) b++;
      var t = w.slice(a, w.length - b); if (!t) return; // kanasıyla yazılan kelime yalnız işaretliyse bulunur
      var x = { id: k[0], bas: w.slice(0, a), son: w.slice(w.length - b) };
      koy(t, r.slice(a, r.length - b), x);
      if (w === '行く') koy('行', 'い', { id: k[0], bas: '', son: 'っ' }); // 行った, 行って
      if (w === '来る') { koy('来', 'き', { id: k[0], bas: '', son: '' }); koy('来', 'こ', { id: k[0], bas: '', son: '' }); }
    });
    // gövdeden sonraki kana ne kadar tutuyor; -1: bu kelime değil
    function tut(son, sonra) {
      if (!son) return 0;
      if (sonra.slice(0, son.length) === son) return son.length;
      var n = son.length - 1; if (sonra.slice(0, n) !== son.slice(0, n) || !CEKIM[son[n]]) return -1;
      if (sonra[n] && CEKIM[son[n]].indexOf(sonra[n]) >= 0) return n + (son[n] === 'る' && (n || 'らりろっ'.indexOf(sonra[n]) < 0) ? 0 : 1);
      return son[n] === 'る' && n && !(sonra[n] && KANA.test(sonra[n])) ? n : -1;
    }
    // isaretli: [{ id, a, b }] cümledeki yerleri belli kelimeler. Dönen aralıklar çakışmaz, soldan sağa sıralıdır.
    return function (g, isaretli) {
      var yer = [], pos = 0, txt = '';
      g.forEach(function (s) { var t = typeof s === 'string' ? s : s[0]; yer.push(pos); pos += t.length; txt += t; });
      var dolu = new Array(txt.length), out = [];
      function al(x) { for (var i = x.a; i < x.b; i++) if (dolu[i]) return false; for (i = x.a; i < x.b; i++) dolu[i] = true; out.push(x); return true; }
      isaretli.slice().sort(function (x, y) { return (y.b - y.a) - (x.b - x.a) || x.a - y.a; }).forEach(al);
      for (var i = 0; i < g.length; i++) {
        if (typeof g[i] === 'string' || dolu[yer[i]]) continue;
        var t = '', r = '', iyi = null;
        for (var j = i; j < g.length && j < i + ILERI; j++) {
          var s = g[j], son = yer[j] + (typeof s === 'string' ? s : s[0]).length;
          if (dolu[yer[j]]) break;
          if (typeof s === 'string') { t += s; r += s; continue; }
          t += s[0]; r += s[1];
          (dizin.get(t + '|' + r) || []).forEach(function (x) {
            var sonraki = typeof g[j + 1] === 'string' ? g[j + 1] : '', n = tut(x.son, sonraki), a = yer[i] - x.bas.length;
            if (n < 0 || a < 0 || txt.slice(a, yer[i]) !== x.bas) return;
            var y = { id: x.id, a: a, b: son + n }; for (var k = a; k < y.b; k++) if (dolu[k]) return;
            if (!iyi || y.b - y.a > iyi.b - iyi.a) iyi = y;
          });
        }
        if (iyi) al(iyi);
      }
      return out.sort(function (x, y) { return x.a - y.a; });
    };
  }
  var api = { kur: kur };
  if (typeof module !== 'undefined') module.exports = api; else root.KKFurigana = api;
})(this);
