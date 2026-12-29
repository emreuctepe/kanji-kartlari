const test = require('node:test'), a = require('node:assert'), { kur } = require('../../furigana.js');
const W = [['食べる', 'たべる'], ['書く', 'かく'], ['行く', 'いく'], ['行う', 'おこなう'], ['来る', 'くる'], ['小学校', 'しょうがっこう'], ['学校', 'がっこう'], ['研究', 'けんきゅう'], ['お金', 'おかね'], ['思い出す', 'おもいだす'], ['高い', 'たかい'], ['見る', 'みる'], ['勉強', 'べんきょう'], ['上', 'うえ']];
const bul = kur(W.map(w => [w.join('|'), ...w])), oku = (g, is = []) => { const t = g.map(s => typeof s === 'string' ? s : s[0]).join(''); return bul(g, is).map(x => x.id.split('|')[0] + ':' + t.slice(x.a, x.b)); };
test('çekimli kelimeler ve parçalı yazımlar bulunur', () => {
  a.deepEqual(oku([['小', 'しょう'], ['学校', 'がっこう'], 'で', ['食', 'た'], 'べた。']), ['小学校:小学校', '食べる:食べ']);
  a.deepEqual(oku([['書', 'か'], 'いて、', ['行', 'い'], 'った。', ['行', 'おこな'], 'った。', ['来', 'き'], 'ます']), ['書く:書い', '行く:行っ', '行う:行っ', '来る:来']);
  a.deepEqual(oku(['お', ['金', 'かね'], 'を', ['思', 'おも'], 'い', ['出', 'だ'], 'した。', ['高', 'たか'], 'くない。', ['見', 'み'], 'た']), ['お金:お金', '思い出す:思い出し', '高い:高く', '見る:見']);
});
test('okunuşu tutmayan ya da daha uzun olan parça eşleşmez; işaretli yer önceliklidir', () => {
  a.deepEqual(oku([['上', 'じょう'], 'の', ['研究計画', 'けんきゅうけいかく']]), []);
  a.deepEqual(oku([['小', 'しょう'], ['学校', 'がっこう']], [{ id: '学校|がっこう', a: 1, b: 3 }]), ['学校:学校']);
});
