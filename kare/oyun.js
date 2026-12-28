// Kanji Kare: 5x5 tahta, kanjisini içeren kelimeyi yazan kareyi alır. Kurallar; arayüzden bağımsız, tarayıcıda ve Node'da çalışır.
(function (root) {
  const EN = 5, SURE = 180, EN_AZ = 8;
  const BEN = 'b', BOT = 'r';
  // Botun iki hamlesi arası (sn) ve elinde ikisi de varken boş kare yerine saldırma ihtimali
  const SEVIYE = { kolay: { ad: 'Kolay', ara: [18, 28], saldiri: .2 }, orta: { ad: 'Orta', ara: [12, 18], saldiri: .3 }, zor: { ad: 'Zor', ara: [7, 11], saldiri: .45 } };
  const kanjileri = t => [...new Set(t.match(/[㐀-䶿一-鿿]/g) || [])];
  const hira = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

  // satirlar: [[kelime, okunuş, anlam]]; aynı yazılan kelimeler birleşir
  function sozlukKur(satirlar) {
    const yazi = new Map(), okunus = new Map(), kanji = new Map();
    const ekle = (m, k, w) => { const l = m.get(k); if (!l) m.set(k, [w]); else if (!l.includes(w)) l.push(w); };
    for (const [t, o, anlam] of satirlar) {
      const k = kanjileri(t); if (!k.length) continue;
      let w = yazi.get(t); if (!w) yazi.set(t, w = { t, ok: [], anlam, k });
      if (!w.ok.includes(o)) w.ok.push(o);
      ekle(okunus, hira(o), w); k.forEach(c => ekle(kanji, c, w));
    }
    return { yazi, okunus, kanji };
  }
  const karistir = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  class Oyun {
    // kana: romaji → hiragana çevirici (isteğe bağlı); botlu: false ise tek başına oynanır
    constructor(sozluk, r = Math.random, kana = x => x, botlu = true) {
      Object.assign(this, { s: sozluk, r, kana, botlu });
      let enAz = EN_AZ, l; // kelimesi bol kanjiler; küçük havuzda (sınav) sınır iner
      do l = [...sozluk.kanji].filter(([, w]) => w.length >= enAz).map(([k]) => k); while (l.length < 60 && --enAz > 1);
      this.kareler = karistir(l, r).slice(0, EN * EN).map(k => ({ k, sahip: '', kelimeler: [] })); // kelimeler: [{ w, kim }], sonuncusu en yeni
      this.kareler[EN * (EN - 1)].sahip = BEN; if (botlu) this.kareler[EN - 1].sahip = BOT;
    }
    // çapraz dahil temas eden kareler
    komsular(i) {
      const x = i % EN, y = Math.floor(i / EN), l = [];
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && x + a >= 0 && x + a < EN && y + b >= 0 && y + b < EN) l.push((y + b) * EN + x + a);
      return l;
    }
    alabilir(kim, i) { return this.kareler[i].sahip !== kim && this.komsular(i).some(n => this.kareler[n].sahip === kim); }
    sayi(kim) { return this.kareler.filter(q => q.sahip === kim).length; }
    kalan(i) { const q = this.kareler[i]; return this.s.kanji.get(q.k).filter(w => !q.kelimeler.some(x => x.w === w)); }
    _bul(girdi) {
      const g = girdi.normalize('NFKC').replace(/\s/g, ''), h = hira(g);
      return [...new Set([this.s.yazi.get(g), ...(this.s.okunus.get(h) || []), ...(/[a-z]/i.test(g) ? this.s.okunus.get(this.kana(g)) || [] : [])])].filter(Boolean);
    }
    // Sonuç: { w } ya da { neden: 'bos' | 'uzak' | 'yok' | 'kanji' | 'kullanildi', w }
    bak(kim, i, girdi) {
      if (!girdi.trim()) return { neden: 'bos' };
      if (!this.alabilir(kim, i)) return { neden: 'uzak' };
      const hepsi = this._bul(girdi); if (!hepsi.length) return { neden: 'yok' };
      const uyan = hepsi.filter(w => w.k.includes(this.kareler[i].k)); if (!uyan.length) return { neden: 'kanji', w: hepsi[0] };
      const bos = uyan.find(w => !this.kareler[i].kelimeler.some(x => x.w === w));
      return bos ? { w: bos } : { neden: 'kullanildi', w: uyan[0] };
    }
    yaz(kim, i, girdi) {
      const s = this.bak(kim, i, girdi); if (s.neden) return s;
      const q = this.kareler[i]; s.eski = q.sahip; q.sahip = kim; q.kelimeler.push({ w: s.w, kim }); return s;
    }
    // Yazılan, bu kareye uyan daha uzun bir kelimenin başı mı? (kendiliğinden göndermemek için)
    uzarMi(i, g) { const h = hira(g), u = x => x.length > g.length && x.startsWith(g); return this.kalan(i).some(w => u(w.t) || w.ok.some(o => u(o) || (o.length > h.length && hira(o).startsWith(h)))); }
    botBekle(sv) { const [a, b] = SEVIYE[sv].ara; return a + this.r() * (b - a); }
    botOyna(sv) {
      const l = this.kareler.map((_, i) => i).filter(i => this.alabilir(BOT, i) && this.kalan(i).length); if (!l.length) return null;
      const bos = l.filter(i => !this.kareler[i].sahip), dolu = l.filter(i => this.kareler[i].sahip);
      const h = !bos.length || (dolu.length && this.r() < SEVIYE[sv].saldiri) ? dolu : bos, i = h[Math.floor(this.r() * h.length)], k = this.kalan(i);
      return { i, ...this.yaz(BOT, i, k[Math.floor(this.r() * k.length)].t) };
    }
    // Karesi kalmayan oynayamaz, botsuz oyunda tahta dolunca yapacak iş kalmaz: oyun erken biter
    get bitti() { return this.botlu ? !this.sayi(BEN) || !this.sayi(BOT) : this.sayi(BEN) === EN * EN; }
  }
  const api = { Oyun, sozlukKur, SEVIYE, SURE, EN, BEN, BOT };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiKare = api;
})(this);
