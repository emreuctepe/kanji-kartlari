const test = require('node:test'), a = require('node:assert');
const { Oyun, sozlukKur, romajidenKana } = require('../../oyun/oyun.js');
// küçük bir sözlükle; bütün akış havuz.test.js'te gerçek sınav kelimeleriyle denenir
const s = sozlukKur([['試験', 'しけん'], ['経験', 'けいけん'], ['経済', 'けいざい'], ['実験', 'じっけん'], ['試合', 'しあい'], ['学校', 'がっこう'], ['学生', 'がくせい'], ['生活', 'せいかつ'],
  ['大学', 'だいがく'], ['大人', 'おとな'], ['人生', 'じんせい'], ['返済', 'へんさい'], ['活用', 'かつよう'], ['校正', 'こうせい'], ['構成', 'こうせい'], ['正解', 'せいかい'], ['校庭', 'こうてい'], ['構内', 'こうない']].map(([t, r], g) => [t, [r], '', '', g]));
const yeni = () => new Oyun(s, '試験');

test('romaji', () => {
  for (const [r, k] of [['keiken', 'けいけん'], ['shiken', 'しけん'], ['gakkou', 'がっこう'], ['shinnyuu', 'しんにゅう'], ['kin\'en', 'きんえん'], ['kinen', 'きねん'], ['jisho', 'じしょ'], ['ryokou', 'りょこう'], ['densha', 'でんしゃ'], ['zasshi', 'ざっし'], ['kettei', 'けってい'], ['ocha', 'おちゃ'], ['tōkyō', 'とうきょう']])
    a.equal(romajidenKana(r), k);
});
test('試験 → 経験 (kanji, kana, katakana, romaji)', () => {
  for (const g of ['経験', 'けいけん', 'ケイケン', 'keiken', ' 経験 ']) {
    const o = yeni(); a.equal(o.dene(g).tur, 'eklendi', g);
    a.equal(o.kelime(o.secili).t, '経験');
    a.deepEqual(o.aciklar(), ['経']); a.deepEqual(o.aciklar(0), ['試']);
  }
});
test('hatalar oyunu değiştirmez', () => {
  const o = yeni(), once = JSON.stringify(o.kayit());
  a.equal(o.dene('').neden, 'bos'); a.equal(o.dene('ぬぬぬ').neden, 'yok');
  a.equal(o.dene('学校').neden, 'ortak'); a.equal(o.dene('試験').neden, 'kullanildi');
  a.equal(JSON.stringify(o.kayit()), once);
});
test('bağlı kanjiden de yeni kelime bulunabilir', () => {
  const o = yeni(); o.dene('経験'); o.sec(0); a.equal(o.dene('実験').tur, 'eklendi');
});
test('halka: diğer kanji haritadaysa bağlanır', () => {
  const o = new Oyun(s, '学生'); o.dene('生活'); o.sec(0);
  o.dene('学校'); o.sec(0); o.dene('大学'); o.dene('大人');
  o.sec(0); const r = o.dene('人生');
  a.equal(r.halka, 1); a.equal(o.halka, 1);
});
test('cevap: kelime birkaç kelime sonra yeniden sorulur, en çok iki kez', () => {
  const o = yeni(); o.yardimAc('試');
  const t = o.aktifYardim.t, r = o.cevap(); a.equal(r.w.t, t); a.ok(r.sorulacak);
  a.equal(o.puan, 0); a.equal(o.aktifYardim, null); o.sec(0); a.equal(o.dene(t).neden, 'gosterildi');
  a.equal(o.tekrarSor(), null); // henüz sırası değil
  for (let kez = 2; kez <= 3; kez++) {
    const y = o.tekrarSor(true); a.equal(y.t, t); a.equal(o.secili, 0); a.equal(o.aktifYardim.t, t);
    a.equal(o.cevap().sorulacak, kez === 2);
  }
  a.equal(o.tekrarSor(true), null);
});
test('kayıt geri yüklenir', () => {
  const o = yeni(); o.dene('経験');
  const p = new Oyun(s, null, JSON.parse(JSON.stringify(o.kayit())));
  a.equal(p.dene('経済').tur, 'eklendi');
});

