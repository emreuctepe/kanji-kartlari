// Dilbilgisi uygulaması (3. sınıf): hafta hafta aranan kalıplar. Veride yeni cümle yoktur; her kalıp destesi, öteki destelerde o kalıbın
// geçtiği cümlelere yönlendirmedir. Hazır destelerdeki eşleşmeler tools/build_veri.mjs ile önceden bulunur (data/v/dizin.json),
// uygulama yalnız kişisel desteleri ve sınav cümlelerini tarar.
export var GU_WEEKS = [
  { w: 5, t: 'わけ・はず', pats: [
    ['わけだ', /わけ(だ|です|である|なのだ)/],
    ['わけではない', /わけ(では|じゃ)(ない|なく|あり)|わけでもない/],
    ['わけがない', /わけ(が|は)ない/],
    ['わけにはいかない', /わけにはいか/],
    ['はずだ', /はず(だ|です|では|なのに|の)/],
    ['はずがない', /はず(が|は)ない/]] },
  { w: 6, t: 'Tahmin, görünüş ve kesinlik', pats: [
    ['そうだ（様態）', /(?<=[^\sるたいだ「『、。！？])そう(だ|です|な|に)/],
    ['そうだ（伝聞）', /(る|た|い|だ|ない)そう(だ|です)/],
    ['ようだ', /よう(だ|です|である)|ような気が/],
    ['らしい', /(?<!素晴|晴|珍|憎|愛|汚|可愛|め|ず|わざと|いや|嫌|男|女|子供|学生|自然|春|人間)らし(い|く|かっ)/],
    ['に違いない', /に違い(ない|あり)|にちがい(ない|あり)/],
    ['に決まっている', /に決まって/]] }
];
// her kalıp: { id, title, p, re }
export var GU_KALIP = GU_WEEKS.flatMap(function (wk) {
  return wk.pats.map(function (pt, i) { return { id: 'gu' + wk.w + String.fromCharCode(97 + i), w: wk.w, title: pt[0], p: wk.w + '. hafta · ' + wk.t, re: pt[1] }; });
});
