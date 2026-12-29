// Furigana: okunuşu kanji kanji böler. bol('著名人', 'ちょめいじん') → [['著', 'ちょ'], ['名', 'めい'], ['人', 'じん']]; bölünemeyen okunuş bütün kalır.
(function (root) {
  var TABLO = 'TABLO', okunus = null, KANA = /^[ぁ-ゖァ-ヶー]/, onbellek = new Map();
  function hira(y) { return y.replace(/[ァ-ヶ]/g, function (h) { return String.fromCharCode(h.charCodeAt(0) - 96); }); }
  function tablo() { if (!okunus) { okunus = new Map(); TABLO.split(' ').forEach(function (x) { okunus.set(x[0], x.slice(1).split(',')); }); } return okunus; }
  // Kelimeyi kana ve kanji parçalarına ayırır: 食べ物 → [['食', 'た'], ['べ'], ['物', 'もの']]. Tutmuyorsa okunuş bütün kelimenindir.
  function kanaBol(t, ok) {
    var l = t.match(/[ぁ-ゖァ-ヶー]+|[^ぁ-ゖァ-ヶー]+/g) || [];
    var m = hira(ok).match(new RegExp('^' + l.map(function (y) { return KANA.test(y) ? '(' + hira(y) + ')' : '(.+?)'; }).join('') + '$'));
    return m ? l.map(function (y, n) { return KANA.test(y) ? [y] : [y, m[n + 1]]; }) : [[t, ok]];
  }
  var SESLI = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  // Okunuşu kanjilerine dağılmayan kelimeler (Jōyō kanji tablosunun eki): birlikte kalırlar
  var OZEL = {}; '明日あす 明日あした 小豆あずき 硫黄いおう 田舎いなか 息吹いぶき 海原うなばら 乳母うば 浮気うわき 笑顔えがお 叔父おじ 伯父おじ 大人おとな 乙女おとめ 叔母おば 伯母おば 神楽かぐら 鍛冶かじ 風邪かぜ 固唾かたず 仮名かな 為替かわせ 河原かわら 川原かわら 昨日きのう 今日きょう 果物くだもの 玄人くろうと 今朝けさ 景色けしき 心地ここち 今年ことし 雑魚ざこ 五月さつき 早苗さなえ 五月雨さみだれ 時雨しぐれ 尻尾しっぽ 竹刀しない 老舗しにせ 芝生しばふ 清水しみず 砂利じゃり 数珠じゅず 上手じょうず 白髪しらが 素人しろうと 師走しわす 相撲すもう 草履ぞうり 山車だし 太刀たち 七夕たなばた 足袋たび 一日ついたち 梅雨つゆ 凸凹でこぼこ 時計とけい 友達ともだち 仲人なこうど 名残なごり 雪崩なだれ 祝詞のりと 博士はかせ 二十はた 二十歳はたち 二十日はつか 一人ひとり 二人ふたり 日和ひより 吹雪ふぶき 下手へた 部屋へや 迷子まいご 真面目まじめ 土産みやげ 息子むすこ 眼鏡めがね 紅葉もみじ 木綿もめん 八百やお 大和やまと 弥生やよい 浴衣ゆかた 行方ゆくえ 若人わこうど 流石さすが 東雲しののめ 蜻蛉かげろう 更級さらしな'.split(' ').forEach(function (x) { var m = x.match(/^([^ぁ-ゖ]+)(.+)$/); (OZEL[m[1]] = OZEL[m[1]] || []).push(m[2]); });
  // Ses değişmesi: baştaki ünsüz yumuşar (かん → がん, はつ → ぱつ), sondaki つ・く・ち・き っ olur
  function bicimler(o) {
    var bas = [o], r = [], h = 'はひふへほ'.indexOf(o[0]); if (SESLI[o[0]]) bas.push(SESLI[o[0]] + o.slice(1)); if (h >= 0) bas.push('ぱぴぷぺぽ'[h] + o.slice(1));
    bas.forEach(function (x) { r.push(x); if (x.length > 1 && /[つくちき]$/.test(x)) r.push(x.slice(0, -1) + 'っ'); }); return r;
  }
  // En olası tam bölünme; yoksa null. Tabloda hiç olmayan tek kanjinin okunuşu ötekilerden artakalandır.
  function parcala(y, ok) {
    var k = Array.from(y), T = tablo(), en = null, enPuan = Infinity;
    (function git(i, j, yol, puan, bos) {
      if (puan >= enPuan) return;
      if (i === k.length) { if (j === ok.length) { en = yol; enPuan = puan; } return; }
      for (var u = 3; u > 1; u--) { var s = k.slice(i, i + u).join(''); if (i + u <= k.length) (OZEL[s] || []).forEach(function (o) { if (ok.startsWith(o, j)) git(i + u, j + o.length, yol.concat([[s, o]]), puan, bos); }); }
      if (k[i] === '々' && i) { bicimler(yol[yol.length - 1][1]).forEach(function (o) { if (ok.startsWith(o, j)) git(i + 1, j + o.length, yol.concat([[k[i], o]]), puan, bos); }); return; }
      var l = T.get(k[i]);
      if (l) l.forEach(function (o, n) { bicimler(o).forEach(function (x, b) { if (ok.startsWith(x, j)) git(i + 1, j + x.length, yol.concat([[k[i], x]]), puan + Math.log(n + 2) + (b ? 2 : 0), bos); }); });
      else if (!bos) for (var z = 1; z <= 4 && j + z <= ok.length; z++) if (!/^[んっゃゅょー]/.test(ok.slice(j)) && !/^[ゃゅょっんー]/.test(ok.slice(j + z))) git(i + 1, j + z, yol.concat([[k[i], ok.slice(j, j + z)]]), puan + 6, true);
    })(0, 0, [], 0, false);
    return en;
  }
  function bol(t, ok) {
    var a = t + '|' + ok, r = onbellek.get(a); if (r) return r;
    r = []; kanaBol(t, ok).forEach(function (p) { var b = p[1] && Array.from(p[0]).length > 1 && parcala(p[0], p[1]); if (b) r.push.apply(r, b); else r.push(p); });
    onbellek.set(a, r); return r;
  }
  var api = { bol: bol, parcala: parcala, KANA_BOL: kanaBol };
  if (typeof module !== 'undefined') module.exports = api; else root.KKOkunus = api;
})(this);
