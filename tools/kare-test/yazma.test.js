const test = require('node:test'), assert = require('node:assert'), Y = require('../../yazma.js');
const okul = { w: '学校', r: 'がっこう', m: 'okul' };
test('tür yeşil sayısına göre', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(n => Y.tur(okul, n)), [null, 'oku', 'oku', 'ters', 'ters']);
  assert.equal(Y.tur({ w: '〜たい', r: 'たい' }, 5), null); assert.equal(Y.tur({ w: 'たくさん', r: 'たくさん' }, 1), 'ters');
});
test('okunuş', () => {
  for (const [y, s] of [['がっこう', 'dogru'], [' がっこう。', 'dogru'], ['ガッコウ', 'dogru'], ['がっこ', 'yanlis'], ['がこう', 'yanlis'], ['かっこう', 'yanlis'], ['学校', 'kana'], ['gakkou', 'klavye'], ['', 'bos']]) assert.equal(Y.okunus(okul, y), s, y);
});
test('Türkçeden', () => {
  const k = [{ w: '先生', r: 'せんせい', m: 'öğretmen' }, { w: '教師', r: 'きょうし', m: 'öğretmen' }, { w: '子供', r: 'こども', m: 'çocuk' }, { w: '子ども', r: 'こども', m: 'çocuk' }, { w: '暑い', r: 'あつい', m: 'sıcak (hava)' }];
  for (const y of ['先生', 'せんせい']) assert.equal(Y.ters(k[0], y, [], k), 'dogru');
  assert.equal(Y.ters(k[0], '教師', [], k), 'es'); assert.equal(Y.ters(k[0], '暑い', [], k), 'yanlis'); assert.equal(Y.ters(k[0], 'sensei', [], k), 'klavye');
  assert.equal(Y.ters(k[2], '子ども', [], k), 'dogru'); assert.equal(Y.ters({ w: '過ぎる', r: 'すぎる', m: 'geçmek' }, 'すぎ', ['過ぎ', 'すぎ'], k), 'dogru');
});
test('cümledeki hâli ve fark', () => {
  assert.deepEqual(Y.yuzey(['もう', ['過', 'す'], 'ぎていました'], 2, 4), ['過ぎ', 'すぎ']);
  const f = Y.fark('がっこ', 'がっこう'); assert.deepEqual(f.dogru.at(-1), ['う', false]); assert(f.yazilan.every(x => x[1]));
});
