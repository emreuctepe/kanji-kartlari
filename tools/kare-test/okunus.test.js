// node --test tools/kare-test/
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { bol } = require('../../okunus.js'), C = require('../../kare/cizim.js');
const yaz = (t, o) => bol(t, o).map(([y, r]) => r ? `${y}(${r})` : y).join('');
test('okunuş kanji kanji bölünür', () => {
  assert.equal(yaz('著名人', 'ちょめいじん'), '著(ちょ)名(めい)人(じん)');
  assert.equal(yaz('食べ物', 'たべもの'), '食(た)べ物(もの)');
  assert.equal(yaz('学校', 'がっこう'), '学(がっ)校(こう)');
  assert.equal(yaz('時々', 'ときどき'), '時(とき)々(どき)');
});
test('bölünemeyen okunuş bütün kalır', () => { assert.equal(yaz('今日', 'きょう'), '今日(きょう)'); assert.equal(yaz('二十歳', 'はたち'), '二十歳(はたち)'); });
test('bölme hiçbir kelimede yazıyı ya da okunuşu değiştirmez', () => {
  global.window = {}; require('../../kare/sozluk.js'); const h = x => x.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  for (const [t, o] of window.KARE_SOZLUK.kelimeler) { const b = bol(t, o); assert.equal(b.map(x => x[0]).join(''), t); assert.equal(h(b.map(x => x[1] || x[0]).join('')), h(o)); }
});
test('çizim: sıra ve yön yanlış olsa da, çizgiler bitişse de kanji bulunur', () => {
  const k = C.ac(fs.readFileSync(path.join(__dirname, '../../kare/kanji-kalip.bin')));
  const ue = [[[50, 15], [49, 80]], [[50, 42], [68, 41]], [[25, 82], [76, 80]]], bul = c => C.tani(k, c, 3).map(x => x.k);
  assert.equal(bul(ue)[0], '上'); assert.ok(bul([ue[2], ue[0].slice().reverse(), ue[1]]).includes('上')); assert.equal(bul([[[10, 50], [90, 49]]])[0], '一');
  const kuchi = [[[20, 20], [21, 80]], [[20, 20], [80, 20], [79, 80]], [[21, 78], [79, 78]]]; assert.ok(bul(kuchi).includes('口')); assert.ok(bul([[...kuchi[0]].reverse().concat(kuchi[1]), kuchi[2]]).includes('口'));
});
