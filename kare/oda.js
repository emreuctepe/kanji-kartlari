// Kanji Kare: iki kişilik oda. Hamleler sunucuya (doomreader, worker/kare.js) gider, o sıraya koyar; iki sayfa da aynı günlüğü aynı kurallarla oynatır.
// Canlı bağlantı yok: sayfa bir iki saniyede bir sorar. Saat sunucununki. Ekranı ve oyunu arayuz.js yönetir.
window.KareOda = (() => {
  const API = (location.hostname.endsWith('github.io') ? 'https://doomreader.com' : '') + '/api/kare/oda', DEPO = 'kare-oda';
  const SIRA_SURESI = 60e3; // worker/kare.js ile aynı
  const HATA = { 'oda dolu': 'Bu odada zaten iki kişi var.', 'sürüm farklı': 'İki tarafta oyunun sürümü farklı. İkiniz de sayfayı yenileyin.', 404: 'Böyle bir oda yok.', 403: 'Artık bu odada değilsin.', 429: 'Biraz bekleyip yeniden dene.' };
  let kimlik = null, hal = null, log = [], bekleyen = [], fark = 0, soruyor = false, zaman = 0, kopuk = false, dinle = () => {}, bitti = () => {};
  const sakla = () => { try { if (kimlik) localStorage.setItem(DEPO, JSON.stringify(kimlik)); else localStorage.removeItem(DEPO); } catch {} };
  const benim = () => log.filter(h => h[0] === hal.kim).length;

  async function istek(g) {
    let y; try { y = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(g), cache: 'no-store', credentials: 'omit' }); } catch { throw new Error('İnternet yok.'); }
    if (y.status === 204) return null;
    const v = await y.json().catch(() => null);
    if (!y.ok || !v) throw Object.assign(new Error(HATA[v?.hata] || HATA[y.status] || 'Odaya ulaşılamadı.'), { durum: y.status });
    return v;
  }
  function isle(v) {
    if (hal && v.tur < hal.tur) return;
    if (!hal || v.tur !== hal.tur) { log = []; bekleyen = []; }
    fark = v.simdi - Date.now(); hal = v; kopuk = false;
    if (v.bas <= log.length) log = [...log.slice(0, v.bas), ...v.hamleler];
    while (bekleyen.length && bekleyen[0].no < benim()) bekleyen.shift();
    if (v.red) bekleyen = [];
    dinle();
  }
  async function sor(ek) {
    if (!kimlik || soruyor) return;
    clearTimeout(zaman); soruyor = true; const k = kimlik, h = bekleyen[0];
    try {
      const v = await istek({ ...k, tur: hal?.tur, n: log.length, ...(ek || (h ? { is: 'hamle', no: h.no, kare: h.kare, kelime: h.kelime } : { is: 'sor' })) });
      if (k === kimlik) isle(v);
    } catch (e) {
      if (k === kimlik) { if (e.durum === 400 && h && !ek) { bekleyen.shift(); dinle(); } else if (e.durum === 403 || e.durum === 404) { birak(); bitti(e.message); } else { kopuk = true; dinle(); } }
    }
    soruyor = false; sirala();
  }
  let dokunuldu = Date.now(); addEventListener('pointerdown', () => { dokunuldu = Date.now(); }, true);
  function sirala() {
    clearTimeout(zaman); if (!kimlik || (hal && hal.ayrilan !== null) || (document.hidden && !bekleyen.length)) return; // gizliyken sormaz: davet yollayan dönünce oyun başlar
    const oynuyor = hal?.basla && !hal.doldu && hal.ayrilan === null;
    zaman = setTimeout(sor, kopuk ? 2000 : bekleyen.length ? 0 : !oynuyor ? (Date.now() - dokunuldu > 3e5 ? 1e4 : 2000) : hal.mod === 'sure' ? 1000 : 1500);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sor(); });
  const birak = () => { clearTimeout(zaman); kimlik = hal = null; log = []; bekleyen = []; kopuk = false; sakla(); };
  async function gir(g) { const v = await istek(g); birak(); kimlik = { kod: v.kod, jeton: v.jeton }; sakla(); isle(v); sirala(); }
  return {
    SIRA_SURESI,
    get hal() { return hal; }, get kopuk() { return kopuk; }, get bekleyen() { return bekleyen.length; }, get odada() { return !!kimlik; },
    simdi: () => Date.now() + fark,
    hamleler: () => [...log, ...bekleyen.map(h => [hal.kim, h.kare, h.kelime])], // sunucunun henüz almadıkları sonda
    baglan(d, b) { dinle = d; bitti = b; },
    kur: g => gir({ is: 'kur', ...g }), katil: (kod, surum) => gir({ is: 'katil', kod, surum }),
    // Yarıda kalan odaya döner; oda yoksa false
    don() { try { kimlik = JSON.parse(localStorage.getItem(DEPO)); } catch {} if (!kimlik?.kod || !kimlik.jeton) { kimlik = null; return false; } sor(); return true; },
    hamle(kare, kelime) { bekleyen.push({ no: benim() + bekleyen.length, kare, kelime }); sor(); },
    sureDoldu: () => sor({ is: 'sure' }),
    yeniden: async kareler => { const k = kimlik, v = await istek({ ...k, is: 'yeniden', tur: hal.tur, n: log.length, kareler }); if (k === kimlik) { isle(v); sirala(); } },
    ayril() { if (kimlik) istek({ ...kimlik, is: 'ayril' }).catch(() => {}); birak(); },
  };
})();
