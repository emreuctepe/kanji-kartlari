// Elle çizilen kanjiyi tanır. Tarayıcıda ve Node'da çalışır, internete hiçbir şey göndermez.
// Çizim, yönlü noktalara çevrilir; 8×8 karede dört yönün yoğunluğu kalıplarla (kanji-kalip.bin) karşılaştırılır. Çizgi sırası ve sayısı önemsizdir.
// Kalıplar IPA Gothic harflerinin iskeletinden hesaplandı; dosyada yazı tipi ya da çizgi verisi yok, yalnız bu özellikler var.
(function (root) {
  const KARE = 8, YON = 4, BOY = KARE * KARE * YON;

  // çizgiler: [[[x, y], …], …] → yönlü noktalar [{ x, y, a: açı, w: uzunluk }]
  function noktala(cizgiler) {
    const hepsi = cizgiler.flat(), en = Math.max(1e-6, Math.max(...hepsi.map(p => p[0])) - Math.min(...hepsi.map(p => p[0])), Math.max(...hepsi.map(p => p[1])) - Math.min(...hepsi.map(p => p[1]))), adim = en / 48, l = [];
    for (const c of cizgiler) {
      const s = [c[0]]; for (const p of c) { const q = s.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= adim * 2) s.push(p); } // titremeyi süz
      if (s.at(-1) !== c.at(-1)) s.push(c.at(-1));
      for (let i = 1; i < s.length; i++) {
        const [x0, y0] = s[i - 1], [x1, y1] = s[i], u = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(u / adim)); if (!u) continue;
        for (let k = 0; k < n; k++) { const t = (k + .5) / n; l.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: Math.atan2(y1 - y0, x1 - x0), w: u / n / en }); }
      }
    }
    return l;
  }
  // Bir eksendeki sık yerleri açıp boş yerleri daraltan dönüşüm (0-1 → 0-1)
  function esitle(v, w, pay) {
    const N = 32, h = new Float64Array(N), top = w.reduce((a, b) => a + b, 0) || 1;
    v.forEach((x, i) => { for (let d = -3; d <= 3; d++) { const b = Math.floor(x * N) + d; if (b >= 0 && b < N) h[b] += w[i] * (4 - Math.abs(d)) / 16 / top; } });
    const t = h.reduce((a, b) => a + b, 0) || 1, k = [0]; for (let i = 0; i < N; i++) k.push(k[i] + pay * h[i] / t + (1 - pay) / N);
    return x => { const p = Math.min(N - 1e-9, Math.max(0, x * N)), i = Math.floor(p); return k[i] + (k[i + 1] - k[i]) * (p - i); };
  }
  // yönlü noktalar → uzunluğu 1 olan özellik dizisi
  function ozellik(l, pay = .5) {
    const xs = l.map(p => p.x), ys = l.map(p => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys), g = Math.max(...xs) - x0, b = Math.max(...ys) - y0, en = Math.max(g, b) || 1;
    const oran = r => Math.sqrt(Math.sin(Math.PI / 2 * r)), W = g >= b ? 1 : Math.max(oran(g / en), g / en), H = b >= g ? 1 : Math.max(oran(b / en), b / en); // 一 gibi ince biçimler şişmesin
    const w = l.map(p => p.w), fx = esitle(xs.map(x => g ? (x - x0) / g : .5), w, g / en > .3 ? pay : 0), fy = esitle(ys.map(y => b ? (y - y0) / b : .5), w, b / en > .3 ? pay : 0);
    const o = new Float32Array(BOY);
    for (const p of l) {
      const x = (.5 + ((g ? fx((p.x - x0) / g) : .5) - .5) * W) * KARE - .5, y = (.5 + ((b ? fy((p.y - y0) / b) : .5) - .5) * H) * KARE - .5;
      const a = Math.atan2(Math.sin(p.a) * (b ? H / b : 0), Math.cos(p.a) * (g ? W / g : 0)) || 0, yon = ((a / Math.PI + 2) % 1) * YON, y1 = Math.floor(yon) % YON, yp = yon - Math.floor(yon);
      const ix = Math.round(x), iy = Math.round(y);
      for (let j = iy - 2; j <= iy + 2; j++) for (let i = ix - 2; i <= ix + 2; i++) {
        if (i < 0 || j < 0 || i >= KARE || j >= KARE) continue;
        const k = p.w * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / 1.1), n = (j * KARE + i) * YON;
        o[n + y1] += k * (1 - yp); o[n + (y1 + 1) % YON] += k * yp;
      }
    }
    return birle(o.map(Math.sqrt));
  }
  function birle(o) { let t = 0; for (const x of o) t += x * x; t = Math.sqrt(t) || 1; return o.map(x => x / t); }

  // Kalıp dosyası: "uzunluk (2 bayt) · kanjiler (UTF-8) · kanji başına 128 bayt (değer başına 4 bit)"
  function paketle(kanjiler, dizi) {
    const ad = new TextEncoder().encode(kanjiler.join('')), b = new Uint8Array(2 + ad.length + kanjiler.length * BOY / 2);
    b[0] = ad.length & 255; b[1] = ad.length >> 8; b.set(ad, 2);
    dizi.forEach((o, n) => { const en = Math.max(...o); for (let i = 0; i < BOY; i++) b[2 + ad.length + n * BOY / 2 + (i >> 1)] |= Math.round(o[i] / en * 15) << (i & 1 ? 4 : 0); });
    return b;
  }
  function ac(b) {
    b = new Uint8Array(b); const u = b[0] | b[1] << 8, kanjiler = [...new TextDecoder().decode(b.subarray(2, 2 + u))], bas = 2 + u;
    return { kanjiler, dizi: kanjiler.map((_, n) => birle(Float32Array.from({ length: BOY }, (_, i) => b[bas + n * BOY / 2 + (i >> 1)] >> (i & 1 ? 4 : 0) & 15))) };
  }
  // En benzeyen kanjiler, iyi olan önce: [{ k, p: 0-1 }]. ek(k): bağlama göre küçük bir artı
  function tani(kalip, cizgiler, adet = 10, ek = () => 0) {
    const l = noktala(cizgiler); if (!l.length) return [];
    const egik = e => ozellik(l.map(p => ({ ...p, x: p.x + e * p.y, a: Math.atan2(Math.sin(p.a), Math.cos(p.a) + e * Math.sin(p.a)) }))), o = [egik(0), egik(-.18), egik(.18)]; // sağa sola yatık yazanlar için
    return kalip.kanjiler.map((k, n) => { const d = kalip.dizi[n]; let en = 0; for (const q of o) { let p = 0; for (let i = 0; i < BOY; i++) p += q[i] * d[i]; if (p > en) en = p; } return { k, p: en + ek(k) }; }).sort((a, b) => b.p - a.p).slice(0, adet);
  }

  const api = { noktala, ozellik, paketle, ac, tani, BOY };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiCizim = api;
})(this);
