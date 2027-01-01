// Türkçe arayüz: Japonca başlıkların Türkçe karşılıkları.
import { lsGet } from './kayit.js';

// Türkçe arayüz (ayar): klasör, deste ve ekran başlıklarındaki Japonca adlar Türkçe gösterilir. Kart içerikleri
// (kelime, okunuş, cümle) ve dilbilgisi kalıbı adları değişmez. Asıl ad d.jt'de kalır: JSON indir/yükle onu kullanır.
var TRUI = !!lsGet('kk.prefs', {}).trui;
var TR_EXACT = {
  'すべての単語': 'Tüm kelimeler', 'すべての文': 'Tüm cümleler', '共通復習': 'Ortak tekrar', '復習': 'Tekrar', '歴史': 'Tarih',
  '2年文法': '2. sınıf dilbilgisi', '日本語能力試験': 'JLPT · Japonca Yeterlilik Sınavı', '文脈の中の漢字': 'Bağlamda kanji',
  '文学研究入門': 'Edebiyat bilimine giriş', '日本文学入門': 'Japon edebiyatına giriş', 'アーカイブ': 'Arşiv', '専門用語': 'Alan terimleri',
  '歌': 'Şarkılar', '文法演習': 'Dilbilgisi uygulaması', '文章表現': 'Yazılı anlatım', '敬語練習': 'Keigo alıştırması',
  'オノマトペ': 'Yansıma sözcükler', 'ことわざ': 'Atasözleri', '慣用句': 'Deyimler',
  '蜘蛛の糸': 'Örümcek İpliği', '鼻': 'Burun', '羅生門': 'Rashōmon',
  '奈良時代まで': 'Nara dönemine kadar', '鎌倉・室町時代': 'Kamakura ve Muromachi dönemleri', '江戸時代': 'Edo dönemi',
  '明治時代': 'Meiji dönemi', '大正時代': 'Taishō dönemi',
  '第9課 引用・対比 例文': '9. ünite · alıntı ve karşılaştırma · örnek cümleler',
  '第9課 引用・対比 完成文': '9. ünite · alıntı ve karşılaştırma · tamamlama', '第9課 名詞化 1': '9. ünite · adlaştırma 1',
  '第9課 名詞化 2': '9. ünite · adlaştırma 2', '第8課 順序・定義': '8. ünite · sıralama ve tanım',
  '第8課 処理の流れ・分類・例示': '8. ünite · işlem akışı, sınıflandırma, örnekleme', '第9課 指示文': '9. ünite · yönerge metinleri',
  '第9課 課題': '9. ünite · ödev', '第8課 指示文・課題': '8. ünite · yönergeler ve ödev'
};
var TR_RE = [
  [/^第(\d+)回$/, '$1. ders'], [/^第(\d+)–(\d+)回$/, '$1–$2. dersler'],
  [/^2年文法 総合 (\d+)$/, '2. sınıf dilbilgisi · genel tekrar $1'], [/^2年文法 (\d+)$/, '2. sınıf dilbilgisi $1'],
  [/^文章表現 (\d)・(\d)$/, 'Yazılı anlatım $1–$2'], [/^平安時代 (\d+)$/, 'Heian dönemi $1'],
  [/^(蜘蛛の糸|鼻|羅生門) (\d+|Sorular)$/, function (m, a, b) { return TR_EXACT[a] + ' ' + b; }]
];
var TR_SUB = [[/芥川龍之介/g, 'Akutagawa Ryūnosuke'], [/日本文学の流れ/g, 'Japon edebiyatının akışı'], [/総合練習/g, 'Genel alıştırma'],
  [/○×/g, 'Doğru / yanlış'], [/初級/g, 'başlangıç'], [/中級/g, 'orta'], [/上級/g, 'ileri'], [/よく使う・おもしろい/g, 'Sık kullanılan, ilginç'],
  [/ · (一|二|三)(–(一|二|三))? · /g, function (m, a, b, c) { var k = '一二三'; return ' · ' + (k.indexOf(a) + 1) + (c ? '–' + (k.indexOf(c) + 1) : '') + '. bölüm · '; }]];
function TT(t) {
  if (!TRUI || typeof t !== 'string') return t;
  if (TR_EXACT[t]) return TR_EXACT[t];
  for (var i = 0; i < TR_RE.length; i++) if (TR_RE[i][0].test(t)) return t.replace(TR_RE[i][0], TR_RE[i][1]);
  return t;
}
function TS(t) { if (!TRUI || !t) return t; TR_SUB.forEach(function (x) { t = t.replace(x[0], x[1]); }); return t; }
function trDeck(d) {
  if (!TRUI || d.jt) return d;
  d.jt = d.title;
  if (/^alan\d+$/.test(d.id) && d.p) { d.title = d.p; d.p = ''; }
  else { d.title = TT(d.title); if (d.p) d.p = TS(d.p); }
  return d;
}
function rawT(d) { return d ? d.jt || d.title : ''; }

export { TRUI, TT, rawT, trDeck };
