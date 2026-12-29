// Gömülü klavye: telefonda oyunun kendi giriş paneli. Boyu sabittir; telefonun klavyesi açılmadığı için ekran kıpırdamaz.
// Sekmeler: çizim, kana (12 tuş, kaydırmalı), QWERTY (romaji), telefon (cihazın klavyesi), kelimeler (oyunun listesi).
(() => {
  const $ = id => document.getElementById(id), AD = { ciz: 'Çizim', kana: 'Kana', qwerty: 'QWERTY', telefon: 'Telefon', liste: 'Kelimeler' };
  const iskelet = t => t.replace(/[^㐀-䶿一-鿿々]/g, '');
  const el = (ad, ozellik = {}, ...ic) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...ic); return e; };
  let oyun = null, tus = 'ciz', sekmeler = [], cizgiler = [], cizilen = null, tanilar = [], oneriler = true; // oneriler: yazılana uyan kelimeler gösterilsin mi (zorda hayır)
  const girdi = $('girdi'), acik = () => document.body.classList.contains('gomulu');

  // ---- çizim kalıpları: cümle bankasıyla ortak, bir kez iner ----
  let kalip = null, inis = null;
  const kalipIndir = () => inis ??= fetch('kanji-kalip.bin').then(y => { if (!y.ok) throw 0; return y.arrayBuffer(); }).then(b => kalip = KanjiCizim.ac(b)).catch(e => { inis = null; throw e; });

  // ---- yazı ----
  // Hata sonrası ilk tuş yeni kelimeye başlar; silme tuşu yazılanı düzeltir
  const taban = () => $('yazi').classList.contains('kotu') ? '' : girdi.value;
  function koy(v) { girdi.value = v; girdi.dispatchEvent(new Event('input')); oneriCiz(); }
  const ekle = h => koy(taban() + h);
  function romaji(h) { // yarım kalan harf (k, sh, n…) olduğu gibi durur, hece tamamlanınca kana olur
    const v = taban() + h, n = v.match(/n$/) ? 1 : 0; koy(KareKana.romajidenKana(v.slice(0, v.length - n)) + v.slice(v.length - n));
  }
  const okunusu = v => KareKana.romajidenKana(v.replace(/んn$/, 'ん'));
  const DONUS = {}; for (const s of ['かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ', 'ただ', 'ちぢ', 'つっづ', 'てで', 'とど', 'はばぱ', 'ひびぴ', 'ふぶぷ', 'へべぺ', 'ほぼぽ', 'やゃ', 'ゆゅ', 'よょ', 'あぁ', 'いぃ', 'うぅゔ', 'えぇ', 'おぉ']) [...s].forEach((c, i) => { DONUS[c] = s[(i + 1) % s.length]; });
  function donustur() { const v = girdi.value, c = DONUS[v.at(-1)]; if (c) koy(v.slice(0, -1) + c); }
  function geri() { if (cizgiler.length) { cizgiler = []; tanit(); } else if (girdi.value) koy([...girdi.value].slice(0, -1).join('')); }

  // ---- öneriler: çizilen kanjinin adayları, okurigana (食 → 食べる) ya da yazılan okunuşun kanjileri ----
  // Bütün sözlükten gelir, tahtaya uyup uymadığını söylemez: ipucu olmasın.
  const dizin = new WeakMap();
  function iskeletler(s) {
    let m = dizin.get(s); if (!m) { dizin.set(s, m = new Map()); for (const w of s.yazi.values()) { const k = iskelet(w.t); m.has(k) ? m.get(k).push(w) : m.set(k, [w]); } }
    return m;
  }
  const kanjili = v => v && iskelet(v) === v;
  function sozler(v) {
    const s = oyun.sozluk(); if (!s || !v) return [];
    if (kanjili(v)) return iskeletler(s).get(v) || (s.genis && iskeletler(s.genis).get(v)) || [];
    const h = okunusu(v).replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)); return s.okunus.get(h) || (s.genis && s.genis.okunus.get(h)) || [];
  }
  function oneriCiz() {
    const v = girdi.value, k = $('oneri'); let l = [];
    if (acik()) {
      if (cizgiler.length) l = tanilar.map((t, i) => el('button', { type: 'button', textContent: t, className: i ? '' : 'ilk', onclick: () => harf(t) }));
      else if (oneriler && !$('yazi').classList.contains('kotu')) { const s = sozler(v).filter(w => w.t !== v); if (s.length) l = s.map(w => el('button', { type: 'button', textContent: w.t, className: 'soz', onclick: () => { koy(w.t); oyun.gonder(); } })); }
      if (cizgiler.length && !l.length) l = [el('p', { textContent: kalip ? 'Tanınamadı, yeniden çiz.' : 'Yükleniyor…' })];
    }
    k.replaceChildren(...l); k.hidden = !l.length; k.scrollLeft = 0; $('tusgeri').disabled = !cizgiler.length;
  }
  function harf(t) { cizgiler = []; tanilar = []; tuvalCiz(); ekle(t); }

  // ---- çizim ----
  const tuval = $('tustuval'), kalem = tuval.getContext('2d');
  function tuvalCiz() {
    const r = tuval.getBoundingClientRect(), d = devicePixelRatio || 1, w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return;
    if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; }
    kalem.setTransform(d, 0, 0, d, 0, 0); kalem.clearRect(0, 0, r.width, r.height); kalem.lineCap = kalem.lineJoin = 'round'; kalem.strokeStyle = getComputedStyle(tuval).color; kalem.lineWidth = 5;
    for (const l of cizgiler) { kalem.beginPath(); l.forEach(([x, y], i) => kalem[i ? 'lineTo' : 'moveTo'](x, y)); if (l.length === 1) kalem.lineTo(l[0][0] + .1, l[0][1]); kalem.stroke(); }
  }
  new ResizeObserver(tuvalCiz).observe(tuval);
  // Seçili karenin kanjisi ve yazılanı bir kelimeye tamamlayan kanji biraz öne geçer
  function tanit() {
    tanilar = [];
    if (cizgiler.length && kalip) {
      const s = oyun.sozluk(), on = taban(), kare = oyun.secili(), olur = new Set();
      if (kanjili(on)) for (const k of iskeletler(s).keys()) if (k.length > on.length && k.startsWith(on)) olur.add(k[on.length]);
      tanilar = KanjiCizim.tani(kalip, cizgiler, 40, k => k === kare || olur.has(k) ? .03 : 0).map(x => x.k).filter(k => (s.genis || s).kanji.has(k) || (k === '々' && on)).slice(0, 10);
    }
    tuvalCiz(); oneriCiz();
  }
  const yer = e => { const r = tuval.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  tuval.onpointerdown = e => { if (cizilen || e.button) return; e.preventDefault(); tuval.setPointerCapture(e.pointerId); cizilen = { id: e.pointerId, l: [yer(e)] }; cizgiler.push(cizilen.l); tuvalCiz(); };
  tuval.onpointermove = e => { if (cizilen?.id !== e.pointerId) return; const l = e.getCoalescedEvents?.() || []; for (const o of l.length ? l : [e]) cizilen.l.push(yer(o)); tuvalCiz(); };
  tuval.onpointerup = tuval.onpointercancel = e => { if (cizilen?.id !== e.pointerId) return; cizilen = null; tanit(); };

  // ---- tuşlar ----
  const FLICK = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ', 'わをんー'];
  const balon = $('balon'); let sonTus = null; // sonTus: aynı tuşa art arda basınca sıradaki hece gelir
  // Basılı tutunca yineler (yalnız silme); ekran okuyucunun tıklaması da çalışır
  function bagla(b, is, yinele) {
    let z = 0; const dur = () => { clearTimeout(z); b.classList.remove('basili'); };
    b.onpointerdown = e => { if (e.button) return; e.preventDefault(); b.classList.add('basili'); sonTus = null; is(); if (yinele) { const t = () => { is(); z = setTimeout(t, 70); }; z = setTimeout(t, 420); } };
    b.onpointerup = b.onpointercancel = b.onpointerleave = dur; b.onclick = e => { if (!e.detail) is(); }; return b;
  }
  const islem = (yazi, ad, is, sinif = '', yinele = false) => { const b = bagla(el('button', { type: 'button', className: `tus islem ${sinif}`, textContent: yazi }), is, yinele); b.setAttribute('aria-label', ad); return b; };
  // Basınca ortadaki hece, sola i, yukarı u, sağa e, aşağı o
  function flick(s) {
    const b = el('button', { type: 'button', className: 'tus', lang: 'ja', textContent: s[0] }); let bas = null, yon = 0;
    const goster = () => [...balon.children].forEach((x, i) => { x.textContent = (s[i] || '').trim(); x.className = i === yon ? 'sec' : ''; });
    b.onpointerdown = e => {
      if (e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); bas = [e.clientX, e.clientY]; yon = 0; b.classList.add('basili');
      const r = b.getBoundingClientRect(); balon.style.left = `${Math.min(innerWidth - 74, Math.max(74, r.left + r.width / 2))}px`; balon.style.top = `${r.top - 8}px`; balon.hidden = false; goster();
    };
    b.onpointermove = e => { if (!bas) return; const x = e.clientX - bas[0], y = e.clientY - bas[1], y_ = Math.hypot(x, y) < 18 ? 0 : Math.abs(x) > Math.abs(y) ? x < 0 ? 1 : 3 : y < 0 ? 2 : 4; const n = (s[y_] || ' ') === ' ' ? 0 : y_; if (n !== yon) { yon = n; goster(); } };
    const bitir = yaz => { if (!bas) return; bas = null; balon.hidden = true; b.classList.remove('basili'); if (yaz) tikla(yon); };
    const tikla = n => {
      const an = performance.now(), l = [...s].filter(c => c !== ' ');
      if (!n && sonTus?.s === s && an - sonTus.an < 700 && girdi.value.endsWith(l[sonTus.n])) { sonTus = { s, an, n: (sonTus.n + 1) % l.length }; return koy(girdi.value.slice(0, -1) + l[sonTus.n]); }
      sonTus = n ? null : { s, an, n: 0 }; ekle(s[n]);
    };
    b.onpointerup = () => bitir(true); b.onpointercancel = () => bitir(false); b.onclick = e => { if (!e.detail) tikla(0); }; return b;
  }
  const gonderTusu = () => islem('Yaz', 'Kelimeyi yaz', () => oyun.gonder(), 'ana'), silTusu = () => islem('⌫', 'Sil', geri, '', true);
  $('tuskana').append(...FLICK.slice(0, 3).map(flick), silTusu(), ...FLICK.slice(3, 6).map(flick), islem('boşalt', 'Hepsini sil', () => koy('')), ...FLICK.slice(6, 9).map(flick), gonderTusu(), islem('゛゜小', 'Dakuten ya da küçük hece', donustur), flick(FLICK[9]), islem('ー', 'Uzatma', () => ekle('ー')));
  const satir = (s, ...son) => el('div', {}, ...[...s].map(h => bagla(el('button', { type: 'button', className: 'tus', textContent: h }), () => romaji(h))), ...son);
  $('tusqwerty').append(satir('qwertyuiop'), satir('asdfghjkl', islem('ー', 'Uzatma', () => ekle('ー'))), satir('zxcvbnm', silTusu()), el('div', {}, islem('boşalt', 'Hepsini sil', () => koy('')), gonderTusu()));
  $('tusciz').lastElementChild.append(silTusu(), Object.assign(islem('geri al', 'Son çizgiyi geri al', () => { cizgiler.pop(); tanit(); }), { id: 'tusgeri' }), gonderTusu());
  $('klavye').onmousedown = e => e.preventDefault();

  function sekmeCiz() {
    $('serit').replaceChildren(...sekmeler.map(k => { const b = el('button', { type: 'button', textContent: AD[k], onclick: () => sec(k) }); b.setAttribute('aria-pressed', k === tus); return b; }));
    for (const k of ['ciz', 'kana', 'qwerty']) $('tus' + k).hidden = k !== tus;
  }
  function sec(k) { cizgiler = []; tanilar = []; sonTus = null; tus = k; sekmeCiz(); oyun.degisti(k); tuvalCiz(); oneriCiz(); }

  window.KareKlavye = {
    get tus() { return tus; }, kalipIndir, iskelet, tazele: oneriCiz,
    ekle,
    baglan(o) { oyun = o; },
    // izinli: bu oyunda açık olan sekmeler; secili artık yoksa ilki
    ac(izinli, secili, oner) { oneriler = oner; sekmeler = [...izinli, 'liste']; tus = izinli.includes(secili) ? secili : izinli[0]; cizgiler = []; tanilar = []; sekmeCiz(); kalipIndir().then(tanit, () => {}); tuvalCiz(); oneriCiz(); },
    sil() { cizgiler = []; tanilar = []; tuvalCiz(); oneriCiz(); },
    // Çizilip seçilmemiş kanji varsa ilk adayı yazılır
    tamamla() { if (cizgiler.length && tanilar.length) harf(tanilar[0]); },
    // Yazılanı kelimeye çevirir: 食 → 食べる. uyar(w): bu kelime şimdi oynanabilir mi. Birden çok karşılık varsa null, öneriler zaten görünür; öneri kapalıysa ilk uyan.
    coz(v, uyar) {
      v = v.trim(); if (/んn$/.test(v)) v = v.slice(0, -1); if (!kanjili(v) || oyun.sozluk().yazi.has(v)) return v;
      const l = sozler(v), u = l.filter(uyar); return !l.length ? v : u.length === 1 || (u.length && !oneriler) ? u[0].t : l.length === 1 || !oneriler ? l[0].t : null;
    }
  };
})();
