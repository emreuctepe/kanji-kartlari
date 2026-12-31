// Elle çizilen kanjiyi tanır. Tarayıcıda ve Node'da çalışır, internete hiçbir şey göndermez.
// Çizim, yönlü noktalara çevrilir; 8×8 karede dört yönün yoğunluğu kalıplarla (kanji-kalip.bin) karşılaştırılır. Çizgi sırası ve sayısı önemsizdir.
// Sonra en benzeyenler çizgi çizgi eşleştirilir: her çizginin yeri, biçimi ve yönü. Sıra ve sayı farkı elemez, az puan götürür; bitişik yazılan çizgiler de tanınır.
// Özellikler IPA Gothic harflerinin iskeleti ile KanjiVG çizgilerinden; çizgiler KanjiVG'den (© Ulrich Apel, CC BY-SA 3.0, kanjivg.tagaini.net). Kalıp dosyası da CC BY-SA 3.0.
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

  // ---- çizgi eşleştirme ----
  const NOKTA = 6;
  // Çizgiyi boyunca eşit aralıklı n noktaya indirir
  function ornekle(c, n = NOKTA) {
    const u = [0]; for (let i = 1; i < c.length; i++) u.push(u[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
    const top = u.at(-1); if (!top) return Array.from({ length: n }, () => [c[0][0], c[0][1]]);
    let i = 1; return Array.from({ length: n }, (_, k) => { const h = top * k / (n - 1); while (i < c.length - 1 && u[i] < h) i++; const t = Math.min(1, Math.max(0, (h - u[i - 1]) / (u[i] - u[i - 1] || 1))); return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * t, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t]; });
  }
  // Bütün çizgiler 0-1 karesine, ortalanmış; en–boy oranı yarı yarıya korunur (dar ya da basık yazanlar için)
  function sigdir(cizgiler) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const c of cizgiler) for (const [x, y] of c) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const g = x1 - x0, b = y1 - y0, en = Math.max(g, b) || 1, ol = v => v / en > .35 ? 1 / Math.sqrt(v * en) : 1 / en, a = ol(g), c = ol(b);
    return cizgiler.map(l => l.map(([x, y]) => [.5 + (x - (x0 + x1) / 2) * a, .5 + (y - (y0 + y1) / 2) * c]));
  }
  function uzaklik(a, b) { // iki çizgi: noktaların uzaklığı ve yön farkı; ters yönde çizilmişse küçük ceza
    let d = 0, t = 0; const n = a.length; for (let i = 0; i < n; i++) { d += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); t += Math.hypot(a[i][0] - b[n - 1 - i][0], a[i][1] - b[n - 1 - i][1]); }
    const ters = t / n + .06 < d / n, ax = a[n - 1][0] - a[0][0], ay = a[n - 1][1] - a[0][1], k = ters ? -1 : 1, bx = k * (b[n - 1][0] - b[0][0]), by = k * (b[n - 1][1] - b[0][1]);
    return (ters ? t / n + .06 : d / n) + .35 * Math.hypot(ax - bx, ay - by);
  }
  // Çizginin öteki çizimin mürekkebine ortalama uzaklığı: bitişik yazılmış çizgi aslında çizilmiştir
  function ortulu(c, hepsi) { let t = 0; for (const p of c) { let en = .09; for (const q of hepsi) { const x = p[0] - q[0], y = p[1] - q[1], d = x * x + y * y; if (d < en) en = d; } t += Math.sqrt(en); } return t / c.length; }
  const boyu = c => { let u = 0; for (let i = 1; i < c.length; i++) u += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return u; };
  // En ucuz eşleştirme (Macar yöntemi); M: n×m, n <= m. Sonuç: satır → sütun
  function esle(M, n, m) {
    const u = new Float64Array(n + 1), v = new Float64Array(m + 1), p = new Int32Array(m + 1), yol = new Int32Array(m + 1);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const enAz = new Float64Array(m + 1).fill(Infinity), g = new Uint8Array(m + 1);
      do { g[j0] = 1; const i0 = p[j0]; let d = Infinity, j1 = 0; for (let j = 1; j <= m; j++) if (!g[j]) { const c = M[i0 - 1][j - 1] - u[i0] - v[j]; if (c < enAz[j]) { enAz[j] = c; yol[j] = j0; } if (enAz[j] < d) { d = enAz[j]; j1 = j; } }
        for (let j = 0; j <= m; j++) if (g[j]) { u[p[j]] += d; v[j] -= d; } else enAz[j] -= d; j0 = j1; } while (p[j0]);
      do { const j1 = yol[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const s = new Array(n); for (let j = 1; j <= m; j++) if (p[j]) s[p[j] - 1] = j - 1; return s;
  }
  // 0: aynı; büyüdükçe uzak. a: çizilen, b: kalıp ({ c: çizgiler, s: sık noktalar })
  function cizgiFarki(a, b) {
    const cev = a.c.length > b.c.length, k = cev ? b : a, y = cev ? a : b, n = k.c.length, m = y.c.length;
    const M = k.c.map(p => y.c.map(q => uzaklik(p, q))), s = esle(M, n, m), alinan = new Set(); let t = 0, ag = 0, ters = 0;
    for (let i = 0; i < n; i++) { const p = k.c[i], q = y.c[s[i]], w = .25 + Math.max(boyu(p), boyu(q)); alinan.add(s[i]); // tek çizgi birkaç kalıp çizgisini kapsıyorsa (bitişik yazı) biçim farkı yerine örtme sayılır
      const o = n < m && M[i][s[i]] > .05 ? .05 + 1.6 * Math.max(ortulu(p, y.s), ortulu(q, k.s)) : Infinity; t += w * Math.min(M[i][s[i]], o, .6); ag += w; for (let j = 0; j < i; j++) if (s[j] > s[i]) ters++; }
    for (let j = 0; j < m; j++) if (!alinan.has(j)) { const w = .25 + boyu(y.c[j]); t += w * Math.min(.6, .1 + 2 * ortulu(y.c[j], k.s)); ag += w; }
    return t / ag + (n > 1 ? .03 * ters / (n * (n - 1) / 2) : 0) + .015 * Math.min(4, m - n);
  }
  const hazirla = c => { const l = sigdir(c); return { c: l.map(x => ornekle(x)), s: l.flatMap(x => ornekle(x, 16)) }; };

  // Kalıp dosyasının biçimi tools/build_kalip.js'te (Kanji Kartları deposu); çizgisiz eski dosya da açılır
  function paketle(kanjiler, dizi, cizgi) {
    const ad = new TextEncoder().encode(kanjiler.join('')), N = kanjiler.length, say = cizgi ? N + 9 * cizgi.reduce((t, c) => t + c.length, 0) : 0, b = new Uint8Array(2 + ad.length + N * BOY / 2 + say);
    b[0] = ad.length & 255; b[1] = ad.length >> 8; b.set(ad, 2);
    dizi.forEach((o, n) => { const en = Math.max(...o); for (let i = 0; i < BOY; i++) b[2 + ad.length + n * BOY / 2 + (i >> 1)] |= Math.round(o[i] / en * 15) << (i & 1 ? 4 : 0); });
    let p = 2 + ad.length + N * BOY / 2; if (cizgi) { for (const c of cizgi) b[p++] = c.length;
      for (const c of cizgi) { if (!c.length) continue; const h = c.flat(), x0 = Math.min(...h.map(q => q[0])), y0 = Math.min(...h.map(q => q[1])), en = Math.max(Math.max(...h.map(q => q[0])) - x0, Math.max(...h.map(q => q[1])) - y0) || 1;
        for (const l of c) { const v = ornekle(l).flatMap(([x, y]) => [Math.round((x - x0) / en * 63), Math.round((y - y0) / en * 63)]); for (let i = 0; i < 12; i += 4) { b[p++] = v[i] | v[i + 1] << 6 & 192; b[p++] = v[i + 1] >> 2 | v[i + 2] << 4 & 240; b[p++] = v[i + 2] >> 4 | v[i + 3] << 2; } } } }
    return b;
  }
  function ac(b) {
    b = new Uint8Array(b); const u = b[0] | b[1] << 8, kanjiler = [...new TextDecoder().decode(b.subarray(2, 2 + u))], bas = 2 + u, N = kanjiler.length;
    const k = { kanjiler, dizi: kanjiler.map((_, n) => birle(Float32Array.from({ length: BOY }, (_, i) => b[bas + n * BOY / 2 + (i >> 1)] >> (i & 1 ? 4 : 0) & 15))) };
    let p = bas + N * BOY / 2; if (b.length <= p) return k;
    const say = b.subarray(p, p += N), yer = new Uint32Array(N), hazir = new Map(); for (let n = 0; n < N; n++) { yer[n] = p; p += 9 * say[n]; }
    k.say = say; k.cizgi = n => { // gerektikçe açılır
      let c = hazir.get(n); if (c || !say[n]) return c; const l = [];
      for (let i = 0, q = yer[n]; i < say[n]; i++) { const v = []; for (let j = 0; j < 3; j++, q += 3) v.push(b[q] & 63, b[q] >> 6 | (b[q + 1] & 15) << 2, b[q + 1] >> 4 | (b[q + 2] & 3) << 4, b[q + 2] >> 2); l.push(Array.from({ length: NOKTA }, (_, j) => [v[2 * j], v[2 * j + 1]])); }
      hazir.set(n, c = hazirla(l)); return c;
    };
    return k;
  }
  // Sırayla, ucuz: aynı sayıda çizgisi olanların baş ve son noktaları
  function siraFarki(a, b) { let t = 0; for (let i = 0; i < a.c.length; i++) for (const j of [0, NOKTA - 1]) t += Math.hypot(a.c[i][j][0] - b.c[i][j][0], a.c[i][j][1] - b.c[i][j][1]); return t / a.c.length; }
  const ADAY = 70, SIRALI = 30, PAY = 1.1; // çizgileri karşılaştırılanlar: özelliği en benzeyen ADAY kanji ile sırayla en benzeyen SIRALI kanji; PAY: çizgi farkının ağırlığı
  // En benzeyen kanjiler, iyi olan önce: [{ k, p }]. ek(k): bağlama göre küçük bir artı
  function tani(kalip, cizgiler, adet = 10, ek = () => 0) {
    const l = noktala(cizgiler); if (!l.length) return [];
    const egik = e => ozellik(l.map(p => ({ ...p, x: p.x + e * p.y, a: Math.atan2(Math.sin(p.a), Math.cos(p.a) + e * Math.sin(p.a)) }))), o = [egik(0), egik(-.18), egik(.18)]; // sağa sola yatık yazanlar için
    const s = kalip.kanjiler.map((k, n) => { const d = kalip.dizi[n]; let en = 0; for (const q of o) { let p = 0; for (let i = 0; i < BOY; i++) p += q[i] * d[i]; if (p > en) en = p; } return { k, n, p: en + ek(k) }; }).sort((a, b) => b.p - a.p);
    if (!kalip.cizgi) return s.slice(0, adet);
    const a = hazirla(cizgiler), bas = Math.max(ADAY, adet), kalan = s.slice(bas).filter(x => kalip.say[x.n] === cizgiler.length).map(x => ({ x, f: siraFarki(a, kalip.cizgi(x.n)) })).sort((x, y) => x.f - y.f).slice(0, SIRALI).map(x => x.x);
    return [...s.slice(0, bas), ...kalan].map(x => { const b = kalip.cizgi(x.n); return { k: x.k, p: x.p - PAY * (b ? cizgiFarki(a, b) : .1) }; }).sort((x, y) => y.p - x.p).slice(0, adet);
  }

  const api = { noktala, ozellik, birle, paketle, ac, tani, BOY };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiCizim = api;
})(this);
