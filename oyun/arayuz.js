(() => {
  const { Oyun, sozlukKur, PUAN, SON_BASAMAK } = KanjiOyun, { tamamla, adim } = KanjiYerlesim, $ = id => document.getElementById(id);
  const sozluk = sozlukKur(KELIMELER);
  const BASLANGIC = [...sozluk.yazi.values()].map(w => [w.k.length > 1 ? Math.min(...w.k.map(k => sozluk.kanji.get(k).length)) : 0, w.t]).sort((a, b) => b[0] - a[0]).slice(0, 20).map(x => x[1]); // en bağlantılı 20 kelime
  const RENK = { yazi: '#eceae4', soluk: '#8b8f98', cizgi: '#4a4f59', acik: '#f2b84b', kotu: '#ef6f6c', halka: '#6fb7c9', yardim: '#8fd08a' };

  // ---- kayıt ----
  const oku = (a, v) => { try { return JSON.parse(localStorage.getItem(a)) || v; } catch { return v; } };
  const yaz = (a, v) => { try { localStorage.setItem(a, JSON.stringify(v)); } catch {} };
  const bilinen = new Set(oku('kb-sinav-bilinen', []));   // tüm oyunlarda yazılan kelimeler
  const bilinmeyen = new Set(oku('kb-sinav-bilinmeyen', [])); // cevabı gösterilen kelimeler
  let oyun, konum = [];

  function basla(kayit) {
    try { oyun = new Oyun(sozluk, BASLANGIC[Math.floor(Math.random() * BASLANGIC.length)], kayit); oyun.kelime(oyun.secili); }
    catch { oyun = new Oyun(sozluk, BASLANGIC[0]); }
    konum = konumOku(kayit); isinan = konum.length; isi = 0; kamera.x = kamera.y = 0; kamera.o = 1; takip = true;
    ciz(); mesaj(kayit ? '' : 'Bu kanjilerden birini içeren başka bir kelime yaz.');
  }
  // Harita yerleşimi de saklanır: büyük harita açılışta baştan hesaplanmaz, hep aynı görünür.
  function konumOku(kayit) {
    const k = kayit ? oku('kb-sinav-konum', []) : [];
    return k.length <= oyun.dugumler.length ? k.map(([x, y]) => ({ x, y, vx: 0, vy: 0 })) : [];
  }
  const konumSakla = () => yaz('kb-sinav-konum', konum.map(p => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]));
  // Her hamlede hemen değil, kısa süre sonra bir kez yazılır; sayfa gizlenirse beklemeden.
  let saklaBekler = 0;
  const saklaIste = () => { saklaBekler ||= setTimeout(sakla, 250); };
  addEventListener('pagehide', () => { sakla(); konumSakla(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sakla(); konumSakla(); } });
  function sakla() {
    clearTimeout(saklaBekler); saklaBekler = 0;
    yaz('kb-sinav-oyun', oyun.kayit()); yaz('kb-sinav-bilinen', [...bilinen]); yaz('kb-sinav-bilinmeyen', [...bilinmeyen]);
  }

  // ---- yazılar ----
  const anlam = w => w.tr || w.en;
  function mesaj(...parcalar) { $(pencere.open && !cevapta ? 'pmesaj' : 'mesaj').replaceChildren(...parcalar); }
  const dugme = (yazi, is) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = yazi; b.onclick = is; return b; };
  const oran = k => { const l = sozluk.kanji.get(k); return `${k} ${l.filter(w => bilinen.has(w.t)).length}/${l.length}`; };

  function baslik(i) {
    const w = oyun.kelime(i), uc = oyun.dugumler[i].uc;
    $('kelime').replaceChildren(...[...w.t].map(c => { const s = document.createElement('span'); s.textContent = c; s.className = uc[c] || ''; return s; }));
    $('kelime').classList.toggle('yardim', oyun.yardimli(i));
    $('anlam').textContent = `${w.ok[0]} · ${anlam(w)}`;
  }
  function ciz() {
    baslik(oyun.secili);
    const ipuclu = oyun.bitti ? oyun.kelime(oyun.secili).k.filter(k => oyun.kalanKanji.has(k)) : oyun.aciklar(), y = oyun.aktifYardim;
    $('bilmem').replaceChildren(...[...new Set(y ? [y.k, ...ipuclu] : ipuclu)].map(k => dugme(`${k} ipucu`, () => yardimIste(k))));
    $('sayac').textContent = `${oyun.puan} puan · ${oyun.dugumler.length} / ${sozluk.yazi.size} kelime` + (oyun.halka ? ` · ${oyun.halka} halka` : '');
    kartlariCiz(); saklaIste(); uyan();
  }

  // ---- kartlar ----
  const KART = { // ad, karttaki kanji, ne işe yarar
    uc: ['Üç kelime aç', '開', 'Seçili kelimeye üç yeni kelime bağlar. Puan vermez.'],
    ipucu: ['İpucu ver', '灯', 'Bütün ipucu basamaklarını puan cezası olmadan açar.'],
    rastgele: ['Rastgele kelime', '運', 'Haritadan bağımsız, yeni bir nokta açar.'],
  };
  let kartSecili = -1;
  // Seçili kart öne çıkar; mesajın yerinde ne işe yaradığı ve onay düğmesi görünür.
  function kartSec(n) {
    kartSecili = n;
    [...$('kartlar').children].forEach((b, i) => { b.classList.toggle('secili', i === n); b.setAttribute('aria-pressed', i === n); });
    $('orta').classList.toggle('kartli', n >= 0);
    if (n >= 0) [$('kartad').textContent, , $('kartne').textContent] = KART[oyun.kartlar[n]];
  }
  $('onayla').onclick = () => kartOyna(kartSecili);
  $('kartvazgec').onclick = () => { kartSec(-1); $('girdi').focus(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing && kartSecili >= 0) { kartSec(-1); $('girdi').focus(); } });

  function kartYap(k, n, sayi) {
    const b = dugme('', () => { if (!suruklendi) kartSec(kartSecili === n ? -1 : n); }), sira = n - (sayi - 1) / 2;
    b.className = 'kart ' + k; b.style.setProperty('--sira', sira); b.style.setProperty('--uzak', Math.abs(sira));
    for (const [etiket, yazi] of [['i', KART[k][1]], ['b', KART[k][0]]]) { const e = document.createElement(etiket); e.textContent = yazi; b.append(e); }
    b.firstChild.lang = 'ja';
    b.onmousedown = e => e.preventDefault(); // yazı kutusu odağı (telefonda klavye) kaybolmasın

    // sürükle: yana bırakınca sıra değişir, haritaya bırakınca kart kullanılır
    let bas = null, suruklendi = false;
    const haritada = e => e.clientY < $('form').getBoundingClientRect().top;
    const birak = () => { bas = null; b.classList.remove('tutulan', 'hazir'); b.style.translate = ''; };
    b.onpointerdown = e => { if (e.button || bas) return; bas = [e.clientX, e.clientY, e.pointerId]; suruklendi = false; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => {
      if (!bas || e.pointerId !== bas[2]) return;
      const dx = e.clientX - bas[0], dy = e.clientY - bas[1];
      if (!suruklendi) { if (Math.hypot(dx, dy) < 6) return; suruklendi = true; kartSec(n); b.classList.add('tutulan'); }
      b.style.translate = `${dx}px ${dy}px`; b.classList.toggle('hazir', haritada(e));
    };
    b.onpointerup = e => {
      if (!bas || e.pointerId !== bas[2]) return;
      const orta = x => { const r = x.getBoundingClientRect(); return r.left + r.width / 2; }, x = orta(b);
      const yer = [...$('kartlar').children].filter(o => o !== b && orta(o) < x).length;
      birak(); if (!suruklendi) return;
      if (haritada(e)) return kartOyna(n);
      kartSec(-1);
      if (yer !== n) { oyun.kartlar.splice(yer, 0, ...oyun.kartlar.splice(n, 1)); kartlariCiz(); sakla(); }
    };
    b.onpointercancel = () => { if (!bas) return; birak(); kartSec(-1); };
    return b;
  }
  // ---- basamaklı ipucu ----
  // Sitedeki çalışma kartının aynısı, açılır pencerede. Önü: kanji + kelimesi boş cümle; cevap gösterilince arkası döner.
  const pencere = $('pencere'), yap = (etiket, ad, ...ic) => { const e = document.createElement(etiket); e.className = ad; e.append(...ic); return e; };
  let furigana = false, cevapta = false; // cevapta: kartın arkası görünüyor
  pencere.style.setProperty('--sent-scale', oku('kk.prefs', {}).fs || 1); // sitedeki cümle boyu ayarı
  // Ders cümlesi. dolu değilse kelimenin yeri vurgulu bir boşluktur.
  function cumleYap({ g, s, e }, furi, dolu) {
    const l = []; let yer = 0, isaret = null;
    for (const x of g) {
      const [yazi, oku] = typeof x === 'string' ? [x] : x, b = yer, son = yer += yazi.length;
      const parca = (i, j) => { const t = yazi.slice(i, j); return furi && oku && t === yazi ? yap('ruby', '', t, yap('rt', '', oku)) : t; };
      if (son <= s || b >= e) { l.push(parca(0)); continue; }
      const i = Math.max(0, s - b), j = Math.min(yazi.length, e - b);
      l.push(yazi.slice(0, i));
      if (!isaret) l.push(isaret = yap('mark', dolu ? '' : 'bos'));
      if (dolu) isaret.append(parca(i, j));
      l.push(yazi.slice(j));
    }
    if (!dolu) { isaret.style.width = `${e - s + .2}em`; isaret.setAttribute('aria-label', 'boşluk'); }
    return l;
  }
  // Açık pencere ve özet, telefonun geri tuşuyla kapanır (sayfadan çıkılmaz).
  let katman = false, atla = 0;
  const katmanAc = () => { if (!katman) { katman = true; history.pushState({ katman: 1 }, ''); } };
  const katmanKapat = () => { if (katman) { katman = false; atla++; history.back(); } };
  addEventListener('popstate', () => {
    if (atla) { atla--; if (katman) history.pushState({ katman: 1 }, ''); return; }
    if (!katman) return;
    if (kilit) return history.pushState({ katman: 1 }, '');
    katman = false;
    if (pencere.open) pencere.close(); else if (nasil.open) nasil.close(); else izleBitir();
  });
  const nasil = $('nasil');
  const nasilAc = () => { if (kilit || nasil.open) return; kartSec(-1); nasil.showModal(); katmanAc(); };
  $('nasildugme').onclick = nasilAc;
  $('nasilkapat').onclick = () => nasil.close();
  nasil.onclick = e => { if (e.target === nasil) nasil.close(); };
  nasil.onclose = () => { katmanKapat(); $('girdi').focus(); };
  const buyuk = (yazi, alt, is, ad = '') => { const b = dugme(yazi, () => { if (!kilit) is(); }); b.className = 'big ' + ad; if (alt) b.append(yap('small', '', alt)); return b; };
  // b: kart açılışında gösterilecek basamak (düğmesiz)
  function yardimCiz(b) {
    const y = oyun.aktifYardim; if (!pencere.open || cevapta || !y) return;
    const w = sozluk.yazi.get(y.t), hece = [...w.ok[0]], acik = b || y.b;
    const ja = dugme('', () => { furigana = !furigana; yardimCiz(b); $('pgirdi').focus(); }); ja.className = 'ja'; ja.lang = 'ja'; ja.title = 'Furigana aç / kapat';
    ja.append(...cumleYap(w.cumle, furigana));
    const kanji = yap('div', 'bigword', y.k), l = [yap('div', 'no', y.tekrar ? 'Tekrar: bu kelimeyi hatırlıyor musun?' : 'Bu kanjiyle hangi kelime?'), kanji, ja]; kanji.lang = 'ja';
    if (acik >= 2) l.push(yap('div', 'tr', w.cumle.t));
    if (acik >= 3) l.push(yap('div', 'reading', acik >= 4 ? w.ok[0] : hece[0] + '＿'.repeat(hece.length - 1)));
    else l.push(yap('div', 'no', 'cümleye dokun: furigana'));
    $('pust').replaceChildren(...l); $('pform').hidden = false;
    const ad = ['', 'Türkçesi', 'İlk hece', 'Okunuş'][acik];
    $('pcubuk').replaceChildren(...(b ? [] : [
      ...(ad ? [buyuk(ad, acik < y.bedava ? 'ücretsiz' : `−${PUAN.basamak} puan`, () => { oyun.yardimIlerle(); ciz(); $('pgirdi').focus(); })] : []),
      buyuk('Cevabı göster', 'puan yok', cevapGoster, 'reveal')]));
  }
  function pencereAc() {
    if (!oyun.aktifYardim) return;
    cevapta = false; $('pgirdi').value = ''; $('pmesaj').replaceChildren();
    if (!pencere.open) { pencere.showModal(); katmanAc(); }
    yardimCiz(); $('pgirdi').focus();
  }
  $('pform').onsubmit = e => { e.preventDefault(); dene($('pgirdi').value); };
  $('pkapat').onclick = () => { if (!kilit) pencere.close(); };
  pencere.oncancel = e => { if (kilit) e.preventDefault(); };
  pencere.onclick = e => { if (e.target === pencere && !kilit) pencere.close(); }; // dışına dokununca
  pencere.onclose = () => {
    if (pencere.open) return;
    katmanKapat(); $('girdi').focus();
    if (cevapta) { cevapta = false; bittiMi(); }
  };
  function yardimIste(k) {
    if (kilit || !oyun.yardimAc(k)) return;
    ciz(); mesaj(''); pencereAc();
  }
  function cevapGoster() {
    const r = oyun.cevap(); if (!r) return;
    const w = r.w; bilinmeyen.add(w.t); cevapta = true; takip = true; ciz(); $('mesaj').replaceChildren(); $('pmesaj').replaceChildren();
    const ja = yap('div', 'ja', ...cumleYap(w.cumle, true, true)), kelime = yap('div', 'bigword', w.t), okunus = yap('div', 'reading', w.ok[0]);
    ja.lang = kelime.lang = okunus.lang = 'ja';
    $('pust').replaceChildren(kelime, okunus, yap('div', 'meaning', anlam(w)), yap('div', 'ex', ja, yap('div', 'tr', w.cumle.t)), yap('div', 'no', r.sorulacak ? 'Birazdan yeniden sorulacak.' : ''));
    $('pform').hidden = true;
    const devam = buyuk('Devam', '', () => pencere.close(), 'reveal'); $('pcubuk').replaceChildren(devam); devam.focus();
  }

  let cizilenKartlar = null;
  function kartlariCiz() {
    const dizi = oyun.kartlar.join(); // değişmediyse yeniden kurma: canlandırma baştan oynamasın, sürüklenen kart kopmasın
    if (dizi !== cizilenKartlar) { cizilenKartlar = dizi; $('kartlar').replaceChildren(...oyun.kartlar.map((k, n, l) => kartYap(k, n, l.length))); }
    kartSec(kartSecili < oyun.kartlar.length ? kartSecili : -1);
    yardimCiz();
  }
  // ---- kart açılışı: sonuç yavaş yavaş görünür, bu sırada oyun kilitlidir. Oyun baştan kaydedilir; sayfa kapansa da kaybolmaz. ----
  const ACILIS = 1600, IPUCU = 700; // kelime başına ve ipucu parçası başına süre (ms)
  let kilit = false, acilan = -1, acilanBas = 0; // acilan: şu an beliren kelime; ondan sonrakiler henüz görünmez
  const bekle = ms => new Promise(r => setTimeout(r, ms));
  function kilitle(k) { kilit = k; document.body.classList.toggle('kilitli', k); $('girdi').readOnly = $('pgirdi').readOnly = k; }
  addEventListener('keydown', e => { if (kilit) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  async function kelimeleriAc(yeni) {
    kilitle(true); takip = true; kartlariCiz(); sakla(); $('bilmem').replaceChildren();
    for (const [n, i] of yeni.entries()) {
      acilan = i; acilanBas = performance.now(); isit();
      mesaj(yeni.length > 1 ? `Kelimeler açılıyor… ${n + 1}/${yeni.length}` : 'Yeni bir nokta açılıyor…');
      await bekle(ACILIS * .4); baslik(i); await bekle(ACILIS * .6);
    }
    acilan = -1; kilitle(false);
  }
  async function ipucuAc() {
    kilitle(true); ciz(); pencereAc();
    for (let b = 1; b <= SON_BASAMAK; b++) { yardimCiz(b); await bekle(IPUCU); }
    kilitle(false); yardimCiz();
  }
  async function kartOyna(n) {
    if (kilit) return;
    kartSec(-1);
    const r = oyun.kartOyna(n);
    if (!r) mesaj('Bu kart burada işe yaramıyor, destede kaldı.');
    else {
      if (r.yeni) await kelimeleriAc(r.yeni); else await ipucuAc();
      takip = true; ciz();
      const ad = i => `${oyun.kelime(i).t} (${oyun.kelime(i).ok[0]})`;
      mesaj(r.kart === 'uc' ? `Açıldı: ${r.yeni.map(ad).join(', ')}` : r.kart === 'rastgele' ? 'Yeni bir nokta açıldı. Buradan devam et.' : '');
      bittiMi();
    }
    $(pencere.open ? 'pgirdi' : 'girdi').focus();
  }

  function ozet() {
    if (kilit) return;
    kartSec(-1);
    const kanji = new Set(oyun.dugumler.flatMap(d => Object.keys(d.uc)));
    const acik = oyun.dugumler.reduce((n, _, i) => n + oyun.aciklar(i).length, 0);
    izleBasla(`${oyun.puan} puan. Bu oyun: ${oyun.dugumler.filter(d => !d.kart && !d.ada).length - 1} kelime buldun, ${kanji.size} kanji, ${oyun.halka} halka, ${acik} açık uç. Toplam bildiğin: ${bilinen.size} kelime.`
      + (bilinmeyen.size ? ` Takıldıkların: ${[...bilinmeyen].slice(-12).join(' ')}` : ''));
  }

  // ---- tekrar izleme: harita ilk kelimeden başlayıp sırayla yeniden kurulur. Oyunu değiştirmez. ----
  let izle = null; // { n: görünen kelime sayısı, p: sonuncunun çizilme oranı, bas, sure, kamera, takip }
  function izleBasla(yazi) {
    if (yazi) $('izleozet').textContent = yazi;
    const eski = izle || { kamera: { ...kamera }, takip };
    izle = { kamera: eski.kamera, takip: eski.takip, n: 1, p: 0, bas: performance.now(), sure: Math.max(150, Math.min(800, 15000 / oyun.dugumler.length)) };
    document.body.classList.add('izleme');
    izleKamera(1); iste(); katmanAc(); $('izlebitir').focus();
  }
  function izleBitir() {
    if (!izle) return;
    katmanKapat(); Object.assign(kamera, izle.kamera); takip = izle.takip; izle = null;
    document.body.classList.remove('izleme'); uyan(); $('girdi').focus();
  }
  function izleKare(t) {
    const son = oyun.dugumler.length, adim = Math.max(0, t - izle.bas) / izle.sure;
    izle.n = Math.min(son, Math.floor(adim) + 1);
    izle.p = Math.min(1, (adim - izle.n + 1) * 1.6);
    const w = oyun.kelime(izle.n - 1);
    $('izlekelime').textContent = `${izle.n}/${son} · ${w.t} (${w.ok[0]})`;
    izleKamera(.1); resim();
    return adim < son + 1500 / izle.sure; // sonda kamera otursun
  }
  // görünen kelimelerin hepsini ekrana sığdır
  function izleKamera(hiz) {
    const l = konum.slice(0, izle.n), xs = l.map(p => p.x), ys = l.map(p => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const o = Math.min(1.3, W / (x1 - x0 + 140), Math.max(100, H - altBoy - 50) / (y1 - y0 + 90));
    kamera.x += ((x0 + x1) / 2 - kamera.x) * hiz; kamera.y += ((y0 + y1) / 2 + 8 - kamera.y) * hiz; kamera.o += (o - kamera.o) * hiz;
  }
  $('izletekrar').onclick = () => izleBasla();
  $('izlebitir').onclick = izleBitir;
  addEventListener('keydown', e => { if (izle && e.key === 'Escape') izleBitir(); });

  const NEDEN = {
    bos: () => '', yok: () => 'Sınav kelimeleri arasında yok.',
    ortak: k => `${k ? k + ': ' : ''}Ortak kanji yok.`, kullanildi: k => `${k} zaten haritada.`, gosterildi: k => `${k} az önce gösterildi. Başka bir tane bul; bu birazdan yeniden sorulacak.`,
  };
  function dene(g) {
    if (kilit || !g.trim()) return; // boş Enter (ör. ikinci basış) son mesajı silmesin
    kartSec(-1);
    const onceki = oyun.kelime(oyun.secili), r = oyun.dene(g);
    if (r.tur === 'hata') { $(pencere.open ? 'pgirdi' : 'girdi').select(); return mesaj(NEDEN[r.neden](r.kelime)); }
    if (r.tur === 'sec') return mesaj('Hangisi? ', ...r.secenekler.map(t => dugme(t, () => { dene(t); $('girdi').focus(); })));
    const w = oyun.kelime(r.i), ortak = w.k.filter(k => onceki.k.includes(k));
    bilinen.add(w.t); bilinmeyen.delete(w.t);
    const kart = oyun.kartDus();
    pencere.close(); $('girdi').value = ''; takip = true; ciz();
    // Kelime üstte zaten yazıyor; yalnızca seçim başka kelimeye atladıysa burada da göster.
    mesaj((oyun.secili === r.i ? '' : `${w.t} (${w.ok[0]}): ${anlam(w)}. `) + `+${r.puan.kelime}${r.puan.ceza ? ` (ipucu −${r.puan.ceza})` : ''}${r.puan.tekrar ? ' · Bu kez hatırladın!' : ''}` + (r.halka ? ` · ${r.halka} ek bağlantı +${r.puan.halka}` : '') + ` · Bildiğin: ${ortak.map(oran).join(', ')}` + (kart ? ` · Yeni kart: ${KART[kart][0]}` : ''));
    if (kart) $('kartlar').lastChild.classList.add('yeni');
    bittiMi();
  }
  // her hamleden sonra: sırası gelen kelimeyi yeniden sor; açık uç kalmadıysa oyunu sürdür
  function bittiMi() {
    let r = oyun.tekrarSor() && { tur: 'tekrar' };
    if (!r) {
      if (!oyun.bitti) return;
      r = oyun.devam();
      if (!r) { $('mesaj').append(' Bağlanabilecek sınav kelimesi kalmadı! ', dugme('özet', ozet)); return; }
    }
    const eski = [...$('mesaj').childNodes]; takip = true; ciz();
    const bos = !$('mesaj').textContent;
    mesaj(...eski, { ada: ' · Bu parça bitti, yeni bir ada açıldı.', geri: ' · Burada hâlâ sınav kelimesi var.', tekrar: ' · Tekrar zamanı!' }[r.tur].slice(bos ? 3 : 0));
    // önce kazanılan puan görünsün, sonra tekrar kartı açılsın
    if (r.tur === 'tekrar') setTimeout(() => { if (oyun.aktifYardim?.tekrar && !pencere.open && !kilit && !izle && !$('girdi').value) pencereAc(); }, 1200);
  }

  $('form').onsubmit = e => { e.preventDefault(); dene($('girdi').value); };
  // Japonca klavye: yazıyı onaylayan Enter göndermez. Ama onaylanan yazı buraya uyan bir kelimeyse ve daha uzun bir
  // kelimenin başı değilse ikinci Enter'ı beklemeden gönderilir. Basılı tutulan Enter bir kez sayılır.
  const dokunmatik = matchMedia('(pointer: coarse)');
  function tamKelime(g) {
    if (!g || new Oyun(sozluk, null, JSON.parse(JSON.stringify(oyun.kayit()))).dene(g).tur !== 'eklendi') return false;
    const benim = oyun.kelime(oyun.secili).k, var_ = new Set(oyun.dugumler.map(d => d.t)), uzun = x => x.length > g.length && x.startsWith(g);
    return ![...sozluk.yazi.values()].some(w => !var_.has(w.t) && w.k.some(k => benim.includes(k)) && (uzun(w.t) || w.ok.some(uzun)));
  }
  for (const id of ['girdi', 'pgirdi']) {
    const kutu = $(id); let onay = false;
    kutu.addEventListener('keydown', e => {
      if (e.key !== 'Enter') { if (e.keyCode !== 229) onay = false; return; }
      if (e.isComposing || e.keyCode === 229) { onay = e.isComposing; e.preventDefault(); e.stopPropagation(); }
      else if (e.repeat) e.preventDefault();
    });
    kutu.addEventListener('compositionend', () => {
      const gonder = onay || dokunmatik.matches; onay = false;
      if (gonder) setTimeout(() => { if (document.activeElement === kutu && !kilit && tamKelime(kutu.value.trim())) dene(kutu.value); });
    });
  }
  addEventListener('keydown', e => { if (e.key === 'Enter' && e.repeat && e.target.closest?.('button')) e.preventDefault(); });
  $('ozetdugme').onclick = ozet;
  $('yeni').onclick = () => { // iki tıkla: yanlışlıkla haritayı silmesin
    if (kilit) return;
    kartSec(-1);
    if (oyun.dugumler.length < 3) return basla();
    mesaj('Bu harita silinsin mi? ', dugme('evet, yeni oyun', () => { basla(); $('girdi').focus(); }), dugme('vazgeç', () => mesaj('')));
  };

  // ---- harita ----
  const tuval = $('harita'), c = tuval.getContext('2d'), kamera = { x: 0, y: 0, o: 1 };
  let takip = true, isi = 0, isinan = -1; // isi: yerleşim hareketi; isinan: en son kaç kelimeyle ısındı
  let W = innerWidth, H = innerHeight, ustBos = 0, altBoy = 0; // haritanın ölçüleri; çizerken sayfa ölçülmez (takılma yapar)
  function boy() {
    const d = devicePixelRatio || 1, q = tuval.getBoundingClientRect(); W = q.width; H = q.height; ustBos = q.top; altBoy = $('alt').offsetHeight;
    const w = Math.round(W * d), h = Math.round(H * d);
    if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; resim(); } // boyut değişince tuval silinir: hemen çiz
    iste();
  }
  // Klavye açılınca görünen alan küçülür: yazı alanı klavyenin üstünde kalır, yer azsa sıkışık düzene geçilir.
  function gorunenAlan() {
    const v = window.visualViewport, buyuk_ = !v || v.scale > 1.01, vt = buyuk_ ? 0 : Math.max(0, Math.round(v.offsetTop));
    const vb = buyuk_ ? 0 : Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)), k = document.documentElement.style;
    k.setProperty('--vt', `${vt}px`); k.setProperty('--vb', `${vb}px`); k.setProperty('--gh', `${innerHeight - vt - vb}px`);
    document.body.classList.toggle('kisa', innerHeight - vt - vb < 620); boy();
  }
  const merkezY = () => (H - altBoy + 50) / 2;
  // Tek çizim döngüsü: kim isterse istesin karede bir kez çizilir.
  let bekleyenKare = 0;
  const iste = () => { bekleyenKare ||= requestAnimationFrame(kare); };
  const isit = () => { isi = 1; iste(); };
  // Harita yalnızca kelime sayısı değişince yeniden yerleşir; seçimde yalnızca kamera kayar.
  function uyan() { if (isinan !== oyun.dugumler.length) { isinan = oyun.dugumler.length; isi = 1; } iste(); }

  function kare(t) {
    bekleyenKare = 0;
    const sayi = acilan < 0 ? oyun.dugumler.length : acilan + 1, baglar = oyun.baglar.filter(b => Math.max(b.a, b.b) < sayi);
    tamamla(konum, baglar, sayi);
    if (izle) { if (izleKare(t)) iste(); return; }
    let surer = acilan >= 0;
    if (isi > .02) { adim(konum, baglar, isi); isi *= konum.length > 100 ? .97 : .985; surer = true; if (isi <= .02) konumSakla(); }
    if (takip) {
      const s = konum[acilan < 0 ? oyun.secili : acilan], dx = s.x - kamera.x, dy = s.y - kamera.y;
      if (Math.hypot(dx, dy) > .3) { kamera.x += dx * .12; kamera.y += dy * .12; surer = true; }
    }
    resim(); if (surer) iste();
  }
  const sakin = matchMedia('(prefers-reduced-motion: reduce)');
  const enler = new Map(); // harf genişliği her karede yeniden ölçülmesin (c.font ayarlıyken çağrılır)
  const harfEni = (h, b) => { const a = b + h; let e = enler.get(a); if (e === undefined) enler.set(a, e = c.measureText(h).width); return e; };
  function resim() {
    // son: çizilen son kelimenin sırası, one: öne çıkan, oranP: son kelimenin çizgisi ne kadar uzadı
    const son = izle ? izle.n - 1 : acilan < 0 ? konum.length - 1 : Math.min(acilan, konum.length - 1), sirali = izle || acilan >= 0;
    const one = sirali ? son : oyun.secili, oranP = izle ? izle.p : acilan < 0 || sakin.matches ? 1 : Math.min(1, (performance.now() - acilanBas) / (ACILIS * .4));
    const d = devicePixelRatio || 1, o = kamera.o;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W + 1, H + 1);
    c.setTransform(d * o, 0, 0, d * o, d * (W / 2 - kamera.x * o), d * (merkezY() - kamera.y * o));
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const yarimX = W / 2 / o + 90, ustY = kamera.y - merkezY() / o - 50, altY = kamera.y + (H - merkezY()) / o + 50; // ekran dışı çizilmez
    // halkalar: altta, soluk, sade çizgi. Kanjisi yalnızca uçlarından biri seçiliyken yazar.
    for (const { a, b, k, halka } of [...oyun.baglar].sort((x, y) => y.halka - x.halka)) {
      const yeni = Math.max(a, b);
      if (yeni > son) continue;
      const goster = !halka || a === one || b === one;
      const p = konum[a === yeni ? b : a], q = { ...konum[yeni] };
      if (sirali && yeni === one) { q.x = p.x + (q.x - p.x) * oranP; q.y = p.y + (q.y - p.y) * oranP; } // çizgi uzayarak gelir
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      c.strokeStyle = halka ? RENK.halka : RENK.cizgi; c.lineWidth = halka ? 1 : 1.2; c.globalAlpha = goster ? 1 : .35;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); c.globalAlpha = 1;
      if (!goster || (sirali && yeni === one && oranP < 1)) continue;
      c.font = '12px "Noto Sans CJK JP","Noto Sans JP",sans-serif';
      c.fillStyle = '#14161a'; c.fillRect(mx - 8, my - 8, 16, 16);
      c.fillStyle = halka ? RENK.halka : RENK.soluk; c.fillText(k, mx, my);
    }
    oyun.dugumler.forEach((n, i) => {
      if (i > son || (sirali && i === son && i && oranP < 1)) return;
      const p = konum[i]; if (Math.abs(p.x - kamera.x) > yarimX || p.y < ustY || p.y > altY) return;
      const secili = i === one, acik = !izle && oyun.aciklar(i).length, yardim = oyun.yardimli(i);
      c.fillStyle = yardim ? RENK.yardim : secili ? RENK.yazi : acik ? RENK.acik : RENK.soluk;
      c.beginPath(); c.arc(p.x, p.y, secili ? 7 : 4.5, 0, 7); c.fill();
      if (secili) { c.strokeStyle = RENK.yazi; c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, 12, 0, 7); c.stroke(); }
      c.font = `${secili ? 19 : 16}px "Noto Sans CJK JP","Noto Sans JP",sans-serif`;
      const harf = [...n.t], en = harf.map(h => harfEni(h, secili ? 19 : 16)); let x = p.x - en.reduce((a, b) => a + b) / 2;
      // önce zemin renginde kalın kenar: yazı çizgilerle ve komşu yazılarla iç içe geçmesin
      c.strokeStyle = '#14161a'; c.lineWidth = 5; let kx = x; harf.forEach((h, j) => { c.strokeText(h, kx + en[j] / 2, p.y + (secili ? 27 : 19)); kx += en[j]; });
      harf.forEach((h, j) => {
        c.fillStyle = !izle && n.uc[h] === 'acik' ? RENK.acik : !izle && n.uc[h] === 'bilinmedi' ? RENK.kotu : yardim ? RENK.yardim : secili ? RENK.yazi : RENK.soluk;
        c.fillText(h, x + en[j] / 2, p.y + (secili ? 27 : 19)); x += en[j];
      });
    });
  }

  function git(i) { oyun.sec(i); takip = true; ciz(); mesaj(`Bildiğin: ${oyun.kelime(i).k.map(oran).join(', ')}`); }

  // yön tuşları: o yöndeki en yakın kelimeye geç. Kutuda yazı varken tuşlar imlece / IME'ye kalır.
  const YON = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener('keydown', e => {
    const y = YON[e.key];
    if (!y || izle || pencere.open || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || $('girdi').value) return;
    e.preventDefault();
    const s = konum[oyun.secili]; let en = Infinity, hedef = -1;
    konum.forEach((p, i) => {
      const dx = p.x - s.x, dy = p.y - s.y, ileri = dx * y[0] + dy * y[1], yan = Math.abs(dx * y[1] + dy * y[0]);
      if (i === oyun.secili || ileri <= 0 || yan > ileri * 1.5) return;
      const puan = ileri + yan; if (puan < en) { en = puan; hedef = i; }
    });
    if (hedef >= 0) { git(hedef); $('girdi').focus(); }
  });

  // sürükle: kaydır, tıkla: kelime seç, tekerlek / iki parmak: yakınlaş
  const parmak = new Map(); let oynadi = 0;
  const yakinlas = (k, ex, ey) => {
    const o = Math.min(3, Math.max(.15, kamera.o * k)), dx = ex - W / 2, dy = ey - ustBos - merkezY();
    if (!takip) { kamera.x += dx / kamera.o - dx / o; kamera.y += dy / kamera.o - dy / o; }
    kamera.o = o; iste();
  };
  tuval.onmousedown = e => e.preventDefault(); // dokununca yazı kutusu bırakılmasın
  tuval.onpointerdown = e => { if (!parmak.size) oynadi = 0; parmak.set(e.pointerId, [e.clientX, e.clientY]); tuval.setPointerCapture(e.pointerId); };
  tuval.onpointermove = e => {
    const p = parmak.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; oynadi += Math.hypot(dx, dy);
    if (parmak.size === 2) {
      const q = [...parmak].find(([id]) => id !== e.pointerId)[1];
      yakinlas(Math.hypot(e.clientX - q[0], e.clientY - q[1]) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1), q[0], q[1]);
    } else if (oynadi > 5) { takip = false; kamera.x -= dx / kamera.o; kamera.y -= dy / kamera.o; iste(); }
    parmak.set(e.pointerId, [e.clientX, e.clientY]);
  };
  tuval.onpointercancel = e => parmak.delete(e.pointerId);
  tuval.onpointerup = e => {
    parmak.delete(e.pointerId); if (oynadi > 5) return;
    const x = (e.clientX - W / 2) / kamera.o + kamera.x, y = (e.clientY - ustBos - merkezY()) / kamera.o + kamera.y;
    let en = 34 / Math.min(1, kamera.o), hedef = -1;
    konum.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y + 10 - y); if (d < en) { en = d; hedef = i; } });
    if (hedef >= 0) git(hedef);
    if (hedef >= 0 || e.pointerType === 'mouse') $('girdi').focus(); // boşluğa dokunmak telefonda klavye açmasın
  };
  tuval.addEventListener('wheel', e => { e.preventDefault(); yakinlas(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
  addEventListener('resize', gorunenAlan);
  window.visualViewport?.addEventListener('resize', gorunenAlan); window.visualViewport?.addEventListener('scroll', gorunenAlan);
  new ResizeObserver(() => { const y = $('alt').offsetHeight; if (y !== altBoy) { altBoy = y; iste(); } }).observe($('alt'));

  basla(oku('kb-sinav-oyun', null)); gorunenAlan(); $('girdi').focus(); bittiMi(); // cevap kartı açıkken sayfa kapandıysa oyun kaldığı yerden sürsün
  if (!oku('kb-sinav-nasil', 0)) { yaz('kb-sinav-nasil', 1); if (oyun.dugumler.length < 2) nasilAc(); } // ilk açılışta bir kez
})();
