// Cümle bankası: kanji elle çizilir, o kanjinin geçtiği cümleler çıkar. Cümleler (cumleler.js) ve çizim kalıpları ilk açılışta iner.
(() => {
  const $ = id => document.getElementById(id), KANJI = /[㐀-䶿一-鿿]/g, ILK = 30;
  let kalip = null, cumleler = null, kanjiler = null, cizgiler = [], cizilen = null, yanda = false, secildi = false, renkAl = () => '';
  let sinav = null; // sınav modunda oyunun yazılabilen kelimeleri (Map); yalnız bunların sınav destelerindeki cümleleri çıkar
  // tek sefer iner; olmazsa sonraki açılışta yeniden denenir
  let inis = null;
  const indir = () => inis ??= Promise.all([
    fetch('kanji-kalip.bin').then(y => { if (!y.ok) throw 0; return y.arrayBuffer(); }).then(b => { kalip = KanjiCizim.ac(b); }),
    new Promise((ok, hata) => { const s = document.createElement('script'); s.src = 'cumleler.js'; s.onload = ok; s.onerror = hata; document.head.append(s); }).then(() => {
      cumleler = KARE_CUMLE.map(([g, tr, sira, kic]) => { const parca = g.split('\u200b').map(x => x.match(/^(.+)\[(.+)\]$/)?.slice(1) || [x]); return { parca, duz: parca.map(p => p[0]).join(''), tr, kic, sozler: sira.map(n => KARE_SOZLUK.kelimeler[n][0]) }; });
      kanjiler = new Set(cumleler.flatMap(c => c.duz.match(KANJI) || []));
    })]).catch(e => { inis = null; throw e; });

  // Cümlenin kutusu; vurgu: kalın gösterilecek kanji ya da kelimeler. Zayıf kelimeler kart rengiyle yazılır.
  function kutu(c, vurgu) {
    const d = document.createElement('div'), jp = document.createElement('p'), tr = document.createElement('p'), renk = new Array(c.duz.length).fill(''), kalin = new Array(c.duz.length).fill(false);
    const isaretle = (t, f) => { for (let i = c.duz.indexOf(t); i >= 0; i = c.duz.indexOf(t, i + 1)) for (let k = i; k < i + t.length; k++) f(k); };
    for (const s of c.sozler) { const r = renkAl(s); if (r === 'r' || r === 'y') isaretle(kok(s, c.duz), k => { if (renk[k] !== 'r') renk[k] = r; }); }
    for (const v of [vurgu].flat()) isaretle(kok(v, c.duz), k => { kalin[k] = true; });
    d.className = 'cumle'; jp.lang = 'ja'; let i = 0;
    for (const [t, o] of c.parca) {
      const yaz = [], bas = i; for (const h of t.split('')) { const s = renk[i] + kalin[i], q = yaz.at(-1); if (q?.s === s) q.t += h; else yaz.push({ s, t: h, r: renk[i], b: kalin[i] }); i++; }
      const l = yaz.map(q => { const e = document.createElement(q.b ? 'mark' : 'span'); e.className = q.r; e.textContent = q.t; return e; });
      if (o) { const r = document.createElement('ruby'), rt = document.createElement('rt'); rt.textContent = o; r.append(...l, rt); jp.append(r); } else jp.append(...l);
    }
    tr.textContent = c.tr; d.append(jp, tr); return d;
  }
  // Çekimli geçen kelime (従う → 従って): sondaki kanalar atılarak aranır
  function kok(s, duz) { let t = s; while (t && !duz.includes(t) && !/[㐀-䶿一-鿿]$/.test(t)) t = t.slice(0, -1); return t && duz.includes(t) ? t : '\0'; }
  // Önce çizilen kanjiyi içeren kırmızı ve sarı kelimeler, sonra başka zayıf kelime geçenler; eşitlerde kısa cümle önde
  const sinavSozleri = (c, k) => c.kic ? c.sozler.filter(s => s.includes(k) && sinav.has(s)) : [];
  function ara(k) {
    const puan = c => Math.max(0, ...c.sozler.map(s => ({ r: 2, y: 1 })[renkAl(s)] ? ({ r: 2, y: 1 })[renkAl(s)] + (s.includes(k) ? 2 : 0) : 0));
    return cumleler.filter(c => sinav ? sinavSozleri(c, k).length : c.duz.includes(k)).map(c => ({ c, p: puan(c) })).sort((a, b) => b.p - a.p || a.c.duz.length - b.c.duz.length).map(x => x.c);
  }
  function goster(k) {
    const l = ara(k), g = $('cumleler'); let n = ILK; secildi = true; $('ciz').hidden = !yanda; g.hidden = false; $('yenidenciz').hidden = yanda; $('bankabaslik').textContent = `${k} · ${l.length}`;
    const devam = Object.assign(document.createElement('button'), { type: 'button', className: 'dugme', textContent: 'Daha fazla' }), ul = document.createElement('ul');
    const li = c => { const x = document.createElement('li'); x.append(kutu(c, sinav ? sinavSozleri(c, k) : k)); return x; };
    ul.append(...l.slice(0, n).map(li)); devam.hidden = l.length <= n; devam.style.cssText = 'width:100%;margin-top:14px'; devam.onclick = () => { ul.append(...l.slice(n, n += ILK).map(li)); devam.hidden = l.length <= n; };
    if (l.length) g.replaceChildren(ul, devam); else { const p = document.createElement('p'); p.textContent = `${k} ile yazabileceğin sınav kelimesi yok.`; g.replaceChildren(p); }
    g.scrollTop = 0;
  }

  // ---- çizim ----
  const tuval = $('tuval'), kalem = tuval.getContext('2d'), yer = e => { const r = tuval.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  function ciz() {
    const en = Math.round(tuval.clientWidth * devicePixelRatio); if (tuval.width !== en) tuval.width = tuval.height = en;
    kalem.clearRect(0, 0, en, en); kalem.lineCap = kalem.lineJoin = 'round'; kalem.strokeStyle = getComputedStyle(tuval).color; kalem.lineWidth = en * .032;
    for (const l of cizgiler) { kalem.beginPath(); l.forEach(([x, y], i) => kalem[i ? 'lineTo' : 'moveTo'](x * en, y * en)); if (l.length === 1) kalem.lineTo(l[0][0] * en + .1, l[0][1] * en); kalem.stroke(); }
    $('cizgeri').disabled = $('cizsil').disabled = !cizgiler.length;
  }
  const not = m => { const p = document.createElement('p'); p.lang = 'tr'; p.textContent = m; $('tanilar').replaceChildren(p); };
  function tanit() {
    if (!cizgiler.length) return not('Aradığın kanjiyi kutuya çiz.');
    if (!kanjiler || !kalip) return not('Yükleniyor…');
    const l = KanjiCizim.tani(kalip, cizgiler, 60).filter(x => kanjiler.has(x.k)).slice(0, matchMedia('(max-height:499px)').matches ? 8 : 6);
    if (!l.length) return not('Tanınamadı, yeniden çiz.');
    $('tanilar').replaceChildren(...l.map(({ k }) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.onclick = () => goster(k); return b; }));
  }
  const temizle = () => { secildi = false; cizgiler = []; cizilen = null; ciz(); tanit(); };
  tuval.onpointerdown = e => { if (cizilen || e.button) return; if (secildi) { secildi = false; cizgiler = []; } tuval.setPointerCapture(e.pointerId); cizilen = { id: e.pointerId, l: [yer(e)] }; cizgiler.push(cizilen.l); ciz(); };
  tuval.onpointermove = e => { if (cizilen?.id !== e.pointerId) return; cizilen.l.push(yer(e)); ciz(); };
  tuval.onpointerup = tuval.onpointercancel = e => { if (cizilen?.id !== e.pointerId) return; cizilen = null; tanit(); };
  $('cizgeri').onclick = () => { secildi = false; cizgiler.pop(); ciz(); tanit(); }; $('cizsil').onclick = temizle;
  function cizime() { $('ciz').hidden = false; $('cumleler').hidden = $('yenidenciz').hidden = true; $('bankabaslik').textContent = 'Kanjiyi çiz'; temizle(); }
  $('yenidenciz').onclick = cizime;
  $('ciz').onmousedown = e => { if (yanda) e.preventDefault(); }; // yazı kutusu odağını kaybetmesin

  window.KareBanka = {
    // yan: oyunun yanında açılır, oyunu kilitlemez; çizim ve cümleler birlikte görünür
    // yazilan: sınav modunda oyunun kelimeleri, yoksa null
    ac(renk, yan, yazilan = null) { sinav = yazilan; renkAl = renk; yanda = yan; const d = $('banka'); d.classList.toggle('yanda', yan); if (yan) d.show(); else d.showModal(); cizime(); indir().then(() => tanit(), () => not('Cümleler inmedi. Bağlantını kontrol edip yeniden aç.')); },
    // Kelimenin geçtiği en kısa cümle (sınav modunda önce sınav destelerinden); yoksa null
    async ornek(kelime, renk, sinavMi = false) { renkAl = renk; await indir(); const l = cumleler.filter(c => c.sozler.includes(kelime)).sort((a, b) => (sinavMi ? (b.kic || 0) - (a.kic || 0) : 0) || a.duz.length - b.duz.length); return l.length ? kutu(l[0], kelime) : null; },
    ara
  };
})();
