// Harita yerleşimi: noktaların konumu. Arayüzden bağımsız; tarayıcıda ve Node'da çalışır.
// Kural: çizgiler kesişmez. Yeni nokta kesişmeyen bir yere konur, fizik de yeni kesişme yaratan adımı atmaz.
// Halkalar yerleşime hiç karışmaz: çekmez, itmez, yer kaplamaz. Yalnızca çizilir.
(function (root) {
  const yon = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const kesisir = (a, b, c, d) => yon(a, b, c) * yon(a, b, d) < 0 && yon(c, d, a) * yon(c, d, b) < 0;

  // p noktasının ab çizgisine en yakın yeri
  function izdusum(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return { x: a.x + dx * t, y: a.y + dy * t, t };
  }

  // i'nin çizgilerinin kestiği çizgi sayısı
  function kesisme(konum, baglar, i) {
    let n = 0;
    for (const e of baglar) {
      if (e.a !== i && e.b !== i) continue;
      const p = konum[e.a], q = konum[e.b]; if (!p || !q) continue;
      const x0 = Math.min(p.x, q.x), x1 = Math.max(p.x, q.x), y0 = Math.min(p.y, q.y), y1 = Math.max(p.y, q.y);
      for (const f of baglar) {
        if (f.a === e.a || f.a === e.b || f.b === e.a || f.b === e.b) continue;
        const r = konum[f.a], s = konum[f.b];
        if (!r || !s || (r.x < x0 && s.x < x0) || (r.x > x1 && s.x > x1) || (r.y < y0 && s.y < y0) || (r.y > y1 && s.y > y1)) continue;
        if (kesisir(p, q, r, s)) n++;
      }
    }
    return n;
  }

  // Bağlantısız yeni nokta için ortaya en yakın boş yer
  function bosYer(konum, baglar) {
    if (!konum.length) return { x: 0, y: 0 };
    for (let u = 0; ; u += 30) for (let k = 0; k < 24; k++) {
      const n = { x: Math.cos(k * Math.PI / 12) * u, y: Math.sin(k * Math.PI / 12) * u };
      const uzak = q => Math.hypot(q.x - n.x, q.y - n.y) > 130;
      if (konum.every(uzak) && baglar.every(b => !konum[b.a] || !konum[b.b] || uzak(izdusum(n, konum[b.a], konum[b.b])))) return n;
    }
  }

  // Sıradaki noktayı ebeveyninin çevresindeki en boş, kesişmesiz yere koyar.
  function ekle(konum, baglar) {
    const i = konum.length, bag = baglar.find(b => b.b === i), p = bag && konum[bag.a];
    if (!p) { konum.push({ ...bosYer(konum, baglar), vx: 0, vy: 0 }); return; }
    const dis = Math.atan2(p.y, p.x); let en = Infinity, yer;
    for (const u of [90, 65, 45, 30, 18, 9, 4]) for (let k = 0; k < 24; k++) {
      if (!k && en < 1000) { konum[i] = yer; return; } // kesişmesiz en uzun yer bulundu
      const a = dis + k * Math.PI / 12 + .05, n = { x: p.x + Math.cos(a) * u, y: p.y + Math.sin(a) * u, vx: 0, vy: 0 };
      konum[i] = n;
      let puan = kesisme(konum, baglar, i) * 1e6 + (90 - u) * .5 + (1 - Math.cos(a - dis)) * 5;
      for (let j = 0; j < i; j++) if (j !== bag.a) puan += 4000 / (Math.hypot(konum[j].x - n.x, konum[j].y - n.y) + 10);
      for (const f of baglar) {
        if (f.a >= i || f.b >= i) continue;
        const q = izdusum(n, konum[f.a], konum[f.b]); puan += 1500 / (Math.hypot(q.x - n.x, q.y - n.y) + 10);
      }
      if (puan < en) { en = puan; yer = n; }
    }
    konum[i] = yer;
  }

  function adim(konum, baglar, isi) {
    for (let i = 0; i < konum.length; i++) for (let j = i + 1; j < konum.length; j++) {
      const a = konum[i], b = konum[j]; let dx = a.x - b.x, dy = a.y - b.y;
      if (!dx && !dy) dx = 1;
      const d2 = Math.max(dx * dx + dy * dy, 400), f = 5200 / d2 / Math.sqrt(d2);
      a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
    }
    for (const { a: i, b: j } of baglar) {
      const a = konum[i], b = konum[j]; if (!a || !b) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 105) / d * .05;
      a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
      // çizgi, üstüne gelen yabancı noktaları iter: kelimeler çizginin altında kalmasın
      for (let n = 0; n < konum.length; n++) {
        if (n === i || n === j) continue;
        const p = konum[n];
        if ((p.x < a.x - 45 && p.x < b.x - 45) || (p.x > a.x + 45 && p.x > b.x + 45) || (p.y < a.y - 45 && p.y < b.y - 45) || (p.y > a.y + 45 && p.y > b.y + 45)) continue;
        const q = izdusum(p, a, b), ex = p.x - q.x, ey = p.y - q.y, u = Math.hypot(ex, ey);
        if (u > 45 || !u) continue;
        const g = (45 - u) / u * .04;
        p.vx += ex * g; p.vy += ey * g;
        a.vx -= ex * g * (1 - q.t); a.vy -= ey * g * (1 - q.t); b.vx -= ex * g * q.t; b.vy -= ey * g * q.t;
      }
    }
    konum.forEach((p, i) => {
      p.vx = (p.vx - p.x * .0015) * .8; p.vy = (p.vy - p.y * .0015) * .8;
      const { x, y } = p, nx = x + p.vx * isi, ny = y + p.vy * isi;
      p.x = nx; p.y = ny;
      const sonra = kesisme(konum, baglar, i); if (!sonra) return;
      p.x = x; p.y = y;
      if (sonra > kesisme(konum, baglar, i)) p.vx = p.vy = 0; else { p.x = nx; p.y = ny; }
    });
  }

  // Eksik noktaları ekler. Kayıttan açılırken hepsi birden gelir; her birinden sonra haritaya biraz yayılma payı ver.
  function tamamla(konum, baglar, sayi) {
    const cok = sayi - konum.length > 1;
    while (konum.length < sayi) { ekle(konum, baglar); if (cok) for (let k = konum.length < 100 ? 6 : 2; k--;) adim(konum, baglar, 1); }
  }

  const halkasiz = baglar => baglar.filter(b => !b.halka);
  const api = {
    kesisir,
    tamamla: (konum, baglar, sayi) => { if (konum.length < sayi) tamamla(konum, halkasiz(baglar), sayi); },
    adim: (konum, baglar, isi) => adim(konum, halkasiz(baglar), isi),
  };
  if (typeof module !== 'undefined') module.exports = api; else root.KanjiYerlesim = api;
})(this);
