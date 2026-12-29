// Romajiyi hiraganaya çevirir (gakusei → がくせい); klavyesi Japonca olmayan da oynayabilsin. Tarayıcıda ve Node'da çalışır.
(function (root) {
  // ---- romaji -> hiragana ----
  const R = {};
  const satir = (on, kana) => [...'aiueo'].forEach((v, i) => { if (kana[i] && kana[i] !== '-') R[on + v] = kana[i]; });
  satir('', 'あいうえお'); satir('k', 'かきくけこ'); satir('g', 'がぎぐげご'); satir('s', 'さしすせそ');
  satir('z', 'ざじずぜぞ'); satir('t', 'たちつてと'); satir('d', 'だぢづでど'); satir('n', 'なにぬねの');
  satir('h', 'はひふへほ'); satir('b', 'ばびぶべぼ'); satir('p', 'ぱぴぷぺぽ'); satir('m', 'まみむめも');
  satir('y', 'や-ゆ-よ'); satir('r', 'らりるれろ'); satir('w', 'わ---を');
  Object.assign(R, { shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ' });
  const kucuk = { a: 'ゃ', u: 'ゅ', o: 'ょ' };
  for (const [on, k] of Object.entries({ ky: 'き', gy: 'ぎ', sy: 'し', sh: 'し', zy: 'じ', jy: 'じ', j: 'じ', ty: 'ち', ch: 'ち', cy: 'ち', ny: 'に', hy: 'ひ', by: 'び', py: 'ぴ', my: 'み', ry: 'り' }))
    for (const v in kucuk) R[on + v] = k + kucuk[v];

  function romajidenKana(s) {
    s = s.toLowerCase().replace(/ō/g, 'ou').replace(/ū/g, 'uu').replace(/ı/g, 'i').replace(/[’`]/g, "'").replace(/\s/g, '');
    let o = '';
    for (let i = 0; i < s.length;) {
      const parca = [3, 2, 1].map(n => s.slice(i, i + n)).find(p => R[p]);
      if (parca) { o += R[parca]; i += parca.length; }
      else if (s[i] === 'n') { o += 'ん'; i += s[i + 1] === "'" ? 2 : 1; }
      else if ((s[i] === s[i + 1] && /[a-z]/.test(s[i])) || s.startsWith('tch', i)) { o += 'っ'; i++; }
      else { o += s[i]; i++; }
    }
    return o;
  }

  if (typeof module !== 'undefined') module.exports = { romajidenKana }; else root.KareKana = { romajidenKana };
})(this);
