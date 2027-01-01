// Bulut kaydı: ilerlemenin bir kopyası doomreader hesabında durur, cihazlar birbirine eşitlenir.
// Asıl kayıt her zaman bu tarayıcıdadır (localStorage kk.*); hesapsız ve internetsiz her şey eskisi gibi çalışır.
//
// Kayıt parçalara ayrılır, her parçanın adı "alan:ad":
//   oturum:<id>  kk.sessions    deste:<id>  kk.userdecks    kare:<id>  kk.karedecks    begeni:<cümle>  kk.sfavs    tur:<an>  kk.rounds
//   sanla:<0–63>  kk.sanla (kaydırma cevapları; cümleler özetlerine göre 64 kümeye bölünür, kümede yeni tarihli cevap kalır)
// KURAL: eşitleme bu cihazdaki basışı silmez. Olmayan parça eklenir; iki yerde de değişmişse birleştirilir.
// Silme yalnız Kare destesi ve beğenide taşınır, o da burada açıkça silinmişse.
// kk.hesap { eposta, anahtar, bitti? } · kk.bulut { son: görülen sürüm, b: { "alan:ad": [sürüm, özet] }, saat, ozet, ozetSaat, sanlaRed: sunucunun sanla'yı reddettiği an }
(function (root) {
  'use strict';
  const nesne = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, dizi = x => Array.isArray(x) ? x : [];
  const SILINIR = { kare: 'kk.karedecks', begeni: 'kk.sfavs' }, TUR_OMRU = 400 * 864e5;
  function ozetle(s) {
    let a = 5381, b = 52711;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36);
  }
  // Kaydırma cevapları: cümle başına ayrı parça binlerce kayıt olurdu. Anahtarlar sıralanır ki aynı içerik iki cihazda aynı özeti versin
  const KUME = 64, kume = c => { let h = 7; for (let i = 0; i < c.length; i++) h = Math.imul(h ^ c.charCodeAt(i), 16777619); return String(((h ^ h >>> 15) >>> 0) % KUME); }, sirali = o => Object.fromEntries(Object.keys(o).sort().map(c => [c, o[c]]));
  function sanlaKumeleri(o) {
    const g = {}; for (const [c, x] of Object.entries(nesne(o))) if (Array.isArray(x)) (g[kume(c)] ||= {})[c] = x;
    return Object.entries(g).map(([n, v]) => [n, sirali(v)]);
  }
  const BOS = new Set(['{}', '{"t0":0,"k":[],"e":[]}']); // içi boşalmış parça
  // ---- kayıt ↔ parçalar (oku(ad) → değer | null) ----
  function topla(oku) {
    const p = new Map(), ekle = (alan, ad, v) => { if (ad) p.set(`${alan}:${ad}`, JSON.stringify(v)); };
    for (const [id, s] of Object.entries(nesne(oku('kk.sessions')))) if (s && Array.isArray(s.k) && s.e?.length) ekle('oturum', id, { t0: s.t0, k: s.k, e: s.e });
    for (const d of dizi(oku('kk.userdecks'))) if (d?.id) ekle('deste', d.id, d);
    for (const d of dizi(oku('kk.karedecks'))) if (d?.id) ekle('kare', d.id, d);
    for (const [c, x] of Object.entries(nesne(oku('kk.sfavs')))) if (x?.t) ekle('begeni', c, x);
    for (const r of dizi(oku('kk.rounds'))) if (r?.t) ekle('tur', String(r.t), r);
    for (const [n, v] of sanlaKumeleri(oku('kk.sanla'))) ekle('sanla', n, v);
    return p;
  }
  const uygun = (alan, v) => v && typeof v === 'object' && (alan === 'oturum' ? Number.isFinite(v.t0) && Array.isArray(v.k) && Array.isArray(v.e) && v.e.every(e => Array.isArray(e) && typeof v.k[e[1]] === 'string')
    : alan === 'deste' ? v.id && v.title && Array.isArray(v.sents) && Array.isArray(v.words)
    : alan === 'kare' ? /^kare\w+$/.test(v.id) && Array.isArray(v.k)
    : alan === 'sanla' ? !Array.isArray(v) && Object.values(v).every(x => Array.isArray(x) && (x[0] === 1 || x[0] === -1) && x[1] > 0)
    : alan === 'begeni' ? v.t > 0 : v.t > 0 && Array.isArray(v.d));
  // İki yerde de değişmiş parça. Dönen metin bu cihazda kalacak olandır.
  function birlestir(alan, yerel, uzak, acik) {
    if (uzak === null) return yerel; // orada silinmiş, burada değişmiş: kalsın
    if (yerel === null || yerel === undefined) return uzak;
    const y = JSON.parse(yerel), u = JSON.parse(uzak);
    if (alan === 'oturum') return !acik && u.e.length > y.e.length ? uzak : yerel; // oturumu yazan tek cihazdır; uzun olan eksiksizidir
    if (alan === 'begeni') {
      const n = y.note || '', m = u.note || '';
      return JSON.stringify({ t: Math.min(y.t, u.t), note: !n || m.includes(n) ? m : !m || n.includes(m) ? n : `${n}\n${m}` });
    }
    if (alan === 'sanla') { for (const c in y) if (!u[c] || y[c][1] > u[c][1]) u[c] = y[c]; return JSON.stringify(sirali(u)); }
    return yerel;
  }
  // Parçaları kayda yazar. deg: Map("alan:ad" → metin | null). Yalnız değişen anahtarlar yazılır; sığmazsa hata atar.
  function yerlestir(oku, yaz, deg) {
    const grup = {};
    for (const [k, v] of deg) { const i = k.indexOf(':'); (grup[k.slice(0, i)] ||= []).push([k.slice(i + 1), v === null ? null : JSON.parse(v)]); }
    if (grup.oturum) { const o = nesne(oku('kk.sessions')); for (const [id, v] of grup.oturum) o[id] = v; yaz('kk.sessions', o); }
    if (grup.begeni) { const o = nesne(oku('kk.sfavs')); for (const [c, v] of grup.begeni) if (v) o[c] = v; else delete o[c]; yaz('kk.sfavs', o); }
    if (grup.sanla) {
      const o = nesne(oku('kk.sanla')), yeni = new Set(grup.sanla.map(x => x[0]));
      for (const c of Object.keys(o)) if (yeni.has(kume(c))) delete o[c];
      for (const [, v] of grup.sanla) Object.assign(o, v); yaz('kk.sanla', o);
    }
    for (const [alan, ad] of [['deste', 'kk.userdecks'], ['kare', 'kk.karedecks'], ['tur', 'kk.rounds']]) if (grup[alan]) {
      const kim = x => String(alan === 'tur' ? x?.t : x?.id), yeni = new Map(grup[alan]);
      const l = dizi(oku(ad)).flatMap(x => { const k = kim(x); if (!yeni.has(k)) return [x]; const v = yeni.get(k); yeni.delete(k); return v ? [v] : []; });
      for (const v of yeni.values()) if (v) l.push(v);
      if (alan !== 'deste') l.sort((a, b) => a.t - b.t);
      yaz(ad, l);
    }
  }
  // Buluttan gelenler → { deg: kayda yazılacaklar }. b (bilinenler) güncellenir; bu cihazda farklı kalan parça sonra gönderilir.
  function isle(yerel, b, gelen, acikId, simdi = Date.now()) {
    const deg = new Map();
    for (const { alan, ad, veri, surum } of gelen) {
      const k = `${alan}:${ad}`, burada = yerel.has(k) ? yerel.get(k) : null, onceki = b[k];
      let v = null;
      if (veri !== null) { try { v = JSON.parse(veri); } catch { continue; } if (!uygun(alan, v)) continue; }
      const bos = veri === null || BOS.has(veri) || alan === 'oturum' && !v.e.length; // silinmiş ya da tek basışı geri alınmış
      if (alan === 'tur' && +ad < simdi - TUR_OMRU || bos && burada === null) { b[k] = [surum, '']; continue; }
      const ayni = burada === veri || (burada !== null && veri !== null && ozetle(burada) === ozetle(veri));
      const degisti = burada === null ? Boolean(onceki?.[1]) && alan in SILINIR : !onceki || onceki[1] !== ozetle(burada);
      b[k] = [surum, bos ? '' : ozetle(veri)];
      if (ayni) continue;
      const kalan = degisti ? burada === null && veri !== null && onceki[1] === ozetle(veri) ? null : birlestir(alan, burada, veri, ad === acikId) : veri;
      if (kalan !== burada) deg.set(k, kalan);
    }
    return deg;
  }
  // Gönderilecekler: [alan, ad, veri, onceki]. sorunlu: burada kaybolmuş ama silinmemiş parça var, baştan alınmalı.
  function bekleyen(yerel, b, oku, acikId) {
    const l = []; let sorunlu = false;
    const ekle = (k, v, s) => { const i = k.indexOf(':'); l.push([k.slice(0, i), k.slice(i + 1), v, s]); };
    for (const [k, v] of yerel) if (b[k]?.[1] !== ozetle(v)) ekle(k, v, b[k]?.[0] || 0);
    for (const [k, [surum, oz]] of Object.entries(b)) {
      if (!oz || yerel.has(k)) continue;
      const alan = k.slice(0, k.indexOf(':'));
      if (alan in SILINIR && oku(SILINIR[alan]) !== null) ekle(k, null, surum);
      else if (k === `oturum:${acikId}`) ekle(k, '{"t0":0,"k":[],"e":[]}', surum); // açık oturumun tek basışı geri alındı
      else if (alan === 'sanla' && oku('kk.sanla') !== null) ekle(k, '{}', surum); // kümedeki tek cevap geri alındı
      else if (alan !== 'tur') { delete b[k]; sorunlu = true; }
    }
    return { l, sorunlu };
  }
  // Aynı basış iki oturumda olabilir (JSON yüklenmiş cihaz sonra hesaba bağlanırsa); iki oturumda an + kelime aynıysa bir kez sayılır.
  function basislar(oturumlar) {
    const l = [];
    for (const s of Object.values(nesne(oturumlar))) for (const e of s?.e || []) { const ck = s.k?.[e[1]]; if (ck) l.push({ t: s.t0 + e[0], gk: ck.slice(ck.indexOf('/') + 1), y: e[2] === 1, w: e[5] > 1 ? 3 : 1, s }); }
    l.sort((a, b) => a.t - b.t);
    return l.filter((x, i) => { for (let j = i - 1; j >= 0 && l[j].t === x.t; j--) if (l[j].gk === x.gk && l[j].s !== x.s) return false; return true; });
  }
  // Kanji Bağlantı'nın okuduğu özet; biçim oradaki kartlar.js ile aynı: { "kelime|okunuş": [yeşil, kırmızı, son 16 basış, son gün] }
  function kartOzeti(oturumlar) {
    const k = {};
    for (const { t, gk, y, w } of basislar(oturumlar)) {
      if (!/^[^|]{1,39}\|[^|]{1,39}$/.test(gk)) continue;
      const s = k[gk] ||= [0, 0, '', 0];
      if (y) s[0]++; else s[1] += w;
      s[2] = (s[2] + (y ? 1 : w > 1 ? 3 : 0)).slice(-16); s[3] = Math.max(0, Math.floor(t / 864e5));
    }
    return k;
  }
  const saf = { ozetle, topla, yerlestir, isle, birlestir, bekleyen, basislar, kartOzeti };
  if (typeof module !== 'undefined') { module.exports = saf; return; }

  // ---- ağ ----
  // Yayında doomreader.com'un sunucusu; yerelde aynı kökteki /api (temp önizlemesi oraya aktarır)
  const API = (location.hostname.endsWith('github.io') ? 'https://doomreader.com' : '') + '/api/hesap/';
  const PAKET = 250000, KAPANIS = 60000, BEKLE = 20000, OZET_ARA = 5 * 60000;
  const HATA = { 400: 'E-posta adresi geçersiz görünüyor.', 413: 'Kayıt buluta sığmadı. Bu cihazdaki kaydın duruyor.', 429: 'Az önce kod istendi. Biraz bekleyip yeniden dene.', 502: 'E-posta gönderilemedi. Biraz sonra yeniden dene.', 503: 'Giriş şu an kapalı.' };
  const oku = ad => { try { return JSON.parse(localStorage.getItem(ad)); } catch { return null; } };
  const yaz = (ad, v) => { try { localStorage.setItem(ad, JSON.stringify(v)); } catch { throw new Error('Tarayıcının kayıt alanı dolu; buluttakiler bu cihaza sığmadı.'); } };
  const hesap = () => { const h = oku('kk.hesap'); return h?.anahtar ? h : null; };
  const durumOku = () => { const d = nesne(oku('kk.bulut')); return { ...d, son: d.son || 0, b: nesne(d.b) }; };
  const baslangic = () => yaz('kk.bulut', { son: 0, b: {} }); // girişte her parça yeniden karşılaştırılır
  let acik = () => '', yazdir = () => {}, hata = '', calisiyor = false, zamanlayici = 0;
  const haber = (ad, detail) => document.dispatchEvent(new CustomEvent(ad, { detail }));

  async function istek(yol, yontem, govde, h = hesap(), keepalive = false) {
    const b = {}; let y;
    if (h) b.authorization = `Anahtar ${h.anahtar}`;
    if (govde) b['content-type'] = 'application/json';
    try { y = await fetch(API + yol, { method: yontem, headers: b, body: govde && JSON.stringify(govde), keepalive, cache: 'no-store', credentials: 'omit' }); } catch { throw new Error('İnternet yok; bağlanınca kendiliğinden kaydedilir.'); }
    if (y.status === 204) return null;
    const v = await y.json().catch(() => null);
    if (y.status === 401 && h) { if (hesap()?.anahtar === h.anahtar) yaz('kk.hesap', { ...h, bitti: 1 }); throw new Error('Oturum kapanmış. Yeniden gir; bu cihazdaki kaydın duruyor.'); }
    const hata = m => Object.assign(new Error(m), { durum: y.status });
    if (y.status === 403) throw new Error(v?.hata === 'kod yanlış' ? 'Kod yanlış.' : 'Kodun süresi doldu. Yeni kod iste.');
    if (!y.ok || !v) throw hata((!h || y.status === 413) && HATA[y.status] || 'Buluta ulaşılamadı; sonra yeniden denenir.');
    return v;
  }
  const ayniHesap = h => { const s = hesap(); return s && !s.bitti && s.anahtar === h.anahtar; };
  // Gelenleri kayda yazar. Okuma ile yazma arasında beklenmez; araya basış giremez.
  function al(d, gelen) {
    yazdir(); const deg = isle(topla(oku), d.b, gelen, acik());
    if (!deg.size) return;
    yerlestir(oku, yaz, deg);
    haber('kk:bulut-geldi', new Set([...deg.keys()].map(k => k.slice(0, k.indexOf(':'))))); // hemen: uygulamanın belleği eskisini geri yazmasın
  }
  function paketle(l) {
    const p = []; let boy = Infinity;
    for (const x of l) { const n = (x[2]?.length || 0) + x[1].length + 40; if (boy + n > PAKET || p.at(-1)?.length >= 500) { p.push([]); boy = 0; } p.at(-1).push(x); boy += n; }
    return p;
  }
  function yazildi(d, gonderilen, yazilan) {
    const m = new Map(gonderilen.map(x => [`${x[0]}:${x[1]}`, x[2]])), s = yazilan.map(x => x.surum);
    for (const { alan, ad, surum } of yazilan) { const k = `${alan}:${ad}`, v = m.get(k); d.b[k] = [surum, v === null || BOS.has(v) ? '' : ozetle(v)]; }
    // araya başka cihaz girmediyse kendi yazdıklarımızı geri indirmeye gerek yok
    if (s.length === gonderilen.length && Math.min(...s) === d.son + 1) d.son = Math.max(...s);
  }
  async function esitleIc() {
    const h = hesap(); if (!h || h.bitti) return;
    const d = durumOku();
    for (let tur = 0; tur < 5; tur++) {
      for (let devam = true; devam;) {
        const r = await istek(`kartlar?sonra=${d.son}`, 'GET', null, h);
        if (!ayniHesap(h)) return;
        al(d, r.kayitlar);
        if (r.kayitlar.length) d.son = r.kayitlar.at(-1).surum;
        yaz('kk.bulut', d); devam = r.devam;
      }
      yazdir(); const { l, sorunlu } = bekleyen(topla(oku), d.b, oku, acik());
      if (sorunlu) d.son = 0;
      let kalan = sorunlu;
      for (const p of paketle(l.filter(x => x[0] !== 'sanla'))) {
        const r = await istek('kartlar', 'POST', { kayitlar: p }, h);
        if (!ayniHesap(h)) return;
        yazildi(d, p, r.yazilan);
        if (r.kalan.length) { al(d, r.kalan); kalan = true; }
        yaz('kk.bulut', d);
      }
      if (!kalan) break;
    }
    await sanlaGonder(d, h);
    if (!ayniHesap(h)) return;
    await ozetGonder(d, h);
    if (!ayniHesap(h)) return;
    d.saat = Date.now(); yaz('kk.bulut', d);
  }
  // Kaydırma cevapları ayrı istekle gider: sunucu bu alanı tanımıyorsa yalnız onlar bu cihazda kalır, basışların eşitlenmesi durmaz.
  // Reddedilirse bir gün yeniden denenmez; internet kesildiyse sonraki eşitlemede denenir.
  async function sanlaGonder(d, h) {
    if (Date.now() - (d.sanlaRed || 0) < 864e5) return;
    const l = bekleyen(topla(oku), d.b, oku, acik()).l.filter(x => x[0] === 'sanla'); if (!l.length) return;
    try {
      for (const p of paketle(l)) {
        const r = await istek('kartlar', 'POST', { kayitlar: p }, h);
        if (!ayniHesap(h)) return;
        yazildi(d, p, r.yazilan); if (r.kalan.length) al(d, r.kalan);
        if (r.yazilan.length + r.kalan.length < p.length) d.sanlaRed = Date.now(); else delete d.sanlaRed;
      }
    } catch (e) { if (!ayniHesap(h)) throw e; if (e.durum) d.sanlaRed = Date.now(); }
    yaz('kk.bulut', d);
  }
  // Kanji Bağlantı için özet; içerik değiştiyse ve en çok beş dakikada bir
  async function ozetGonder(d, h) {
    if (Date.now() - (d.ozetSaat || 0) < OZET_ARA) return;
    const k = kartOzeti(oku('kk.sessions')), o = ozetle(JSON.stringify(k)), an = Date.now();
    if (o === d.ozet || !Object.keys(k).length) return;
    await istek('kart', 'PUT', { veri: { zaman: an, tarih: an, k }, saat: an }, h);
    d.ozet = o; d.ozetSaat = an;
  }
  // Aynı anda tek eşitleme; öteki sekmeler de sırasını bekler
  let sira = Promise.resolve();
  const kilit = is => navigator.locks ? navigator.locks.request('kk-bulut', is) : is();
  function esitle() {
    clearTimeout(zamanlayici); zamanlayici = 0;
    return sira = sira.catch(() => {}).then(async () => {
      if (!hesap() || hesap().bitti) return;
      calisiyor = true; haber('kk:bulut');
      try { await kilit(esitleIc); hata = ''; } catch (e) { hata = e.message; throw e; } finally { calisiyor = false; haber('kk:bulut'); }
    });
  }
  const sessiz = () => esitle().catch(() => {});
  // Kart basıldı: biraz bekleyip toplu gönder
  function degisti() { if (!zamanlayici && hesap() && !hesap().bitti) { zamanlayici = setTimeout(sessiz, BEKLE); haber('kk:bulut'); } }
  // Sayfa kapanıyor: yanıt beklenmez. Yanıtı işlenmeyen parça bir sonraki açılışta sürümünden tanınır.
  function kapanirken() {
    const h = hesap(); if (!h || h.bitti || calisiyor) return;
    yazdir(); const l = bekleyen(topla(oku), durumOku().b, oku, acik()).l.filter(x => x[0] !== 'sanla'); if (!l.length) return;
    if (new TextEncoder().encode(JSON.stringify(l)).length > KAPANIS) return void sessiz();
    istek('kartlar', 'POST', { kayitlar: l }, h, true).then(sessiz).catch(() => {});
  }

  root.KKBulut = {
    esitle, degisti,
    // f: açık oturumun kimliği; g: bellekte bekleyen basışları kk.sessions'a yazar (okumadan hemen önce çağrılır)
    acikOturum(f, g) { acik = f; yazdir = g || yazdir; },
    get durum() {
      const h = hesap(), d = h ? durumOku() : {};
      return { eposta: h?.eposta || '', bitti: Boolean(h?.bitti), saat: d.saat || 0, hata, calisiyor, bekliyor: Boolean(zamanlayici) };
    },
    onceki: () => oku('kk.hesapson') || '',
    kodIste: eposta => istek('kod', 'POST', { eposta }, null),
    async gir(eposta, kod) {
      const { anahtar } = await istek('gir', 'POST', { eposta, kod }, null);
      baslangic(); yaz('kk.hesap', { eposta, anahtar }); yaz('kk.hesapson', eposta); hata = '';
      await esitle();
    },
    // Bu cihazdaki kayıt kalır. Önce gitmemiş basışlar yollanır; yollanamazsa da çıkılabilir.
    async cik() {
      const h = hesap(); if (h && !h.bitti) { await sessiz(); await istek('cik', 'POST', null, h).catch(() => {}); }
      localStorage.removeItem('kk.hesap'); localStorage.removeItem('kk.bulut'); hata = ''; haber('kk:bulut');
    }
  };
  addEventListener('online', sessiz);
  document.addEventListener('visibilitychange', () => { if (document.hidden) kapanirken(); else if (Date.now() - (durumOku().saat || 0) > 60000) sessiz(); });
  if (hesap()) setTimeout(sessiz, 800); // önce uygulama açılsın
})(this);
