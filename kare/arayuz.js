(() => {
  const { Oyun, sozlukKur, sinavSozluk, renkler, bilinenler, BILINEN, SEVIYE, SURE, TUR, ZAYIF, GERI_GUC, BEN, BOT } = KanjiKare, $ = id => document.getElementById(id);
  const dokunmatik = matchMedia('(pointer: coarse)');
  const oku = (a, v) => { try { return JSON.parse(localStorage.getItem(a)) ?? v; } catch { return v; } };
  const yaz = (a, v) => { try { localStorage.setItem(a, JSON.stringify(v)); } catch {} };

  // Bütün desteler ve bu tarayıcıdaki kişisel desteler; sitedeki "Sınav için" ayarı açıksa yalnızca sınav kelimeleri
  // KARE_SOZLUK (tools/build_kare.js): kelime, okunuş, anlam, sınav (1: destede ve sınavda, 2: yalnız sınavda)
  function kelimeHavuzu() {
    const { desteler, kelimeler } = KARE_SOZLUK, var_ = new Set(desteler);
    if (oku('kk.prefs', {}).exam) return kelimeler.filter(w => w[3]);
    return [...kelimeler.filter(w => w[3] !== 2), ...oku('kk.userdecks', []).filter(d => d?.id && !var_.has(d.id) && Array.isArray(d.words)).flatMap(d => d.words)];
  }
  // Her oyunun başında yeniden okunur: kart çalışınca ya da JSON yükleyince bir sonraki oyun yeni renklere göre kurulur
  const sozlukOku = () => sozlukKur(kelimeHavuzu(), renkler(oku('kk.sessions', {})));
  // Sınav modu: yalnız Kanji in Context destelerinin sınav kelimeleri, iyi bilinenler (oyunun başındaki kayda göre) yazılmaz
  let sinav = oku('kare-sinav', false) === true, bilinen = new Set(); // bilinen: süren sınav oyununda yazılmayanlar, 'kelime|okunuş'
  const sinavKelimeler = () => KARE_SOZLUK.sinav.map(i => KARE_SOZLUK.kelimeler[i]);
  const sinavBilinen = () => { const b = bilinenler(oku('kk.sessions', {})); return new Set(sinavKelimeler().map(w => `${w[0]}|${w[1]}`).filter(k => b.has(k))); };
  const sinavOku = () => sinavSozluk(sozlukKur(KARE_SOZLUK.kelimeler.filter(w => w[3] !== 2)), sinavKelimeler(), bilinen, renkler(oku('kk.sessions', {})));
  let oyun = null, sec = -1, adaylar = [], kalan = SURE, botaKalan = 0, durum = 'giris', son = 0; // durum: giris | oyun | durdu | bitti; adaylar: yazılan kelimenin uyduğu kareler (birden çoksa oyuncu seçer)
  let seviye = oku('kare-seviye', 'orta'); if (seviye !== 'yok' && !SEVIYE[seviye]) seviye = 'orta'; // 'yok': botsuz
  let mod = oku('kare-mod', 'sure'); if (mod !== 'sira') mod = 'sure'; // sure: 3 dakika, sıra beklenmez | sira: iki taraf sırayla TUR hamle
  let tur = 1, sira = BEN; // yalnız sıralı modda
  const el = (ad, ozellik = {}, ...ic) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...ic); return e; };
  const renk = t => oyun?.s.yazi.get(t)?.renk || '';

  // ---- tahta ----
  const kutular = Array.from({ length: 25 }, (_, i) => {
    const b = el('button', { type: 'button', lang: 'ja' }, el('span', {}, el('i'), el('small')), el('em'), el('u'));
    b.onmousedown = e => e.preventDefault(); // kareden kareye geçerken klavye kapanıp açılmasın
    b.onclick = () => kareSec(i); b.onanimationend = () => b.classList.remove('yeni'); return b;
  });
  $('tahta').prepend(...kutular);
  function ciz() {
    const bitik = durum === 'bitti';
    kutular.forEach((b, i) => {
      const q = oyun.kareler[i], gor = bitik || oyun.gorur(BEN, i), al = !bitik && oyun.alabilir(BEN, i), g = [oyun.guc(BEN, i), oyun.guc(BOT, i)], w = gor && q.sahip && q.kelimeler.findLast(x => x.kim === q.sahip)?.w.t || '';
      b.className = ['kare', q.sahip, al && 'al', (i === sec || adaylar.includes(i)) && 'sec', b.classList.contains('yeni') && 'yeni', !gor && 'gizli'].filter(Boolean).join(' ');
      b.querySelector('i').textContent = gor ? q.k : ''; const k = b.querySelector('small'); k.textContent = w; k.style.setProperty('--n', [...w].length || 1);
      b.querySelector('em').textContent = !gor || !(g[0] + g[1]) ? '' : g[0] === g[1] ? `${g[0]}=${g[1]}` : Math.max(...g);
      const geri = !bitik && gor && oyun.geriBekleyen(i); b.querySelector('u').textContent = geri ? `+${GERI_GUC}` : '';
      b.setAttribute('aria-label', gor ? `${q.k}, ${q.sahip === BEN ? 'senin' : q.sahip === BOT ? 'botun' : 'boş'}${g[0] + g[1] ? `, sen ${g[0]}, bot ${g[1]}` : ''}${al ? ', alabilirsin' : ''}${geri ? ', geri gelen kelime var' : ''}` : 'kapalı'); b.setAttribute('aria-pressed', i === sec);
    });
    $('bensayi').textContent = oyun.sayi(BEN); $('botsayi').textContent = oyun.sayi(BOT);
    $('hedef').hidden = sec < 0; if (sec >= 0) $('hedef').textContent = oyun.kareler[sec].k;
    $('girdi').placeholder = sec >= 0 ? 'bu kanjiyle kelime yaz' : 'kelime yaz ya da kare seç';
    $('mesaj').textContent = bitik ? '' : satir(); kelimeCiz();
  }
  // Yazılan kelimeler, yenisi önce: seçili karede geçenler, seçim yoksa oyundakilerin hepsi (botun gizli karelere yazdıkları görünmez)
  const yaziKutu = w => { const b = el('b', { lang: 'ja' }, el('ruby', {}, w.t, el('rt', { textContent: w.ok[0] }))); if (Math.max([...w.t].length * 2, [...w.ok[0]].length) > 9) b.className = 'uzun'; return b; };
  // Geri gelen kelimenin yalnız anlamı ve biçimi görünür: yazısını oyuncu hatırlasın. Kanjisinin karesi açılınca o kanji de yazılır.
  function geriCiz() {
    const l = sec >= 0 || durum === 'bitti' ? [] : [...oyun.geri].filter(([w]) => !oyun.yazdi(BEN, w)); $('geriler').hidden = !l.length;
    $('geriler').lastElementChild.replaceChildren(...l.map(([w, g]) => { const gor = oyun.kareler.some((q, i) => q.k === g.k && oyun.gorur(BEN, i)); return el('li', {}, el('b', { lang: 'ja', textContent: [...w.t].map(c => w.k.includes(c) && !(gor && c === g.k) ? '□' : c).join('') }), el('span', { textContent: w.anlam }), el('em', { textContent: `+${GERI_GUC}` })); }));
    return l.length;
  }
  function kelimeCiz() {
    const l = sec >= 0 ? oyun.kareler[sec].kelimeler : oyun.hamleler.filter(h => h.kim === BEN || durum === 'bitti' || oyun.gorur(BEN, h.i)), yer = $('karede').scrollTop;
    $('kelimebaslik').textContent = sec >= 0 ? `${oyun.kareler[sec].k} · sen ${oyun.guc(BEN, sec)}, bot ${oyun.guc(BOT, sec)}` : 'Yazılan kelimeler'; $('kelimeler').hidden = !geriCiz() && sec < 0 && !l.length && !genis.matches; $('kelimebaslik').hidden = $('karede').hidden = sec < 0 && !l.length && !genis.matches; // yanda hep durur, yoksa tahta sebepsiz solda kalır
    $('karede').replaceChildren(...[...l].reverse().map(({ w, kim, guc }) => el('li', {}, yaziKutu(w), el('span', { textContent: w.anlam }), el('em', { className: kim, textContent: `${kim === BEN ? 'sen' : 'bot'} +${guc}` })))); $('karede').scrollTop = yer;
  }
  function parla(i) { const b = kutular[i]; b.classList.remove('yeni'); void b.offsetWidth; b.classList.add('yeni'); }
  // Yazı kutusunun altındaki satır: seçili karenin o anki durumu. Kalıcıdır, bot kareye yazınca da güncellenir.
  function satir() {
    if (adaylar.length) return 'Birden çok kareye uyuyor. Birine dokun.';
    if (sec < 0) return '';
    const a = oyun.guc(BEN, sec), b = oyun.guc(BOT, sec), geri = oyun.geriBekleyen(sec);
    return geri ? `Geri gelen kelime: “${geri.anlam}”. Yazarsan +${GERI_GUC}.` : oyun.kareler[sec].sahip === BEN ? `Senin karen, gücü ${a}. Yazarsan güçlenir.` : a + b ? `Sen ${a}, bot ${b}. Almak için ${b - a + 1} güç yaz.` : 'Boş kare. Her kelime alır.';
  }
  // Oyuncunun yaptığının sonucu tahtanın üstünde belirir, kendiliğinden gider; dokunmayı engellemez ve ilgili kareyi (i) örtmez.
  // Botun hamlesi üst satırda (haber).
  let cikanSaat = 0;
  const cikanKapat = () => { clearTimeout(cikanSaat); $('cikan').className = ''; };
  function mesaj(m, tur_ = '', i = sec, w = null) {
    const c = $('cikan'); cikanKapat(); c.replaceChildren(el('strong', {}, m), ...(w ? [el('span', {}, yaziKutu(w), w.anlam)] : []));
    void c.offsetWidth; c.className = ['acik', tur_, i >= 15 && 'yukari'].filter(Boolean).join(' '); // offsetWidth: aynı mesaj üst üste gelirse yeniden belirsin
    $('yazi').classList.toggle('kotu', tur_ === 'kotu'); cikanSaat = setTimeout(cikanKapat, w ? 3500 : 2800);
  }
  const haber = m => { $('haber').textContent = m; };

  function kareSec(i) {
    if (durum === 'bitti') { sec = sec === i ? -1 : i; return ciz(); }
    if (durum !== 'oyun') return;
    cikanKapat(); const g = $('girdi').value.trim();
    // önce kelimeyi yazıp sonra kareye dokunan: hamle hemen oynanır
    if (sec < 0 && g && oyun.yazilir(BEN, i) && !oyun.bak(BEN, i, g).neden) return oyna(i, g);
    if (!oyun.yazilir(BEN, i)) return mesaj('Bu kare kapalı. Karelerine değince açılır.', '', i); // yazılan silinmez, seçim bozulmaz
    const degisti = i !== sec; if (degisti) kutuBosalt();
    adaylar = []; sec = degisti ? i : -1; ciz(); $('girdi').focus({ preventScroll: true });
  }

  // ---- kelime yazma ----
  function oyna(i, g) {
    if (mod === 'sira' && sira !== BEN) return mesaj('Sıra botta.');
    const r = oyun.yaz(BEN, i, g), k = oyun.kareler[i].k;
    if (r.neden) {
      mesaj({ uzak: 'Bu kare artık sana değmiyor.', yok: 'Bu kelime destelerde yok.', kanji: `${r.w?.t} içinde ${k} yok.`, kullanildi: `${r.w?.t} bu karede kullanıldı.`, bilinen: `${r.w?.t} iyi bildiğin bir kelime, sınavda yazılmaz.`, sinavdisi: `${r.w?.t} sınav kelimesi değil.` }[r.neden], 'kotu', i);
      return $('girdi').select();
    }
    const a = oyun.guc(BEN, i), b = oyun.guc(BOT, i), al = r.yeni === BEN;
    kutuBosalt(); sec = al ? -1 : i; adaylar = []; parla(i); ciz(); // kare alınamadıysa seçili kalır: savaş sürüyor
    mesaj(`+${r.guc}${r.guc > r.w.guc ? ' (geri gelen)' : r.w.nadir ? ' (nadir)' : ''}, ${al ? r.eski === BEN ? `kare ${a} oldu.` : 'kare senin.' : a === b ? `${a}–${b} eşit, kare boşta.` : `${b - a + 1} güç daha gerek.`}`, al ? 'iyi' : '', i, r.w);
    siraBitti(BEN);
  }
  function gonder() {
    const g = $('girdi').value; if (durum !== 'oyun') return;
    if (!g.trim()) return $('girdi').focus();
    if (sec >= 0) return oyna(sec, g);
    const l = oyun.adaylar(BEN, g); if (l.length === 1) return oyna(l[0], g);
    adaylar = l; ciz(); if (l.length) return cikanKapat();
    const n = kutular.map((_, i) => oyun.bak(BEN, i, g)).filter(x => x.neden !== 'uzak'), kul = n.find(x => x.neden === 'kullanildi'), var_ = n.find(x => x.neden === 'kanji') || n.find(x => x.w), dis = n.find(x => x.neden === 'bilinen') || n.find(x => x.neden === 'sinavdisi');
    mesaj(!kul && dis ? dis.neden === 'bilinen' ? `${dis.w.t} iyi bildiğin bir kelime, sınavda yazılmaz.` : `${dis.w.t} sınav kelimesi değil.` : kul ? `${kul.w.t} o karede kullanıldı.` : var_ ? `${var_.w.t}: alabileceğin karelerde bu kanji yok.` : 'Bu kelime destelerde yok.', 'kotu'); $('girdi').select();
  }
  $('gonder').onmousedown = e => e.preventDefault(); $('gonder').onclick = gonder;
  $('girdi').addEventListener('input', () => { if (adaylar.length) { adaylar = []; ciz(); } if ($('yazi').classList.contains('kotu')) { $('yazi').classList.remove('kotu'); cikanKapat(); } });
  // Japonca klavye: yazıyı onaylayan Enter göndermez. Onaylanan yazı bu kareye uyuyorsa ve uzayamıyorsa kendiliğinden gider.
  let onay = false, yaziyor = false, at = false; // at: başka kareye geçildi, yarım kalan yazı atılacak
  // Yarım yazı (Japonca klavyede altı çizili) yeni kareye geçmesin: önce klavyenin elindeki yazı bitirilir, sonra kutu boşalır.
  function kutuBosalt() {
    const g = $('girdi'); if (yaziyor) { at = true; g.blur(); g.focus({ preventScroll: true }); at = yaziyor; } g.value = '';
  }
  $('girdi').addEventListener('compositionstart', () => { yaziyor = true; at = false; });
  $('girdi').addEventListener('keydown', e => {
    if (e.key !== 'Enter') { if (e.keyCode !== 229) onay = false; return; }
    e.preventDefault();
    if (e.isComposing || e.keyCode === 229) onay = e.isComposing; else if (!e.repeat) gonder();
  });
  $('girdi').addEventListener('compositionend', () => {
    const git = !at && (onay || dokunmatik.matches), i = sec; onay = yaziyor = false;
    if (at) { at = false; setTimeout(() => { if (sec === i) $('girdi').value = ''; }); $('girdi').value = ''; return; }
    if (git) setTimeout(() => {
      const g = $('girdi').value.trim(); if (i !== sec || durum !== 'oyun' || !g) return;
      const l = sec >= 0 ? [sec].filter(x => !oyun.bak(BEN, x, g).neden) : oyun.adaylar(BEN, g), acik = sec >= 0 ? [sec] : kutular.map((_, x) => x).filter(x => oyun.alabilir(BEN, x));
      if (l.length && !acik.some(x => oyun.uzarMi(x, g))) gonder();
    });
  });

  // ---- süre, sıra ve bot ----
  const sureYaz = () => {
    const s = Math.ceil(kalan), m = mod === 'sira' ? `Tur ${Math.min(tur, TUR)}/${TUR}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    document.querySelectorAll('.saat').forEach(x => { x.textContent = m; }); $('sure').classList.toggle('az', mod === 'sure' && s <= 15);
  };
  // Hamleden (ya da pastan) sonra: oyun bitti mi, sıra kimde
  function siraBitti(kim) {
    if (oyun.bitti) return bitir();
    if (mod === 'sira') { if (kim === BEN) { sira = BOT; botaKalan = 1; haber('düşünüyor…'); } else { sira = BEN; if (++tur > TUR) return bitir(); } sureYaz(); }
    sakla();
  }
  $('pas').onclick = () => { if (durum !== 'durdu' || sira !== BEN) return; devam(); // yanlışlıkla basılmasın diye duraklatma ekranında
    sec = -1; adaylar = []; ciz(); mesaj('Pas geçtin.'); siraBitti(BEN); };
  function botOyna() {
    const r = oyun.botOyna(seviye);
    if (r) {
      const gor = oyun.gorur(BEN, r.i); parla(r.i);
      if (sec >= 0 && !oyun.yazilir(BEN, sec)) { mesaj('Seçtiğin kare artık sana değmiyor.'); sec = -1; } // yazılan kalır, başka kareye uyabilir
      adaylar = adaylar.filter(i => oyun.alabilir(BEN, i)); ciz();
      haber(gor || r.eski === BEN ? `${r.w.t} +${r.guc}` : 'gizli'); if (r.eski === BEN && r.yeni !== BEN) navigator.vibrate?.(30);
    } else haber('pas');
    siraBitti(BOT);
  }
  setInterval(() => {
    const t = performance.now(), dt = Math.min(1, (t - son) / 1000); son = t; // telefon uyursa süre atlamasın
    if (durum !== 'oyun') return;
    if (mod === 'sira') { if (sira === BOT && (botaKalan -= dt) <= 0) botOyna(); return; }
    kalan = Math.max(0, kalan - dt); sureYaz(); if (!kalan) return bitir();
    if (oyun.botlu && (botaKalan -= dt) <= 0) { botaKalan = oyun.botBekle(seviye); botOyna(); }
  }, 100);

  // ---- ekranlar ----
  // Telefonun geri tuşu sayfadan çıkarmaz: açık pencereyi kapatır, yoksa oyunu durdurur.
  let katman = false; const katmanAc = () => { if (!katman) { katman = true; history.pushState({ kare: 1 }, ''); } };
  addEventListener('popstate', () => { katman = false; const p = document.querySelector('dialog[open]'); if (p) { p.close(); katmanAc(); } else if (durum === 'oyun') { durdur(); katmanAc(); } else if (durum !== 'giris') menu(); });
  // Süren oyun saklanır: telefon sekmeyi kapatsa da sayfa açılınca kaldığı yerden devam eder.
  const sakla = () => yaz('kare-oyun', { ...oyun.kaydet(), seviye, kalan, bota: botaKalan, mod, tur, sira, ...(sinav && { sinav: [...bilinen] }) });
  const sil = () => { try { localStorage.removeItem('kare-oyun'); } catch {} };
  const pencereKapat = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
  function ekranAc() {
    pencereKapat(); $('giris').hidden = $('durdu').hidden = $('sonra').hidden = true; $('yazi').hidden = $('bilgi').hidden = $('sure').hidden = false; $('girdi').value = '';
    sec = -1; adaylar = []; $('bottaraf').style.visibility = oyun.botlu ? '' : 'hidden'; haber(''); cikanKapat(); $('yazi').classList.remove('kotu'); sureYaz(); ciz(); tahtaOlc();
  }
  const geriAnahtar = () => sinav ? 'kare-geri-sinav' : 'kare-geri';
  const geriOku = () => { const l = oku(geriAnahtar(), []); return Array.isArray(l) ? l.filter(Array.isArray) : []; };
  function basla() {
    if (mod === 'sira' && seviye === 'yok') seviye = 'orta';
    if (sinav) bilinen = sinavBilinen(); const s = sinav ? sinavOku() : sozlukOku(); if (sinav && !s.yeter) return menu();
    // kolay tahta yalnız bütün kelimelerde: sınav kelimelerinin kolay kanjileri tahtaya yetmez
    oyun = new Oyun(s, Math.random, KareKana.romajidenKana, seviye !== 'yok', seviye === 'kolay' && !sinav, geriOku()); kalan = SURE; tur = 1; sira = BEN; botaKalan = oyun.botlu ? oyun.botBekle(seviye) : 0; durum = 'oyun'; son = performance.now();
    ekranAc(); if (oyun.geri.size) mesaj(`${oyun.geri.size} kelime geri geldi. Kareleri açılınca +${GERI_GUC} yazar.`); $('girdi').focus({ preventScroll: true }); katmanAc(); sakla();
  }
  function durdur() { if (durum !== 'oyun') return; durum = 'durdu'; sakla(); pencereKapat(); $('girdi').blur(); durduAc(); $('devam').focus(); }
  const durduAc = () => { $('pas').hidden = mod !== 'sira' || sira !== BEN; $('durdu').hidden = false; };
  function devam() { durum = 'oyun'; son = performance.now(); $('durdu').hidden = true; $('girdi').focus({ preventScroll: true }); katmanAc(); }
  function menu() { durum = 'giris'; pencereKapat(); $('durdu').hidden = true; $('giris').hidden = false; $('girdi').blur(); girisCiz(); }
  function bitir(birakti) {
    durum = 'bitti'; cikanKapat(); sec = -1; adaylar = []; sil(); $('girdi').blur(); pencereKapat(); $('durdu').hidden = $('yazi').hidden = $('bilgi').hidden = $('sure').hidden = true; $('sonra').hidden = false; haber('Bot');
    const a = oyun.sayi(BEN), b = oyun.sayi(BOT); ciz(); tahtaOlc();
    $('sonuc').textContent = !oyun.botlu ? (oyun.bitti ? 'Tahtayı doldurdun' : `${a} / 25 kare`) : `${birakti ? 'Oyunu bıraktın' : a > b ? 'Kazandın' : a < b ? 'Bot kazandı' : 'Berabere'} · ${a}–${b}`;
    analizYaz(); $('analiz').showModal(); $('sozler').scrollTop = 0;
  }

  // ---- analiz ----
  // Oyundan ne öğrenilir: önce kaçırılan kelimeler, sonra botun ve oyuncunun yazdıkları. Kelimeye dokununca örnek cümle açılır.
  function analizYaz() {
    const zayif = w => ({ r: 0, y: 1 })[w.renk] ?? 2, yazan = kim => [...new Set(oyun.hamleler.filter(h => h.kim === kim).map(h => h.w))].sort((a, b) => zayif(a) - zayif(b));
    const grup = (ad, not, l) => l.length ? [el('h3', { textContent: ad }), el('p', { textContent: not }), el('ul', {}, ...l.map(soz))] : [];
    // Üç kaçan kelime sonraki oyunun tahtasına gider; hiç hamle yapılmadan bırakılan oyun sırayı bozmaz
    const oynandi = oyun.hamleler.some(h => h.kim === BEN), onceki = geriOku(); if (oynandi) yaz(geriAnahtar(), oyun.sonrakiGeri(onceki));
    const gelecek = geriOku().map(x => oyun.s.yazi.get(x[0])).filter(Boolean), yazilan = [...oyun.geri.keys()].filter(w => oyun.yazdi(BEN, w)).length;
    const kacan = oyun.kacanlar().filter(w => !gelecek.includes(w)), bot = yazan(BOT), ben = yazan(BEN);
    $('sozler').replaceChildren(...grup('Sonraki oyunda geri gelecek', `Kanjileri tahtada olacak, yazarsan +${GERI_GUC} güç.${oyun.geri.size ? ` Bu oyunda gelen ${oyun.geri.size} kelimenin ${yazilan} tanesini yazdın.` : ''}`, gelecek), ...grup('Gözden kaçırdıkların', 'Önündeki kanjilerle bunları da yazabilirdin.', kacan), ...grup('Botun yazdıkları', `${bot.length} kelime`, bot), ...grup('Senin yazdıkların', `${ben.length} kelime`, ben)); desteKur([...gelecek, ...kacan, ...bot]);
  }
  // Deste: kaçırılanlar ve botun yazdıkları. Yalnız kelime listesi saklanır (kk.karedecks); kartları ve cümleleri Kartlar kendi destelerinden bulur.
  function desteKur(sozler) {
    const d = $('desteyap'), k = [...new Set(sozler)].map(w => `${w.t}|${w.ok[0]}`); d.hidden = !k.length; d.textContent = `Deste oluştur · ${k.length} kart`;
    d.onclick = () => {
      const eski = oku('kk.karedecks', []), id = 'kare' + Date.now().toString(36);
      try { localStorage.setItem('kk.karedecks', JSON.stringify([...(Array.isArray(eski) ? eski : []), { id, t: Date.now(), k }])); KKBulut.degisti(); } catch { d.textContent = 'Kayıt alanı doldu'; return; }
      d.textContent = 'Desteyi çalış ›'; d.onclick = () => { location.href = `../#deste=${id}`; };
    };
  }
  function soz(w) {
    const b = yaziKutu(w), li = el('li');
    const d = el('button', { type: 'button', className: 'soz' }, b, el('span', { textContent: w.anlam }), el('span', { className: `renk ${w.renk}`, textContent: { r: 'kırmızı', y: 'sarı' }[w.renk] || '' })); d.setAttribute('aria-expanded', false);
    let kutu = null, istek = false;
    d.onclick = async () => {
      if (kutu) { kutu.hidden = !kutu.hidden; return d.setAttribute('aria-expanded', !kutu.hidden); } if (istek) return; istek = true;
      const not = m => el('div', { className: 'cumle' }, el('p'), el('p', { textContent: m })), bekle = not('Yükleniyor…'); li.append(bekle);
      try { kutu = await KareBanka.ornek(w.t, renk, !!oyun.s.genis) || not('Bu kelime için örnek cümle yok.'); bekle.replaceWith(kutu); d.setAttribute('aria-expanded', true); } catch { bekle.remove(); istek = false; }
    };
    li.append(d); return li;
  }
  $('analizac').onclick = () => $('analiz').showModal();
  $('bankaac').onclick = () => { if (durum !== 'oyun') return; if ($('banka').open) return $('banka').close(); const yan = genis.matches; $('bankasaat').hidden = yan || mod === 'sira'; if (!yan) $('girdi').blur(); KareBanka.ac(renk, yan, oyun.s.genis ? oyun.s.yazi : null); if (yan) $('girdi').focus({ preventScroll: true }); };
  const genis = matchMedia('(min-width:960px) and (min-height:500px) and (pointer:fine)'); genis.onchange = () => { $('banka').close(); if (oyun) ciz(); };
  document.querySelectorAll('.kapat').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && d.matches(':modal')) d.close(); })); // dışına dokununca kapanır
  document.querySelectorAll('.yeniden').forEach(b => { b.onclick = basla; });
  $('devam').onclick = devam; $('bitir').onclick = () => bitir(true); $('sure').onclick = durdur;
  document.addEventListener('visibilitychange', () => { if (document.hidden) durdur(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing && $('banka').matches('[open]:not(:modal)')) return $('banka').close(); if (e.key === 'Escape' && !e.isComposing && !document.querySelector('dialog[open]')) { if (durum === 'oyun') durdur(); else if (durum === 'durdu') devam(); } });

  // ---- giriş ----
  function girisCiz() {
    $('mod').replaceChildren(...[['sure', 'Süreli · 3 dk'], ['sira', `Sıralı · ${TUR} tur`]].map(([k, ad]) => { const b = el('button', { type: 'button', textContent: ad, onclick: () => { mod = k; yaz('kare-mod', k); girisCiz(); } }); b.setAttribute('aria-pressed', k === mod); return b; }));
    $('kaynak').replaceChildren(...[[false, 'Bütün kelimeler'], [true, 'Sınav kelimeleri']].map(([k, ad]) => { const b = el('button', { type: 'button', textContent: ad, onclick: () => { sinav = k; yaz('kare-sinav', k); girisCiz(); } }); b.setAttribute('aria-pressed', k === sinav); return b; }));
    let yeter = true; $('sinavnot').hidden = !sinav;
    if (sinav) {
      bilinen = sinavBilinen(); const n = KARE_SOZLUK.sinav.length - bilinen.size; yeter = sinavOku().yeter;
      $('sinavnot').textContent = !yeter ? `Çalışılacak ${n} kelime kaldı, tahta kurmaya yetmiyor.` : `Kanji in Context'ten ${n} kelime.${bilinen.size ? ` İyi bildiğin ${bilinen.size} kelime (✓, ✗'ten en az ${BILINEN} fazla) yazılmaz.` : ` ✓ sayısı ✗ sayısını ${BILINEN} geçen kelime listeden çıkar.`}`;
    }
    const not = { kolay: sinav ? 'kısa kelimeler' : 'kolay kanjiler, kısa kelimeler', orta: 'karışık kelimeler', zor: 'uzun ve nadir kelimeler' };
    $('seviye').replaceChildren(...[...Object.entries(SEVIYE).map(([k, v]) => [k, v.ad, mod === 'sure' ? `${v.ara[0]}–${v.ara[1]} saniyede bir yazar` : not[k]]), ...(mod === 'sure' ? [['yok', 'Botsuz', 'tek başına']] : [])].map(([k, ad, n]) => el('button', { type: 'button', className: 'dugme', disabled: !yeter, onclick: () => { seviye = k; yaz('kare-seviye', k); basla(); } }, el('b', { textContent: ad }), el('span', { textContent: n }))));
  }
  girisCiz();
  // Tema: seçilmediyse cihaz ne diyorsa o
  const koyuCihaz = matchMedia('(prefers-color-scheme: dark)'), koyu = () => (document.documentElement.dataset.tema || (koyuCihaz.matches ? 'koyu' : 'acik')) === 'koyu';
  const temaYaz = () => { $('tema').textContent = koyu() ? 'açık mod' : 'koyu mod'; }; koyuCihaz.addEventListener('change', temaYaz);
  $('tema').onclick = () => { const t = koyu() ? 'acik' : 'koyu'; document.documentElement.dataset.tema = t; yaz('kare-tema', t); temaYaz(); }; temaYaz();

  // ---- ekran ----
  // Tahta, klavye açıkken de yazı kutusuyla birlikte görünecek boyda kurulur ve oyun boyunca öyle kalır.
  // Klavyenin boyu ilk açılışta öğrenilip saklanır; o ana kadar tahmin edilir. Tahmin küçük çıkarsa tahta bir kez düzeltilir.
  const klavyeler = oku('kare-klavye', {}); let en = 0, boy = 0, klavyeZ = 0;
  const yanMi = () => en > boy && (boy < 500 || dokunmatik.matches), yon = () => yanMi() ? 'yan' : 'dik';
  let pay = 164; // tahtanın dışında klavyenin üstünde kalması gerekenler: üst satır, yazı kutusu, bilgi satırı; ekrandan ölçülür
  function tahtaOlc() {
    const yan = yanMi(), bitik = durum === 'bitti', dok = dokunmatik.matches, stil = document.documentElement.style, sinif = document.body.classList;
    sinif.toggle('yatay', yan); sinif.toggle('alcak', yan && boy < 500); stil.setProperty('--gh', `${boy}px`);
    const k = dok && !bitik ? klavyeler[yon()] || boy * (yan ? .55 : .45) : 0, r = x => $(x).getBoundingClientRect();
    sinif.toggle('dar', !yan && boy - k < 400);
    if (!yan && !$('bilgi').hidden && r('bilgi').height) pay = Math.ceil(r('tahta').top - document.querySelector('main').getBoundingClientRect().top + r('bilgi').bottom - r('tahta').bottom) + 2;
    const kare = Math.min(en - 20, 580), h = yan ? Math.max(130, Math.min(boy - k - 14, en * .54)) : bitik ? Math.min(kare, boy - 130) : Math.max(150, Math.min(kare, boy - k - (dok ? pay : genis.matches ? pay + 10 : pay + 130)));
    stil.setProperty('--tahta', `${Math.round(h)}px`); stil.setProperty('--tahtaen', dok || yan ? '100%' : `${Math.round(h)}px`);
  }
  function alan() {
    const v = window.visualViewport, yakin = v && v.scale > 1.01; if (yakin) return;
    // bazı tarayıcılar klavye açılınca sayfayı da kısaltır: aynı genişlikte en uzun hâli geçerli
    if (innerWidth !== en) { en = innerWidth; boy = innerHeight; tahtaOlc(); }
    else if (innerHeight > boy || (document.activeElement !== $('girdi') && innerHeight !== boy)) { boy = innerHeight; if (durum !== 'oyun') tahtaOlc(); else document.documentElement.style.setProperty('--gh', `${boy}px`); }
    const ust = v ? v.offsetTop : 0, gorunen = v ? v.height : innerHeight;
    document.documentElement.style.setProperty('--vt', `${Math.max(0, ust)}px`);
    clearTimeout(klavyeZ); klavyeZ = setTimeout(() => {
      const k = Math.round(boy - gorunen); if (k < 100 || document.activeElement !== $('girdi') || !dokunmatik.matches) return;
      if (Math.abs((klavyeler[yon()] || 0) - k) > 4) { klavyeler[yon()] = k; yaz('kare-klavye', klavyeler); }
      if ($('bilgi').getBoundingClientRect().bottom - ust > gorunen + 2) tahtaOlc();
    }, 300);
  }
  addEventListener('resize', alan); window.visualViewport?.addEventListener('resize', alan); window.visualViewport?.addEventListener('scroll', alan); alan();

  // Yarım kalan oyun varsa durdurulmuş olarak açılır
  const kayit = oku('kare-oyun', null);
  if (kayit && (kayit.kalan > 0 || kayit.mod === 'sira') && (kayit.seviye === 'yok' || SEVIYE[kayit.seviye])) {
    const sinavdi = Array.isArray(kayit.sinav), secili = sinav; sinav = sinavdi; if (sinavdi) bilinen = new Set(kayit.sinav);
    oyun = Oyun.ac(kayit, sinavdi ? sinavOku() : sozlukOku(), Math.random, KareKana.romajidenKana);
    if (oyun && !oyun.bitti) { seviye = kayit.seviye; mod = kayit.mod === 'sira' ? 'sira' : 'sure'; tur = kayit.tur || 1; sira = kayit.sira === BOT ? BOT : BEN; kalan = kayit.kalan; botaKalan = kayit.bota || 0; durum = 'durdu'; ekranAc(); durduAc(); } else { sinav = secili; sil(); }
  }
})();
