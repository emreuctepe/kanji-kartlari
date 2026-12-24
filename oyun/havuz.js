// Oyunun sözlüğü: yalnızca sınav kelimeleri. Sitenin kendi verisinden (data/exam.js + data/decks.js) açılışta kurulur;
// sınav listesi değişince oyun da kendiliğinden güncellenir.
// Satır: [kelime, [okunuşlar], İngilizce anlam, Türkçe anlam, grup no, cümle]
// cümle: { g: furiganalı metin, s, e: kelimenin yeri, t: Türkçesi } — kelimenin geçtiği ders cümlesi
(function (root) {
  function havuz(sinav, desteler) {
    const kart = new Map(desteler.map(d => [d.id, new Map(d.words.map(x => {
      const [n, s, e] = x[3][0] || [], c = d.sents[n];
      return [x[0] + '|' + x[1], { anlam: x[2], cumle: c && { g: c.g, s, e, t: c.t } }];
    }))])), out = new Map();
    for (const [id, liste] of Object.entries(sinav)) for (const gk of liste) {
      const [t, r] = gk.split('|'), { anlam = '', cumle = null } = kart.get(id)?.get(gk) || {};
      if (!out.has(t)) out.set(t, [t, [], '', anlam, out.size, cumle]);
      const w = out.get(t);
      if (!w[1].includes(r)) w[1].push(r);
      w[3] = w[3] || anlam; w[5] = w[5] || cumle;
    }
    return [...out.values()];
  }
  if (typeof module !== 'undefined') module.exports = havuz; else root.KELIMELER = havuz(root.EXAM_DATA, root.DECK_DATA);
})(this);
