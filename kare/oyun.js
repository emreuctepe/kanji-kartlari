// Kanji Kare: 5x5 tahta, kanjisini içeren kelimeyi yazan kareyi alır. Kurallar; arayüzden bağımsız, tarayıcıda ve Node'da çalışır.
(function (root) {
  const EN = 5, SURE = 180, EN_AZ = 8;
  const BEN = 'b', BOT = 'r';
  // Botun iki hamlesi arası (sn) ve elinde ikisi de varken boş kare yerine saldırma ihtimali; zayif: kare seçerken oyuncunun zayıf kanjilerine eğilimi
  const SEVIYE = { kolay: { ad: 'Kolay', ara: [18, 28], saldiri: .2, zayif: -1 }, orta: { ad: 'Orta', ara: [12, 18], saldiri: .3, zayif: 0 }, zor: { ad: 'Zor', ara: [7, 11], saldiri: .45, zayif: 1 } };
  const kanjileri = t => [...new Set(t.match(/[㐀-䶿一-鿿]/g) || [])];
  const hira = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

  // Kart kaydından (kk.sessions) kelimelerin rengi: 'kelime|okunuş' -> 'g' yeşil | 'y' sarı | 'r' kırmızı; hiç basılmamış kelime yoktur.
  // Kural app.js'teki recompute + status ile aynı olmalı: son cevap ✗ ise kırmızı; ✓ ise ve ✓ sayısı ✗ ağırlığını geçtiyse yeşil, yoksa sarı.
  function renkler(oturumlar) {
    const ev = [], say = new Map();
    for (const s of Object.values(oturumlar || {})) for (const e of s?.e || []) if (s.k?.[e[1]]) ev.push([s.t0 + e[0], s.k[e[1]].slice(s.k[e[1]].indexOf('/') + 1), e[2], e[5] || 1]);
    ev.sort((a, b) => a[0] - b[0]);
    for (const [, gk, dogru, w] of ev) { const q = say.get(gk) || { g: 0, r: 0 }; if (dogru) q.g++; else q.r += w; q.son = dogru; say.set(gk, q); }
    return new Map([...say].map(([gk, q]) => [gk, !q.son ? 'r' : q.g > q.r ? 'g' : 'y']));
  }
  const ZAYIF = { r: 2, y: 1 }; // kırmızı ve sarı kelimeler

  // satirlar: [[kelime, okunuş, anlam]]; aynı yazılan kelimeler birleşir (rengi: okunuşlarından en zayıf olanınki)
  function sozlukKur(satirlar, renk = new Map()) {
    const yazi = new Map(), okunus = new Map(), kanji = new Map();
    const ekle = (m, k, w) => { const l = m.get(k); if (!l) m.set(k, [w]); else if (!l.includes(w)) l.push(w); };
    for (const [t, o, anlam] of satirlar) {
      const k = kanjileri(t); if (!k.length) continue;
      let w = yazi.get(t); if (!w) yazi.set(t, w = { t, ok: [], anlam, k, renk: '' });
      const c = renk.get(t + '|' + o); if (c && (!w.renk || (ZAYIF[c] || 0) > (ZAYIF[w.renk] || 0))) w.renk = c;
      if (!w.ok.includes(o)) w.ok.push(o);
      ekle(okunus, hira(o), w); k.forEach(c => ekle(kanji, c, w));
    }
    return { yazi, okunus, kanji };
  }
  const karistir = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  // Tahtadaki kanjiler oyuncunun renklerine göre: 15 karma, 6 kolay, 4 zor. Bir tür yetmezse yerini çalışılmış diğer kanjiler,
  // onlar da yetmezse kelimesi bol yeni kanjiler doldurur; yani kayıt boşken de, binlerce kelimeyken de kurulur.
  const KOTA = { karma: 15, kolay: 6, zor: 4 };
  function tahtaSec(kanji, r) {
    const N = EN * EN, hepsi = karistir([...kanji], r).map(([k, w]) => {
      const g = w.filter(x => x.renk === 'g').length, z = w.filter(x => ZAYIF[x.renk]).length;
      return { k, n: w.length, g, z, tur: z > g ? 'zor' : g >= 3 && g >= 4 * z ? 'kolay' : z ? 'karma' : g ? 'az' : 'yeni' };
    });
    // az kelimeli kanji çabuk tükenir; çalışılan kanji azsa sınır iner
    let enAz = 4, l; do l = hepsi.filter(q => q.tur !== 'yeni' && q.n >= enAz); while (l.length < N && --enAz > 1);
    const sec = []; for (const t in KOTA) sec.push(...l.filter(q => q.tur === t).slice(0, KOTA[t]));
    const ekle = x => { for (const q of x) if (sec.length < N && !sec.includes(q)) sec.push(q); };
    for (const t of ['karma', 'kolay', 'az', 'zor']) ekle(l.filter(q => q.tur === t));
    for (let n = EN_AZ; n > 0 && sec.length < N; n--) ekle(hepsi.filter(q => q.n >= n));
    // oyuncunun köşesine değen ilk üç kare en iyi bildiklerinden
    const rahat = [...sec].sort((a, b) => (b.g - b.z) - (a.g - a.z)).slice(0, 3), kalan = karistir(sec.filter(q => !rahat.includes(q)), r), ilk = [EN * (EN - 2), EN * (EN - 2) + 1, EN * (EN - 1) + 1];
    return Array.from({ length: N }, (_, i) => ilk.includes(i) ? rahat.pop() : kalan.pop()).map(q => q.k);
  }

  class Oyun {
    // kana: romaji → hiragana çevirici (isteğe bağlı); botlu: false ise tek başına oynanır
    constructor(sozluk, r = Math.random, kana = x => x, botlu = true) {
      Object.assign(this, { s: sozluk, r, kana, botlu });
      this.kareler = tahtaSec(sozluk.kanji, r).map(k => ({ k, sahip: '', kelimeler: [] })); // kelimeler: [{ w, kim }], sonuncusu en yeni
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
      const h = !bos.length || (dolu.length && this.r() < SEVIYE[sv].saldiri) ? dolu : bos;
      // Kare: kolayda oyuncunun iyi bildiği kanjiler (zayıfları ona bırakır), zorda zayıf oldukları, ortada fark etmez
      const yon = SEVIYE[sv].zayif, s = yon ? karistir(h, this.r).sort((a, b) => yon * (this.zayiflik(b) - this.zayiflik(a))).slice(0, Math.ceil(h.length / 2)) : h;
      // Kelime: önce oyuncunun sarı ve kırmızıları, unuttuğunu karede görsün
      const i = s[Math.floor(this.r() * s.length)], k = this.kalan(i), z = k.filter(w => ZAYIF[w.renk]), a = z.length ? z : k;
      return { i, ...this.yaz(BOT, i, a[Math.floor(this.r() * a.length)].t) };
    }
    // Oyuncunun bu kanjide çalıştığı kelimelerin ne kadarı zayıf (0-1); hiç çalışmadıysa 0
    zayiflik(i) { const w = this.s.kanji.get(this.kareler[i].k).filter(x => x.renk); return w.length ? w.filter(x => ZAYIF[x.renk]).length / w.length : 0; }
    // Oyunda yazılan sarı ve kırmızı kelimeler, tekrarsız
    zayiflar(kim) { return [...new Set(this.kareler.flatMap(q => q.kelimeler).filter(x => x.kim === kim && ZAYIF[x.w.renk]).map(x => x.w))]; }
    // Karesi kalmayan oynayamaz, botsuz oyunda tahta dolunca yapacak iş kalmaz: oyun erken biter
    get bitti() { return this.botlu ? !this.sayi(BEN) || !this.sayi(BOT) : this.sayi(BEN) === EN * EN; }
  }
  const api = { Oyun, sozlukKur, renkler, tahtaSec, SEVIYE, SURE, EN, BEN, BOT };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiKare = api;
})(this);
