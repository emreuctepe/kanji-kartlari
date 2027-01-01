// Testlerin gezdiği ekranlar: ad → [kayıt, oraya götüren adımlar]. İki görünüm ayrı ayrı gezilir.
const { kayit, SAKIN, SIMDI } = require('./ortak.js');
const bas = async (p, s, bekle = 90) => { await p.waitForSelector(s, { state: 'visible', timeout: 6000 }); await p.evaluate(s => { tohum(); document.querySelector(s).click(); }, s); await p.waitForTimeout(bekle); };
const yol = (...l) => async p => { for (const s of l) await bas(p, s); };
const KAYIT = kayit(1500), CUMLE = '彼は小説家として有名になったが、普段は小さな病院で働く医者だ。';
const DOLU = (gorunum, ek, diger) => ({ 'kk.sessions': KAYIT, 'kk.seeded': true, 'kk.hatirlat': SIMDI, 'kk.prefs': { ...SAKIN, gorunum, ...ek }, ...diger });
// seri uzun, süre yüksek: günlük satırının en dolu hâli
const UZUN = (() => { const l = []; for (let g = 30; g >= 0; g--) { const b = Math.round(SIMDI / 1000) - g * 86400 - 7600; l.push([b, b + 7500]); } return l; })();
const k = (ek, ...l) => [DOLU('klasik', ek), yol(...l)], s = (ek, ...l) => [DOLU('sade', ek), yol(...l)];
const KLASIK = {
  ana: k({}), anaUzun: [DOLU('klasik', { smin: true }, { 'kk.kaysure': UZUN }), yol()], anaUzunAcik: [DOLU('klasik', {}, { 'kk.kaysure': UZUN }), yol()],
  ayarlar: k({}, '#settings-btn'), klasor: k({}, '[data-deck="jlpt"]'), deste: k({}, '[data-deck="all"]'), kartOn: k({}, '[data-deck="all"]', '#study-due'), kartArka: k({}, '[data-deck="all"]', '#study-due', '#reveal'),
  kelime: k({}, '[data-deck="all"]', '#study-due', '#reveal', '.kw'), yazma: k({}, '[data-deck="all"]', '#yaz'), test: k({}, '[data-deck="all"]', '[data-quiz="tr"]'), testSonuc: k({}, '[data-deck="all"]', '[data-quiz="tr"]', '#qskip'),
  cumleler: k({}, '[data-deck="sents"]'), konu: k({}, '#swipe'), kaydir: k({}, '#swipe', '#konu-go'), kaydirArka: k({}, '#swipe', '#konu-go', '.cevir'), favori: [DOLU('klasik', {}, { 'kk.sfavs': { [CUMLE]: { t: SIMDI - 1e6, note: 'not' } } }), yol('[data-deck="fav"]')],
  dokunIlk: k({ scrollGate: 'dokun' }, '[data-deck="all"]', '#study-due', '#reveal'), dokunSon: [DOLU('klasik', { scrollGate: 'dokun' }), async p => { await yol('[data-deck="all"]', '#study-due', '#reveal')(p); while (await p.$('#cumle-ileri')) await bas(p, '#cumle-ileri'); }],
  kayit: k({}, '#save-btn'), ara: [DOLU('klasik'), async p => { await bas(p, '#ara-btn'); await p.fill('#aq', 'okul'); await p.waitForTimeout(250); }], dikey: k({ tate: true }, '[data-deck="all"]', '#study-due', '#reveal')
};
const D = ['#desteler', '[data-deck="jlpt"]', '[data-deck="jl3"]', '[data-deck="j3d1"]'];
const SADE = {
  ana: s({}), desteler: s({}, '#desteler'), klasor: s({}, D[0], D[1]), deste: s({}, ...D), liste: s({}, ...D, '#liste'), kartOn: s({}, '#basla'), kartArka: s({}, '#basla', '#reveal'), kelime: s({}, '#basla', '#reveal', '.kw'),
  gunKelime: s({ gunKelime: true }), gunKelimeArka: s({ gunKelime: true }, '#basla', '#reveal'), gunKelimeCumle: s({ gunKelime: true }, '#basla', '#reveal', '#cumle-ileri'), dokunIlk: s({ scrollGate: 'dokun' }, '#basla', '#reveal'),
  ayarlar: s({}, '#ayarlar'), ayarKart: s({}, '#ayarlar', '[data-g="kart"]'), ayarOkunus: s({}, '#ayarlar', '[data-g="okunus"]'), ayarGorunum: s({}, '#ayarlar', '[data-g="gorunum"]'), ayarDeste: s({}, '#ayarlar', '[data-g="desteler"]'), ayarGunluk: s({}, '#ayarlar', '[data-g="gunluk"]'), ayarKaydirma: s({}, '#ayarlar', '[data-g="kaydirma"]'), ayarKayit: s({}, '#ayarlar', '[data-g="kayit"]'),
  gunluk: [DOLU('sade', {}, { 'kk.kaysure': UZUN }), yol('#gunluk')], oyunlar: s({}, '#desteler', '[data-ek="oyunlar"]'), ara: [DOLU('sade'), async p => { await bas(p, '#ara'); await p.fill('#aq', 'okul'); await p.waitForTimeout(250); }],
  test: s({}, '#desteler', '[data-ek="all"]', '[data-b="tr"]', '#basla'), testSonuc: s({}, '#desteler', '[data-ek="all"]', '[data-b="tr"]', '#basla', '#qskip'), yazma: s({}, '#desteler', '[data-ek="yaz"]'), cumleler: s({}, '#desteler', '[data-ek="sents"]'),
  konu: s({}, '#desteler', '[data-ek="kaydir"]'), kaydir: s({}, '#desteler', '[data-ek="kaydir"]', '#konu-go'), kaydirArka: s({}, '#desteler', '[data-ek="kaydir"]', '#konu-go', '.cevir'), favori: [DOLU('sade', {}, { 'kk.sfavs': { [CUMLE]: { t: SIMDI - 1e6, note: 'not' } } }), yol('#desteler', '[data-ek="fav"]')],
  yedek: [{ ...DOLU('sade'), 'kk.hatirlat': 1 }, yol()], yeniSeviye: [{}, async () => {}], yeniTest: [{}, yol('#olc')], yeniAna: [{}, yol('[data-grup="jl45"]')], yeniKart: [{}, yol('[data-grup="jl45"]', '#basla', '#reveal')],
  yenilik: [{ 'kk.prefs': { ...SAKIN, gorunum: 'sade', gorev: false, gezi: '', goalMin: false, goal: 10 }, 'kk.yol': { b: SIMDI, a: 5, gor: 4, grup: 'jl45' } }, yol()]
};
const HAZIR = '.decks, .s-ana, .s-sayfa, .seviye, .yenilik, .study, .bekle[role="alert"]';
module.exports = { KLASIK, SADE, HAZIR, KAYIT, DOLU, bas, yol };
