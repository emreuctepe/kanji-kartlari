(() => {
  const { Oyun, sozlukKur, renkler, SEVIYE, SURE, BEN, BOT } = KanjiKare, $ = id => document.getElementById(id);
  const oku = (a, v) => { try { return JSON.parse(localStorage.getItem(a)) ?? v; } catch { return v; } };
  const yaz = (a, v) => { try { localStorage.setItem(a, JSON.stringify(v)); } catch {} };

  // Bütün desteler ve bu tarayıcıdaki kişisel desteler; sitedeki "Sınav için" ayarı açıksa yalnızca sınav kelimeleri
  function kelimeHavuzu() {
    const var_ = new Set(DECK_DATA.map(d => d.id)), kisisel = oku('kk.userdecks', []).filter(d => d?.id && !var_.has(d.id) && Array.isArray(d.words));
    const hepsi = [...DECK_DATA, ...kisisel].flatMap(d => d.words);
    if (!oku('kk.prefs', {}).exam) return hepsi;
    const sinav = new Set(Object.values(EXAM_DATA).flat()), gr = Object.values(EXAM_GRAMMAR).flatMap(d => d.words);
    return [...hepsi.filter(w => sinav.has(w[0] + '|' + w[1])), ...gr];
  }
  // Her oyunun başında yeniden okunur: kart çalışınca ya da JSON yükleyince bir sonraki oyun yeni renklere göre kurulur
  const sozlukOku = () => sozlukKur(kelimeHavuzu(), renkler(oku('kk.sessions', {})));
  let oyun = null, sec = -1, kalan = SURE, botaKalan = 0, durum = 'giris', son = 0; // durum: giris | oyun | durdu | bitti
  let seviye = oku('kare-seviye', 'orta'); if (seviye !== 'yok' && !SEVIYE[seviye]) seviye = 'orta'; // 'yok': botsuz

  // ---- tahta ----
  const kutular = Array.from({ length: 25 }, (_, i) => {
    const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.lang = 'ja';
    s.append(document.createElement('i'), document.createElement('small')); b.append(s);
    b.onmousedown = e => e.preventDefault(); // kareden kareye geçerken klavye kapanıp açılmasın
    b.onclick = () => kareSec(i); return b;
  });
  $('tahta').append(...kutular);
  function ciz() {
    document.body.classList.toggle('bitti', durum === 'bitti');
    kutular.forEach((b, i) => {
      const q = oyun.kareler[i], w = q.kelimeler.at(-1)?.w.t || '', al = durum !== 'bitti' && oyun.alabilir(BEN, i), yeni = b.classList.contains('yeni');
      b.className = ['kare', q.sahip, al && 'al', i === sec && 'sec', yeni && 'yeni'].filter(Boolean).join(' ');
      b.querySelector('i').textContent = q.k; const k = b.querySelector('small'); k.textContent = w; k.style.setProperty('--n', [...w].length || 1);
      b.setAttribute('aria-label', `${q.k}${w ? ', ' + w : ''}, ${q.sahip === BEN ? 'senin' : q.sahip === BOT ? 'botun' : 'boş'}${al ? ', alabilirsin' : ''}`); b.setAttribute('aria-pressed', i === sec);
    });
    $('bensayi').textContent = oyun.sayi(BEN); $('botsayi').textContent = oyun.sayi(BOT);
    const acik = durum === 'oyun' && sec >= 0 && oyun.alabilir(BEN, sec);
    $('girdi').classList.toggle('kapali', !acik); $('girdi').placeholder = acik ? `${oyun.kareler[sec].k} içeren kelime` : 'kare seç';
  }
  function parla(i) { const b = kutular[i]; b.classList.remove('yeni'); void b.offsetWidth; b.classList.add('yeni'); }
  kutular.forEach(b => b.onanimationend = () => b.classList.remove('yeni'));
  const satir = ({ w, kim }) => {
    const li = document.createElement('li'), t = document.createElement('b'), a = document.createElement('span'); li.className = kim;
    t.textContent = w.t; a.lang = 'tr'; a.textContent = `${w.ok[0]} · ${w.anlam}`; li.append(t, a); return li;
  };
  const listele = l => { $('liste').replaceChildren(...l.map(satir)); $('liste').scrollTop = $('liste').scrollLeft = 0; };
  const mesaj = m => { $('mesaj').textContent = m; };

  function kareSec(i) {
    if (durum !== 'oyun' && durum !== 'bitti') return;
    if (i !== sec) $('girdi').value = '';
    sec = i; ciz();
    const q = oyun.kareler[i]; listele([...q.kelimeler].reverse());
    if (durum === 'bitti') return;
    if (oyun.alabilir(BEN, i)) { mesaj(q.kelimeler.length ? 'Bu karede yazılanlar tekrar kullanılamaz.' : ''); $('girdi').focus(); }
    else mesaj(q.sahip === BEN ? 'Bu kare senin.' : 'Bu kare sana değmiyor.');
  }

  // ---- kelime yazma ----
  function gonder() {
    const g = $('girdi').value; if (durum !== 'oyun' || !g.trim()) return;
    if (sec < 0) return mesaj('Önce bir kare seç.');
    const r = oyun.yaz(BEN, sec, g), k = oyun.kareler[sec].k;
    if (r.neden) {
      mesaj({ uzak: oyun.kareler[sec].sahip === BEN ? 'Bu kare zaten senin.' : 'Bu kare artık sana değmiyor.', yok: 'Bu kelime destelerde yok.', kanji: `${r.w?.t}, ${k} içermiyor.`, kullanildi: `${r.w?.t} bu karede kullanıldı.` }[r.neden]);
      return $('girdi').select();
    }
    const i = sec; sec = -1; $('girdi').value = ''; listele([]); parla(i); ciz();
    mesaj(`${r.w.t} (${r.w.ok[0]}): ${r.w.anlam}`);
    if (oyun.bitti) bitir();
  }
  // Japonca klavye: yazıyı onaylayan Enter göndermez. Onaylanan yazı bu kareye uyuyorsa ve uzayamıyorsa kendiliğinden gider.
  let onay = false; const dokunmatik = matchMedia('(pointer: coarse)');
  $('girdi').addEventListener('keydown', e => {
    if (e.key !== 'Enter') { if (e.keyCode !== 229) onay = false; return; }
    e.preventDefault();
    if (e.isComposing || e.keyCode === 229) onay = e.isComposing; else if (!e.repeat) gonder();
  });
  $('girdi').addEventListener('compositionend', () => {
    const git = onay || dokunmatik.matches; onay = false;
    if (git) setTimeout(() => { const g = $('girdi').value.trim(); if (durum === 'oyun' && sec >= 0 && g && !oyun.bak(BEN, sec, g).neden && !oyun.uzarMi(sec, g)) gonder(); });
  });

  // ---- süre ve bot ----
  const sureYaz = () => { const s = Math.ceil(kalan); $('sure').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('sure').classList.toggle('az', s <= 15); };
  setInterval(() => {
    const t = performance.now(), dt = Math.min(1, (t - son) / 1000); son = t; // telefon uyursa süre atlamasın
    if (durum !== 'oyun') return;
    kalan = Math.max(0, kalan - dt); sureYaz(); if (!kalan) return bitir();
    if (!oyun.botlu || (botaKalan -= dt) > 0) return;
    botaKalan = oyun.botBekle(seviye);
    const r = oyun.botOyna(seviye); if (!r) return;
    parla(r.i); ciz();
    if (r.i === sec) { listele([...oyun.kareler[sec].kelimeler].reverse()); mesaj(`Bot ${r.w.t} yazdı.`); }
    if (oyun.bitti) bitir();
  }, 100);

  // ---- ekranlar ----
  // Oyun sürerken telefonun geri tuşu sayfadan çıkarmaz, oyunu durdurur.
  let katman = false; const katmanAc = () => { if (!katman) { katman = true; history.pushState({ kare: 1 }, ''); } };
  addEventListener('popstate', () => { katman = false; if (durum === 'oyun') { durdur(); katmanAc(); } else if (durum !== 'giris') menu(); });
  function basla() {
    oyun = new Oyun(sozlukOku(), Math.random, KanjiOyun.romajidenKana, seviye !== 'yok'); sec = -1; kalan = SURE; botaKalan = oyun.botlu ? oyun.botBekle(seviye) : 0; $('botsayi').style.visibility = oyun.botlu ? '' : 'hidden'; durum = 'oyun'; son = performance.now();
    $('giris').hidden = $('durdu').hidden = $('son').hidden = true; $('girdi').hidden = $('mesaj').hidden = false; $('girdi').value = '';
    listele([]); mesaj('Çerçeveli bir kareye dokun.'); sureYaz(); ciz(); katmanAc();
  }
  function durdur() { if (durum !== 'oyun') return; durum = 'durdu'; $('girdi').blur(); $('durdu').hidden = false; $('devam').focus(); }
  function devam() { durum = 'oyun'; son = performance.now(); $('durdu').hidden = true; if (sec >= 0) $('girdi').focus(); }
  function bitir() {
    durum = 'bitti'; sec = -1; $('girdi').blur(); ciz();
    const a = oyun.sayi(BEN), b = oyun.sayi(BOT); $('sonuc').textContent = !oyun.botlu ? (oyun.bitti ? 'Tahtayı doldurdun' : `${a} / 25 kare`) : a > b ? 'Kazandın' : a < b ? 'Bot kazandı' : 'Berabere';
    const z = oyun.zayiflar(BEN).length; $('zayif').textContent = z ? `${z} zayıf kelimeni hatırladın` : ''; $('zayif').hidden = !z;
    $('girdi').hidden = $('mesaj').hidden = true; $('son').hidden = false; listele([]);
  }
  function menu() { durum = 'giris'; $('durdu').hidden = true; $('giris').hidden = false; $('girdi').blur(); }
  $('basla').onclick = $('yeniden').onclick = basla; $('devam').onclick = devam; $('bitir').onclick = $('menu').onclick = menu; $('sure').onclick = durdur;
  $('kelimeler').onclick = () => { sec = -1; ciz(); // sarı ve kırmızılar ayrı ve önde
    const ben = oyun.zayiflar(BEN), bot = oyun.zayiflar(BOT).filter(w => !ben.includes(w)), gor = new Set([...ben, ...bot]), kalan = [];
    for (const x of oyun.kareler.flatMap(q => q.kelimeler)) if (!gor.has(x.w)) { gor.add(x.w); kalan.push(x); }
    const grup = (ad, l) => l.length ? [Object.assign(document.createElement('li'), { className: 'bas', lang: 'tr', textContent: ad }), ...l.map(satir)] : [];
    $('liste').replaceChildren(...grup('Hatırladığın sarı ve kırmızılar', ben.map(w => ({ w, kim: BEN }))), ...grup('Botun yazdığı sarı ve kırmızıların', bot.map(w => ({ w, kim: BOT }))), ...grup('Diğer kelimeler', kalan.sort((a, b) => (a.kim > b.kim) - (a.kim < b.kim)))); $('liste').scrollTop = 0;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) durdur(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) { if (durum === 'oyun') durdur(); else if (durum === 'durdu') devam(); } });

  $('seviye').append(...Object.entries({ yok: { ad: 'Botsuz' }, ...SEVIYE }).map(([k, { ad }]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = ad; b.setAttribute('aria-pressed', k === seviye);
    b.onclick = () => { seviye = k; yaz('kare-seviye', k); [...$('seviye').children].forEach(x => x.setAttribute('aria-pressed', x === b)); }; return b;
  }));
  // Tema: seçilmediyse cihaz ne diyorsa o
  const koyuCihaz = matchMedia('(prefers-color-scheme: dark)'), koyu = () => (document.documentElement.dataset.tema || (koyuCihaz.matches ? 'koyu' : 'acik')) === 'koyu';
  const temaYaz = () => { $('tema').textContent = koyu() ? 'açık mod' : 'koyu mod'; }; koyuCihaz.addEventListener('change', temaYaz);
  $('tema').onclick = () => { const t = koyu() ? 'acik' : 'koyu'; document.documentElement.dataset.tema = t; yaz('kare-tema', t); temaYaz(); }; temaYaz();

  // Klavye açılınca tahta ve yazı alanı görünen yere sığar
  function alan() {
    const v = window.visualViewport, k = document.documentElement.style, dur = !v || v.scale > 1.01;
    document.body.classList.toggle('kisa', (dur ? innerHeight : v.height) < 540);
    k.setProperty('--vt', `${dur ? 0 : Math.max(0, v.offsetTop)}px`); k.setProperty('--gh', `${dur ? innerHeight : v.height}px`);
  }
  addEventListener('resize', alan); window.visualViewport?.addEventListener('resize', alan); window.visualViewport?.addEventListener('scroll', alan); alan();
})();
