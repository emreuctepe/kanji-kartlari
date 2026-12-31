// Kanji Kare: 5x5 tahta, kanjisini içeren kelimeleri yazarak kareler için savaşılır; güçlü olan kareyi alır, eşitlikte kare boşa düşer. Kurallar; arayüzden bağımsız, tarayıcıda ve Node'da çalışır.
(function (root) {
  const EN = 5, SURE = 180, EN_AZ = 8, TUR = 12; // TUR: sıralı modda iki tarafın da hamle sayısı
  const BEN = 'b', BOT = 'r';
  // Botun iki hamlesi arası (sn) ve elinde ikisi de varken boş kare yerine saldırma ihtimali; zayif: kare seçerken oyuncunun zayıf kanjilerine eğilimi; guc: güçlü (1) ya da zayıf (-1) kelime seçmesi
  const SEVIYE = { kolay: { ad: 'Kolay', ara: [18, 28], saldiri: .2, zayif: -1, guc: -1 }, orta: { ad: 'Orta', ara: [12, 18], saldiri: .3, zayif: 0, guc: 0 }, zor: { ad: 'Zor', ara: [7, 11], saldiri: .45, zayif: 1, guc: 1 } };
  const kanjileri = t => [...new Set(t.match(/[㐀-䶿一-鿿]/g) || [])];
  const hira = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

  // Kart kaydından (kk.sessions) kelimelerin rengi: 'kelime|okunuş' -> 'g' yeşil | 'y' sarı | 'r' kırmızı; hiç basılmamış kelime yoktur.
  // Kural app.js'teki recompute + status ile aynı olmalı: son cevap ✗ ise kırmızı; ✓ ise ve ✓ sayısı ✗ ağırlığını geçtiyse yeşil, yoksa sarı.
  function sayilar(oturumlar) {
    const ev = [], say = new Map();
    for (const s of Object.values(oturumlar || {})) for (const e of s?.e || []) if (s.k?.[e[1]]) ev.push([s.t0 + e[0], s.k[e[1]].slice(s.k[e[1]].indexOf('/') + 1), e[2], e[5] || 1, s]);
    ev.sort((a, b) => a[0] - b[0]);
    let an = null, ayni = new Map(); // iki oturumda aynı an + aynı kelime tek basıştır (JSON yüklenmiş cihaz sonra buluta bağlanırsa)
    for (const [t, gk, dogru, w, s] of ev) {
      if (t !== an) { an = t; ayni = new Map(); } if ((ayni.get(gk) || s) !== s) continue; ayni.set(gk, s);
      const q = say.get(gk) || { g: 0, r: 0 }; if (dogru) q.g++; else q.r += w; q.son = dogru; say.set(gk, q); }
    return say;
  }
  const renkler = oturumlar => new Map([...sayilar(oturumlar)].map(([gk, q]) => [gk, !q.son ? 'r' : q.g > q.r ? 'g' : 'y']));
  // İyi bilinen: ✓ sayısı ✗ sayısından en az BILINEN fazla (app.js'teki wellKnown ile aynı)
  const BILINEN = 3, bilinenler = oturumlar => new Set([...sayilar(oturumlar)].filter(([, q]) => q.g - q.r >= BILINEN).map(([gk]) => gk));
  // Kelimenin gücü: her kanji 1 (tekrarlar ve 々 dahil), sözlükte en çok NADIR kelimede geçen bir kanji varsa +1. KOSE: başlangıç karelerinin gücü
  const NADIR = 2, KOSE = 2;
  // Geri gelen kelimeler: önceki oyunda kaçırılan en çok GERI kelime; oyuncu ilk yazışında GERI_GUC kazanır, GERI_HAK oyunda yazılmayan bırakılır
  const GERI = 3, GERI_GUC = 2, GERI_HAK = 3;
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
    for (const w of yazi.values()) { w.nadir = w.k.some(c => kanji.get(c).length <= NADIR); w.guc = w.t.match(/[㐀-䶿一-鿿々]/g).length + (w.nadir ? 1 : 0); }
    return { yazi, okunus, kanji };
  }
  // Sınav modunun sözlüğü: yalnız iyi bilinmeyen sınav kelimeleri. Güçler bütün sözlükteki gibi kalır; dışarıda kalanlar (genis)
  // "yok" yerine nedeniyle geri çevrilir. Tahtaya yetecek kadar kanji kalmadıysa yeter: false.
  function sinavSozluk(genis, satirlar, bilinen, renk) {
    const s = sozlukKur(satirlar.filter(w => !bilinen.has(w[0] + '|' + w[1])), renk);
    for (const w of s.yazi.values()) { const g = genis.yazi.get(w.t); if (g) { w.nadir = g.nadir; w.guc = g.guc; } }
    return Object.assign(s, { genis, bilinen: new Set(satirlar.map(w => w[0]).filter(t => !s.yazi.has(t))), yeter: s.kanji.size >= EN * EN });
  }
  const karistir = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  // Tahtadaki kanjiler oyuncunun renklerine göre: 15 karma, 6 kolay, 4 zor. Bir tür yetmezse yerini çalışılmış diğer kanjiler,
  // onlar da yetmezse kelimesi bol yeni kanjiler doldurur; yani kayıt boşken de, binlerce kelimeyken de kurulur.
  // Kolay seviyenin tahtası: ilkokul 1. ve 2. sınıf kanjileri
  const KOLAY = new Set('一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六引羽雲園遠何科夏家歌画回会海絵外角楽活間丸岩顔汽記帰弓牛魚京強教近兄形計元言原戸古午後語工公広交光考行高黄合谷国黒今才細作算止市矢姉思紙寺自時室社弱首秋週春書少場色食心新親図数西声星晴切雪船線前組走多太体台地池知茶昼長鳥朝直通弟店点電刀冬当東答頭同道読内南肉馬売買麦半番父風分聞米歩母方北毎妹万明鳴毛門夜野友用曜来里理話');
  const KOTA = { karma: 15, kolay: 6, zor: 4 };
  function tahtaSec(kanji, r, kolay = false) {
    const N = EN * EN; let hepsi = karistir([...kanji], r).map(([k, w]) => {
      const g = w.filter(x => x.renk === 'g').length, z = w.filter(x => ZAYIF[x.renk]).length;
      return { k, n: w.length, g, z, tur: z > g ? 'zor' : g >= 3 && g >= 4 * z ? 'kolay' : z ? 'karma' : g ? 'az' : 'yeni' };
    });
    if (kolay) { // önce kolay kanjiler; oyuncunun zorlandıkları ancak yer kalırsa
      const k = hepsi.filter(q => KOLAY.has(q.k) && q.n >= 4), rahat = k.filter(q => q.tur !== 'zor');
      if (rahat.length >= N) hepsi = rahat; else if (k.length >= N) hepsi = k;
    }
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
    // kana: romaji → hiragana çevirici (isteğe bağlı); botlu: false ise tek başına oynanır; kolay: tahta kolay kanjilerden kurulur;
    // geri: önceki oyundan gelenler [[kelime, tahtadaki kanjisi, kaçıncı oyunu], …]
    constructor(sozluk, r = Math.random, kana = x => x, botlu = true, kolay = false, geri = []) {
      Object.assign(this, { s: sozluk, r, kana, botlu, hamleler: [] }); // hamleler: [{ i, w, kim }], oynanış sırasıyla
      this.kareler = tahtaSec(sozluk.kanji, r, kolay).map(k => ({ k, sahip: '', kelimeler: [], taban: '' })); // kelimeler: [{ w, kim }], sonuncusu en yeni
      this.geri = new Map(); this._geriKur(geri, kolay);
      const kose = (i, kim) => { this.kareler[i].sahip = this.kareler[i].taban = kim; }; kose(EN * (EN - 1), BEN); if (botlu) kose(EN - 1, BOT);
      this.gorulen = new Set(); this._gor();
    }
    // Geri gelenlerin kanjileri oyuncunun ilk karelerinin hemen ardına konur; kolay tahtaya zor kanji girmez
    _geriKur(geri, kolay) {
      const yer = karistir([10, 11, 12, 17, 22], this.r);
      for (const [t, k, n] of geri) {
        const w = this.s.yazi.get(t); if (!w || !w.k.includes(k) || this.geri.size >= GERI || (kolay && !KOLAY.has(k))) continue;
        if (!this.kareler.some(q => q.k === k)) this.kareler[yer.pop()].k = k;
        this.geri.set(w, { k, n });
      }
    }
    yazdi(kim, w) { return this.hamleler.some(h => h.w === w && h.kim === kim); }
    // Bu karede yazılmayı bekleyen geri gelen kelime
    geriBekleyen(i) { for (const [w, g] of this.geri) if (g.k === this.kareler[i].k && !this.yazdi(BEN, w)) return w; return null; }
    // Sonraki oyuna gidecekler: yine yazılmayanlar, sonra yeni kaçanlar (bir çalışılmış zayıf, bir hiç çalışılmamış), her biri ayrı kanjiyle
    sonrakiGeri(onceki = []) {
      const l = [], ekle = (w, k, n) => { if (w && k && l.length < GERI && !l.some(x => x[0] === w.t || x[1] === k)) l.push([w.t, k, n]); };
      for (const [t, k, n] of onceki) { const w = this.s.yazi.get(t); if (w && !this.yazdi(BEN, w) && n + 1 < GERI_HAK) ekle(w, k, n + 1); }
      const onde = new Set([...this.gorulen].map(i => this.kareler[i].k)), hepsi = this.kacanlar(400).filter(w => !onceki.some(x => x[0] === w.t)), z = hepsi.filter(w => w.renk), yeni = hepsi.filter(w => !w.renk);
      for (let i = 0; i < Math.max(z.length, yeni.length) && l.length < GERI; i++) for (const w of [z[i], yeni[i]]) ekle(w, w?.k.find(c => onde.has(c) && !l.some(x => x[1] === c)), 0);
      return l;
    }
    // çapraz dahil temas eden kareler
    komsular(i) {
      const x = i % EN, y = Math.floor(i / EN), l = [];
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && x + a >= 0 && x + a < EN && y + b >= 0 && y + b < EN) l.push((y + b) * EN + x + a);
      return l;
    }
    alabilir(kim, i) { return this.kareler[i].sahip !== kim && this.komsular(i).some(n => this.kareler[n].sahip === kim); }
    // Kendi karesine de yazılır: güçlendirir
    yazilir(kim, i) { return this.kareler[i].sahip === kim || this.alabilir(kim, i); }
    guc(kim, i) { const q = this.kareler[i]; return (q.taban === kim ? KOSE : 0) + q.kelimeler.reduce((t, x) => t + (x.kim === kim ? x.guc : 0), 0); }
    _gor() { this.kareler.forEach((_, i) => { if (this.alabilir(BEN, i)) this.gorulen.add(i); }); }
    // Kelimeyi kareye koyar; karenin sahibi güçlerden belli olur
    _koy(kim, i, w) {
      const q = this.kareler[i], guc = w.guc + (kim === BEN && this.geri.has(w) && !this.yazdi(BEN, w) ? GERI_GUC : 0); q.kelimeler.push({ w, kim, guc }); this.hamleler.push({ i, w, kim, guc });
      const a = this.guc(BEN, i), b = this.guc(BOT, i); q.sahip = a > b ? BEN : b > a ? BOT : ''; this._gor();
    }
    // Bir taraf yalnız kendi karelerini ve onlara değenleri görür (bot zaten yalnız bunların arasından seçer)
    gorur(kim, i) { return this.kareler[i].sahip === kim || this.alabilir(kim, i); }
    sayi(kim) { return this.kareler.filter(q => q.sahip === kim).length; }
    kalan(i) { const q = this.kareler[i]; return this.s.kanji.get(q.k).filter(w => !q.kelimeler.some(x => x.w === w)); }
    _bul(girdi, s = this.s) {
      const g = girdi.normalize('NFKC').replace(/\s/g, ''), h = hira(g);
      return [...new Set([s.yazi.get(g), ...(s.okunus.get(h) || []), ...(/[a-z]/i.test(g) ? s.okunus.get(this.kana(g)) || [] : [])])].filter(Boolean);
    }
    // Sonuç: { w } ya da { neden: 'bos' | 'uzak' | 'yok' | 'kanji' | 'kullanildi' | 'bilinen' | 'sinavdisi', w }; son ikisi yalnız sınav modunda
    bak(kim, i, girdi) {
      if (!girdi.trim()) return { neden: 'bos' };
      if (!this.yazilir(kim, i)) return { neden: 'uzak' };
      const hepsi = this._bul(girdi), uyar = w => w.k.includes(this.kareler[i].k), uyan = hepsi.filter(uyar);
      if (!uyan.length) {
        const dis = this.s.genis ? this._bul(girdi, this.s.genis).filter(w => !this.s.yazi.has(w.t)) : [], d = dis.find(w => uyar(w) && this.s.bilinen.has(w.t)) || dis.find(uyar) || (hepsi.length ? null : dis[0]);
        if (d) return { neden: this.s.bilinen.has(d.t) ? 'bilinen' : 'sinavdisi', w: d };
        return hepsi.length ? { neden: 'kanji', w: hepsi[0] } : { neden: 'yok' };
      }
      const bos = uyan.find(w => !this.kareler[i].kelimeler.some(x => x.w === w));
      return bos ? { w: bos } : { neden: 'kullanildi', w: uyan[0] };
    }
    yaz(kim, i, girdi) {
      const s = this.bak(kim, i, girdi); if (s.neden) return s;
      s.eski = this.kareler[i].sahip; this._koy(kim, i, s.w); s.yeni = this.kareler[i].sahip; s.guc = this.hamleler.at(-1).guc; return s;
    }
    // Odadaki günlükten gelen hamle: kelime yazıldığı gibi aranır; kurala uymuyorsa null, iki tarafta da atlanır
    uygula(kim, i, t) {
      const w = this.s.yazi.get(t), q = this.kareler[i];
      if (!w || !q || !this.yazilir(kim, i) || !w.k.includes(q.k) || q.kelimeler.some(x => x.w === w)) return null;
      const eski = q.sahip; this._koy(kim, i, w); return { i, w, eski, yeni: q.sahip, guc: this.hamleler.at(-1).guc };
    }
    // Kare seçilmeden yazılan kelimenin alabileceği kareler
    adaylar(kim, girdi) { return this.kareler.map((_, i) => i).filter(i => this.alabilir(kim, i) && !this.bak(kim, i, girdi).neden); }
    kaydet() { return { k: this.kareler.map(q => q.k), botlu: this.botlu, h: this.hamleler.map(h => [h.i, h.w.t, h.kim]), geri: [...this.geri].map(([w, g]) => [w.t, g.k, g.n]) }; }
    // Kaydı açar; destelerden çıkmış bir kelime ya da kanji varsa null
    static ac(d, sozluk, r, kana) {
      if (!Array.isArray(d?.k) || d.k.length !== EN * EN || !Array.isArray(d.h) || !d.k.every(k => sozluk.kanji.has(k))) return null;
      const o = new Oyun(sozluk, r, kana, d.botlu, false, Array.isArray(d.geri) ? d.geri : []); o.kareler.forEach((q, i) => { q.k = d.k[i]; }); o.gorulen.clear(); o._gor();
      for (const [i, t, kim] of d.h) { const w = sozluk.yazi.get(t); if (!w || !o.kareler[i]) return null; o._koy(kim, i, w); }
      return o;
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
      const i = s[Math.floor(this.r() * s.length)], hep = this.kalan(i), serbest = hep.filter(w => !this.geri.has(w)), k = serbest.length ? serbest : hep, z = k.filter(w => ZAYIF[w.renk]), a = z.length ? z : k;
      // Kolay zayıf, zor güçlü kelimeler yazar
      const g = SEVIYE[sv].guc, l2 = g ? karistir(a, this.r).sort((x, y) => g * (y.guc - x.guc)).slice(0, Math.ceil(a.length / 3)) : a;
      return { i, ...this.yaz(BOT, i, l2[Math.floor(this.r() * l2.length)].t) };
    }
    // Oyuncunun bu kanjide çalıştığı kelimelerin ne kadarı zayıf (0-1); hiç çalışmadıysa 0
    zayiflik(i) { const w = this.s.kanji.get(this.kareler[i].k).filter(x => x.renk); return w.length ? w.filter(x => ZAYIF[x.renk]).length / w.length : 0; }
    // Oyunda yazılan sarı ve kırmızı kelimeler, tekrarsız
    zayiflar(kim) { return [...new Set(this.kareler.flatMap(q => q.kelimeler).filter(x => x.kim === kim && ZAYIF[x.w.renk]).map(x => x.w))]; }
    // Oyuncunun önüne gelen kanjilerle yazabileceği ama kimsenin yazmadığı kelimeler: önce kırmızı, sonra sarı, sonra hiç çalışılmamış.
    // Bildikleri (yeşil) girmez; her kareden sırayla bir tane alınır ki tek kanji listeyi doldurmasın.
    kacanlar(adet = 12) {
      const yazildi = new Set(this.hamleler.map(h => h.w)), sira = { r: 0, y: 1, '': 2 }, sec = new Set();
      const l = [...this.gorulen].map(i => this.s.kanji.get(this.kareler[i].k).filter(w => w.renk !== 'g' && !yazildi.has(w)).sort((a, b) => sira[a.renk] - sira[b.renk] || a.t.length - b.t.length));
      for (const renk of ['r', 'y', '']) for (let n = 0; n < adet && sec.size < adet; n++) for (const x of l) { const w = x.filter(q => q.renk === renk)[n]; if (w && sec.size < adet) sec.add(w); }
      return [...sec];
    }
    // Karesi kalmayan oynayamaz, botsuz oyunda tahta dolunca yapacak iş kalmaz: oyun erken biter
    get bitti() { return this.botlu ? !this.sayi(BEN) || !this.sayi(BOT) : this.sayi(BEN) === EN * EN; }
  }
  const api = { Oyun, sozlukKur, sinavSozluk, renkler, bilinenler, BILINEN, tahtaSec, KOLAY, SEVIYE, SURE, TUR, ZAYIF, GERI_GUC, EN, BEN, BOT };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiKare = api;
})(this);
