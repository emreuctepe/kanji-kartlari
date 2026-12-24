// Kanji Bağlantı, sınav kelimeleri sürümü (aslı: ~/Desktop/kanji-baglanti). Oyun kuralları. Arayüzden bağımsız; tarayıcıda ve Node'da çalışır.
(function (root) {
  const kanjileri = t => [...new Set(t.match(/[㐀-䶿一-鿿]/g) || [])];
  const hiragana = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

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
      else if (s[i] === s[i + 1] || s.startsWith('tch', i)) { o += 'っ'; i++; }
      else { o += s[i]; i++; }
    }
    return o;
  }

  // ---- sözlük ----
  function sozlukKur(satirlar) {
    const yazi = new Map(), okunus = new Map(), kanji = new Map();
    const ekle = (m, k, w) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(w)) m.get(k).push(w); };
    for (const [t, ok, en, tr, grup, cumle] of satirlar) {
      const w = { t, ok, en, tr, grup, cumle, k: kanjileri(t) };
      yazi.set(t, w);
      ok.forEach(r => ekle(okunus, hiragana(r), w));
      w.k.forEach(c => ekle(kanji, c, w));
    }
    return { yazi, okunus, kanji };
  }

  // ---- oyun ----
  // Uç durumları: acik | bagli | cikmaz (sözlükte başka kelime kalmadı) | bilinmedi
  const KARTLAR = ['uc', 'ipucu', 'rastgele'], DESTE = 3, KART_SANSI = .8;
  // Puan: kelime + her ek bağlantı (halka) − açılan ipucu basamakları. İpucuyla da olsa bulunan kelime en az 1 puandır.
  const PUAN = { kelime: 10, tekrar: 6, halka: 5, basamak: 2 }, SON_BASAMAK = 4;
  const TEKRAR_ARASI = 6, TEKRAR_SAYISI = 2; // cevabı gösterilen kelime kaç kelime sonra, en çok kaç kez yeniden sorulur
  class Oyun {
    constructor(sozluk, baslangic, kayit) {
      this.s = sozluk;
      Object.assign(this, { dugumler: [], baglar: [], gosterilen: [], secili: 0, kartlar: [], puan: 0, yardimlar: [], tekrar: [] }, kayit);
      if (!kayit) { this._dugum(sozluk.yazi.get(baslangic)); this._tazele(); }
    }
    kayit() { const { dugumler, baglar, gosterilen, secili, kartlar, puan, yardimlar, tekrar } = this; return { dugumler, baglar, gosterilen, secili, kartlar, puan, yardimlar, tekrar }; }
    kelime(i) { return this.s.yazi.get(this.dugumler[i].t); }
    aciklar(i = this.secili) { return this.kelime(i).k.filter(k => this.dugumler[i].uc[k] === 'acik'); }
    get bitti() { return this.dugumler.every((_, i) => !this.aciklar(i).length); }
    get halka() { return this.baglar.filter(b => b.halka).length; }

    _dugum(w) {
      this.dugumler.push({ t: w.t, uc: Object.fromEntries(w.k.map(k => [k, 'acik'])) });
      return this.dugumler.length - 1;
    }
    _gruplar(liste) { return new Set(liste.map(t => this.s.yazi.get(t).grup)); }
    _dolu() { return this._gruplar([...this.dugumler.map(d => d.t), ...this.gosterilen]); }
    _kalan(k, dolu = this._dolu()) {
      return this.s.kanji.get(k).filter(w => !dolu.has(w.grup));
    }
    _tazele() {
      const dolu = this._dolu();
      this.dugumler.forEach((d, i) => this.aciklar(i).forEach(k => { if (!this._kalan(k, dolu).length) d.uc[k] = 'cikmaz'; }));
    }
    _bagla(a, b, k, halka) {
      this.baglar.push({ a, b, k, halka });
      this.dugumler[a].uc[k] = this.dugumler[b].uc[k] = 'bagli';
    }
    _ilerle() { // seçilide açık uç kalmadıysa en son açık kelimeye dön
      if (this.aciklar().length) return;
      for (let i = this.dugumler.length - 1; i >= 0; i--) if (this.aciklar(i).length) { this.secili = i; return; }
    }
    sec(i) { this.secili = i; }
    yardimli(i) { const d = this.dugumler[i]; return !!(d.kart || d.ipucu); } // kartla açıldı ya da ipucuyla bulundu

    // Sonuç: {tur:'eklendi', i, halka} | {tur:'sec', secenekler} | {tur:'hata', neden, kelime?}
    dene(girdi) {
      girdi = girdi.trim().normalize('NFKC');
      if (!girdi) return { tur: 'hata', neden: 'bos' };
      let adaylar = this.s.yazi.has(girdi) ? [this.s.yazi.get(girdi)]
        : this.s.okunus.get(hiragana(/[a-z]/i.test(girdi) ? romajidenKana(girdi) : girdi)) || [];
      if (!adaylar.length) return { tur: 'hata', neden: 'yok' };
      const benim = this.kelime(this.secili).k;
      const ortak = adaylar.filter(w => w.k.some(k => benim.includes(k)));
      if (!ortak.length) return { tur: 'hata', neden: 'ortak', kelime: adaylar.length === 1 ? adaylar[0].t : undefined };
      const oyunda = this._gruplar(this.dugumler.map(d => d.t)), gosterildi = this._gruplar(this.gosterilen);
      const uygun = ortak.filter(w => !oyunda.has(w.grup) && !gosterildi.has(w.grup));
      if (!uygun.length) return { tur: 'hata', neden: ortak.some(w => oyunda.has(w.grup)) ? 'kullanildi' : 'gosterildi', kelime: ortak[0].t };
      if (uygun.length > 1) return { tur: 'sec', secenekler: uygun.map(w => w.t) };
      const r = this._ekle(uygun[0]);
      const y = this.yardimlar.filter(y => this.s.yazi.get(y.t).grup === uygun[0].grup), tekrar = y.some(y => y.tekrar);
      const ceza = Math.max(0, ...y.map(y => y.b - y.bedava)) * PUAN.basamak, tam = tekrar ? PUAN.tekrar : PUAN.kelime;
      if (ceza || tekrar) this.dugumler[r.i].ipucu = true;
      this.yardimlar = this.yardimlar.filter(x => !y.includes(x));
      this.tekrar.forEach(t => t.kalan--);
      r.puan = { kelime: Math.max(1, tam - ceza), ceza: Math.min(ceza, tam - 1), halka: r.halka * PUAN.halka, tekrar };
      this.puan += r.puan.kelime + r.puan.halka;
      return r;
    }
    _ekle(w) {
      const onceki = this.secili, i = this._dugum(w);
      let halka = 0;
      for (const k of w.k) {
        if (this.dugumler[onceki].uc[k]) { this._bagla(onceki, i, k, false); continue; }
        for (let j = i - 1; j >= 0; j--)
          if (this.dugumler[j].uc[k]) { this._bagla(j, i, k, true); halka++; break; }
      }
      this.secili = i;
      this._tazele(); this._ilerle();
      return { tur: 'eklendi', i, halka };
    }
    // Açık uç bitince oyunu sürdürür: önce haritadaki kanjilerde kalan kelimelere döner, orada da yoksa havuzdan yeni
    // bir ada açar. Hiçbir kelimeyle bağlanamayan kelimeler açılmaz (yazılacak bir şey olmaz). Bittiyse null.
    get kalanKanji() { // bağlı ama havuzda hâlâ kelimesi olan, "bilmiyorum" denmemiş kanjiler
      const dolu = this._dolu(), uc = this.dugumler.flatMap(d => Object.entries(d.uc)), birak = new Set(uc.filter(([, u]) => u === 'bilinmedi').map(([k]) => k));
      return new Set([...new Set(uc.map(([k]) => k))].filter(k => !birak.has(k) && this._kalan(k, dolu).length));
    }
    devam() {
      if (!this.bitti) return null;
      const kalan = this.kalanKanji, var_ = i => this.kelime(i).k.some(k => kalan.has(k));
      if (kalan.size) {
        if (!var_(this.secili)) this.secili = [...this.dugumler.keys()].reverse().find(var_);
        return { tur: 'geri' };
      }
      if (this.tekrarSor(true)) return { tur: 'tekrar' };
      const harita = new Set(this.dugumler.flatMap(d => Object.keys(d.uc))), dolu = this._dolu(), puan = w => w.k.reduce((n, k) => n + this._kalan(k, dolu).length - 1, 0);
      const w = [...this.s.yazi.values()].filter(w => !dolu.has(w.grup) && !w.k.some(k => harita.has(k)) && puan(w)).sort((a, b) => puan(b) - puan(a))[0];
      if (!w) return null;
      this.secili = this._dugum(w); this.dugumler[this.secili].ada = true; this._tazele();
      return { tur: 'ada', i: this.secili };
    }
    // ---- basamaklı ipucu ----
    // Yardım kaydı: { i: düğüm, k: kanji, t: aranan kelime, b: açık basamak, bedava: cezasız basamak, tekrar, kez }
    // Basamaklar: 1 boşluklu cümle, 2 cümlenin Türkçesi, 3 ilk hece, 4 okunuşun tamamı. Sonrası cevap().
    get aktifYardim() {
      const dolu = this._dolu();
      return this.yardimlar.findLast(y => y.i === this.secili && !dolu.has(this.s.yazi.get(y.t).grup)) || null;
    }
    // k için ipucu açar; aynı kanjiye dönülünce aynı kelime sürer, yeniden ceza yazılmaz.
    yardimAc(k, r = Math.random) {
      const i = this.secili, dolu = this._dolu(), l = this._kalan(k, dolu);
      if (!this.kelime(i).k.includes(k) || !l.length) return null;
      let y = this.yardimlar.find(y => y.i === i && y.k === k && !dolu.has(this.s.yazi.get(y.t).grup));
      if (!y) {
        const baska = l.filter(w => !this.yardimlar.some(y => y.t === w.t)), havuz = baska.length ? baska : l;
        const t = havuz[Math.floor(r() * havuz.length)].t, eski = this.yardimlar.find(y => y.t === t);
        y = { i, k, t, b: eski ? eski.b : 1, bedava: eski ? eski.bedava : 0, tekrar: !!eski?.tekrar, kez: eski?.kez || 0 };
      }
      this.yardimlar = [...this.yardimlar.filter(x => x !== y), y];
      return y;
    }
    yardimIlerle() {
      const y = this.aktifYardim; if (!y || y.b >= SON_BASAMAK) return null;
      y.b++; return y;
    }
    // Cevabı gösterir: puan yok, kelime birkaç kelime sonra yeniden sorulur. (kelime sayısı bitince yalnızca görülmüş sayılır)
    cevap() {
      const y = this.aktifYardim; if (!y) return null;
      const w = this.s.yazi.get(y.t), kez = y.kez + 1;
      this.yardimlar = this.yardimlar.filter(x => x.t !== y.t);
      this.gosterilen.push(y.t);
      if (kez <= TEKRAR_SAYISI) this.tekrar.push({ t: y.t, i: y.i, k: y.k, kalan: TEKRAR_ARASI, kez });
      this._tazele(); this._ilerle();
      return { w, sorulacak: kez <= TEKRAR_SAYISI };
    }
    // Sırası gelen kelimeyi yeniden sorar (hemen: başka yapacak şey kalmadı). İlk basamağı cezasızdır.
    tekrarSor(hemen) {
      const n = this.tekrar.findIndex(t => t.kalan <= 0), s = n < 0 && hemen && this.tekrar.length ? 0 : n;
      if (s < 0) return null;
      const [{ t, i, k, kez }] = this.tekrar.splice(s, 1);
      this.gosterilen = this.gosterilen.filter(x => x !== t);
      const dolu = this._dolu();
      this.dugumler.forEach(d => { for (const c in d.uc) if (d.uc[c] === 'cikmaz' && this._kalan(c, dolu).length) d.uc[c] = 'acik'; });
      this.secili = i;
      const y = { i, k, t, b: 1, bedava: 1, tekrar: true, kez };
      this.yardimlar.push(y); return y;
    }

    // ---- kartlar ----
    // Doğru kelimeden sonra çağrılır; kart düştüyse adını döndürür.
    kartDus(r = Math.random) {
      if (this.kartlar.length >= DESTE || r() >= KART_SANSI) return null;
      const kart = KARTLAR[Math.floor(r() * KARTLAR.length)];
      this.kartlar.push(kart); return kart;
    }
    // Destedeki n. kartı oynar. İşe yaramayacaksa null döner ve kart destede kalır.
    // Sonuç: {kart, yeni: [düğüm sıraları]} ya da {kart, ipucu}
    kartOyna(n, r = Math.random) {
      const kart = this.kartlar[n]; let sonuc = null;
      if (kart === 'uc') {
        const bas = this.secili, yeni = [];
        while (yeni.length < 3) { // önce seçili kelimeden, orada kalmadıysa başka açık uçlardan
          const i = [bas, ...this.dugumler.keys()].find((i, s) => (!s || this.aciklar(i).length) && this._adaylar(i).length);
          if (i === undefined) break;
          this.secili = i;
          const e = this._ekle(this._sec(this._adaylar(i), r)); this.dugumler[e.i].kart = true; yeni.push(e.i);
        }
        this.secili = bas; this._ilerle();
        if (yeni.length) sonuc = { kart, yeni };
      } else if (kart === 'ipucu') {
        // cevaptan önceki bütün basamakları cezasız açar
        let y = this.aktifYardim;
        for (const k of [...this.aciklar(), ...this.kelime(this.secili).k]) y = y || this.yardimAc(k, r);
        if (y && y.bedava < SON_BASAMAK) { y.b = y.bedava = SON_BASAMAK; sonuc = { kart, yardim: y }; }
      } else if (kart === 'rastgele') {
        const harita = new Set(this.dugumler.flatMap(d => Object.keys(d.uc)));
        const l = [...this.s.yazi.values()].filter(w => w.k.every(k => !harita.has(k) && this._yaygin(k)));
        if (l.length) {
          const i = this._dugum(l[Math.floor(r() * l.length)]);
          this.dugumler[i].kart = true; this.secili = i; this._tazele(); this._ilerle(); sonuc = { kart, yeni: [i] };
        }
      }
      if (sonuc) this.kartlar.splice(n, 1);
      return sonuc;
    }
    // i'ye bağlanabilecek kelimeler; varsa yalnızca açık uçlarından
    _adaylar(i) {
      const acik = this.aciklar(i);
      return [...new Set((acik.length ? acik : this.kelime(i).k).flatMap(k => this._kalan(k)))];
    }
    // En bağlantılı 12 adaydan biri: çok nadir kelime gelmesin
    _sec(l, r) {
      const puan = w => Math.min(...w.k.map(k => this.s.kanji.get(k).length)) - w.t.length * 5;
      return l.sort((a, b) => puan(b) - puan(a))[Math.floor(r() * Math.min(12, l.length))];
    }
    _yaygin(k) { return this.s.kanji.get(k).length >= 3; } // devam edilebilecek kadar yaygın kanji
  }

  const api = { Oyun, KARTLAR, PUAN, SON_BASAMAK, sozlukKur, romajidenKana, kanjileri };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiOyun = api;
})(this);
