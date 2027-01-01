(function () {
  'use strict';
  var APP = 'kanji-kartlari';
  var DECKS = window.DECK_DATA;
  var FIXES = ["1.8 九: きゅう→く", "2.11 人: にん→じん", "7.16 人: にん→じん", "9.8 人: にん→じん", "60.7 人: にん→じん", "60.10 人: にん→じん", "6.4 来: く→きた", "51.11 日: ひ→び", "51.15 日: ひ→び", "57.6 日: ひ→び", "60.19 日: ひ→び", "55.4 訳: わけ→やく", "5.5 一: いち→ひと", "5.12 間: あいだ→ま", "8.11 入: はい→い", "10.12 止: と→ど", "51.8 頃: ころ→ごろ", "57.6 頃: ころ→ごろ", "4.2 何も: なん→なに", "4.12 何も: なん→なに", "6.2 何か: なん→なに", "54.6 何も: なん→なに", "54.9 何が: なん→なに", "60.19 何も: なん→なに"];
  var EXTRA = window.EXTRA_DATA;
  // Kişisel desteler (şarkı sözleri vb.): depoda değil, yalnızca bu tarayıcıda (kk.userdecks); JSON yükle ile gelir,
  // JSON indir ile birlikte taşınır. Ana listede Şarkılar klasöründe durur, kilide girmez.
  var USER_DECKS = (function () {
    var have = new Set(DECKS.map(function (d) { return d.id; }));
    return lsGet('kk.userdecks', []).filter(function (d) { return d && d.id && !have.has(d.id) && Array.isArray(d.sents) && Array.isArray(d.words); });
  })();
  USER_DECKS.forEach(function (d) { d.user = true; });
  DECKS = DECKS.concat(USER_DECKS);

  // Tatoeba destesi: data/extra.js'teki ek cümleler; her cümlede o cümlenin eklendiği kelime kart olur (durumu kelimeyle ortak)
  var TATO = { id: 'tato', title: 'Tatoeba', sents: [], words: [] };
  (function () {
    var mean = {};
    DECKS.forEach(function (d) { d.words.forEach(function (x) { var k = x[0] + '|' + x[1]; if (!(k in mean)) mean[k] = x[2]; }); });
    Object.keys(EXTRA).forEach(function (gk) {
      if (!(gk in mean)) return;
      var e = EXTRA[gk], bar = gk.indexOf('|'), i = TATO.sents.length;
      TATO.sents.push({ n: i + 1, g: e.g, t: e.t, tid: e.id });
      TATO.words.push([gk.slice(0, bar), gk.slice(bar + 1), mean[gk], [[i, e.h[0], e.h[1]]]]);
    });
    DECKS = DECKS.concat([TATO]);
  })();
  // 専門用語: alana özel terim desteleri (alanN); kelimeler sonra eklenecek, boşken de listede görünür
  var FIELD_DECKS = [['alan1', '防衛産業・防衛技術', 'Savunma Sanayi ve Teknolojileri'], ['alan2', 'サイバーセキュリティ', 'Siber Güvenlik'],
    ['alan3', '災害・緊急事態', 'Afet ve Acil Durumlar'], ['alan4', '医療・病気', 'Tıbbi Durumlar']].map(function (x) {
    return DECKS.filter(function (d) { return d.id === x[0]; })[0] || { id: x[0], title: x[1], p: x[2], sents: [], words: [] };
  });
  DECKS = DECKS.filter(function (d) { return !/^alan\d+$/.test(d.id); }).concat(FIELD_DECKS);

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
  DECKS.forEach(trDeck);
  // kilide girmeyen, her zaman açık desteler
  var FREE = ['tato', 'ono', 'kotw', 'kany'].concat(FIELD_DECKS.map(function (d) { return d.id; }));

  // ---------- model ----------
  var WORDS = new Map(); // "word|reading" -> {w, r, m, decks:[]}
  var CARD = new Map();  // "deck/word|reading" -> card
  function addCards(d) {
    d.cards = d.words.map(function (x, i) {
      var gk = x[0] + '|' + x[1];
      var c = { deck: d, i: i, w: x[0], r: x[1], m: x[2], occ: x[3], gk: gk, ck: d.id + '/' + gk };
      CARD.set(c.ck, c);
      if (!WORDS.has(gk)) WORDS.set(gk, { w: x[0], r: x[1], m: x[2], decks: [] });
      var ds = WORDS.get(gk).decks;
      if (ds.indexOf(d.id) < 0) ds.push(d.id);
      return c;
    });
  }
  DECKS.forEach(addCards);

  // Sınav modu (ayar: Sınav için): data/exam.js'teki destelerde (第12–23回, 第63–74回) yalnızca sınav listesindeki
  // kelimelerin kartları kalır. Kayıtlar silinmez; ayar kapanınca bütün kartlar geri gelir. Ayar değişince sayfa yenilenir.
  var EXAM_POOL = null; // sınav modunda: sınav kelimelerinin kümesi (ortak kanjili kelimeler yalnızca bunlardan seçilir)
  if (lsGet('kk.prefs', {}).exam) {
    EXAM_POOL = new Set();
    var EXAM = window.EXAM_DATA || {};
    DECKS.forEach(function (d) {
      if (!EXAM[d.id]) return;
      var keep = new Set(EXAM[d.id]);
      keep.forEach(function (gk) { EXAM_POOL.add(gk); });
      d.cards = d.cards.filter(function (c) { return keep.has(c.gk); });
      d.exam = 'Sınav kelimeleri';
    });
    // Dilbilgisi: data/exam_gramer.js'teki 2年文法 destelerinde (11–24) yalnızca sınav cümleleri ve onların kelimeleri kalır.
    // Destenin asıl cümleleri, Tüm kelimeler'deki kartlar bozulmasın diye listelerde görünmeyen bir kopyada durur.
    var EXG = window.EXAM_GRAMMAR || {};
    DECKS.forEach(function (d) {
      var x = EXG[d.id];
      if (!x) return;
      var orig = Object.assign({}, d, { hidden: true });
      orig.cards.forEach(function (c) { c.deck = orig; });
      d.sents = x.sents; d.words = x.words; d.p = x.p; d.exam = 'Sınav cümleleri';
      addCards(d);
      d.cards.forEach(function (c) { EXAM_POOL.add(c.gk); });
    });
  }

  // tüm kelimeler: her kelime bir kez, kendi (ilk) destesindeki kartıyla
  var ALL = { id: 'all', title: TT('すべての単語'), jt: 'すべての単語', sents: [], cards: [] };
  WORDS.forEach(function (w, gk) { ALL.cards.push(CARD.get(w.decks[0] + '/' + gk)); });

  // ---------- Gramer uygulaması (3. sınıf): yönlendirme desteleri ----------
  // Veride yeni cümle yok: her kalıp destesi, mevcut destelerde o kalıbı içeren cümlelere yönlendirmedir. Cümlenin
  // furiganalı metni (g) aynı dizi nesnesi olarak paylaşılır, kopyalanmaz; kartlar o cümlelerdeki kelimelerdir.
  // Kelime durumu zaten kelimeye bağlı olduğu için buradaki basışlar asıl destelerdeki kartlarla ortaktır.
  // Bu desteler WORDS/Tüm kelimeler/Tüm cümleler'e ayrıca girmez (tekrar sayılmasın diye).
  var GU_WEEKS = [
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
  var VDECKS = [];
  function plainG(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[0]; }).join(''); }
  var GU_WEEK_FOLDERS = GU_WEEKS.map(function (wk) {
    var kids = wk.pats.map(function (pt, pi) {
      var d = { id: 'gu' + wk.w + String.fromCharCode(97 + pi), title: pt[0], p: wk.w + '. hafta · ' + wk.t, sents: [], words: [], virtual: true };
      var seen = new Set(), at = new Map();
      DECKS.forEach(function (src) {
        if (src.id === TATO.id) return;
        var hit = {};
        src.sents.forEach(function (s, i) {
          var p = plainG(s.g);
          if (!pt[1].test(p) || seen.has(p)) return;
          seen.add(p); hit[i] = d.sents.length;
          d.sents.push({ n: d.sents.length + 1, g: s.g, t: s.t, from: src.title + ' · ' + s.n + '. cümle', src: [src.id, i] });
        });
        src.words.forEach(function (x) {
          x[3].forEach(function (o) {
            if (!(o[0] in hit)) return;
            var gk = x[0] + '|' + x[1], w = at.get(gk);
            if (!w) { w = [x[0], x[1], x[2], []]; at.set(gk, w); d.words.push(w); }
            w[3].push([hit[o[0]], o[1], o[2]]);
          });
        });
      });
      d.cards = d.words.map(function (x, i) {
        var gk = x[0] + '|' + x[1];
        var c = { deck: d, i: i, w: x[0], r: x[1], m: x[2], occ: x[3], gk: gk, ck: d.id + '/' + gk };
        CARD.set(c.ck, c);
        return c;
      });
      VDECKS.push(d);
      return d;
    });
    return { w: wk.w, t: wk.t, kids: kids };
  });

  // Kanji Kare desteleri: oyun sonunda kaçırılan ve botun yazdığı kelimelerden oluşturulur (kk.karedecks: [{ id, t, k: [kelime|okunuş] }]).
  // Dilbilgisi uygulaması gibi yönlendirmedir: yalnızca kelime listesi saklanır, kartlar ve cümleler asıl destelerden gelir, basışlar ortaktır.
  // Her kelimenin en kısa KARE_SENT cümlesi alınır; artık hiçbir destede olmayan kelime atlanır.
  var KARE_SENT = 3;
  function kareList() { var l = lsGet('kk.karedecks', []); return (Array.isArray(l) ? l : []).filter(function (x) { return x && /^kare\w+$/.test(x.id) && Array.isArray(x.k); }); }
  var KARE_DECKS = kareList().sort(function (a, b) { return b.t - a.t; }).map(function (x) {
    var d = { id: x.id, title: new Date(x.t).toLocaleString('tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), sents: [], words: [], virtual: true, kare: true };
    var at = new Map();
    Array.from(new Set(x.k)).forEach(function (gk) {
      var w = WORDS.get(gk), occ = [];
      if (!w) return;
      w.decks.forEach(function (id) {
        if (id === TATO.id) return;
        var c = CARD.get(id + '/' + gk);
        c.occ.forEach(function (o) { occ.push({ d: c.deck, o: o, p: plainG(c.deck.sents[o[0]].g) }); });
      });
      var seen = new Set();
      occ = occ.sort(function (a, b) { return a.p.length - b.p.length; }).filter(function (a) { return !seen.has(a.p) && seen.add(a.p); }).slice(0, KARE_SENT);
      if (!occ.length) return;
      d.words.push([w.w, w.r, w.m, occ.map(function (a) {
        if (!at.has(a.p)) {
          var s = a.d.sents[a.o[0]];
          at.set(a.p, d.sents.length);
          d.sents.push({ n: d.sents.length + 1, g: s.g, t: s.t, from: s.from || a.d.title + ' · ' + s.n + '. cümle', src: s.src || (a.d.hidden ? null : [a.d.id, a.o[0]]) });
        }
        return [at.get(a.p), a.o[1], a.o[2]];
      })]);
    });
    d.cards = d.words.map(function (x, i) {
      var gk = x[0] + '|' + x[1], c = { deck: d, i: i, w: x[0], r: x[1], m: x[2], occ: x[3], gk: gk, ck: d.id + '/' + gk };
      CARD.set(c.ck, c);
      return c;
    });
    VDECKS.push(d);
    return d;
  }).filter(function (d) { return d.cards.length; });

  // 2年文法 kalıp desteleri ana listede tek bir klasör olarak görünür; desteler aynı kalır
  // klasörler iç içe olabilir (JLPT › N5–N4 › desteler); decks = alt desteler ya da alt klasörler
  var FOLDERS = {}, PARENT = {};
  function makeFolder(id, title, kids) {
    var f = { id: id, title: TT(title), jt: title, folder: true, decks: kids, cards: [] };
    // aynı kelime birden çok destede olsa da klasörde bir kez sayılır (klasörün içindeki toplamla aynı)
    var seen = new Set();
    kids.forEach(function (k) {
      PARENT[k.id] = f;
      k.cards.forEach(function (c) { if (!seen.has(c.gk)) { seen.add(c.gk); f.cards.push(c); } });
    });
    FOLDERS[id] = f;
    return f;
  }
  function leaves(x) { return x.folder ? x.decks.reduce(function (a, k) { return a.concat(leaves(k)); }, []) : [x]; }
  var GRAMMAR = DECKS.filter(function (d) { return /^gp\d+$/.test(d.id); });
  var FOLDER = makeFolder('gram', '2年文法', GRAMMAR);
  // JLPT › N5–N4 (jlN) / N3 (j3dN) / N2 (j2dN) / N1 (j1dN); her seviye kendi kilit zinciri
  function jlLevel(fid, title, re) {
    var ds = DECKS.filter(function (d) { return re.test(d.id); })
      .sort(function (a, b) { return +a.id.match(/\d+$/)[0] - +b.id.match(/\d+$/)[0]; });
    return ds.length ? makeFolder(fid, title, ds) : null;
  }
  var JL_LEVELS = [jlLevel('jl45', 'N5–N4', /^jl\d+$/), jlLevel('jl3', 'N3', /^j3d\d+$/),
    jlLevel('jl2', 'N2', /^j2d\d+$/), jlLevel('jl1', 'N1', /^j1d\d+$/)].filter(Boolean);
  var JLPT = JL_LEVELS.length ? makeFolder('jlpt', '日本語能力試験', JL_LEVELS) : null;
  // preply (eski adı Wakako): 1:1 özel ders desteleri (wkN = ders N), JLPT gibi kendi kilit zinciri
  var WK = DECKS.filter(function (d) { return /^wk\d+$/.test(d.id); })
    .sort(function (a, b) { return +a.id.slice(2) - +b.id.slice(2); });
  var WAKAKO = WK.length ? makeFolder('wako', 'preply', WK) : null;
  // 第N回 desteleri onluk klasörlerde (1–10, 11–20, …); klasör ana listede ilk destesinin yerinde durur
  var FIRST = {}, KAIS = []; FIRST[GRAMMAR[0] && GRAMMAR[0].id] = FOLDER;
  (function () {
    var groups = {};
    DECKS.forEach(function (d) {
      if (!/^\d+$/.test(d.id)) return;
      var g = Math.floor((+d.id - 1) / 10);
      (groups[g] = groups[g] || []).push(d);
    });
    Object.keys(groups).forEach(function (g) {
      var kids = groups[g].sort(function (a, b) { return +a.id - +b.id; });
      var lo = kids[0].id, hi = kids[kids.length - 1].id;
      FIRST[lo] = makeFolder('kai' + g, '第' + lo + (lo === hi ? '' : '–' + hi) + '回', kids);
      KAIS.push(FIRST[lo]);
    });
  })();
  // Kanji in Context: bütün 第N回 onluk klasörleri tek ana klasörde; ana listede ilk onluğun yerinde durur
  KAIS.sort(function (a, b) { return +a.id.slice(3) - +b.id.slice(3); });
  var KIC = KAIS.length ? makeFolder('kic', '文脈の中の漢字', KAIS) : null;
  // Edebiyat bilimine giriş: 15 cümlelik mini desteler (edebNN) tek klasörde
  var EDEB = makeFolder('edebf', '文学研究入門', DECKS.filter(function (d) { return /^edeb\d+$/.test(d.id); })
    .sort(function (a, b) { return +a.id.slice(4) - +b.id.slice(4); }));
  // Japon edebiyatına giriş: 日本文学の流れ dönem desteleri (jedebN) + hikâye alt klasörleri (蜘蛛の糸: kumoN, 鼻: hanaN, 羅生門: rashoN)
  function byNum(re, n) {
    return DECKS.filter(function (d) { return re.test(d.id); }).sort(function (a, b) { return +a.id.slice(n) - +b.id.slice(n); });
  }
  var STORIES = [['kumof', '蜘蛛の糸', byNum(/^kumo\d+$/, 4)], ['hanaf', '鼻', byNum(/^hana\d+$/, 4)],
    ['rashof', '羅生門', byNum(/^rasho\d+$/, 5)]]
    .filter(function (x) { return x[2].length; }).map(function (x) { return makeFolder(x[0], x[1], x[2]); });
  var JEDEB = makeFolder('jedebf', '日本文学入門', byNum(/^jedeb\d+$/, 5).concat(STORIES));
  // 文章表現 8・9: konu sınırlarında en fazla 20 cümlelik alt desteler (yaN)
  var YA = byNum(/^ya\d+$/, 2);
  var YAF = YA.length ? makeFolder('yaf', '文章表現 8・9', YA) : null;
  // デミル: デミルの逃げ場 (YouTube) videolarının dökümleri (dmN); kilit zincirine girmez, hep açık
  var DM = byNum(/^dm\d+$/, 2);
  var DEMIR = DM.length ? makeFolder('dmf', 'デミル', DM) : null;
  // Arşiv: bitmiş/ara sıra bakılan desteler tek klasörde, ana listenin sonunda; kilit zincirine girmez (hep açık)
  var ARCHIVE = makeFolder('arsiv', 'アーカイブ', ['keigo', 'wiki', 'y67', 'g2d', 'tato', 'ono', 'kotw', 'kany']
    .map(function (id) { return DECKS.filter(function (d) { return d.id === id; })[0]; }).filter(Boolean).concat(WAKAKO ? [WAKAKO] : []));
  var FIELD = makeFolder('alanf', '専門用語', FIELD_DECKS);
  var SONGS = USER_DECKS.length ? makeFolder('songs', '歌', USER_DECKS) : null;
  var GU = makeFolder('guf', '文法演習', GU_WEEK_FOLDERS.map(function (x) { return makeFolder('guw' + x.w, x.w + '. hafta · ' + x.t, x.kids); }));
  var KAREF = KARE_DECKS.length ? makeFolder('karef', 'Kanji Kare', KARE_DECKS) : null;
  var HOME = (KAREF ? [KAREF] : []).concat([GU], JLPT ? [JLPT] : []);
  DECKS.forEach(function (d) {
    if (PARENT[d.id]) {
      var f0 = FIRST[d.id];
      if (f0 && PARENT[d.id] === f0) {
        if (KIC && PARENT[f0.id] === KIC) { if (f0 === KAIS[0]) HOME.push(KIC); }
        else HOME.push(f0);
      }
      if (d.id === 'edeb1') HOME.push(EDEB);
      if (d.id === 'jedeb1') HOME.push(JEDEB);
      if (d.id === 'ya1') HOME.push(YAF);
    }
    else HOME.push(d);
  });
  HOME.push(FIELD);
  if (DEMIR) HOME.push(DEMIR);
  if (SONGS) HOME.push(SONGS);
  if (ARCHIVE.decks.length) HOME.push(ARCHIVE);
  // kilit sırası: ana listede yukarıdan aşağı, klasörün içindekiler kendi sırasıyla; JLPT kendi zinciri (ana listeyi kilitlemez)
  var ORDER = [];
  HOME.forEach(function (x) { if (FREE.indexOf(x.id) < 0 && x !== JLPT && x !== WAKAKO && x !== ARCHIVE && x !== GU && x !== KAREF && x !== SONGS && x !== FIELD && x !== DEMIR) ORDER = ORDER.concat(leaves(x)); });
  var CHAINS = [ORDER].concat(JL_LEVELS.map(leaves));

  // tüm cümleler: aynı metin birden çok destede geçiyorsa tek satır; gks = cümlede geçen kartların kelimeleri
  function plainOf(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[0]; }).join(''); }
  function kanaOf(g) { return g.map(function (x) { return typeof x === 'string' ? x : x[1]; }).join(''); }
  var SENTS = [];
  (function () {
    var byText = new Map();
    DECKS.forEach(function (d) {
      var gks = d.sents.map(function () { return []; });
      d.cards.forEach(function (c) { c.occ.forEach(function (o) { if (gks[o[0]].indexOf(c.gk) < 0) gks[o[0]].push(c.gk); }); });
      d.sents.forEach(function (s, i) {
        var p = plainOf(s.g), e = byText.get(p);
        if (!e) { e = { i: SENTS.length, g: s.g, t: s.t, e: s.e, p: p, src: [], ids: [], gks: [], at: [] }; byText.set(p, e); SENTS.push(e); }
        else if (s.e && !e.e) e.e = s.e;
        e.src.push(d.title + ' · ' + s.n + '. cümle');
        if (e.ids.indexOf(d.id) < 0) e.ids.push(d.id);
        if (d !== TATO) e.at.push([d.id, i]);
        gks[i].forEach(function (gk) { if (e.gks.indexOf(gk) < 0) e.gks.push(gk); });
      });
    });
  })();

  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  var prefs = Object.assign({ ctx: true, shuffle: true, lock: false, recent: false, rfont: false, tr: true, en: false, tate: false, fs: 1, sentSort: 'abc', goal: 60, wait: true, waitSec: 3, scrollGate: true, tapRed: true, exam: false, trui: false, more: true, ctxlink: true, ctxrot: true, ctxhide: true, adapt: false, swTap: true, swSure: true, fkZor: true, trAdapt: false }, lsGet('kk.prefs', {}));
  if (!(prefs.goal >= 60)) prefs.goal = 60;
  var WAIT_MIN = 1, WAIT_MAX = 30;
  prefs.waitSec = Math.min(WAIT_MAX, Math.max(WAIT_MIN, Math.round(+prefs.waitSec) || 3));
  function savePrefs() { lsSet('kk.prefs', prefs); }
  // cümle puntosu (ön yüzdeki cümle, arka yüzdeki furiganalı cümleler, Tüm cümleler) ve Türkçe çevirileri gizleme
  var FS_MIN = 0.7, FS_MAX = 1.8, FS_STEP = 0.1;
  function applyDisplay() {
    document.documentElement.style.setProperty('--sent-scale', prefs.fs);
    document.documentElement.classList.toggle('no-tr', !prefs.tr);
    document.documentElement.classList.toggle('no-en', !prefs.en);
  }
  // İngilizce çeviri (cümlede "e" varsa; şimdilik 第61–69回), Türkçe gibi ayardan aç/kapa
  // 縦書き: ayar açıksa bütün kartlarda Japonca kelime, okunuş ve cümleler dikey
  function tateC() { return prefs.tate ? ' tate' : ''; }
  // 縦書き: dikey metinde Arap rakamları yan yatıp bozuk göründüğü için kanji rakama çevrilir (2050年 → 二〇五〇年,
  // 1.29 → 一・二九, 1,000 → 一〇〇〇, % → ％). Yalnızca ekrandaki dikey kutularda; veri ve yatay görünüm değişmez.
  var KANJI_DIG = '〇一二三四五六七八九';
  function tateDigits(t) {
    return t.replace(/[0-9０-９](?:[0-9０-９]|[.,．，](?=[0-9０-９]))*/g, function (m) {
      return m.replace(/[,，]/g, '').replace(/[.．]/g, '・').replace(/[0-9０-９]/g, function (d) {
        var c = d.charCodeAt(0); return KANJI_DIG[c >= 0xff10 ? c - 0xff10 : c - 48];
      });
    }).replace(/%/g, '％');
  }
  function tateFix(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.tate, .tatebox'), function (box) {
      var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), n;
      while ((n = w.nextNode())) if (/[0-9０-９%]/.test(n.nodeValue)) n.nodeValue = tateDigits(n.nodeValue);
    });
  }
  function enHTML(x, tag) { return x.e ? '<' + tag + ' class="en" lang="en">' + esc(x.e) + '</' + tag + '>' : ''; }
  applyDisplay();

  // ---------- rastgele font ----------
  // Japonya'da yaygın 10 yazı tipi (Google Fonts). Açıkken her oturumda kartların Japonca metni bunlardan biriyle
  // gösterilir; amaç kanjiyi farklı biçimlerde de tanıyabilmek. Yalnızca seçilen fontun CSS'i yüklenir, tarayıcı da
  // yalnızca gereken karakter parçalarını indirir (service worker saklar, sonra internetsiz de çalışır).
  var FONTS = [
    { f: 'Noto Sans JP', q: 'Noto+Sans+JP:wght@400;700', k: 'gotik' },
    { f: 'Noto Serif JP', q: 'Noto+Serif+JP:wght@400;700', k: 'mincho' },
    { f: 'BIZ UDPGothic', q: 'BIZ+UDPGothic:wght@400;700', k: 'UD gotik' },
    { f: 'BIZ UDPMincho', q: 'BIZ+UDPMincho:wght@400;700', k: 'UD mincho' },
    { f: 'Zen Kaku Gothic New', q: 'Zen+Kaku+Gothic+New:wght@400;700', k: 'gotik' },
    { f: 'Shippori Mincho', q: 'Shippori+Mincho:wght@500;700', k: 'mincho' },
    { f: 'M PLUS Rounded 1c', q: 'M+PLUS+Rounded+1c:wght@400;700', k: 'yuvarlak gotik' },
    { f: 'Klee One', q: 'Klee+One:wght@400;600', k: 'ders kitabı / el yazısı' },
    { f: 'Yuji Syuku', q: 'Yuji+Syuku', k: 'fırça' },
    { f: 'Yomogi', q: 'Yomogi', k: 'kalem el yazısı' }
  ];
  var fontLoaded = {}, nextFont = null, lastFont = lsGet('kk.font', null);
  function loadFont(ft) {
    if (!ft || fontLoaded[ft.f]) return;
    fontLoaded[ft.f] = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.crossOrigin = 'anonymous';
    l.href = 'https://fonts.googleapis.com/css2?family=' + ft.q + '&display=swap';
    document.head.appendChild(l);
  }
  // bir sonraki oturumun fontu önceden seçilip CSS'i yüklenir; son kullanılan font art arda gelmez
  function pickNextFont() {
    var pool = FONTS.filter(function (x) { return x.f !== lastFont; });
    nextFont = pool[Math.floor(Math.random() * pool.length)];
    loadFont(nextFont);
  }
  function takeFont() {
    if (!prefs.rfont) return null;
    if (!nextFont) pickNextFont();
    var ft = nextFont;
    lastFont = ft.f; lsSet('kk.font', ft.f);
    pickNextFont();
    return ft;
  }
  function fontAttrs(v) {
    return v.font ? ' rf" style="--font-study:\'' + v.font.f + '\', var(--font-kanji)' : '';
  }
  function fontTag(v) {
    return v.font ? '<span class="fontname" title="Bu oturumun yazı tipi">' + esc(v.font.f) + ' · ' + v.font.k + '</span>' : '';
  }

  // sessions: id -> {t0, k:[cardKey], e:[[dtMs, keyIndex, 1|0, responseMs, extraShown, redWeight?, kaynak?, cümle?, gizli?, şık?]]}
  // kaynak: SRC kodu (dışarıdan yüklenen kayıtta başka bir ad da olabilir: oyun, okuma…); cümle: o an ön yüzde görünen cümlenin
  // hashOf özeti; gizli: 1 cümle gizliydi, 2 gizliydi ama açıldı; şık: testte seçilen yanlış şıkkın metni ('' = Bilmiyorum).
  // Sondaki boş alanlar yazılmaz; eski basışlarda bu alanlar yoktur (kaynağı bilinmiyor demektir).
  var SRC = { k: 'kart', c: 'cümle fukushū', d: 'cümlede dokunma', tr: 'çeviri testi (Türkçe)', en: 'çeviri testi (İngilizce)', y: 'okunuşu yazma', t: 'Türkçeden yazma' };
  function evRow(dt, idx, a) {
    var e = [dt, idx, a.res ? 1 : 0, a.ms, a.x ? 1 : 0, a.w > 1 ? a.w : 1, a.src || 0, a.sent || 0, a.hid || 0];
    if (typeof a.pick === 'string') e.push(a.pick);
    else { while (e.length > 6 && !e[e.length - 1]) e.pop(); if (e.length === 6 && e[5] === 1) e.pop(); }
    return e;
  }
  var sessions = new Map();
  var MAX_EVENTS = 2500;
  var cur = null;
  function newSession() {
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    cur = { id: id, t0: Date.now(), k: [], kidx: new Map(), e: [] };
  }
  newSession();

  // ---------- stats ----------
  var stats = new Map(); // gk -> {g, r, last, lastAt, firstAt, byDeck:{}}
  var deckLast = {};     // deckId -> son basışın zamanı
  function allEvents() {
    var out = [];
    function push(s) {
      for (var i = 0; i < s.e.length; i++) {
        var e = s.e[i];
        out.push({ t: s.t0 + e[0], ck: s.k[e[1]], res: e[2], ms: e[3], x: e[4] === 1, w: e[5] || 1, src: e[6] || '', sent: e[7] || '', hid: e[8] || 0, pick: e[9], s: s });
      }
    }
    sessions.forEach(function (s, id) { if (id !== cur.id) push(s); });
    push(cur);
    out.sort(function (a, b) { return a.t - b.t; });
    // iki oturumda aynı an + aynı kelime tek basıştır: JSON yüklenmiş cihaz sonra buluta bağlanırsa ikisinde de durur
    return out.filter(function (x, i) {
      for (var j = i - 1; j >= 0 && out[j].t === x.t; j--) if (out[j].s !== x.s && out[j].ck.slice(out[j].ck.indexOf('/')) === x.ck.slice(x.ck.indexOf('/'))) return false;
      return true;
    });
  }
  // eski 2年文法 desteleri (gr1–gr11) kalıp destelerine (gp1–gp9) bölündü; eski basışlar kelimenin yeni destesine sayılır
  function liveDeckId(deckId, gk) {
    if (!/^gr\d+$/.test(deckId) || !WORDS.has(gk)) return deckId;
    var ds = WORDS.get(gk).decks.filter(function (id) { return /^gp/.test(id); });
    return ds.length ? ds[0] : deckId;
  }
  function recompute() {
    stats = new Map(); deckLast = {};
    allEvents().forEach(function (ev) {
      var slash = ev.ck.indexOf('/');
      var gk = ev.ck.slice(slash + 1), deckId = liveDeckId(ev.ck.slice(0, slash), gk);
      var s = stats.get(gk);
      if (!s) { s = { g: 0, r: 0, last: null, lastAt: 0, firstAt: ev.t, byDeck: {} }; stats.set(gk, s); }
      var bd = s.byDeck[deckId] || (s.byDeck[deckId] = { g: 0, r: 0 });
      if (ev.res) { s.g++; bd.g++; } else { s.r += ev.w; bd.r += ev.w; }
      KKFukushu.bas(s, ev.res, ev.t, ev.src);
      s.last = ev.res ? 'g' : 'r'; s.lastAt = ev.t;
      if (!(deckLast[deckId] >= ev.t)) deckLast[deckId] = ev.t;
    });
  }
  // "Son çalışılan" açıkken listeler son çalışılandan eskiye sıralanır (klasör: içindeki en son çalışılan deste);
  // hiç çalışılmamışlar sona, kendi sıralarıyla. Kilit sırası bundan etkilenmez.
  function lastStudied(x) { return leaves(x).reduce(function (m, d) { return Math.max(m, deckLast[d.id] || 0); }, 0); }
  function byRecent(list) {
    if (!prefs.recent) return list;
    return list.map(function (x, i) { return { x: x, i: i, t: lastStudied(x) }; })
      .sort(function (a, b) { return b.t - a.t || a.i - b.i; }).map(function (o) { return o.x; });
  }
  // green last answer only counts as learned once ✓ outnumber ✗; otherwise it is 'y' (kısmen)
  function status(gk) { var s = stats.get(gk); return !s ? 'n' : s.last === 'r' ? 'r' : (s.g > s.r ? 'g' : 'y'); }
  var STATUS_TR = { g: 'öğrendim', y: 'kısmen', r: 'öğrenemedim', n: 'yeni' };
  function deckCounts(d) {
    var c = { g: 0, y: 0, r: 0, n: 0, pg: 0, pr: 0 };
    d.cards.forEach(function (card) {
      c[status(card.gk)]++;
      var s = stats.get(card.gk);
      if (s && d.id === 'all') { c.pg += s.g; c.pr += s.r; }
      else if (s && d.ids) d.ids.forEach(function (id) { if (s.byDeck[id]) { c.pg += s.byDeck[id].g; c.pr += s.byDeck[id].r; } });
      else if (s && s.byDeck[d.id]) { c.pg += s.byDeck[d.id].g; c.pr += s.byDeck[d.id].r; }
    });
    return c;
  }
  // kilit: desteler yukarıdan aşağı sırayla açılır; tamamı yeşil olmayan ilk desteden (blocker) sonrakiler kilitli
  function locks() {
    var set = new Set(), blocker = null, by = {};
    if (!prefs.lock || !store.ready) return { set: set, blocker: null, by: by };
    CHAINS.forEach(function (chain, ci) {
      var b = null;
      chain.forEach(function (d) {
        if (b) { set.add(d.id); by[d.id] = b; }
        else if (!d.cards.every(function (c) { return status(c.gk) === 'g'; })) b = d;
      });
      if (ci === 0) blocker = b;
    });
    return { set: set, blocker: blocker, by: by };
  }
  function isLocked(lk, d) { return lk.set.has(leaves(d)[0].id); }
  function lockBlocker(lk, d) { return lk.by[leaves(d)[0].id] || lk.blocker; }

  // ---------- storage ----------
  // her basış bu tarayıcının localStorage'ına yazılır; claude.ai hesabından taşınan eski oturumlar data/progress.js'te
  var store = { kind: 'local', ready: false };

  function localSave() {
    var all = lsGet('kk.sessions', {});
    all[cur.id] = { t0: cur.t0, k: cur.k, e: cur.e };
    if (!cur.e.length) delete all[cur.id];
    if (!lsSet('kk.sessions', all)) toast('Kayıt alanı doldu. JSON indirip yedek al.');
  }
  function markDirty() { localSave(); KKBulut.degisti(); }
  function rotateIfNeeded() {
    if (cur.e.length >= MAX_EVENTS) {
      localSave();
      sessions.set(cur.id, { t0: cur.t0, k: cur.k, e: cur.e });
      newSession();
    }
  }
  function flushNow() { localSave(); }

  // Buluttan gelen kayıt (bulut.js) localStorage'a yazıldı: bellektekiler tazelenir. Yeni deste gelirse ana ekranda sayfa yenilenir.
  var decksCame = false;
  KKBulut.acikOturum(function () { return cur.id; });
  document.addEventListener('kk:bulut-geldi', function (e) {
    if (e.detail.has('oturum')) {
      sessions = new Map();
      var all = lsGet('kk.sessions', {});
      Object.keys(all).forEach(function (id) { if (id !== cur.id) sessions.set(id, all[id]); });
      recompute();
    }
    if (e.detail.has('begeni')) SFAVS = lsGet('kk.sfavs', {});
    if (e.detail.has('deste') || e.detail.has('kare')) decksCame = true;
    if (view.name === 'study' && view.zor && e.detail.has('tur')) renderStudy(); // görev öteki cihazda bitmiş olabilir: kilit açılır
    if (view.name === 'home') { if (decksCame) reloadSoon(); else render(); }
  });
  function reloadSoon() { clearTimeout(reloadSoon.t); reloadSoon.t = setTimeout(function () { if (view.name === 'home' && !KKBulut.durum.calisiyor) location.reload(); else if (view.name === 'home') reloadSoon(); }, 400); }
  // öteki sekmede değişen beğeniler: buradaki eski liste üstüne yazmasın
  window.addEventListener('storage', function (e) { if (e.key === 'kk.sfavs') SFAVS = lsGet('kk.sfavs', {}); });

  function initStore() {
    var all = lsGet('kk.sessions', {});
    // data/progress.js (eski hesaptan taşınan ilerleme) artık her açılışta eklenmez: siteyi ilk kez açan sıfırdan başlar.
    // Bu tarayıcıda zaten çalışılmışsa (kayıt varsa) taşınan oturumlar bir kez kalıcı olarak buraya yazılır, ilerleme kaybolmaz.
    if (!localStorage.getItem('kk.seeded')) {
      var seed = window.SEED_SESSIONS || {};
      var used = Object.keys(all).length || lsGet('kk.ping', []).length || lsGet('kk.rounds', []).length;
      if (used) {
        Object.keys(seed).forEach(function (id) { if (!all[id] || all[id].e.length < seed[id].e.length) all[id] = seed[id]; });
        lsSet('kk.sessions', all);
      }
      lsSet('kk.seeded', used ? 1 : 0);
    }
    Object.keys(all).forEach(function (id) { if (id !== cur.id) sessions.set(id, all[id]); });
    store.ready = true; recompute(); render();
  }

  // başka cihazdan indirilen JSON'un basışları: zaten olanlar (aynı an + aynı kelime) atlanır, kalanlar yeni bir oturum olur
  function importEvents(evs) {
    var have = new Set(allEvents().map(function (ev) { return ev.t + ' ' + ev.ck.slice(ev.ck.indexOf('/') + 1); }));
    var byTitle = {};
    DECKS.concat(VDECKS).forEach(function (d) { byTitle[d.title] = d.id; if (d.jt) byTitle[d.jt] = d.id; });
    var add = [];
    evs.forEach(function (x) {
      var t = Date.parse(x && x.at), gk = x && x.word + '|' + x.reading;
      if (!t || !x.word || !x.reading || have.has(t + ' ' + gk)) return;
      have.add(t + ' ' + gk);
      var deckId = byTitle[x.deck] || (WORDS.has(gk) ? WORDS.get(gk).decks[0] : 'x');
      var src = typeof x.source === 'string' ? x.source.slice(0, 40) : '';
      add.push({ t: t, ck: deckId + '/' + gk, res: x.result === 'green' ? 1 : 0, ms: x.ms || 0, x: x.extraShown ? 1 : 0, w: x.weight > 1 ? x.weight : 1,
        src: Object.keys(SRC).find(function (c) { return SRC[c] === src; }) || src, sent: typeof x.sentence === 'string' ? x.sentence.slice(0, 12) : '',
        hid: x.sentenceHidden ? (x.sentenceHidden === 'opened' ? 2 : 1) : 0, pick: typeof x.picked === 'string' ? x.picked.slice(0, 80) : undefined });
    });
    if (!add.length) return 0;
    add.sort(function (a, b) { return a.t - b.t; });
    var s = { t0: add[0].t, k: [], e: [] }, kidx = new Map();
    add.forEach(function (a) {
      var i = kidx.get(a.ck);
      if (i === undefined) { i = s.k.length; s.k.push(a.ck); kidx.set(a.ck, i); }
      s.e.push(evRow(a.t - s.t0, i, a));
    });
    var id = 'imp' + Date.now().toString(36);
    sessions.set(id, s);
    var all = lsGet('kk.sessions', {});
    all[id] = s;
    if (!lsSet('kk.sessions', all)) toast('Kayıt alanı doldu.');
    recompute();
    return add.length;
  }
  // kişisel desteler: aynı id varsa yenisiyle değişir; eklenen ya da değişen deste sayısı döner (sonra sayfa yenilenir)
  function importDecks(list) {
    if (!Array.isArray(list)) return 0;
    var cur = lsGet('kk.userdecks', []), n = 0;
    list.forEach(function (d) {
      if (!d || !d.id || !d.title || !Array.isArray(d.sents) || !Array.isArray(d.words)) return;
      var at = cur.findIndex(function (x) { return x.id === d.id; });
      if (at >= 0 && JSON.stringify(cur[at]) === JSON.stringify(d)) return;
      if (at >= 0) cur[at] = d; else cur.push(d);
      n++;
    });
    if (n && !lsSet('kk.userdecks', cur)) { toast('Kayıt alanı doldu.'); return 0; }
    return n;
  }
  // Kanji Kare desteleri: bu cihazda olmayanlar eklenir
  function importKare(list) {
    if (!Array.isArray(list)) return 0;
    var cur = kareList(), n = 0;
    list.forEach(function (d) {
      if (!d || !/^kare\w+$/.test(d.id) || !Array.isArray(d.k) || cur.some(function (x) { return x.id === d.id; })) return;
      cur.push({ id: d.id, t: +d.t || Date.now(), k: d.k.filter(function (k) { return typeof k === 'string'; }) }); n++;
    });
    if (n && !lsSet('kk.karedecks', cur)) { toast('Kayıt alanı doldu.'); return 0; }
    return n;
  }
  function importFile(f) {
    f.text().then(function (txt) {
      var data = JSON.parse(txt);
      var nd = importDecks(data && data.userDecks) + importKare(data && data.kareDecks);
      if (!data || (!Array.isArray(data.events) && !nd)) throw new Error('events yok');
      var n = Array.isArray(data.events) ? importEvents(data.events) : 0;
      if (data.favoriteSentences && typeof data.favoriteSentences === 'object') {
        Object.keys(data.favoriteSentences).forEach(function (gk) {
          var x = data.favoriteSentences[gk]; if (!x || !x.t) return;
          var y = SFAVS[gk];
          if (!y) SFAVS[gk] = { t: x.t, note: x.note || '' };
          else if (x.note && x.note !== y.note) y.note = y.note ? y.note + (y.note.indexOf(x.note) < 0 ? '\n' + x.note : '') : x.note;
        });
        saveSfavs();
      }
      if (Array.isArray(data.swipeTime)) addKaysure(data.swipeTime);
      if (data.sentenceUnderstood && typeof data.sentenceUnderstood === 'object') {
        Object.keys(data.sentenceUnderstood).forEach(function (p) {
          var x = data.sentenceUnderstood[p];
          if (Array.isArray(x) && (x[0] === 1 || x[0] === -1) && x[1] > 0 && !(SANLA[p] && SANLA[p][1] >= x[1])) SANLA[p] = x[0] > 0 ? [1, x[1], x[2] > 0 ? x[2] : 1] : [-1, x[1]];
        });
        saveSanla();
      }
      if (Array.isArray(data.rounds)) {
        var rs = lsGet('kk.rounds', []), have = new Set(rs.map(function (r) { return r.t + ' ' + r.d.join(','); }));
        data.rounds.forEach(function (r) { if (r && r.t && Array.isArray(r.d) && !have.has(r.t + ' ' + r.d.join(','))) { rs.push(r); have.add(r.t + ' ' + r.d.join(',')); } });
        lsSet('kk.rounds', rs);
      }
      if (KKBulut.durum.eposta) KKBulut.esitle().catch(function () {});
      if (nd) { flushNow(); toast(nd + ' deste eklendi' + (n ? ', ' + n + ' yeni basış' : '')); setTimeout(function () { location.reload(); }, 900); return; }
      render();
      toast(n ? n + ' yeni basış eklendi' : 'Yeni basış yok; hepsi zaten bu cihazda');
    }).catch(function () { toast('Dosya okunamadı. Bu uygulamadan indirilen JSON dosyasını seç.'); });
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) flushNow(); });
  window.addEventListener('pagehide', flushNow);

  // ---------- recording ----------
  // öğrenilmiş (yeşil) bir kelime unutulup ✗ basılırsa 3 kırmızı sayılır; dönen değer kırmızının ağırlığı
  var FORGOT_W = 3;
  // w0 verilirse ağırlık odur (çeviri testinde yanlış her zaman 1 kırmızı)
  // from: { src, sent, hid, pick } (bkz. sessions açıklaması)
  function record(card, res, ms, extraShown, w0, from) {
    var w = w0 || (!res && status(card.gk) === 'g' ? FORGOT_W : 1);
    var idx = cur.kidx.get(card.ck);
    if (idx === undefined) { idx = cur.k.length; cur.k.push(card.ck); cur.kidx.set(card.ck, idx); }
    cur.e.push(evRow(Date.now() - cur.t0, idx, Object.assign({}, from, { res: res, ms: Math.min(Math.round(ms), 3600000), x: extraShown, w: w })));
    recompute(); markDirty(); rotateIfNeeded();
    return w;
  }
  // belirli bir basışı siler (geri al ve ön yüzde kelimeye ikinci dokunuş); oturum dönmüşse bulunamaz, bir şey yapılmaz
  function unrecord(ev) {
    var i = cur.e.lastIndexOf(ev);
    if (i < 0) return false;
    cur.e.splice(i, 1); recompute(); markDirty(); return true;
  }

  // ---------- rendering helpers ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // okunuş kanjilerin üstünde, kanji kanji (okunus.js); bölünemeyen (今日) bütün kalır
  function rubyHTML(t, ok, sinif) {
    return KKOkunus.bol(t, ok).map(function (p) { return p[1] ? '<ruby' + (sinif ? ' class="' + sinif + '"' : '') + '>' + esc(p[0]) + '<rt>' + esc(p[1]) + '</rt></ruby>' : esc(p[0]); }).join('');
  }
  function sentenceHTML(g, a, b, furi) {
    var out = '', pos = 0;
    g.forEach(function (seg) {
      if (typeof seg === 'string') {
        var s = pos, e = pos + seg.length;
        var x1 = Math.max(s, Math.min(e, a)), x2 = Math.max(s, Math.min(e, b));
        out += esc(seg.slice(0, x1 - s));
        if (x2 > x1) out += '<mark>' + esc(seg.slice(x1 - s, x2 - s)) + '</mark>';
        out += esc(seg.slice(x2 - s));
        pos = e;
      } else {
        var base = seg[0], rt = seg[1], e2 = pos + base.length;
        var inner = furi ? rubyHTML(base, rt) : esc(base);
        out += (pos < b && e2 > a) ? '<mark>' + inner + '</mark>' : inner;
        pos = e2;
      }
    });
    return out.replace(/<\/mark><mark>/g, '');
  }
  // ---------- adaptif furigana ----------
  // prefs.adapt: bilinen (yeşil) ve ✗ sayısı ✓ sayısını en az HARD_D geçen kelimelerin cümledeki okunuşu gizlenir; kartlarda olan her kelimeye
  // dokunulabilir: ✗ eklenir (yeşilse FORGOT_W), okunuşu açılır, tekrar dokununca geri alınır. Kartlarda olmayan kelimenin okunuşu hep görünür.
  var HARD_D = 8, OCC = null, bulKelime = null;
  function hideFuri(gk) { var s = stats.get(gk); return !!s && (status(gk) === 'g' || s.r - s.g >= HARD_D); }
  // cümle (g) -> içindeki kelimelerin yerleri [{ id: gk, a, b }]
  function wordsIn(g) {
    if (!OCC) {
      OCC = new Map(); bulKelime = KKFurigana.kur(Array.from(WORDS, function (x) { return [x[0], x[1].w, x[1].r]; }));
      CARD.forEach(function (c) { (c.occ || []).forEach(function (o) {
        var s = c.deck.sents[o[0]], l = s && OCC.get(s.g); if (!s) return;
        if (!l) OCC.set(s.g, l = []);
        if (WORDS.has(c.gk) && !l.some(function (x) { return x.id === c.gk && x.a === o[1]; })) l.push({ id: c.gk, a: o[1], b: o[2] });
      }); });
    }
    var l = OCC.get(g) || [];
    if (!l.hazir) { l = bulKelime(g, l); l.hazir = true; OCC.set(g, l); }
    return l;
  }
  // a–b: kartın kendi kelimesi (<mark>). own: kartın gk'si; front: ön yüz, kendi kelimesinin okunuşu verilmez ve dokununca kart çevrilir.
  // Arkada kendi kelimesine dokunmak yalnız okunuşu açar: cevabı zaten Öğrendim/Öğrenemedim ile veriliyor.
  function adaptHTML(g, a, b, own, front) {
    var ws = wordsIn(g), taps = view.taps || {}, out = '', pos = 0, wi = 0, open = null, mk = false;
    function close() { if (mk) { out += '</mark>'; mk = false; } if (open) { out += '</span>'; open = null; } }
    function put(html, from, to) {
      while (wi < ws.length && ws[wi].b <= from) wi++;
      var w = wi < ws.length && ws[wi].a < to ? ws[wi] : null, m = from < b && to > a;
      if (w !== open || (mk && !m)) close();
      if (w && !open) {
        var hid = prefs.adapt && hideFuri(w.id), self = w.id === own, on = !!taps[w.id];
        out += front && self ? '<span>' : '<span class="aw' + (front ? ' tw' : '') + (hid ? ' gz' : '') + (self ? ' self' : '') + (on ? taps[w.id][2] ? ' on bil' : ' on' : '') + '" role="button" tabindex="0" data-gk="' + esc(w.id) + '" data-h="' + hashOf(plainOf(g)) + '"' + (self ? '' : ' aria-pressed="' + on + '"') + '>';
        open = w;
      }
      if (m && !mk) { out += '<mark>'; mk = true; }
      out += html;
    }
    g.forEach(function (seg) {
      var t = typeof seg === 'string' ? seg : seg[0], end = pos + t.length;
      if (typeof seg === 'string') {
        var cuts = [pos, end, a, b]; ws.forEach(function (w) { cuts.push(w.a, w.b); });
        cuts = cuts.filter(function (x, i) { return x >= pos && x <= end && cuts.indexOf(x) === i; }).sort(function (x, y) { return x - y; });
        for (var i = 0; i + 1 < cuts.length; i++) put(esc(t.slice(cuts[i] - pos, cuts[i + 1] - pos)), cuts[i], cuts[i + 1]);
      } else {
        // parça kelimeden uzunsa (ör. 研究計画 içinde 研究) okunuş birleşiğindir, gizlenmez
        var w = ws.find(function (x) { return x.a < end && x.b > pos; }), whole = w && w.a <= pos && w.b >= end, mine = front && (w && w.id === own || pos < b && end > a);
        put(mine ? esc(t) : rubyHTML(t, seg[1], w && !whole ? 'hep' : ''), pos, end);
      }
      pos = end;
    });
    close();
    return out;
  }
  // ---------- adaptif çeviri ----------
  // prefs.trAdapt: büyük ihtimalle bilinen cümlenin Türkçesi ve İngilizcesi yerine "Çeviri" düğmesi çıkar, dokununca açılır.
  // Kaydırmada cevaplanmış cümlede son cevap geçerlidir (✓ gizle, ✗ göster). Cevapsızda bütün kelimeler yeşil olmalı, hiçbirinin
  // Fukushū beklemesi geçmemiş olmalı ve kartlarda olmayan kanjili parça kalmamalı. own: kartın kendi kelimesi; anlamı kartta
  // zaten yazdığı için beklemesine bakılmaz.
  function bilinenCumle(g, own) {
    var c = SANLA[plainOf(g)]; if (c) return c[0] > 0;
    var ws = wordsIn(g), pos = 0, simdi = Date.now();
    return ws.length > 0 && ws.every(function (w) { return status(w.id) === 'g' && (w.id === own || KKFukushu.gecikme(stats.get(w.id), simdi) < 1); }) &&
      g.every(function (x) {
        var t = typeof x === 'string' ? x : x[0], a = pos, b = pos += t.length;
        if (!/[\u3400-\u9fff々]/.test(t)) return true;
        for (var i = a; i < b; i++) if (/[\u3400-\u9fff々]/.test(t[i - a]) && !ws.some(function (w) { return w.a <= i && i < w.b; })) return false;
        return true;
      });
  }
  function trHTML(x, tag, own) {
    var giz = prefs.trAdapt && (prefs.tr || prefs.en && x.e) && bilinenCumle(x.g, own), k = giz ? ' cevk' : '';
    return (giz ? '<' + tag + ' class="cev"><button type="button" class="cevb" title="Büyük ihtimalle bildiğin cümle · dokun: çeviriyi göster">Çeviri</button></' + tag + '>' : '') +
      '<' + tag + ' class="tr' + k + '">' + esc(x.t) + '</' + tag + '>' + enHTML(x, tag).replace('class="en"', 'class="en' + k + '"');
  }
  // satırın ya da kartın kendi dokunuşu (kapatma, çevirme, sayfa geçme) çalışmasın diye yakalama aşamasında
  function onCev(e) {
    var b = e.target.closest && e.target.closest('.cevb'); if (!b) return;
    e.stopPropagation(); if (e.type !== 'click') return;
    for (var n = b.parentNode.nextElementSibling; n && n.classList.contains('cevk'); n = n.nextElementSibling) n.classList.remove('cevk');
    b.parentNode.remove();
  }
  function furiHTML(g, a, b, own) { return prefs.adapt || view.bil ? adaptHTML(g, a, b, own, false) : sentenceHTML(g, a, b, true); }
  function tapAny(el) {
    var gk = el.dataset.gk, taps = view.taps || (view.taps = {});
    if (el.classList.contains('self') && (view.name === 'study' || view.name === 'quiz')) { el.classList.toggle('on'); return; }
    var bil = !!view.bil, eski = taps[gk];
    if (eski) { unrecord(eski); delete taps[gk]; }
    if (eski && !!eski[2] === bil) toast((bil ? '✓' : '✗') + ' geri alındı');
    else { // öbür renkteyse yenisi onun yerine geçer
      var dk = view.deck && view.deck.id + '/' + gk, w = record(CARD.get(dk) || CARD.get(WORDS.get(gk).decks[0] + '/' + gk), bil, 0, false, 0, { src: 'd', sent: el.dataset.h });
      taps[gk] = cur.e[cur.e.length - 1]; toast(w + (bil ? ' yeşil eklendi' : ' kırmızı eklendi'));
    }
    var on = !!taps[gk];
    app.querySelectorAll('.aw').forEach(function (x) { if (x.dataset.gk === gk) { x.classList.toggle('on', on); x.classList.toggle('bil', on && bil); if (x.hasAttribute('aria-pressed')) x.setAttribute('aria-pressed', on); } });
    app.querySelectorAll('.sww [data-gk] > .dot').forEach(function (x) { if (x.parentNode.dataset.gk === gk) { x.className = 'dot ' + status(gk); x.title = STATUS_TR[status(gk)]; } });
  }
  // yakalama aşamasında: kelimeye dokunmak kartı çevirmesin, listede cümleyi kapatmasın
  function onAw(e) {
    var el = e.target.closest && e.target.closest('.aw'); if (!el) return;
    if (e.type === 'keydown' ? e.key !== 'Enter' && e.key !== ' ' : false) return;
    var sel = window.getSelection && window.getSelection();
    if (e.type === 'click' && sel && !sel.isCollapsed && el.parentNode.contains(sel.anchorNode)) return;
    e.preventDefault(); e.stopPropagation(); if (!e.repeat) tapAny(el);
  }
  // ön yüzdeki cümle, ayar açıksa: cümlede geçen diğer kartların kelimeleri dokunulabilir düğme olur (dokununca ✗,
  // tekrar dokununca geri). Furigana yok; çakışan aralıklarda uzun kelime öncelikli, kartın kendi kelimesi <mark>.
  function ctxHTML(card, o, taps) {
    var d = card.deck, g = d.sents[o[0]].g;
    if (prefs.adapt) return adaptHTML(g, o[1], o[2], card.gk, true);
    if (!prefs.tapRed && !view.so) return sentenceHTML(g, o[1], o[2], false);
    var txt = g.map(function (seg) { return typeof seg === 'string' ? seg : seg[0]; }).join('');
    var own = new Array(txt.length).fill(null), MARK = {};
    for (var i = o[1]; i < o[2]; i++) own[i] = MARK;
    var rs = [];
    d.cards.forEach(function (c) {
      if (c.gk === card.gk) return;
      c.occ.forEach(function (oc) { if (oc[0] === o[0]) rs.push({ c: c, a: oc[1], b: oc[2] }); });
    });
    rs.sort(function (x, y) { return (y.b - y.a) - (x.b - x.a) || x.a - y.a; });
    rs.forEach(function (r) {
      for (var j = r.a; j < r.b; j++) if (own[j]) return;
      for (j = r.a; j < r.b; j++) own[j] = r;
    });
    var out = '', k = 0;
    while (k < txt.length) {
      var w = own[k], e = k + 1;
      while (e < txt.length && own[e] === w) e++;
      var part = esc(txt.slice(k, e));
      if (w === MARK) out += '<mark>' + part + '</mark>';
      else if (w) out += '<button type="button" class="tw' + (taps[w.c.gk] ? ' on' : '') + '" data-ck="' + esc(w.c.ck) + '" aria-pressed="' + !!taps[w.c.gk] + '" title="Bilmiyorsan dokun: ✗ eklenir, tekrar dokununca geri alınır">' + part + '</button>';
      else out += part;
      k = e;
    }
    return out;
  }
  // karttaki ön yüz: hangi cümle görünüyordu, gizli miydi (basışla birlikte kaydedilir)
  function frontInfo(v) {
    var cx = v.cx && v.cx[v.pos];
    var yz = yazTur(v), ys = yz && v.ys[v.pos];
    return { src: yz ? (yz === 'ters' ? 't' : 'y') : v.so ? 'c' : 'k', pick: ys && !ys.ok ? ys.y.slice(0, 80) : undefined, sent: cx ? hashOf(plainOf(cx.c.deck.sents[cx.o[0]].g)) : '', hid: v.hid && v.hid[v.pos] || 0 };
  }
  // ön yüzdeki cümlede kelimeye dokunma: kart başına kelime başına bir ✗; ikinci dokunuş o basışı siler. Yalnızca istatistik.
  function tapWord(btn) {
    var v = view; if (v.name !== 'study' || v.flipped) return;
    var c = CARD.get(btn.dataset.ck); if (!c) return;
    var taps = v.taps || (v.taps = {});
    if (taps[c.gk]) { unrecord(taps[c.gk]); delete taps[c.gk]; }
    else { record(c, false, 0, false, 0, Object.assign(frontInfo(v), { src: 'd', hid: 0 })); taps[c.gk] = cur.e[cur.e.length - 1]; }
    var on = !!taps[c.gk];
    app.querySelectorAll('.ctx .tw').forEach(function (b) {
      if (CARD.get(b.dataset.ck).gk === c.gk) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    });
  }
  function countsHTML(gk) {
    var s = stats.get(gk);
    if (!s) return '<span>Henüz çalışılmadı</span>';
    return '<span class="cg">✓ ' + s.g + '</span> · <span class="cr">✗ ' + s.r + '</span> · ' + (status(gk) === 'y' ? '<span class="cy">kısmen: ✓ sayısı ✗ sayısını geçince öğrenilmiş sayılır</span>' : 'son: ' + STATUS_TR[status(gk)]);
  }
  function barHTML(c, total) {
    var pg = total ? (c.g / total * 100) : 0, py = total ? (c.y / total * 100) : 0, pr = total ? (c.r / total * 100) : 0;
    return '<div class="bar" role="img" aria-label="' + c.g + ' öğrenildi, ' + c.y + ' kısmen, ' + c.r + ' öğrenilemedi, ' + c.n + ' yeni"><i class="bg" style="width:' + pg + '%"></i><i class="by" style="width:' + py + '%"></i><i class="br" style="width:' + pr + '%"></i></div>';
  }
  var toastTimer = null;
  function toast(msg) {
    var el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 2800);
  }

  // ---------- views ----------
  var app = document.getElementById('app');
  app.addEventListener('click', onAw, true); app.addEventListener('keydown', onAw, true);
  app.addEventListener('click', onCev, true); app.addEventListener('keydown', onCev, true);
  var view = { name: 'home' };
  function go(v) { view = v; if (v.name === 'home' && decksCame) reloadSoon(); render(); window.scrollTo(0, 0); }

  // dikey kutular her çizimde (kart çevirme dahil) yeniden işlenir
  new MutationObserver(function () { tateFix(app); }).observe(app, { childList: true, subtree: true });
  function render() {
    if (view.name === 'home') renderHome();
    else if (view.name === 'folder') renderFolder();
    else if (view.name === 'sents') renderSents();
    else if (view.name === 'deck') renderDeck();
    else if (view.name === 'study') renderStudy();
    else if (view.name === 'quiz') renderQuiz();
    else if (view.name === 'read') renderRead();
    else if (view.name === 'word') renderWord();
    else if (view.name === 'favs') renderFavs();
    else if (view.name === 'swipe') renderSwipe();
    else if (view.name === 'konu') renderKonu();
  }

  var settingsOpen = false;
  function icon(p) { return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var ICON = {
    save: icon('<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.02A4 4 0 0 1 17.5 18.5z"/>'),
    set: icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>')
  };
  function renderHome() {
    var tot = { g: 0, y: 0, r: 0, n: 0 }, presses = { g: 0, r: 0 };
    WORDS.forEach(function (w, gk) { tot[status(gk)]++; var s = stats.get(gk); if (s) { presses.g += s.g; presses.r += s.r; } });
    var loading = !store.ready;
    var h = '<div class="wrap">';
    // başlık satırı: sağda Kayıt ve Ayarlar; ayarlar paneli başlığın altında açılır, kaydın durumu alt satırda yazar
    h += '<div class="hd"><h1>' + (TRUI ? 'Kanji dersi' : '<span class="jp">漢字の授業</span>') + ' · Kelime kartları</h1><span class="hd-act">' +
      '<button class="rbtn" id="save-btn" aria-label="Kayıt" title="Kayıt">' + ICON.save + '</button>' +
      '<button class="rbtn" id="settings-btn" aria-expanded="' + settingsOpen + '" aria-controls="settings" aria-label="Ayarlar" title="Ayarlar">' + ICON.set + '</button></span></div>';
    h += '<div class="settings" id="settings"' + (settingsOpen ? '' : ' hidden') + '>' +
      '<label class="toggle"><input type="checkbox" id="opt-shuffle"' + (prefs.shuffle ? ' checked' : '') + '> Karıştır</label>' +
      '<label class="toggle"><input type="checkbox" id="opt-ctx"' + (prefs.ctx ? ' checked' : '') + '> Ön yüzde cümle</label>' +
      '<label class="toggle" title="Ön yüzde her seferinde kelimenin cümlelerinden bir başkası çıkar (diğer desteler ve Tatoeba dahil); yeni kelimede önce destenin kendi cümlesi. Destenin cümlesi kartın arkasında hep işaretli durur"><input type="checkbox" id="opt-ctxrot"' + (prefs.ctxrot ? ' checked' : '') + '> Ön yüzdeki cümleyi değiştir</label>' +
      '<label class="toggle" title="✓ sayısı ✗ sayısından en az ' + WELL_D + ' fazla olan kelimeler önce cümlesiz çıkar; Cümleyi göster ile açılır"><input type="checkbox" id="opt-ctxhide"' + (prefs.ctxhide ? ' checked' : '') + '> İyi bilinen kelimede cümleyi gizle</label>' +
      '<label class="toggle" title="' + ROUND_MAX + ' kart cevaplanınca oturum tamamlanmış sayılır; açıkken listenin sonuna kadar devam edilir, kapalıyken ana ekrana dönülür"><input type="checkbox" id="opt-more"' + (prefs.more ? ' checked' : '') + '> ' + ROUND_MAX + ' karttan sonra devam</label>' +
      '<label class="toggle" title="Karttaki örnek cümlenin etiketine dokununca cümle destesinde önü ve arkasıyla açılır"><input type="checkbox" id="opt-ctxlink"' + (prefs.ctxlink ? ' checked' : '') + '> Bağlamda oku</label>' +
      '<label class="toggle" title="Desteler sırayla açılır: bir destenin tamamı yeşil olunca sıradaki açılır"><input type="checkbox" id="opt-lock"' + (prefs.lock ? ' checked' : '') + '> Kilit</label>' +
      '<label class="toggle" title="Her oturumda kartlardaki Japonca metin 10 yaygın yazı tipinden biriyle gösterilir"><input type="checkbox" id="opt-rfont"' + (prefs.rfont ? ' checked' : '') + '> Rastgele font</label>' +
      '<label class="toggle" title="Desteleri ve klasörlerin içini en son çalışılandan eskiye sıralar"><input type="checkbox" id="opt-recent"' + (prefs.recent ? ' checked' : '') + '> Son çalışılan üstte</label>' +
      '<label class="toggle" title="Kelime anlamları ve cümle çevirileri"><input type="checkbox" id="opt-tr"' + (prefs.tr ? ' checked' : '') + '> Türkçe çeviriler</label>' +
      '<label class="toggle" title="Bütün kartlarda Japonca kelime, okunuş ve cümleler yukarıdan aşağı, sağdan sola yazılır' + (TRUI ? '' : ' (縦書き)') + '"><input type="checkbox" id="opt-tate"' + (prefs.tate ? ' checked' : '') + '> Dikey yazı' + (TRUI ? '' : ' <span lang="ja">縦書き</span>') + '</label>' +
      '<label class="toggle" title="Kaydırma modunda ekrana dokununca sonraki, sol kenara dokununca önceki cümle gelir; kart ⇄ düğmesiyle çevrilir. Kapalıyken dokunmak kartı çevirir"><input type="checkbox" id="opt-swtap"' + (prefs.swTap ? ' checked' : '') + '> Kaydırmada dokunarak geç</label>' +
      '<label class="toggle" title="Uygulama açılınca günün ' + TASK_TURS + ' Fukushū turu bitmemişse doğrudan Fukushū başlar; bitmeden çıkılamaz"><input type="checkbox" id="opt-fkzor"' + (prefs.fkZor ? ' checked' : '') + '> Güne Fukushū ile başla</label>' +
      '<label class="toggle" title="Kaydırma modunda geçen zaman günlük süreye eklenir"><input type="checkbox" id="opt-swsure"' + (prefs.swSure ? ' checked' : '') + '> Kaydırma süreye sayılsın</label>' +
      '<label class="toggle" title="Cümlelerin İngilizce çevirileri (şimdilik ' + TT('第61–69回').replace('. dersler', '. ders') + ' desteleri)"><input type="checkbox" id="opt-en"' + (prefs.en ? ' checked' : '') + '> İngilizce çeviriler</label>' +
      '<label class="toggle" title="Kart çevrildikten sonra sayfa sonuna kadar kaydırılmadan Öğrendim/Öğrenemedim basılamaz"><input type="checkbox" id="opt-gate"' + (prefs.scrollGate ? ' checked' : '') + '> Sonuna kadar kaydırmadan cevaplama</label>' +
      '<label class="toggle" title="Bildiğin (yeşil) ve ✗ sayısı ✓ sayısını en az ' + HARD_D + ' geçen kelimelerin okunuşu cümlelerde gizlenir. Okuyamadığın kelimeye dokun: okunuşu açılır, yeşilse ' + FORGOT_W + ', değilse 1 kırmızı eklenir; tekrar dokununca geri alınır. Kartlardaki ✓/✗ sayıları da gizlenir"><input type="checkbox" id="opt-adapt"' + (prefs.adapt ? ' checked' : '') + '> Adaptif furigana</label>' +
      '<label class="toggle" title="Büyük ihtimalle bildiğin cümlelerin Türkçe ve İngilizce çevirisi gizlenir, Çeviri düğmesiyle açılır: kaydırmada anladım dediklerin ve bütün kelimeleri yeşil, yakın zamanda doğrulanmış cümleler"><input type="checkbox" id="opt-tradapt"' + (prefs.trAdapt ? ' checked' : '') + '> Adaptif çeviri</label>' +
      '<label class="toggle" title="Kart çevrilmeden önce ön yüzdeki cümlede bilmediğin kelimeye dokun: o kelimeye bir ✗ eklenir, tekrar dokununca geri alınır"><input type="checkbox" id="opt-tapred"' + (prefs.tapRed ? ' checked' : '') + '> Cümledeki kelimeye dokununca ✗</label>' +
      '<label class="toggle" title="' + (TRUI ? '12–23. ve 63–74. ders' : '第12–23回 ve 第63–74回') + ' destelerinde yalnızca sınav kelimeleri, ' + (TRUI ? '2. sınıf dilbilgisi' : '2年文法') + ' 11–24 destelerinde yalnızca sınav cümleleri sorulur"><input type="checkbox" id="opt-exam"' + (prefs.exam ? ' checked' : '') + '> Sınav için</label>' +
      '<label class="toggle" title="Klasör, deste ve ekran başlıkları Türkçe gösterilir; kartlardaki Japonca kelime ve cümleler değişmez"><input type="checkbox" id="opt-trui"' + (prefs.trui ? ' checked' : '') + '> Türkçe arayüz</label>' +
      '<span class="fsctl" role="group" aria-label="Cevap bekletme"><label class="toggle" title="Kart açıldıktan sonra Cevabı göster seçilen süre boyunca kapalı kalır"><input type="checkbox" id="opt-wait"' + (prefs.wait ? ' checked' : '') + '> Cevabı beklet</label>' +
      '<button class="iconbtn" id="wait-dn" aria-label="Süreyi azalt"' + (prefs.waitSec <= WAIT_MIN ? ' disabled' : '') + '>−</button>' +
      '<b class="tnum" id="wait-val">' + prefs.waitSec + ' sn</b>' +
      '<button class="iconbtn" id="wait-up" aria-label="Süreyi arttır"' + (prefs.waitSec >= WAIT_MAX ? ' disabled' : '') + '>+</button></span>' +
      '<span class="fsctl" role="group" aria-label="Cümle puntosu"><span>Cümle puntosu</span>' +
      '<button class="iconbtn" id="fs-dn" aria-label="Küçült"' + (prefs.fs <= FS_MIN + 1e-9 ? ' disabled' : '') + '>A−</button>' +
      '<b class="tnum" id="fs-val">' + Math.round(prefs.fs * 100) + '%</b>' +
      '<button class="iconbtn" id="fs-up" aria-label="Büyüt"' + (prefs.fs >= FS_MAX - 1e-9 ? ' disabled' : '') + '>A+</button>' +
      '<button class="iconbtn" id="fs-reset"' + (prefs.fs === 1 ? ' hidden' : '') + '>Sıfırla</button></span>' +
      '<p class="fsdemo" lang="ja">' + sentenceHTML([['漢字', 'かんじ'], 'を', ['勉強', 'べんきょう'], 'する。'], 0, 0, true) + '</p>' +
      '</div>';
    h += '<p class="sub">' + DECKS.length + ' bölüm · ' + WORDS.size + ' kelime · <span id="save-line" role="status"></span></p>';
    h += '<div class="summary">' +
      '<div class="stat g"><b>' + (loading ? '…' : tot.g) + '</b><span>Öğrendim</span></div>' +
      '<div class="stat y"><b>' + (loading ? '…' : tot.y) + '</b><span>Kısmen</span></div>' +
      '<div class="stat r"><b>' + (loading ? '…' : tot.r) + '</b><span>Öğrenemedim</span></div>' +
      '<div class="stat"><b>' + (loading ? '…' : tot.n) + '</b><span>Yeni</span></div>' +
      '<div class="stat"><b>' + (loading ? '…' : (presses.g + presses.r)) + '</b><span>Toplam basış</span></div></div>';
    h += streakHTML();
    var rk = loading ? [] : reviewKeys();
    h += '<ul class="decks"><li><button class="deck" id="rev" style="border-color:var(--bad)"' + (rk.length ? '' : ' disabled') + '>' +
      '<span class="t">' + esc(REV.title) + '</span><span class="n tnum">' + rk.length + ' kart</span>' +
      '<span class="meta">' + (loading ? 'yükleniyor…' : 'Tüm destelerden en az ' + REV_MIN + ' kez kırmızı basılmış ve son cevabı kırmızı olan kelimeler · karışık · ✓/✗ kaydedilir, ✓ basınca listeden çıkar') + '</span></button></li></ul>';
    var lk = locks();
    h += '<p class="to-top-row"><button class="btn jump" id="to-bottom" aria-label="En alta git" title="En alta git">↓</button></p>';
    h += '<ul class="decks">';
    h += favHomeHTML();
    byRecent(HOME).concat([ALL]).forEach(function (d) { h += deckItemHTML(d, lk, loading); });
    h += '<li><button class="deck" data-deck="sents"><span class="t">' + TT('すべての文') + '</span><span class="n tnum">' + SENTS.length + ' cümle</span>' +
      '<span class="meta">Ara · alfabetik ya da en çok yanlış yapılan kelimeye göre sırala · cümleye dokununca furigana ve çeviri</span></button></li>';
    var nYaz = yazKartlari(deckById('all').cards).length;
    if (nYaz) h += '<li><button class="deck" id="yaz"><span class="t">Yazma</span><span class="n tnum">' + nYaz + ' kelime</span>' +
      '<span class="meta">Cevabı hafızandan yaz · az bildiğin kelimede okunuşu, iyi bildiğinde Türkçesinden Japoncası</span></button></li>';
    h += '<li><button class="deck" id="swipe"><span class="t">Kaydır</span><span class="n tnum">' + SENTS.length + ' cümle</span>' +
      '<span class="meta">Rastgele cümleleri yukarı kaydır · dokun: kelimeleri ve ortak kanjili kelimeler · ✓ anladım, ✗ anlamadım, ★ beğendim</span></button></li>';
    h += '<li><a class="deck" href="https://doomreader.com/oyunlar/baglanti/"><span class="t">Kanji Bağlantı</span><span class="n">oyun</span>' +
      '<span class="meta">Ortak kanjiyle kelimeleri birbirine bağla · doomreader\'da açılır, internet gerekir</span></a></li>';
    h += '<li><a class="deck" href="kare/"><span class="t">Kanji Kare</span><span class="n">oyun</span>' +
      '<span class="meta">5×5 tahtada 3 dakika, bota karşı ya da tek başına · kanjiyi içeren kelimeyi yaz, kareyi al</span></a></li>';
    h += '</ul>';
    h += '<p class="to-top-row"><button class="btn jump" id="to-top" aria-label="En üste git" title="En üste git">↑</button></p>';
    h += '</div>';
    app.innerHTML = h;
    var revBtn = document.getElementById('rev');
    if (revBtn) revBtn.addEventListener('click', startReview);
    var yzb = document.getElementById('yaz');
    if (yzb) yzb.addEventListener('click', function () { var d = deckById('all'); startYaz(d, d.cards, true); });
    document.getElementById('swipe').addEventListener('click', function () { view.y = window.scrollY; go({ name: 'konu', back: view }); });
    bindDecks();
    bindStreak();
    document.getElementById('to-bottom').addEventListener('click', function () { window.scrollTo(0, document.documentElement.scrollHeight); });
    document.getElementById('to-top').addEventListener('click', function () { window.scrollTo(0, 0); });
    document.getElementById('settings-btn').addEventListener('click', function (e) {
      settingsOpen = !settingsOpen;
      e.currentTarget.setAttribute('aria-expanded', settingsOpen);
      document.getElementById('settings').hidden = !settingsOpen;
    });
    document.getElementById('opt-rfont').addEventListener('change', function (e) {
      prefs.rfont = e.target.checked; savePrefs();
      if (prefs.rfont) { pickNextFont(); toast('Rastgele font açık · her deste açılışında farklı bir yazı tipi'); }
    });
    if (prefs.rfont && !nextFont) pickNextFont();
    document.getElementById('opt-shuffle').addEventListener('change', function (e) { prefs.shuffle = e.target.checked; savePrefs(); });
    document.getElementById('opt-ctx').addEventListener('change', function (e) { prefs.ctx = e.target.checked; savePrefs(); });
    document.getElementById('opt-ctxrot').addEventListener('change', function (e) { prefs.ctxrot = e.target.checked; savePrefs(); });
    document.getElementById('opt-ctxhide').addEventListener('change', function (e) { prefs.ctxhide = e.target.checked; savePrefs(); });
    document.getElementById('opt-more').addEventListener('change', function (e) { prefs.more = e.target.checked; savePrefs(); });
    document.getElementById('opt-ctxlink').addEventListener('change', function (e) { prefs.ctxlink = e.target.checked; savePrefs(); });
    document.getElementById('opt-exam').addEventListener('change', function (e) { prefs.exam = e.target.checked; savePrefs(); location.reload(); });
    document.getElementById('opt-trui').addEventListener('change', function (e) { prefs.trui = e.target.checked; savePrefs(); location.reload(); });
    document.getElementById('opt-tradapt').addEventListener('change', function (e) { prefs.trAdapt = e.target.checked; savePrefs(); });
    document.getElementById('opt-adapt').addEventListener('change', function (e) { prefs.adapt = e.target.checked; savePrefs(); });
    document.getElementById('opt-tapred').addEventListener('change', function (e) { prefs.tapRed = e.target.checked; savePrefs(); });
    document.getElementById('opt-gate').addEventListener('change', function (e) { prefs.scrollGate = e.target.checked; savePrefs(); });
    document.getElementById('opt-wait').addEventListener('change', function (e) { prefs.wait = e.target.checked; savePrefs(); });
    function setWait(x) {
      prefs.waitSec = Math.min(WAIT_MAX, Math.max(WAIT_MIN, x)); savePrefs();
      document.getElementById('wait-val').textContent = prefs.waitSec + ' sn';
      document.getElementById('wait-dn').disabled = prefs.waitSec <= WAIT_MIN;
      document.getElementById('wait-up').disabled = prefs.waitSec >= WAIT_MAX;
    }
    document.getElementById('wait-dn').addEventListener('click', function () { setWait(prefs.waitSec - 1); });
    document.getElementById('wait-up').addEventListener('click', function () { setWait(prefs.waitSec + 1); });
    document.getElementById('opt-tr').addEventListener('change', function (e) { prefs.tr = e.target.checked; savePrefs(); applyDisplay(); });
    document.getElementById('opt-swtap').addEventListener('change', function (e) { prefs.swTap = e.target.checked; savePrefs(); });
    document.getElementById('opt-fkzor').addEventListener('change', function (e) { prefs.fkZor = e.target.checked; savePrefs(); });
    document.getElementById('opt-swsure').addEventListener('change', function (e) { prefs.swSure = e.target.checked; savePrefs(); });
    document.getElementById('opt-tate').addEventListener('change', function (e) { prefs.tate = e.target.checked; savePrefs(); });
    document.getElementById('opt-en').addEventListener('change', function (e) { prefs.en = e.target.checked; savePrefs(); applyDisplay(); });
    var setFs = function (x) {
      prefs.fs = Math.round(Math.min(FS_MAX, Math.max(FS_MIN, x)) * 10) / 10; savePrefs(); applyDisplay();
      document.getElementById('fs-val').textContent = Math.round(prefs.fs * 100) + '%';
      document.getElementById('fs-dn').disabled = prefs.fs <= FS_MIN + 1e-9;
      document.getElementById('fs-up').disabled = prefs.fs >= FS_MAX - 1e-9;
      document.getElementById('fs-reset').hidden = prefs.fs === 1;
    };
    document.getElementById('fs-dn').addEventListener('click', function () { setFs(prefs.fs - FS_STEP); });
    document.getElementById('fs-up').addEventListener('click', function () { setFs(prefs.fs + FS_STEP); });
    document.getElementById('fs-reset').addEventListener('click', function () { setFs(1); });
    document.getElementById('opt-lock').addEventListener('change', function (e) {
      prefs.lock = e.target.checked; savePrefs(); render();
      document.getElementById('opt-lock').focus({ preventScroll: true });
      var b = locks().blocker;
      if (prefs.lock) toast(b ? 'Kilit açık · sıradaki deste ' + b.title + ' tamamen yeşil olunca açılır' : 'Kilit açık · bütün desteler yeşil');
    });
    document.getElementById('opt-recent').addEventListener('change', function (e) {
      prefs.recent = e.target.checked; savePrefs(); render();
      document.getElementById('opt-recent').focus({ preventScroll: true });
    });
    document.getElementById('save-btn').addEventListener('click', openSave);
    saveLine();
  }
  // ---------- günlük çalışma (streak) ----------
  // Kutular hedefin yüzdesine göre renklenir (kırmızı → turuncu → amber → açık yeşil → yeşil) ve süre oranında
  // aşağıdan dolar; hiç çalışılmayan geçmiş gün kırmızı kesikli çerçeve ve ✕ ile gösterilir.
  // Aktif süre basışlardan ölçülür: ardışık iki basış arası en fazla GAP_CAP sayılır, daha uzun boşluk mola demektir
  // (o zaman yalnızca kartın ekranda kaldığı süre, yine en fazla GAP_CAP). Gün 04:00'te başlar.
  var GAP_CAP = 90000, DAY_SHIFT = 4 * 3600000, STRIP_DAYS = 14;
  function dayKey(t) { var d = new Date(t - DAY_SHIFT); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayLabel(t) { var d = new Date(t - DAY_SHIFT); return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' }); }
  // kk.ping: eski (salt okunur) 共通復習 basışlarının zaman damgaları; yalnızca süre için okunur
  function dailyActivity() {
    var pts = allEvents().map(function (ev) { return { t: ev.t, ms: ev.ms }; });
    lsGet('kk.ping', []).forEach(function (t) { pts.push({ t: t, ms: 15000 }); });
    // kaydırma: aralığın içine sık noktalar konur; kart basışlarıyla çakışan süre iki kez sayılmaz
    lsGet('kk.kaysure', []).forEach(function (x) {
      for (var t = x[0]; t < x[1]; t += 60) pts.push({ t: t * 1000, kay: true });
      pts.push({ t: x[1] * 1000, kay: true });
    });
    pts.sort(function (a, b) { return a.t - b.t; });
    var days = {}, prev = 0;
    pts.forEach(function (p) {
      var gap = p.t - prev, k = dayKey(p.t);
      var d = days[k] || (days[k] = { ms: 0, n: 0 });
      d.ms += gap <= GAP_CAP ? gap : Math.min(p.ms || 0, GAP_CAP);
      if (!p.kay) d.n++;
      prev = p.t;
    });
    return days;
  }
  function streakHTML() {
    if (!store.ready) return '';
    var goal = prefs.goal * 60000, days = dailyActivity(), now = Date.now();
    function at(i) { return days[dayKey(now - i * 86400000)] || { ms: 0, n: 0 }; }
    // seviye hedefin yüzdesine göre: 0 = <1 dk, 1 = <%25, 2 = <%50, 3 = <%75, 4 = <%100, 5 = hedef tamam
    function level(ms) { if (ms < 60000) return 0; var p = ms / goal; return p >= 1 ? 5 : p >= .75 ? 4 : p >= .5 ? 3 : p >= .25 ? 2 : 1; }
    var today = at(0), streak = today.ms >= goal ? 1 : 0;
    for (var i = 1; at(i).ms >= goal; i++) streak++;
    var min = Math.floor(today.ms / 60000), pct = Math.min(100, today.ms / goal * 100);
    // daraltılmış görünüm (prefs.smin): yalnızca üst satır + kısa özet (Japonya'ya kalan gün, bugünkü görevler)
    var tk = dayTasks(now), tc = taskTurs(tk, now), tl = tk.filter(function (k) { return TASKS[k].open; });
    var tdone = tl.filter(function (k) { return tc[k] >= TASK_TURS; }).length;
    var t0 = new Date(now - DAY_SHIFT); t0.setHours(0, 0, 0, 0);
    var tleft = Math.round((TRIP - t0) / 86400000);
    var mini = (tleft >= 0 ? 'son ' + tleft + ' gün · ' : '') + 'görevler ' + tdone + ' / ' + tl.length + (tdone === tl.length ? ' ✓' : '');
    var h = '<div class="streak' + (prefs.smin ? ' min' : '') + '"><div class="streak-top">' +
      '<span class="streak-n' + (streak ? '' : ' off') + '">🔥 <b class="tnum">' + streak + '</b> gün</span>' +
      '<span class="streak-today tnum">Bugün <b>' + min + '</b> / ' + prefs.goal + ' dk' + (today.ms >= goal ? ' ✓' : '') + '</span>' +
      '<label class="streak-goal">Hedef <select id="opt-goal">' + [60, 75, 90, 120, 150, 180, 240].map(function (g) {
        return '<option value="' + g + '"' + (g === prefs.goal ? ' selected' : '') + '>' + g + ' dk</option>';
      }).join('') + '</select></label>' +
      '<span class="streak-mini muted tnum">' + mini + '</span>' +
      '<button class="iconbtn streak-tog" id="streak-tog" aria-expanded="' + !prefs.smin + '" aria-label="' + (prefs.smin ? 'Genişlet' : 'Daralt') + '" title="' + (prefs.smin ? 'Genişlet' : 'Daralt') + '">' + (prefs.smin ? '▾' : '▴') + '</button></div>';
    h += '<div class="bar streak-bar"><i class="l' + level(today.ms) + '" style="width:' + pct + '%"></i></div><div class="days">';
    var hits = 0, sum = 0, miss = 0, low = 0;
    for (var j = STRIP_DAYS - 1; j >= 0; j--) {
      var d = at(j), t = now - j * 86400000, lv = level(d.ms), past = j > 0;
      if (d.ms >= goal) hits++;
      if (past) { sum += d.ms; if (lv === 0) miss++; else if (lv < 3) low++; }
      var epic = allTasksDone(t), info = dayLabel(t) + ' · ' + Math.round(d.ms / 60000) + ' dk · ' + d.n + ' basış' + (epic ? ' · 🇯🇵 bütün görevler tamam' : '');
      var cls = epic ? 'l5 epic' : lv === 0 ? (past ? 'miss' : '') : 'l' + lv;
      var fill = epic ? 100 : lv ? Math.max(15, Math.min(100, d.ms / goal * 100)) : 0;
      h += '<button class="day ' + cls + (j === 0 ? ' today' : '') + '" data-info="' + esc(info) + '" aria-label="' + esc(info) + '">' +
        (fill ? '<i style="height:' + fill.toFixed(0) + '%"></i>' : '') + (epic ? '<span>🇯🇵</span>' : '') + '</button>';
    }
    var avg = Math.round(sum / (STRIP_DAYS - 1) / 60000);
    h += '</div><p class="streak-sum muted tnum">Son ' + STRIP_DAYS + ' gün: <b class="' + (hits * 2 < STRIP_DAYS ? 'neg' : 'pos') + '">' + hits + ' / ' + STRIP_DAYS + '</b> hedef' +
      ' · ort. <b class="' + (avg < prefs.goal ? 'neg' : 'pos') + '">' + avg + ' dk</b>/gün' +
      ' · <b class="' + (miss ? 'neg' : '') + '">' + miss + '</b> kayıp gün' +
      ' · <b class="' + (low ? 'neg' : '') + '">' + low + '</b> gün yarı altı</p>';
    h += summaryHTML() + tasksHTML() + '</div>';
    return h;
  }
  // ---------- günlük görevler ----------
  // Haftanın gününe göre çalışılacak desteler; her biri günde en az TASK_TURS tur. Tur: görevin destelerinden birinde
  // (ya da klasörün birleşik destesinde) başlayıp yarıda bırakılmadan sonuna kadar bitirilen bir oturum. Biten
  // oturumlar kk.rounds'ta tutulur ({t: bitiş anı, d: [deste id]}), JSON indir/yükle ile birlikte taşınır.
  // open: dokununca açılacak klasör/deste; deste henüz yoksa (open: null) ❗️ ile gösterilir.
  var TASK_TURS = 3;
  var TASKS = {
    'gu': { t: '文法演習', open: 'guf', re: /^gu\d/ },
    'gram': { t: '2年文法', open: 'gram', re: /^gp\d+$/ },
    'k11': { t: '第11–20回', open: 'kai1', re: /^(1[1-9]|20)$/ },
    'k61': { t: '第61–69回', open: 'kai6', re: /^6\d$/ },
    'edeb': { t: '文学研究入門', open: 'edebf', re: /^edeb\d+$/ },
    'jedeb': { t: '日本文学入門', open: 'jedebf', re: /^(jedeb|kumo|hana)\d+$/ },
    'ya': { t: '文章表現', open: 'yaf', re: /^(y67|y89|ya\d+)$/ },
    'tarih': { t: '歴史', open: null },
    'fk': { t: '復習', open: 'all', fk: true }
  };
  Object.keys(TASKS).forEach(function (k) { TASKS[k].t = TT(TASKS[k].t); });
  // getDay(): 1 Pazartesi … 5 Cuma; görev olmayan günlerde (hafta sonu) yalnızca Fukushū (Tüm kelimeler → 復習) görevi
  var WEEK_FK = ['fk'];
  var WEEK = { 1: ['gu', 'gram', 'k11'], 2: ['gram', 'k61', 'edeb'], 3: ['k11'], 4: ['jedeb'], 5: ['ya', 'tarih'] };
  var DAY_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  // 10 Aralık 2026'dan itibaren her güne bir Fukushū görevi de eklenir (önceki günlerin 🇯🇵 kutuları değişmesin diye tarihli)
  var FK_DAILY_FROM = new Date(2026, 11, 10).getTime();
  function dayTasks(t) {
    var w = WEEK[new Date(t - DAY_SHIFT).getDay()];
    if (!w) return WEEK_FK;
    return t - DAY_SHIFT >= FK_DAILY_FROM ? w.concat('fk') : w;
  }
  // o günün (deste hazır olan) bütün görevleri TASK_TURS tura ulaştı mı
  function allTasksDone(t) {
    var keys = dayTasks(t), live = keys.filter(function (k) { return TASKS[k].open; });
    if (!live.length) return false;
    var c = taskTurs(keys, t);
    return live.every(function (k) { return c[k] >= TASK_TURS; });
  }
  function taskTurs(keys, t) {
    var dk = dayKey(t), count = {};
    keys.forEach(function (k) { count[k] = 0; });
    lsGet('kk.rounds', []).forEach(function (r) {
      if (dayKey(r.t) !== dk) return;
      for (var i = 0; i < keys.length; i++) {
        var x = TASKS[keys[i]], re = x.re;
        if (x.fk ? r.fk : re && !r.fk && r.d.some(function (id) { return re.test(id); })) { count[keys[i]]++; break; }
      }
    });
    return count;
  }
  // ---------- beğendiklerim (cümleler) ----------
  // Kart çevrilince örnek cümlenin ☆'ına dokununca cümle kk.sfavs'a girer: { "düz cümle metni": { t: eklenme anı, note: "not" } }.
  // Aynı cümle birden çok destede geçse de tek kayıt. Beğendiklerim sayfası yalnızca okuma ve not içindir;
  // cümleye dokununca furigana ve çeviri, ↗ ile bağlamda oku. JSON indir/yükle ile taşınır.
  var SFAVS = lsGet('kk.sfavs', {});
  var SENT_BY_P = new Map();
  SENTS.forEach(function (e) { SENT_BY_P.set(e.p, e); });
  function saveSfavs() { lsSet('kk.sfavs', SFAVS); KKBulut.degisti(); }
  function favList() {
    return Object.keys(SFAVS).filter(function (p) { return SENT_BY_P.has(p); })
      .sort(function (a, b) { return SFAVS[b].t - SFAVS[a].t; });
  }
  function toggleSfav(p) {
    if (SFAVS[p]) {
      if (SFAVS[p].note && !confirm('Bu cümlenin notu da silinecek. Beğendiklerimden çıkarılsın mı?')) return false;
      delete SFAVS[p];
    } else SFAVS[p] = { t: Date.now(), note: '' };
    saveSfavs();
    return true;
  }
  function favHomeHTML() {
    var n = favList().length;
    return '<li><button class="deck" data-deck="fav"><span class="t">★ Beğendiklerim</span><span class="n tnum">' + n + ' cümle</span>' +
      '<span class="meta">' + (n ? 'Beğendiğin cümleler · dokun: furigana ve çeviri · not al' : 'Kart çevrilince örnek cümlenin yanındaki ☆ ile cümle ekle') + '</span></button></li>';
  }
  function favInner(e, open) {
    return '<span class="ja" lang="ja">' + (open ? furiHTML(e.g, 0, 0) : esc(e.p)) + '</span><span></span>' +
      (open ? trHTML(e, 'span') : '');
  }
  function renderFavs() {
    var v = view, ps = favList();
    v.open = v.open || new Set();
    var h = '<div class="wrap">';
    h += '<button class="back" id="back">← Bölümler</button>';
    h += '<div class="deckhead"><h1>★ Beğendiklerim</h1><span class="muted tnum">' + ps.length + ' cümle</span></div>';
    if (!ps.length) h += '<p class="sub">Henüz beğendiğin cümle yok. Çalışırken kartı çevir; örnek cümlenin üstündeki ☆ işaretine dokun.</p>';
    h += '<ul class="favs">' + ps.map(function (p, k) {
      var e = SENT_BY_P.get(p), open = v.open.has(p), at = e.at && e.at[0];
      return '<li class="fav-item" data-k="' + k + '"><div class="sent' + (open ? ' open' : '') + '" role="button" tabindex="0" aria-expanded="' + open + '">' + favInner(e, open) + '</div>' +
        '<div class="fav-top"><span class="src">' + esc(e.src[0]) + '</span>' +
        (at ? '<button class="ctxlink" data-cd="' + esc(at[0]) + '" data-ci="' + at[1] + '" title="Destesinde önü ve arkasıyla oku">bağlamda oku ↗</button>' : '') +
        '<span class="spacer"></span><button class="iconbtn fav-del" aria-label="Beğendiklerimden çıkar" title="Beğendiklerimden çıkar">★</button></div>' +
        '<textarea class="fav-note" rows="1" placeholder="Not ekle…" aria-label="Not">' + esc(SFAVS[p].note || '') + '</textarea></li>';
    }).join('') + '</ul></div>';
    app.innerHTML = h;
    document.getElementById('back').addEventListener('click', function () { go({ name: 'home' }); });
    app.querySelectorAll('.fav-item').forEach(function (li) {
      var p = ps[+li.dataset.k], e = SENT_BY_P.get(p), ta = li.querySelector('.fav-note'), sent = li.querySelector('.sent'), timer = null;
      function fit() { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
      function keep() { if (SFAVS[p]) { SFAVS[p].note = ta.value; saveSfavs(); } }
      fit();
      ta.addEventListener('input', function () { fit(); clearTimeout(timer); timer = setTimeout(keep, 300); });
      ta.addEventListener('blur', keep);
      function tog() {
        var open = !v.open.has(p);
        if (open) v.open.add(p); else v.open.delete(p);
        sent.classList.toggle('open', open); sent.setAttribute('aria-expanded', open); sent.innerHTML = favInner(e, open);
      }
      sent.addEventListener('click', function () {
        var sel = window.getSelection && window.getSelection();
        if (sel && !sel.isCollapsed && sent.contains(sel.anchorNode)) return;
        tog();
      });
      sent.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tog(); } });
      var cl = li.querySelector('.ctxlink');
      if (cl) cl.addEventListener('click', function () { keep(); openRead(cl.dataset.cd, +cl.dataset.ci); });
      li.querySelector('.fav-del').addEventListener('click', function () {
        keep();
        if (toggleSfav(p)) { renderFavs(); toast('Beğendiklerimden çıkarıldı'); }
      });
    });
  }
  // ---------- kaydırma modu ----------
  // Tam ekran, dikey kaydırılan rastgele cümleler. Önde yalnızca cümle; dokununca arkası: furigana, çeviri, kelimeler ve ortak
  // kanjili kelimeler. Kelimeye dokununca kelime sayfası açılır, geri dönünce aynı cümlede kalınır. Basış kaydedilmez
  // (Adaptif furigana açıksa arkadaki cümlede kelimeye dokunmak her yerdeki gibi ✗ ekler).
  // kk.sanla: { "düz cümle metni": [1 anladım | -1 anlamadım, an, üst üste kaç kez anlaşıldı] }. Anlaşılan cümle ANLA_GUN gün çıkmaz,
  // her yeniden anlaşılışta süre ikiye katlanır; anlaşılmayan ANLAMA_GUN gün sonra, her üç cümleden birinde öncelikle döner.
  // Kelimelerin rengine dokunmaz. ★ Beğendiklerim'e ekler (kk.sfavs). JSON indir/yükle ile taşınır.
  var ANLA_GUN = 30, ANLAMA_GUN = 2, GUN = 86400000;
  var SANLA = lsGet('kk.sanla', {});
  function saveSanla() { if (!lsSet('kk.sanla', SANLA)) toast('Kayıt alanı doldu.'); }
  function sentDue(p) { var x = SANLA[p]; return !x || Date.now() >= x[1] + GUN * (x[0] > 0 ? ANLA_GUN * Math.pow(2, Math.min(5, (x[2] || 1) - 1)) : ANLAMA_GUN); }
  // Kaydırırken geçen süre günlük süreye eklenir (prefs.swSure). kk.kaysure: [[baş, son], …] saniye; iki hareket arası GAP_CAP'i
  // geçerse mola sayılır ve kartlardaki gibi en fazla GAP_CAP eklenir. giris: ekran yeni açıldı, öncesi sayılmaz.
  function swTick(giris) {
    if (!prefs.swSure) return;
    var l = lsGet('kk.kaysure', []), s = l[l.length - 1], n = Math.floor(Date.now() / 1000), cap = GAP_CAP / 1000;
    if (s && n < s[1]) return;
    if (s && n - s[1] <= cap) s[1] = n; else l.push([giris ? n : n - cap, n]);
    lsSet('kk.kaysure', l);
  }
  function addKaysure(gelen) {
    var l = lsGet('kk.kaysure', []).concat(gelen.filter(function (x) { return Array.isArray(x) && x[0] > 0 && x[1] >= x[0] && x[1] - x[0] < 86400; })), out = [];
    l.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) {
      var s = out[out.length - 1];
      if (s && x[0] <= s[1]) s[1] = Math.max(s[1], x[1]); else out.push([x[0], x[1]]);
    });
    lsSet('kk.kaysure', out);
  }
  // Konular: data/konular.js cümle özeti -> konu; orada olmayan cümle Genel (z)
  var KONULAR = [['o', 'Okul, dil ve bilim'], ['i', 'İş ve para'], ['a', 'Aile ve arkadaşlar'], ['y', 'Yemek'], ['e', 'Ev ve günlük hayat'], ['s', 'Sağlık'], ['g', 'Yol ve gezi'],
    ['d', 'Doğa ve hava'], ['p', 'Spor ve eğlence'], ['t', 'Toplum ve haberler'], ['k', 'Edebiyat, tarih ve sanat'], ['u', 'Duygu ve düşünce'], ['z', 'Genel']];
  var konuMap = null;
  function konuOf(e) {
    if (!konuMap) {
      konuMap = new Map();
      Object.keys(window.KONU || {}).forEach(function (k) { KONU[k].split(' ').forEach(function (h) { konuMap.set(h, (konuMap.get(h) || '') + k); }); });
    }
    if (!e.konu) e.konu = konuMap.get(hashOf(e.p)) || 'z';
    return e.konu;
  }
  function konuPool(sec) { return sec.length ? SENTS.filter(function (e) { return sec.some(function (k) { return konuOf(e).indexOf(k) >= 0; }); }) : SENTS; }
  // konu seçimi: hiçbiri seçili değilse Karışık (bütün cümleler); seçim prefs.konu içinde kalır
  function renderKonu() {
    var say = {}; SENTS.forEach(function (e) { konuOf(e).split('').forEach(function (k) { say[k] = (say[k] || 0) + 1; }); });
    var sec = (prefs.konu || []).filter(function (k) { return say[k]; }), v = view;
    app.innerHTML = '<div class="wrap konu"><button class="back" id="back">← Bölümler</button><div class="deckhead"><h1>Kaydır</h1></div><p class="sub" id="konu-ne">Bir ya da birkaç konu seç.</p>' +
      '<div class="konular" role="group" aria-labelledby="konu-ne"><button class="konu-b" data-k="">Karışık<span class="tnum">' + SENTS.length + '</span></button>' +
      KONULAR.filter(function (x) { return say[x[0]]; }).map(function (x) { return '<button class="konu-b" data-k="' + x[0] + '">' + x[1] + '<span class="tnum">' + say[x[0]] + '</span></button>'; }).join('') +
      '</div><div class="konu-alt"><button class="btn primary" id="konu-go"></button></div></div>';
    var btns = app.querySelectorAll('.konu-b'), git = document.getElementById('konu-go');
    function ciz() {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k ? sec.indexOf(b.dataset.k) >= 0 : !sec.length); });
      git.textContent = 'Başla · ' + konuPool(sec).length + ' cümle';
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.k, i = sec.indexOf(k);
        if (!k) sec = []; else if (i >= 0) sec.splice(i, 1); else sec.push(k);
        prefs.konu = sec; savePrefs(); ciz();
      });
    });
    ciz();
    document.getElementById('back').addEventListener('click', function () { goBackTo(v.back); });
    git.addEventListener('click', function () { startSwipe(null, v, konuPool(sec)); });
  }
  function swipePool(d) {
    if (!d || d.id === 'all') return SENTS;
    var seen = new Set(), out = [];
    (d.ids ? d.ids.map(deckById) : [d]).forEach(function (x) {
      x.sents.forEach(function (s) { var e = SENT_BY_P.get(plainOf(s.g)); if (e && !seen.has(e)) { seen.add(e); out.push(e); } });
    });
    return out;
  }
  function startSwipe(d, back, pool) {
    view.y = window.scrollY;
    go({ name: 'swipe', pool: pool || swipePool(d), back: back, list: [], bag: [], pos: 0, flip: {}, top: {}, oy: {}, once: {} });
  }
  // sıradaki cümle: vakti gelmemişler çıkmaz, torba bitene kadar tekrar yok; her üçüncü sırada vakti gelmiş bir anlaşılmayan
  function swipeNext(v) {
    var last = v.list.slice(-30), ok = function (e) { return v.hepsi || !v.oy[e.p] && sentDue(e.p); };
    if (v.list.length % 3 === 2) {
      var zor = v.pool.filter(function (e) { return SANLA[e.p] && SANLA[e.p][0] < 0 && ok(e) && last.indexOf(e) < 0; });
      if (zor.length) return zor[Math.floor(Math.random() * zor.length)];
    }
    for (var tur = 0; tur < 2; tur++) {
      while (v.bag.length) { var e = v.bag.pop(); if (ok(e) && last.indexOf(e) < 0) return e; }
      v.bag = shuffle(v.pool.filter(ok));
      if (v.bag.length <= last.length) last = v.bag.length > 1 ? last.slice(-1) : [];
    }
    return v.bag.pop() || null;
  }
  // ✓/✗ yalnızca bu açılışta verilen cevabı gösterir (v.oy); önceki cevap v.once'de durur, geri alınca o döner
  // 知 yalnız arka yüzde görünür (view.bil): açıkken cümledeki kelimeye dokunmak ✗ yerine ✓ ekler; akış kapanınca sıfırlanır.
  // Dokunarak geçme açıkken (prefs.swTap) kart çevirme de burada bir düğmedir
  function railHTML(e, i) {
    var r = view.oy[e.p] || 0, s = !!SFAVS[e.p];
    return '<button class="swb bil" data-act="bil" lang="ja" aria-pressed="' + !!view.bil + '" aria-label="Bildiklerimi işaretle" title="Bildiklerimi işaretle: açıkken cümlede dokunduğun kelimeye kırmızı yerine yeşil eklenir">知</button>' +
      (prefs.swTap ? '<button class="swb cevir" data-act="cevir" aria-pressed="' + !!view.flip[i] + '" aria-label="Çevir" title="Çevir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h13l-4-4M20 15H7l4 4"/></svg></button>' : '') +
      '<button class="swb up" data-act="up" aria-pressed="' + (r > 0) + '" aria-label="Anladım" title="Anladım: uzun süre çıkmaz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>' +
      '<button class="swb down" data-act="down" aria-pressed="' + (r < 0) + '" aria-label="Anlamadım" title="Anlamadım: birkaç gün sonra yeniden gelir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>' +
      '<button class="swb star" data-act="star" aria-pressed="' + s + '" aria-label="Beğendiklerime ekle" title="Beğendiklerime ekle">' + (s ? '★' : '☆') + '</button>';
  }
  // cümledeki kelimeler, cümledeki sırasıyla
  function sentWords(e) {
    var at = {};
    e.ids.forEach(function (id) {
      deckById(id).cards.forEach(function (c) {
        if (e.gks.indexOf(c.gk) < 0 || c.gk in at) return;
        c.occ.forEach(function (oc) { if (!(c.gk in at) && plainOf(c.deck.sents[oc[0]].g) === e.p) at[c.gk] = oc[1]; });
      });
    });
    return e.gks.slice().sort(function (a, b) { return (at[a] || 0) - (at[b] || 0); });
  }
  function swipeBack(e) {
    return swJa() + furiHTML(e.g, 0, 0) + '</p>' + trHTML(e, 'p') +
      '<ul class="sww">' + sentWords(e).map(function (gk) {
        var w = WORDS.get(gk), c = CARD.get(w.decks[0] + '/' + gk);
        return '<li><button class="sww-w" data-gk="' + esc(gk) + '"><i class="dot ' + status(gk) + '" title="' + STATUS_TR[status(gk)] + '"></i><b lang="ja">' + esc(c.w) + '</b> <span class="r" lang="ja">' + esc(c.r) + '</span> <span class="m">' + esc(c.m) + '</span></button>' +
          kanjiOf(c.w).map(function (k) {
            var l = kanjiMates(k, gk, true);
            return l.length ? '<div class="krow"><span class="kk" lang="ja">' + k + '</span><div class="kws">' + l.map(function (x, i) {
              return '<button class="kw" data-gk="' + esc(x.gk) + '" data-k="' + k + '"' + (i < KW_OPEN ? '' : ' hidden') + ' title="' + STATUS_TR[x.st] + '"><i class="dot ' + x.st + '"></i><span lang="ja">' + esc(WORDS.get(x.gk).w) + '</span></button>';
            }).join('') + (l.length > KW_OPEN ? '<button class="kmore">+' + (l.length - KW_OPEN) + ' daha</button>' : '') + '</div></div>' : '';
          }).join('') + '</li>';
      }).join('') + '</ul>';
  }
  // dikey yazı (縦書き): kaydırma ekranının kendi düğmesi; hiç dokunulmadıysa genel Dikey ayarına uyar
  function swTate() { return prefs.swTate === undefined ? prefs.tate : prefs.swTate; }
  function swJa() { return '<p class="ja' + (swTate() ? ' tate' : '') + '" lang="ja">'; }
  function swipeCard(v, i) {
    var e = v.list[i], on = v.flip[i];
    return '<section class="swc' + (on ? ' on' : '') + '" data-i="' + i + '"><div class="swi">' + (on ? swipeBack(e) : swJa() + esc(e.p) + '</p>') + '</div><div class="rail">' + railHTML(e, i) + '</div></section>';
  }
  // ön yüzdeki cümle ekrana sığmıyorsa punto sığana kadar küçülür (en az SIG_MIN px); o da yetmezse kayar
  var SIG_MIN = 20;
  function swSigdir(feed) { Array.prototype.forEach.call(feed.children, swSigdirTek); }
  function swSigdirTek(sec) {
    var j = !sec.classList.contains('on') && sec.querySelector('.ja'); if (!j) return;
    var box = j.parentNode, tasar = function () { return j.classList.contains('tate') ? j.scrollWidth > j.clientWidth + 1 : box.scrollHeight > box.clientHeight + 1; };
    j.style.fontSize = '';
    for (var px = parseFloat(getComputedStyle(j).fontSize); tasar() && px > SIG_MIN;) j.style.fontSize = (px = Math.max(SIG_MIN, px * .94)) + 'px';
  }
  window.addEventListener('resize', function () { var f = view.name === 'swipe' && document.getElementById('feed'); if (f) swSigdir(f); });
  function swipeMore(v, feed) {
    var h = '';
    while (v.list.length < v.pos + 6) {
      var e = swipeNext(v); if (!e) break;
      v.list.push(e); h += swipeCard(v, v.list.length - 1);
    }
    if (!h) return;
    var n = feed.children.length; feed.insertAdjacentHTML('beforeend', h);
    for (; n < feed.children.length; n++) swSigdirTek(feed.children[n]);
  }
  function swipeFlip(sec) {
    var v = view, i = +sec.dataset.i, box = sec.querySelector('.swi');
    if (v.flip[i]) delete v.flip[i]; else v.flip[i] = true;
    sec.classList.toggle('on', !!v.flip[i]);
    box.innerHTML = v.flip[i] ? swipeBack(v.list[i]) : swJa() + esc(v.list[i].p) + '</p>';
    box.scrollTop = 0; swSigdirTek(sec);
    var c = sec.querySelector('.cevir'); if (c) c.setAttribute('aria-pressed', !!v.flip[i]);
    swTick();
  }
  // dokunarak geçiş: kitap sayfası gibi, bekletmeden; art arda dokunuşlar kaybolmaz
  function swipePage(i) {
    var v = view, feed = document.getElementById('feed'), sec = feed.children[i]; if (!sec) return;
    v.pos = i; feed.scrollTo({ top: sec.offsetTop, behavior: 'auto' }); swipeMore(v, feed);
  }
  function swipeGo(n) {
    var feed = document.getElementById('feed'), sec = feed.children[Math.max(0, view.pos + n)];
    if (sec) feed.scrollTo({ top: sec.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function swipeRate(sec, act) {
    var v = view, i = +sec.dataset.i, p = v.list[i].p;
    if (act === 'star') { if (!toggleSfav(p)) return; }
    else {
      var r = act === 'up' ? 1 : -1;
      if (!(p in v.once)) v.once[p] = SANLA[p] || null;
      var o = v.once[p];
      if (v.oy[p] === r) { delete v.oy[p]; if (o) SANLA[p] = o; else delete SANLA[p]; }
      else { v.oy[p] = r; SANLA[p] = r > 0 ? [1, Date.now(), o && o[0] > 0 ? (o[2] || 1) + 1 : 1] : [-1, Date.now()]; }
      saveSanla();
    }
    // aynı cümle akışta iki kez olabilir: hepsinin düğmeleri yenilenir
    app.querySelectorAll('.swc').forEach(function (s) {
      if (v.list[+s.dataset.i].p !== p) return;
      var tmp = document.createElement('div'); tmp.innerHTML = railHTML(v.list[i], +s.dataset.i);
      s.querySelectorAll('.swb').forEach(function (b, k) { b.setAttribute('aria-pressed', tmp.children[k].getAttribute('aria-pressed')); if (b.dataset.act === 'star') b.textContent = tmp.children[k].textContent; });
    });
    if (act !== 'star' && v.oy[p] && i === v.pos) setTimeout(function () { if (view === v && v.pos === i) swipeGo(1); }, 220);
  }
  function swipeBil() {
    var v = view; v.bil = !v.bil;
    app.querySelectorAll('.swb.bil').forEach(function (b) { b.setAttribute('aria-pressed', v.bil); });
    // adaptif furigana kapalıyken kelimeler yalnız bu kip açıkken dokunulabilir
    if (!prefs.adapt) app.querySelectorAll('.swc.on').forEach(function (s) { s.querySelector('.ja').outerHTML = swJa() + furiHTML(v.list[+s.dataset.i].g, 0, 0) + '</p>'; });
    toast(v.bil ? 'Dokunduğun kelimeye yeşil eklenir' : prefs.adapt ? 'Dokunduğun kelimeye kırmızı eklenir' : 'Kelime işaretleme kapandı');
  }
  function swipeExit() { swTick(); goBackTo(view.back); }
  function renderSwipe() {
    var v = view;
    app.innerHTML = '<div class="swipe"><button class="swx" id="swx" aria-label="Kapat" title="Kapat">✕</button><button class="swx swt" id="swt" lang="ja" aria-pressed="' + !!swTate() + '" aria-label="Dikey yazı" title="Dikey yazı">縦</button><div class="feed" id="feed" tabindex="-1">' + v.list.map(function (_, i) { return swipeCard(v, i); }).join('') + '</div></div>';
    var feed = document.getElementById('feed');
    document.getElementById('swx').addEventListener('click', swipeExit);
    document.getElementById('swt').addEventListener('click', function () { prefs.swTate = !swTate(); savePrefs(); v.top = {}; renderSwipe(); });
    swipeMore(v, feed);
    if (!v.list.length) {
      feed.innerHTML = '<section class="swc"><div class="swi"><p class="muted">Buradaki cümleler şimdilik bitti; vakti gelince yeniden çıkarlar.</p><button class="btn" id="swall" style="margin-top:.8rem">Yine de göster</button></div></section>';
      document.getElementById('swall').addEventListener('click', function () { v.hepsi = true; renderSwipe(); });
      return;
    }
    swSigdir(feed);
    swTick(true);
    feed.scrollTop = feed.children[v.pos].offsetTop;
    var box = feed.children[v.pos].querySelector('.swi'); box.scrollTop = v.top[v.pos] || 0;
    feed.focus({ preventScroll: true });
    feed.addEventListener('scroll', function () {
      if (view !== v || !feed.clientHeight) return;
      var i = Math.round(feed.scrollTop / feed.clientHeight);
      if (i !== v.pos) { v.pos = i; swTick(); swipeMore(v, feed); }
    }, { passive: true });
    feed.addEventListener('click', function (ev) {
      var sec = ev.target.closest('.swc'), b = ev.target.closest('button'); if (!sec) return;
      swTick();
      if (b && b.dataset.act === 'cevir') { swipeFlip(sec); return; }
      if (b && b.dataset.act === 'bil') { swipeBil(); return; }
      if (b && b.dataset.act) { swipeRate(sec, b.dataset.act); return; }
      if (b && b.classList.contains('kmore')) {
        var hid = b.parentNode.querySelectorAll('.kw[hidden]');
        for (var i = 0; i < Math.min(12, hid.length); i++) hid[i].hidden = false;
        if (hid.length > 12) b.textContent = '+' + (hid.length - 12) + ' daha'; else b.remove();
        return;
      }
      if (b) { v.pos = +sec.dataset.i; v.top[v.pos] = sec.querySelector('.swi').scrollTop; openWord(b.dataset.gk, b.dataset.k); return; }
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && sec.contains(sel.anchorNode)) return; // metin seçerken çevrilmesin
      if (!prefs.swTap) { swipeFlip(sec); return; }
      if (ev.target.closest('.rail')) return; // düğmelerin arasına değen parmak sayfa çevirmesin
      var r = sec.getBoundingClientRect();
      swipePage(+sec.dataset.i + (ev.clientX - r.left < r.width * .33 ? -1 : 1));
    });
    var ipucu = prefs.swTap ? 3 : 2;
    if (lsGet('kk.swhint', 0) !== ipucu) { lsSet('kk.swhint', ipucu); toast(prefs.swTap ? 'Dokun: sonraki · sol kenar: önceki · ⇄ çevir' : 'Kaydır: sonraki · dokun: çevir · ✓ anladım · ✗ anlamadım'); }
  }
  document.addEventListener('keydown', function (e) {
    if (view.name !== 'swipe' || e.metaKey || e.ctrlKey || e.altKey) return;
    var onBtn = e.target.closest && e.target.closest('button');
    if (e.key === 'Escape') { e.stopImmediatePropagation(); swipeExit(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) swipeGo(e.key === 'ArrowDown' ? 1 : -1); }
    else if ((e.key === ' ' || e.key === 'Enter') && !onBtn) { e.preventDefault(); var s = document.getElementById('feed').children[view.pos]; if (s && view.list.length) swipeFlip(s); }
  });
  // ---------- özet ----------
  var TRIP = new Date(2027, 0, 15); // Japonya; daraltılmış görünümde kalan gün
  // Üstte bugünün sayıları, altta son STRIP_DAYS günün ✓/✗ cevapları (sütun boyu = o günkü cevap sayısı)
  function summaryHTML() {
    var now = Date.now(), today = dayKey(now), evs = allEvents().map(function (ev) {
      return { t: ev.t, ok: !!ev.res, w: ev.w, gk: ev.ck.slice(ev.ck.indexOf('/') + 1) };
    }).filter(function (e) { return WORDS.has(e.gk); }).sort(function (x, y) { return x.t - y.t; });
    var days = {}, st = new Map(), before = new Map(), words = new Set(), kanji = new Set(), wrong = new Map(), ok = 0, n = 0, run = 0, best = 0;
    function green(s) { return !!s && s.last && s.g > s.r; }
    evs.forEach(function (e) {
      var k = dayKey(e.t), d = days[k] || (days[k] = { g: 0, r: 0 }), s = st.get(e.gk) || { g: 0, r: 0, last: false };
      if (k === today) {
        if (!words.has(e.gk)) { words.add(e.gk); before.set(e.gk, green(s)); }
        var ks = new Set(e.gk.split('|')[0].match(/[㐀-䶿一-鿿]/g) || []);
        ks.forEach(function (c) { kanji.add(c); if (!e.ok) wrong.set(c, (wrong.get(c) || 0) + 1); });
        n++; if (e.ok) { ok++; best = Math.max(best, ++run); } else run = 0;
      }
      if (e.ok) { d.g++; s.g++; } else { d.r++; s.r += e.w; }
      s.last = e.ok; st.set(e.gk, s);
    });
    var learned = 0, worst = '';
    words.forEach(function (gk) { if (status(gk) === 'g' && !before.get(gk)) learned++; });
    wrong.forEach(function (c, k) { if (!worst || c > wrong.get(worst)) worst = k; });
    function cell(v, ad) { return '<div><dd>' + v + '</dd><dt>' + ad + '</dt></div>'; }
    var h = '<div class="ozet"><div class="tasks-head"><b>Bugünün özeti</b></div><dl class="tnum">' +
      cell(words.size, 'kelime') + cell(learned, 'yeni öğrenilen') + cell(n ? '%' + Math.round(ok / n * 100) : '–', 'doğru') +
      cell(best, 'en uzun doğru serisi') + cell(kanji.size, 'kanji') + cell(worst ? '<span lang="ja">' + worst + '</span> ' + wrong.get(worst) : '–', 'en çok yanıltan') + '</dl>';
    var list = [], max = 1, g = 0, r = 0;
    for (var i = STRIP_DAYS - 1; i >= 0; i--) {
      var t = now - i * 86400000, d = days[dayKey(t)] || { g: 0, r: 0 };
      list.push({ g: d.g, r: d.r, ad: dayLabel(t) }); max = Math.max(max, d.g + d.r); g += d.g; r += d.r;
    }
    h += '<p>Gün gün cevapların</p><div class="ozet-bars" role="img" aria-label="Son ' + STRIP_DAYS + ' günde ' + g + ' doğru, ' + r + ' yanlış cevap">' + list.map(function (d) {
      return '<span title="' + esc(d.ad + ' · ' + d.g + ' doğru · ' + d.r + ' yanlış') + '"><i class="r" style="height:' + (d.r / max * 100).toFixed(1) + '%"></i><i class="g" style="height:' + (d.g / max * 100).toFixed(1) + '%"></i></span>';
    }).join('') + '</div><ul class="tnum"><li><i class="g"></i><b>' + g + '</b> doğru</li><li><i class="r"></i><b>' + r + '</b> yanlış</li></ul>' +
      '<p class="tnum">' + (st.size ? 'Bugüne kadar ' + st.size + ' kelime çalıştın.' : 'İlk kartını cevaplayınca burası dolmaya başlar.') + '</p></div>';
    return h;
  }
  function tasksHTML() {
    var t = Date.now(), wd = new Date(t - DAY_SHIFT).getDay(), keys = dayTasks(t);
    var h = '<div class="tasks"><div class="tasks-head"><b>' + DAY_TR[wd] + ' görevleri</b>';
    var c = taskTurs(keys, t), live = keys.filter(function (k) { return TASKS[k].open; });
    var done = live.filter(function (k) { return c[k] >= TASK_TURS; }).length;
    h += '<span class="muted tnum">' + done + ' / ' + live.length + (done === live.length ? ' ✓' : '') + '</span></div><ul>';
    keys.forEach(function (k) {
      var x = TASKS[k];
      if (!x.open) { h += '<li class="task missing"><span>❗️ ' + esc(x.t) + '</span><span class="muted">deste henüz yok</span></li>'; return; }
      var n = Math.min(c[k], TASK_TURS), ok = n >= TASK_TURS;
      h += '<li class="task' + (ok ? ' ok' : '') + '"><button data-task="' + x.open + '"><span>' + (ok ? '✅ ' : '◻️ ') + esc(x.t) + '</span>' +
        '<span class="tnum">' + n + ' / ' + TASK_TURS + ' tur</span></button></li>';
    });
    h += '</ul></div>';
    return h;
  }
  function bindStreak() {
    var tog = document.getElementById('streak-tog');
    if (tog) tog.addEventListener('click', function () {
      prefs.smin = !prefs.smin; savePrefs();
      tog.closest('.streak').classList.toggle('min', prefs.smin);
      tog.textContent = prefs.smin ? '▾' : '▴';
      tog.setAttribute('aria-expanded', !prefs.smin);
      tog.setAttribute('aria-label', prefs.smin ? 'Genişlet' : 'Daralt'); tog.title = tog.getAttribute('aria-label');
    });
    var sel = document.getElementById('opt-goal');
    if (sel) sel.addEventListener('change', function () { prefs.goal = +sel.value; savePrefs(); render(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-task]'), function (b) {
      b.addEventListener('click', function () { openEntry(b.getAttribute('data-task')); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.day'), function (b) {
      b.addEventListener('click', function () { toast(b.getAttribute('data-info')); });
    });
  }

  function storageNote() {
    if (!store.ready) return 'İlerleme yükleniyor…';
    return 'Her basış bu tarayıcıda saklanıyor. Başka cihazda sürdürmek için sağ üstteki bulut düğmesinden iki cihazda da aynı hesaba gir ya da JSON dosyasıyla taşı; aynı basışlar iki kez sayılmaz. Kart durumu kelimenin son cevabıdır, bir kelime birden çok bölümde geçiyorsa durumu hepsinde ortaktır. Öğrenilmiş (yeşil) bir kelimeye ✗ basarsan ' + FORGOT_W + ' kırmızı sayılır. Kilit açıkken 共通復習, アーカイブ, すべての単語 ve すべての文 hep açıktır; 日本語能力試験 seviyeleri kendi içinde sırayla açılır, diğer destelerin kilidini etkilemez.';
  }
  function deckById(id) { if (id === 'all') return ALL; for (var i = 0; i < DECKS.length; i++) if (DECKS[i].id === id) return DECKS[i]; for (i = 0; i < VDECKS.length; i++) if (VDECKS[i].id === id) return VDECKS[i]; return null; }

  // ana listedeki ve klasördeki deste satırı; klasör satırı içindeki destelerin toplamını gösterir
  function deckItemHTML(d, lk, loading) {
    var c = deckCounts(d), total = d.cards.length, locked = isLocked(lk, d);
    var meta = loading ? 'yükleniyor…' : locked ? '🔒 Kilitli · önce ' + esc(lockBlocker(lk, d).title) + ' tamamen yeşil olmalı'
      : c.g + ' öğrendim · ' + c.y + ' kısmen · ' + c.r + ' öğrenemedim · ' + c.n + ' yeni';
    return '<li><button class="deck' + (d.folder ? ' folder' : '') + (locked ? ' locked' : '') + '" data-deck="' + d.id + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
      '<span class="t">' + esc(d.title) + '</span>' +
      '<span class="n tnum">' + (d.folder ? leaves(d).length + ' deste ›' : total + ' kart') + '</span>' +
      (d.p ? '<span class="pat">' + esc(d.p) + '</span>' : '') + (d.exam ? '<span class="pat">' + esc(d.exam) + '</span>' : '') + barHTML(c, total) +
      '<span class="meta tnum">' + meta + '</span></button></li>';
  }
  function bindDecks() {
    app.querySelectorAll('.deck[data-deck]').forEach(function (b) {
      b.addEventListener('click', function () { openEntry(b.dataset.deck); });
    });
  }
  function openEntry(id) {
    if (id === 'sents') { go({ name: 'sents', q: '', open: new Set() }); return; }
    if (id === 'fav') { go({ name: 'favs' }); return; }
    var d = FOLDERS[id] || deckById(id), lk = locks();
    if (isLocked(lk, d)) { toast('🔒 Önce ' + lockBlocker(lk, d).title + ' destesinin tamamını yeşil yap'); return; }
    go(d.folder ? { name: 'folder', f: d } : { name: 'deck', deck: d });
  }

  // klasör başlığı = klasördeki (kilidi açık) bütün destelerin birleşimi; aynı kelime tek kart, kartlar kendi destelerinde kalır
  function unionDeck(f) {
    var lk = locks(), ds = leaves(f).filter(function (d) { return !isLocked(lk, d); }), seen = new Set(), cards = [];
    ds.forEach(function (d) { d.cards.forEach(function (c) { if (!seen.has(c.gk)) { seen.add(c.gk); cards.push(c); } }); });
    return { id: 'u-' + f.id, title: f.title, union: f, ids: ds.map(function (d) { return d.id; }), cards: cards, sents: [] };
  }
  function renderFolder() {
    var f = view.f || FOLDER, u = unionDeck(f), c = deckCounts(u), lk = locks(), up = PARENT[f.id];
    var h = '<div class="wrap">';
    h += '<button class="back" id="back">← ' + (up ? esc(up.title) : 'Bölümler') + '</button>';
    h += '<button class="folderhead" id="union" title="Klasördeki bütün desteleri birlikte çalış">';
    h += '<span class="deckhead"><h1>' + esc(up ? up.title + ' › ' + f.title : f.title) + ' <span class="go">›</span></h1><span class="muted tnum">' + (f.decks[0] && f.decks[0].folder ? f.decks.length + ' klasör · ' + leaves(f).length + ' deste' : f.decks.length + ' deste') + ' · ' + u.cards.length + ' kart</span></span>';
    h += '<span style="display:block;margin-top:.8rem">' + barHTML(c, u.cards.length) + '</span>';
    h += '<span class="sub tnum" style="display:block;margin:.4rem 0 0">' + c.g + ' öğrendim · ' + c.y + ' kısmen · ' + c.r + ' öğrenemedim · ' + c.n + ' yeni</span></button>';
    h += '<ul class="decks">' + byRecent(f.decks).map(function (d) { return deckItemHTML(d, lk, false); }).join('') + '</ul></div>';
    app.innerHTML = h;
    document.getElementById('back').addEventListener('click', function () { go(up ? { name: 'folder', f: up } : { name: 'home' }); });
    document.getElementById('union').addEventListener('click', function () { go({ name: 'deck', deck: u }); });
    bindDecks();
  }

  function renderDeck() {
    var d = view.deck, c = deckCounts(d);
    var inFolder = d.union || PARENT[d.id];
    var due = d.cards.filter(function (card) { return status(card.gk) !== 'g'; });
    // fukushū: daha önce en az bir kez basılmış (yeşil, sarı, kırmızı) bütün kelimeler
    var seen = d.cards.filter(function (card) { return status(card.gk) !== 'n'; });
    var sg = sentGroups(d.id === 'all' ? DECKS : d.ids ? d.ids.map(deckById) : [d]);
    var h = '<div class="wrap">';
    h += '<button class="back" id="back">← ' + (inFolder ? esc(inFolder.title) : 'Bölümler') + '</button>';
    h += '<div class="deckhead"><h1>' + esc(d.title) + '</h1><span class="muted tnum">' + d.cards.length + ' kart · ' + (d.id === 'all' ? DECKS.length + ' desteden' : d.union ? d.ids.length + ' desteden' : d.sents.length + ' cümle') + '</span>' + (d.p ? '<span class="pat">' + esc(d.p) + '</span>' : '') + (d.exam ? '<span class="pat">' + esc(d.exam) + '</span>' : '') + '</div>';
    h += '<div style="margin-top:.8rem">' + barHTML(c, d.cards.length) + '</div>';
    h += '<p class="sub tnum" style="margin-top:.4rem">' + c.g + ' öğrendim · ' + c.y + ' kısmen · ' + c.r + ' öğrenemedim · ' + c.n + ' yeni · ' + (d.union ? 'bu klasörde ' : 'bu destede ') + c.pg + ' yeşil, ' + c.pr + ' kırmızı basış</p>';
    h += '<div class="actions">' +
      '<button class="btn primary" id="study-due"' + (due.length ? '' : ' disabled') + '>Çalış · ' + due.length + ' kart</button>' +
      '<button class="btn" id="study-all">Hepsini çalış · ' + d.cards.length + '</button>' +
      (c.r ? '<button class="btn" id="study-red">Sadece kırmızılar · ' + c.r + '</button>' : '') +
      (sg.length ? '<button class="btn" id="study-sfk" title="Bütün kelimeleri yeşil olan cümleler · cümle cümle, karışık · ön yüzde cümledeki bilmediğin kelimeye dokununca ✗ eklenir">' + (TRUI ? 'Cümle tekrarı' : '文復習 Cümle fukushū') + ' · ' + sg.length + ' cümle</button>' : '') +
      (d.id === 'all' ? '<button class="btn" id="study-rev"' + (seen.length ? '' : ' disabled') + ' title="Şimdiye kadar çalıştığın bütün kelimeler: yeşil, sarı ve kırmızı · her 20 kartın 15\'i çok yanlış yaptıkların ve uzun süredir görmediklerin, 5\'i rastgele">' + (TRUI ? 'Tekrar' : '復習 Fukushū') + ' · ' + seen.length + '</button>' : '') + (yazKartlari(d.cards).length ? '<button class="btn" id="yaz" title="Cevabı hafızandan yaz: az bildiğin kelimede okunuşu, iyi bildiğinde Türkçesinden Japoncası">Yazma · ' + yazKartlari(d.cards).length + '</button>' : '') + (swipePool(d).length ? '<button class="btn" id="swipe" title="Destenin cümlelerini rastgele sırayla kaydır">Cümleleri kaydır</button>' : '') + quizBtns(d.cards) + '</div>';
    h += '<p class="sub" style="margin:-.6rem 0 1.2rem">' + (prefs.more ? ROUND_MAX + ' kart cevaplayınca oturum tamamlanır; istersen listenin sonuna kadar devam edebilirsin.' : 'Her oturum en fazla ' + ROUND_MAX + ' kart; bitince ana ekrana dönersin.') + '</p>';
    h += '<ul class="words">';
    // Tüm kelimeler listesi: en çok ✗ alandan aşağı doğru (eşitler kendi sırasında)
    var list = d.id === 'all' ? d.cards.slice().sort(function (a, b) {
      var sa = stats.get(a.gk), sb = stats.get(b.gk);
      return (sb ? sb.r : 0) - (sa ? sa.r : 0);
    }) : d.cards;
    list.forEach(function (card) {
      var st = status(card.gk), s = stats.get(card.gk);
      h += '<li><i class="dot ' + st + '"></i><span class="wm"><span class="w" lang="ja">' + rubyW(card.w, card.r) + '</span><span class="m">' + esc(card.m) + '</span></span>' +
        '<span class="c">' + (s ? '<span class="cg">✓' + s.g + '</span><span class="cr">✗' + s.r + '</span>' : '') + '</span></li>';
    });
    h += '</ul>' + (d.kare ? '<p><button class="btn" id="kare-del">Desteyi kaldır</button></p>' : '') + '</div>';
    app.innerHTML = h;
    var del = document.getElementById('kare-del');
    if (del) del.addEventListener('click', function () {
      if (!confirm('Bu deste listeden kaldırılsın mı? Kelimelerdeki ilerlemen kalır.')) return;
      flushNow(); lsSet('kk.karedecks', kareList().filter(function (x) { return x.id !== d.id; })); location.reload();
    });
    document.getElementById('back').addEventListener('click', function () { go(inFolder ? { name: 'folder', f: inFolder } : { name: 'home' }); });
    document.getElementById('study-due').addEventListener('click', function () { startRound(d, due); });
    document.getElementById('study-all').addEventListener('click', function () { startRound(d, d.cards.slice()); });
    var red = document.getElementById('study-red');
    if (red) red.addEventListener('click', function () { startRound(d, d.cards.filter(function (x) { return status(x.gk) === 'r'; })); });
    var rev = document.getElementById('study-rev');
    if (rev) rev.addEventListener('click', function () { startRound(d, seen, true); });
    var sfk = document.getElementById('study-sfk');
    if (sfk) sfk.addEventListener('click', function () { startSentRound(d, sg); });
    var yzb = document.getElementById('yaz');
    if (yzb) yzb.addEventListener('click', function () { startYaz(d, d.cards); });
    var swb = document.getElementById('swipe');
    if (swb) swb.addEventListener('click', function () { startSwipe(d, view); });
    bindQuiz(function () { return d.cards; }, d.title);
  }
  // ---------- cümle fukushū ----------
  // Yalnızca içindeki bütün kelimeleri yeşil (öğrendim) olan cümleler girer; sıra fkOrder. Oturum cümle cümle ilerler: her cümlenin
  // kelimeleri (cümledeki sırasıyla) art arda gelir, ön yüzde hep o cümle gösterilir. Cümledeki diğer kelimelere dokunma
  // (✗) bu oturumda ayardan bağımsız hep açıktır; ✗ alan kelime kırmızıya döner, cümle bir sonraki fukushūya girmez.
  // Aynı cümle birden çok destede geçiyorsa bir kez alınır; Tatoeba (tek kelimelik ek cümleler) dahil değildir.
  function sentGroups(ds) {
    var out = [], seenP = new Set();
    ds.forEach(function (d) {
      if (!d || d === TATO || !d.sents || !d.cards) return;
      var by = new Map();
      d.cards.forEach(function (c) {
        c.occ.forEach(function (oc) {
          var a = by.get(oc[0]);
          if (!a) { a = []; by.set(oc[0], a); }
          if (!a.some(function (x) { return x.c.gk === c.gk; })) a.push({ c: c, o: oc });
        });
      });
      by.forEach(function (items, si) {
        if (!items.every(function (x) { return status(x.c.gk) === 'g'; })) return;
        var p = plainG(d.sents[si].g);
        if (seenP.has(p)) return;
        seenP.add(p);
        out.push(items.sort(function (a, b) { return a.o[1] - b.o[1]; }));
      });
    });
    return out;
  }
  function startSentRound(d, groups) {
    var gs = fkOrder(groups, function (g) { return g.map(function (x) { return x.c.gk; }); }), q = [], so = [], sn = [], n = 0;
    for (var i = 0; i < gs.length; i++) {
      if (!prefs.more && q.length >= ROUND_MAX) break;
      n++;
      gs[i].forEach(function (x) { q.push(x.c); so.push(x.o); sn.push(n); });
    }
    if (!q.length) return;
    go({ name: 'study', deck: d, queue: q, so: so, sn: sn, sk: n, goal: Math.min(ROUND_MAX, q.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: true });
  }

  // ---------- tüm cümleler ----------
  // arama: kanji, okunuş (hiragana/katakana fark etmez), Türkçe çeviri (ekler arasındaki - yok sayılır) ve deste adı
  function hira(s) { return s.replace(/[ァ-ヶ]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0x60); }); }
  function norm(s) { return hira(String(s).normalize('NFKC').toLocaleLowerCase('tr')).replace(/-/g, ''); }
  var sentsReady = false;
  function sentsInit() {
    if (sentsReady) return;
    var col = window.Intl && Intl.Collator ? new Intl.Collator('ja') : null;
    SENTS.forEach(function (e) {
      var kana = kanaOf(e.g);
      e.key = kana.replace(/^[^\p{L}\p{N}]+/u, '');
      e.hay = norm([e.p, kana, e.t, e.e || '', e.src.join(' ')].join('\n'));
    });
    // alfabetik = okunuşa göre gojūon sırası
    SENTS.slice().sort(function (a, b) { return col ? col.compare(a.key, b.key) : (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); })
      .forEach(function (e, i) { e.abc = i; });
    sentsReady = true;
  }
  // cümlenin yanlış puanı: içindeki kelimelerin en yüksek ✗ sayısı, eşitse toplam ✗
  function sentRed(e) {
    var mx = 0, sum = 0;
    e.gks.forEach(function (gk) { var s = stats.get(gk), r = s ? s.r : 0; if (r > mx) mx = r; sum += r; });
    return [mx, sum];
  }
  function renderSents() {
    sentsInit();
    var v = view, red = prefs.sentSort === 'red';
    var h = '<div class="wrap">';
    h += '<button class="back" id="back">← Bölümler</button>';
    h += '<div class="deckhead"><h1>' + TT('すべての文') + '</h1><span class="muted tnum">' + SENTS.length + ' cümle · ' + DECKS.length + ' desteden</span></div>';
    h += '<div class="sfind"><input type="search" id="sq" value="' + esc(v.q) + '" placeholder="' + (TRUI ? 'Ara: kanji, kana ya da Türkçe' : 'Ara: 漢字, かな ya da Türkçe') + '" aria-label="Cümlelerde ara" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
      '<div class="seg" role="group" aria-label="Sıralama">' +
      '<button class="btn' + (red ? '' : ' on') + '" data-sort="abc" aria-pressed="' + !red + '">Alfabetik</button>' +
      '<button class="btn' + (red ? ' on' : '') + '" data-sort="red" aria-pressed="' + red + '">En çok yanlış</button></div>' +
      '<button class="btn" id="rand10" title="Arama varsa bulunan cümlelerden">Rastgele 10</button></div>';
    h += '<div class="actions" id="squiz" style="margin:.2rem 0 .6rem"></div>';
    h += '<p class="sub tnum" id="scount" aria-live="polite"></p>';
    h += '<ul class="sents" id="slist"></ul></div>';
    app.innerHTML = h;
    document.getElementById('back').addEventListener('click', function () { go({ name: 'home' }); });
    var q = document.getElementById('sq'), timer = null;
    q.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { v.q = q.value; fillSents(); }, 120);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') q.blur(); });
    app.querySelectorAll('.seg [data-sort]').forEach(function (b) {
      b.addEventListener('click', function () {
        prefs.sentSort = b.dataset.sort; savePrefs();
        app.querySelectorAll('.seg [data-sort]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        fillSents();
      });
    });
    document.getElementById('rand10').addEventListener('click', showRandomSents);
    var list = document.getElementById('slist');
    list.addEventListener('click', function (e) {
      var el = e.target.closest('.sent'); if (!el) return;
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) return; // metin seçerken kapanmasın
      toggleSent(el);
    });
    list.addEventListener('keydown', function (e) {
      var el = e.target.closest('.sent');
      if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleSent(el); }
    });
    fillSents();
  }
  function fillSents() {
    var v = view, red = prefs.sentSort === 'red';
    var terms = norm(v.q).split(/\s+/).filter(Boolean);
    var list = terms.length ? SENTS.filter(function (e) { return terms.every(function (t) { return e.hay.indexOf(t) >= 0; }); }) : SENTS.slice();
    list.forEach(function (e) { e.sc = red ? sentRed(e) : null; });
    list.sort(red ? function (a, b) { return b.sc[0] - a.sc[0] || b.sc[1] - a.sc[1] || a.abc - b.abc; } : function (a, b) { return a.abc - b.abc; });
    document.getElementById('scount').textContent = (terms.length ? list.length + ' / ' + SENTS.length + ' cümle bulundu' : SENTS.length + ' cümle') +
      ' · ' + (red ? 'en çok ✗ alan kelimenin cümlesi üstte' : 'okunuşa göre alfabetik') + ' · dokun: furigana ve çeviri';
    var qc = sentCards(list);
    document.getElementById('squiz').innerHTML = quizBtns(qc);
    bindQuiz(function () { return qc; }, TT('すべての文'));
    document.getElementById('slist').innerHTML = list.length ? list.map(function (e) {
      var open = v.open.has(e.i);
      return '<li><div class="sent' + (open ? ' open' : '') + '" role="button" tabindex="0" aria-expanded="' + open + '" data-i="' + e.i + '">' + sentInner(e, open) + '</div></li>';
    }).join('') : '<li class="empty">Bu aramayla cümle yok.</li>';
  }
  // rastgele 10 cümle, furiganasız düz metin, alt alta (arama varsa bulunanlardan); Yenile yeni 10 cümle çeker.
  // Dağılım: 1 JLPT N3, 1 JLPT N2, 1 第1–70回, 3 2年文法, kalan 4'ü herhangi bir desteden; bir grupta cümle yoksa
  // (ör. aramadan dolayı) eksik kalan yer rastgele cümleyle dolar. Sonuç karıştırılır.
  var RAND_MIX = [
    [1, function (id) { return /^j3d\d+$/.test(id); }],
    [1, function (id) { return /^j2d\d+$/.test(id); }],
    [1, function (id) { return /^\d+$/.test(id) && +id >= 1 && +id <= 70; }],
    [3, function (id) { return /^gp\d+$/.test(id); }]
  ];
  function pickMix(pool, n) {
    var used = new Set(), out = [];
    RAND_MIX.forEach(function (m) {
      shuffle(pool.filter(function (e) { return !used.has(e) && e.ids.some(m[1]); })).slice(0, m[0])
        .forEach(function (e) { used.add(e); out.push(e); });
    });
    shuffle(pool.filter(function (e) { return !used.has(e); })).slice(0, n - out.length).forEach(function (e) { out.push(e); });
    return shuffle(out);
  }
  function showRandomSents() {
    var terms = norm(view.q || '').split(/\s+/).filter(Boolean);
    var pool = terms.length ? SENTS.filter(function (e) { return terms.every(function (t) { return e.hay.indexOf(t) >= 0; }); }) : SENTS;
    if (!pool.length) { toast('Bu aramayla cümle yok'); return; }
    var el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML = '<div class="panel" role="dialog" aria-label="Rastgele 10 cümle"><strong>Rastgele 10 cümle</strong><textarea id="rand-text" class="ja-plain" lang="ja" readonly></textarea><div class="actions" style="margin:0"><button class="btn primary" id="rand-copy">Kopyala</button><button class="btn" id="rand-new">Yenile</button><button class="btn" id="rand-close">Kapat</button></div></div>';
    document.body.appendChild(el);
    var ta = el.querySelector('#rand-text');
    function fill() { ta.value = pickMix(pool, 10).map(function (e) { return e.p; }).join('\n'); ta.scrollTop = 0; }
    fill();
    el.querySelector('#rand-new').addEventListener('click', fill);
    el.querySelector('#rand-close').addEventListener('click', function () { el.remove(); });
    el.addEventListener('click', function (e) { if (e.target === el) el.remove(); });
    el.querySelector('#rand-copy').addEventListener('click', function () {
      var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(ta.value) : Promise.reject();
      p.then(function () { toast('Kopyalandı'); }, function () { ta.focus(); ta.select(); toast('Metin seçildi, kopyalayabilirsin'); });
    });
  }
  function sentInner(e, open) {
    var h = '<span class="ja" lang="ja">' + (open ? furiHTML(e.g, 0, 0) : esc(e.p)) + '</span>';
    h += e.sc && e.sc[0] ? '<span class="sx tnum" title="Cümledeki kelimelerin en yüksek ✗ sayısı">✗' + e.sc[0] + '</span>' : '<span></span>';
    if (!open) return h;
    h += trHTML(e, 'span');
    var ws = e.gks.map(function (gk) { return { gk: gk, s: stats.get(gk) }; })
      .filter(function (x) { return x.s && x.s.r; }).sort(function (a, b) { return b.s.r - a.s.r; });
    if (ws.length) h += '<span class="sw">' + ws.map(function (x) {
      return '<span><i class="dot ' + status(x.gk) + '"></i><span lang="ja">' + esc(x.gk.slice(0, x.gk.indexOf('|'))) + '</span> <span class="cr">✗' + x.s.r + '</span></span>';
    }).join('') + '</span>';
    return h + '<span class="src">' + esc(e.src.join(' / ')) + '</span>';
  }
  function toggleSent(el) {
    var e = SENTS[+el.dataset.i], open = !view.open.has(e.i);
    if (open) view.open.add(e.i); else view.open.delete(e.i);
    el.classList.toggle('open', open); el.setAttribute('aria-expanded', open);
    el.innerHTML = sentInner(e, open);
  }

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Oturum hedefi ROUND_MAX kart: o kadar kart cevaplanınca oturum tamamlanmış sayılır (kk.rounds'a yazılır), ama
  // kuyruk kesilmez; listenin sonuna kadar devam edilebilir, ✕ ile çıkınca yarıda sayılmaz.
  var ROUND_MAX = 20;
  // Karıştır kapalıyken sıra: cümle cümle tur. Her cümleden (kartın ilk geçtiği cümle) sırayla bir kelime alınır;
  // bütün cümleler bitince başa dönülüp her cümlenin sıradaki kelimesi alınır. Böylece aynı cümle art arda gelmez.
  function bySentenceTurns(cards) {
    var groups = [], at = new Map();
    cards.forEach(function (c) {
      var k = c.deck.id + '#' + (c.occ && c.occ.length ? c.occ[0][0] : 'w' + c.i);
      var g = at.get(k);
      if (!g) { g = []; at.set(k, g); groups.push(g); }
      g.push(c);
    });
    var out = [];
    for (var t = 0; out.length < cards.length; t++) groups.forEach(function (g) { if (t < g.length) out.push(g[t]); });
    return out;
  }
  // iyi bilinen: ✓ sayısı ✗ sayısından en az WELL_D fazla (kartta cümlesi önce gizlenir)
  var WELL_D = 3;
  function wellKnown(gk) { var s = stats.get(gk); return !!s && s.g - s.r >= WELL_D; }
  // Fukushū sırası fukushu.js'te: 20'lik dilimde 15 öncelikli (çok yanlış + süresi geçmiş), 5 rastgele.
  // Liste düğmeye basınca bir kez kurulur, oturum boyunca değişmez. gks(item) → kelimeleri
  function fkOrder(items, gks) { return KKFukushu.sirala(items, function (x) { return gks(x).map(function (gk) { return stats.get(gk); }); }, Date.now(), function (a) { return shuffle(a.slice()); }); }
  function startRound(d, cards, fk) {
    if (!cards.length) return;
    var q = fk ? fkOrder(cards, function (c) { return [c.gk]; }) : prefs.shuffle ? shuffle(cards.slice()) : bySentenceTurns(cards);
    if (!prefs.more) q = q.slice(0, ROUND_MAX);
    go({ name: 'study', deck: d, queue: q, goal: Math.min(ROUND_MAX, q.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: !!fk });
  }
  // ---------- yazma ----------
  // Cevap hafızadan yazılır, uygulama denetler (yazma.js). Zorluk kelimenin yeşil basış sayısına göre artar: 1–2 okunuşu yaz, 3 ve üstü
  // Türkçesinden ve boşluklu cümleden Japoncasını yaz; kelime sonradan kırmızı olsa da düşmez. Hiç yeşili olmayan kelime ve dilbilgisi
  // kalıpları girmez. Sıra Fukushū'yla aynı. view.yaz; v.yk: kartın türü, v.ys: { y: yazılan, ok }, v.ip: ipucu açık
  function yazKartlari(cards) { return cards.filter(function (c) { var s = stats.get(c.gk); return s && KKYazma.tur(c, s.g); }); }
  function startYaz(d, cards, evden) {
    var q = fkOrder(yazKartlari(cards), function (c) { return [c.gk]; }); if (!q.length) return;
    if (!prefs.more) q = q.slice(0, ROUND_MAX);
    go({ name: 'study', yaz: true, evden: evden, yk: {}, ys: {}, ip: {}, deck: d, queue: q, goal: Math.min(ROUND_MAX, q.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: false });
  }
  function yazTur(v) {
    if (!v.yaz) return null;
    var c = v.queue[v.pos]; return v.yk[v.pos] || (v.yk[v.pos] = KKYazma.tur(c, stats.get(c.gk).g));
  }
  // okunuş doğruysa anlamı kullanıcı değerlendirir; öbür durumlarda sonuç bellidir
  function yazAnlam(v, yz) { return yz === 'oku' && !!v.ys[v.pos] && v.ys[v.pos].ok; }
  function yazIleri() { view.scrolled = true; answer(view.ys[view.pos].ok); }
  function yazTekrar(v) { delete v.ys[v.pos]; v.ip[v.pos] = 'Başka bir kelime aranıyor.'; v.flipped = false; renderStudy(); }
  function boslukHTML(x) {
    var t = plainOf(x.c.deck.sents[x.o[0]].g), h = '', p = 0; // kelime cümlede birkaç kez geçebilir: hepsi boşluk
    x.c.occ.filter(function (o) { return o[0] === x.o[0]; }).sort(function (m, n) { return m[1] - n[1]; }).forEach(function (o) {
      if (o[1] < p) return;
      h += esc(t.slice(p, o[1])) + '<span class="bosluk" role="img" aria-label="boşluk"></span>'; p = o[2];
    });
    return h + esc(t.slice(p));
  }
  function renderYaz(v, card, cx, yz, h) {
    var ters = yz === 'ters', tf = prefs.tate, s = cx && cx.c.deck.sents[cx.o[0]], r = KKYazma.sade(card.r);
    h += '<div class="front">';
    if (ters) h += '<div class="yz-m">' + esc(cx ? cx.c.m : card.m) + '</div>' + (cx ? '<div' + (tf ? ' class="tatebox"' : '') + '><div class="ctx" lang="ja">' + boslukHTML(cx) + '</div></div><div class="yz-t">' + esc(s.t) + '</div>' : '');
    else h += '<div' + (tf ? ' class="tatebox"' : '') + '><div class="bigword" lang="ja">' + esc(card.w) + '</div>' + (cx ? '<div class="ctx" lang="ja">' + sentenceHTML(s.g, cx.o[1], cx.o[2], false) + '</div>' : '') + '</div>';
    h += '<form class="yz" id="yz"><label for="yz-in">' + (ters ? 'Japoncasını yaz · sözlük hâliyle' : 'Okunuşunu kanayla yaz') + '</label>' +
      '<input id="yz-in" lang="ja" type="text" maxlength="40" enterkeyhint="done" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">' +
      '<p class="yz-not" id="yz-not" role="status">' + (v.ip[v.pos] ? esc(v.ip[v.pos]) + ' İpucu: <b lang="ja">' + esc(r[0]) + '○'.repeat(r.length - 1) + '</b>' : '') + '</p>' +
      '<div class="yz-d"><button type="button" class="btn" id="yz-yok">Bilmiyorum</button><button class="btn primary">Denetle</button></div></form></div></div></div>';
    app.innerHTML = h;
    var inp = document.getElementById('yz-in');
    document.getElementById('quit').addEventListener('click', endRoundEarly);
    document.getElementById('undo').addEventListener('click', undo);
    function bitir(y, ok) { v.ys[v.pos] = { y: y, ok: ok }; v.flipped = true; v.flippedAt = Date.now(); v.scrolled = false; renderStudy(); window.scrollTo(0, 0); var b = document.getElementById('ileri') || document.getElementById('yes'); if (b) b.focus({ preventScroll: true }); }
    document.getElementById('yz-yok').addEventListener('click', function () { bitir('', false); });
    document.getElementById('yz').addEventListener('submit', function (e) {
      e.preventDefault();
      var y = inp.value.trim(), not = document.getElementById('yz-not');
      var s = ters ? KKYazma.ters({ w: card.w, r: card.r, m: cx ? cx.c.m : card.m }, y, cx ? KKYazma.yuzey(cx.c.deck.sents[cx.o[0]].g, cx.o[1], cx.o[2]) : [], Array.from(WORDS.values())) : KKYazma.okunus(card, y);
      if (s === 'dogru' || s === 'yanlis') { bitir(y, s === 'dogru'); return; }
      if (s === 'es') { yazTekrar(v); return; }
      not.textContent = s === 'bos' ? 'Bir şey yaz ya da Bilmiyorum\'a dokun.' : s === 'kana' ? 'Kanjiyle değil, okunuşunu kanayla yaz.' : 'Japonca klavyeyle yaz.'; inp.focus();
    });
    inp.focus({ preventScroll: true });
  }
  function yazSonuc(v, card, yz) {
    var s = v.ys[v.pos], f = function (l) { return l.map(function (x) { return x[1] ? esc(x[0]) : '<i>' + esc(x[0]) + '</i>'; }).join(''); };
    if (s.ok) return '<div class="yz-s ok">✓ Doğru <span lang="ja">' + esc(s.y) + '</span></div>';
    if (!s.y) return '<div class="yz-s no">✗ Bilmiyorum</div>';
    var kana = /^[ぁ-ゖー]+$/.test(KKYazma.sade(s.y)), k = kana && KKYazma.fark(s.y, card.r);
    return '<div class="yz-s no">✗ Yanlış<dl><dt>Sen</dt><dd lang="ja">' + (k ? f(k.yazilan) : esc(s.y)) + '</dd><dt>Doğrusu</dt><dd lang="ja">' + (k ? f(k.dogru) : esc(card.w)) + '</dd></dl>' +
      (yz === 'ters' && !v.ip[v.pos] ? '<button class="btn" id="yz-es" title="Yanlış sayılmaz; ipucuyla yeniden sorulur">Eş anlamlısını yazdım</button>' : '') + '</div>';
  }
  // ---------- güne Fukushū ile başlama ----------
  // Uygulama açılınca bugünün Fukushū görevi (TASK_TURS tur) bitmemişse doğrudan kelime Fukushū'su başlar ve görev bitene kadar
  // çıkılamaz (prefs.fkZor). Yarım kalan tur kk.fkyarim'de durur, aynı gün açılınca kaldığı karttan sürer.
  // En az ROUND_MAX kelime çalışılmamışsa başlamaz. Başka cihazda bitirilen turlar gelince kilit açılır.
  function fkKalan() { return Math.max(0, TASK_TURS - taskTurs(['fk'], Date.now()).fk); }
  function kilitli(v) { return !!v.zor && prefs.fkZor && fkKalan() > 0; }
  function zorBasla(sonra) {
    var kalan = prefs.fkZor ? fkKalan() : 0; if (!kalan) return false;
    var d = deckById('all'), by = new Map(), y = lsGet('kk.fkyarim', null);
    d.cards.forEach(function (c) { if (status(c.gk) !== 'n') by.set(c.gk, c); });
    if (by.size < ROUND_MAX) return false;
    var v = { name: 'study', deck: d, goal: ROUND_MAX, pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: true, zor: true, tur: TASK_TURS - kalan + 1, sonra: sonra };
    if (y && y.gun === dayKey(Date.now()) && y.pos < y.q.length && y.q.every(function (gk) { return by.has(gk); })) {
      v.queue = y.q.map(function (gk) { return by.get(gk); }); v.pos = y.pos; v.g = y.g; v.r = y.r; v.goal = y.q.length;
    } else v.queue = fkOrder(Array.from(by.values()), function (c) { return [c.gk]; }).slice(0, ROUND_MAX);
    go(v);
    return true;
  }
  function zorYaz(v) { if (v.zor) lsSet('kk.fkyarim', { gun: dayKey(Date.now()), q: v.queue.map(function (c) { return c.gk; }), pos: v.pos, g: v.g, r: v.r }); }
  // uygulama arka plandan dönünce (yeni gün) ana sayfadaysa yine başlar
  document.addEventListener('visibilitychange', function () { if (!document.hidden && view.name === 'home' && !saveDlg) zorBasla(); });
  function saveRound(v) {
    if (v.done) return;
    v.done = true;
    var rs = lsGet('kk.rounds', []);
    var rec = { t: Date.now(), d: v.deck.ids || [v.deck.id] };
    if (v.fk) rec.fk = 1;
    rs.push(rec);
    lsSet('kk.rounds', rs.filter(function (r) { return Date.now() - r.t < 400 * 86400000; }));
    KKBulut.degisti();
  }
  function endRound(v, early, lastW) {
    if (v.done) early = false;
    if (!early) saveRound(v);
    flushNow();
    if (v.zor && !early) {
      localStorage.removeItem('kk.fkyarim');
      if (zorBasla(v.sonra)) { toast('Fukushū ' + (view.tur - 1) + '/' + TASK_TURS + ' bitti ✓ ' + v.g + ' · ✗ ' + v.r + ' · sıradaki tur'); return; }
      go(v.sonra || { name: 'home' }); toast('Bugünün Fukushū\'su tamam ✓ ' + v.g + ' · ✗ ' + v.r); return;
    }
    go({ name: 'home' });
    toast((early ? 'Oturum yarıda bitti' : 'Oturum bitti') + ' · ✓ ' + v.g + ' · ✗ ' + v.r + (lastW > 1 ? ' · son kelimeye ' + lastW + ' kırmızı eklendi' : ''));
  }

  // ---------- ön yüzdeki cümle ----------
  // prefs.ctxrot: kelimenin bütün destelerdeki cümlelerinden (Tatoeba dahil) biri; son gösterilen CTX_KEEP cümle hemen
  // tekrar gelmez (kk.ctxseen: kelime -> cümle özetleri). Yeni kelimede önce destenin kendi cümlesi gelir. Dilbilgisi
  // uygulaması ve sınav cümleleri destelerinde yalnızca destenin kendi cümleleri. Seçim kart başına bir kez yapılır.
  var CTX_KEEP = 4;
  function hashOf(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function ctxPool(card) {
    var out = [], seen = new Set(), own = card.deck.virtual || EXAM_POOL && window.EXAM_GRAMMAR && EXAM_GRAMMAR[card.deck.id];
    [card].concat(own ? [] : WORDS.get(card.gk).decks.map(function (id) { return CARD.get(id + '/' + card.gk); })).forEach(function (c) {
      c.occ.forEach(function (o) {
        var p = plainOf(c.deck.sents[o[0]].g);
        if (!seen.has(p)) { seen.add(p); out.push({ c: c, o: o, h: hashOf(p) }); }
      });
    });
    return out;
  }
  function pickCtx(card) {
    var own = { c: card, o: card.occ[0] };
    if (!prefs.ctxrot) return own;
    var pool = ctxPool(card);
    if (pool.length < 2) return own;
    var all = lsGet('kk.ctxseen', {}), last = (all[card.gk] || []).slice(-Math.min(CTX_KEEP, pool.length - 1));
    var free = pool.filter(function (x) { return last.indexOf(x.h) < 0; });
    var x = status(card.gk) === 'n' ? pool[0] : free[Math.floor(Math.random() * free.length)];
    all[card.gk] = last.filter(function (h) { return h !== x.h; }).concat(x.h).slice(-CTX_KEEP);
    lsSet('kk.ctxseen', all);
    return x;
  }

  // kelimenin geçtiği tüm cümleler: (varsa) ön yüzde görülen cümle, destenin asıl cümlesi, destenin diğer cümleleri, diğer
  // desteler; ilk EX_OPEN açık, kalanı katlanır. Destenin asıl cümlesi, ön yüzde başka cümle çıksa da hep üstte ve etiketli.
  var EX_OPEN = 5;
  function exsHTML(card, front) {
    var list = [], seenG = new Set(), mainG = view.name === 'word' ? null : card.deck.sents[card.occ[0][0]].g;
    var frontG = front ? front.c.deck.sents[front.o[0]].g : null, head = frontG && frontG !== mainG ? 2 : 1;
    if (head === 2) [front, { c: card, o: card.occ[0] }].forEach(function (x) { seenG.add(x.c.deck.sents[x.o[0]].g); list.push({ d: x.c.deck, oc: x.o }); });
    // Tatoeba cümlesi başka destelerde ayrı "Ek örnek" kutusunda (yalnızca kırmızı basılmışsa) çıkar, burada tekrar edilmez
    [card.deck.id].concat(WORDS.get(card.gk).decks.filter(function (id) { return id !== card.deck.id && id !== TATO.id; })).forEach(function (id) {
      var c = CARD.get(id + '/' + card.gk);
      c.occ.forEach(function (oc) {
        var g = c.deck.sents[oc[0]].g;
        if (seenG.has(g)) return;
        seenG.add(g); list.push({ d: c.deck, oc: oc });
      });
    });
    var one = function (x) {
      var s = x.d.sents[x.oc[0]];
      var lbl = s.from ? esc(s.from) : esc(x.d.title) + ' · ' + s.n + '. cümle' + (x.d === card.deck ? '' : ' · diğer deste');
      var cs = prefs.ctxlink ? ctxSrc(x.d, x.oc[0]) : null;
      if (cs) lbl = '<button class="ctxlink" data-cd="' + esc(cs[0]) + '" data-ci="' + cs[1] + '" title="Bu cümleyi destesinde önü ve arkasıyla oku">' + lbl + ' ↗</button>';
      var sp = plainOf(s.g), sf = SFAVS[sp];
      var star = '<button class="iconbtn sfav' + (sf ? ' on' : '') + '" data-p="' + esc(sp) + '" aria-pressed="' + !!sf + '" title="' + (sf ? 'Beğendiklerimden çıkar' : 'Cümleyi beğendiklerime ekle') + '">' + (sf ? '★' : '☆') + '</button>';
      var tag = s.g === mainG ? '<div class="extag">' + (view.deck === card.deck ? 'Bu destenin cümlesi' : 'Kartın destesindeki cümle') + '</div>' : '';
      return '<div class="ex">' + tag + '<div class="no">' + star + lbl +
        (s.tid ? ' · <a href="https://tatoeba.org/tr/sentences/show/' + encodeURIComponent(s.tid) + '" target="_blank" rel="noopener">#' + esc(s.tid) + '</a>' : '') + '</div><p class="ja' + tateC() + '" lang="ja">' + furiHTML(s.g, x.oc[1], x.oc[2], card.gk) + '</p>' + trHTML(s, 'p', card.gk) + '</div>';
    };
    var h = '<div class="exs">' + (list.length > 1 ? '<div class="exn">' + list.length + ' cümlede geçiyor</div>' : '');
    h += list.slice(0, head).map(one).join('') + kanjiLinksHTML(card) + list.slice(head, EX_OPEN).map(one).join('');
    if (list.length > EX_OPEN) h += '<details class="more"><summary>' + (list.length - EX_OPEN) + ' cümle daha göster</summary>' + list.slice(EX_OPEN).map(one).join('') + '</details>';
    return h + '</div>';
  }
  function renderStudy() {
    var v = view, d0 = v.deck, card = v.queue[v.pos], d = card.deck;
    // cx: bu kartın ön yüz cümlesi (çevirince, geri alınca aynı kalır); gizliyken seçilmez
    var cxs = v.cx || (v.cx = {}), yz = yazTur(v), hide = !v.so && !yz && prefs.ctx && prefs.ctxhide && !cxs[v.pos] && wellKnown(card.gk);
    if (!cxs[v.pos] && !v.flipped && !hide && (prefs.ctx || v.so || yz === 'ters')) cxs[v.pos] = v.so ? { c: card, o: v.so[v.pos] } : pickCtx(card);
    var cx = cxs[v.pos];
    if (hide && !v.flipped) (v.hid || (v.hid = {}))[v.pos] = 1;
    var h = '<div class="study' + fontAttrs(v) + '">';
    h += '<div class="studytop"><button class="iconbtn" id="quit" aria-label="' + (kilitli(v) ? 'Fukushū bitmeden çıkılamaz' : 'Desteye dön') + '">' + (kilitli(v) ? '🔒' : '✕') + '</button>' +
      '<span class="title">' + (v.zor ? 'Fukushū ' + v.tur + '/' + TASK_TURS : v.yaz ? 'Yazma' : esc(d0.title)) + '</span><span class="muted tnum">' + (v.done ? '✓ ' + (v.pos + 1) + ' / ' + v.queue.length : (v.pos + 1) + ' / ' + v.goal) + (v.sn ? ' · cümle ' + v.sn[v.pos] + '/' + v.sk : '') + '</span>' +
      '<span class="spacer"></span><span class="tally"><span class="g">✓ ' + v.g + '</span><span class="r">✗ ' + v.r + '</span></span>' +
      '<button class="iconbtn" id="undo"' + (v.hist.length ? '' : ' disabled') + ' title="Son cevabı geri al">↶ Geri al</button></div>';
    h += '<div class="progress' + (v.done ? ' done' : '') + '"><i style="width:' + (v.done ? (v.pos / v.queue.length * 100) : (v.pos / v.goal * 100)) + '%"></i></div>' + fontTag(v);
    h += '<div class="card' + (v.flipped ? ' revealed' : '') + '" id="card"' + (v.flipped ? '' : ' role="button" tabindex="0" aria-label="Cevabı göster"') + '>';
    var tf = prefs.tate; // 縦書き: kelime, cümle ve okunuş sağdan sola dikey sütunlarda
    if (yz && !v.flipped) { renderYaz(v, card, cx, yz, h); return; }
    if (yz) h += yazSonuc(v, card, yz);
    h += '<div class="front">' + (tf ? '<div class="tatebox">' : '') + '<div class="bigword" lang="ja">' + (v.flipped && !tf ? rubyW(card.w, card.r) : esc(card.w)) + '</div>';
    if (!v.flipped) {
      if (cx) h += '<div class="ctx" lang="ja">' + ctxHTML(cx.c, cx.o, v.taps || {}) + '</div>';
      if (tf) h += '</div>';
      if (hide) h += '<button class="btn" id="ctxshow">Cümleyi göster</button>';
      h += '<div class="hint">' + (v.so ? 'Cümledeki bilmediğin kelimeye dokun (✗), sonra kartı çevir' : 'Okunuşu ve anlamı düşün, sonra kartı çevir') + '</div>';
    } else {
      h += (tf ? '<div class="reading" lang="ja">' + esc(card.r) + '</div></div><div class="answer">' : '<div class="answer">') + '<div class="meaning">' + esc(cx ? cx.c.m : card.m) + '</div>' +
        (cx && cx.c.m !== card.m ? '<div class="meaning alt">bu kartta: ' + esc(card.m) + '</div>' : '') +
        '<div class="counts">' + (prefs.adapt ? '' : countsHTML(card.gk)) + (d0 === REV ? (prefs.adapt ? '' : '<br>') + '<span>Deste: ' + esc(WORDS.get(card.gk).decks.map(function (id) { return deckById(id).title; }).join(', ')) + '</span>' : '') + '</div></div>';
    }
    h += '</div>';
    if (v.flipped) {
      h += exsHTML(card, cx);
      var st = stats.get(card.gk), ex = EXTRA[card.gk];
      v.extraShown = !!(ex && st && st.r > 0) && d !== TATO && !(cx && cx.c.deck === TATO);
      if (v.extraShown) {
        h += '<div class="extra"><div class="no"><span>Ek örnek · daha önce kırmızı bastığın için</span>' +
          '<a href="https://tatoeba.org/tr/sentences/show/' + encodeURIComponent(ex.id) + '" target="_blank" rel="noopener">Tatoeba #' + esc(ex.id) + '</a></div>' +
          '<p class="ja' + tateC() + '" lang="ja">' + furiHTML(ex.g, ex.h[0], ex.h[1], card.gk) + '</p>' + trHTML({ g: ex.g, t: ex.t }, 'p', card.gk) + '</div>';
      }
    }
    h += '</div>';
    if (!v.flipped) {
      h += '<div class="answerbar one"><button class="big reveal" id="reveal">Cevabı göster<small class="kbd">Boşluk</small></button></div>';
    } else if (yz && !yazAnlam(v, yz)) {
      h += '<div class="answerbar one"><button class="big reveal" id="ileri">Devam<small class="kbd">Enter</small></button></div>';
    } else {
      h += '<div class="answerbar"><button class="big good" id="yes">✓ Öğrendim<small class="kbd">1 veya ←</small></button>' +
        '<button class="big bad" id="no">✗ Öğrenemedim<small class="kbd">2 veya →</small></button></div>';
    }
    h += '</div>';
    app.innerHTML = h;
    document.getElementById('quit').addEventListener('click', endRoundEarly);
    document.getElementById('undo').addEventListener('click', undo);
    if (!v.flipped) {
      document.getElementById('card').addEventListener('click', function (e) {
        var tw = e.target.closest('.tw');
        if (tw) { e.stopPropagation(); tapWord(tw); return; }
        if (e.target.closest('#ctxshow')) { v.cx[v.pos] = pickCtx(card); v.hid[v.pos] = 2; renderStudy(); return; }
        flip();
      });
      document.getElementById('reveal').addEventListener('click', flip);
      armReveal(v.queue[v.pos].ck + '#' + v.pos + '@' + v.shownAt);
    } else if (yz && !yazAnlam(v, yz)) {
      document.getElementById('ileri').addEventListener('click', yazIleri);
      var es = document.getElementById('yz-es'); if (es) es.addEventListener('click', function () { yazTekrar(v); });
      v.scrolled = true; bindExs();
    } else {
      document.getElementById('no').addEventListener('click', function () { answer(false); });
      document.getElementById('yes').addEventListener('click', function () { answer(true); });
      checkGate(); setTimeout(checkGate, 300);
      bindExs();
    }
  }
  // örnek cümle kutusundaki bağlantılar, yıldızlar ve ortak kanji düğmeleri (çalışma kartı ve kelime sayfası)
  function bindExs() {
    app.querySelectorAll('.ctxlink').forEach(function (b) { b.addEventListener('click', function () { openRead(b.dataset.cd, +b.dataset.ci); }); });
    app.querySelectorAll('.sfav').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.p, on = !SFAVS[p];
        if (!toggleSfav(p)) return;
        app.querySelectorAll('.sfav').forEach(function (x) {
          if (x.dataset.p !== p) return;
          x.textContent = on ? '★' : '☆'; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on);
          x.title = on ? 'Beğendiklerimden çıkar' : 'Cümleyi beğendiklerime ekle';
        });
        toast(on ? '★ Cümle beğendiklerime eklendi' : 'Beğendiklerimden çıkarıldı');
      });
    });
    app.querySelectorAll('.kw').forEach(function (b) { b.addEventListener('click', function () { openWord(b.dataset.gk, b.dataset.k); }); });
    app.querySelectorAll('.kmore').forEach(function (b) {
      b.addEventListener('click', function () {
        (view.kopen || (view.kopen = {}))[view.name === 'study' || view.name === 'quiz' ? view.pos + b.dataset.k : b.dataset.k] = true;
        var row = b.parentNode, first = row.querySelector('.kw[hidden]');
        row.querySelectorAll('.kw[hidden]').forEach(function (x) { x.hidden = false; });
        b.remove(); if (first) first.focus({ preventScroll: true });
        checkGate();
      });
    });
  }

  // ---------- ortak kanjili kelimeler ----------
  // Kart arkasında ilk örnek cümleden sonra: kelimedeki her kanji için o kanjiyi içeren diğer kelimeler. Normalde yalnızca
  // çalışılmış (en az bir ✓/✗) kelimeler; Sınav için açıkken yalnızca sınav kelimeleri, çalışılmamışlar da dahil.
  // Sıra: kırmızı, sarı, yeni, yeşil. Dokununca kelime sayfası açılır (basış kaydedilmez), "Karta dön" oturuma döner.
  var KW_OPEN = 6, KW_ORDER = { r: 0, y: 1, n: 2, g: 3 }, KIDX = null;
  function kanjiOf(w) { return Array.from(new Set(w.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || [])); }
  // hepsi: çalışılmamış kelimeler de gelir, en sonda (kaydırma modu)
  function kanjiMates(k, gk, hepsi) {
    var sira = hepsi ? { r: 0, y: 1, g: 2, n: 3 } : KW_ORDER;
    if (!KIDX) {
      KIDX = new Map();
      WORDS.forEach(function (w, g) {
        if (EXAM_POOL && !EXAM_POOL.has(g)) return;
        kanjiOf(w.w).forEach(function (c) { if (!KIDX.has(c)) KIDX.set(c, []); KIDX.get(c).push(g); });
      });
    }
    return (KIDX.get(k) || []).filter(function (g) { return g !== gk && (hepsi || EXAM_POOL || stats.has(g)); })
      .map(function (g) { var s = stats.get(g); return { gk: g, st: status(g), d: s ? s.r - s.g : 0, at: s ? s.lastAt : 0 }; })
      .sort(function (a, b) { return sira[a.st] - sira[b.st] || b.d - a.d || a.at - b.at; });
  }
  // okunuş kelimenin üstünde (furigana); kanasıyla aynı yazılan kelimede tekrar edilmez
  function rubyW(w, r) { return w === r ? esc(w) : rubyHTML(w, r); }
  function kanjiLinksHTML(card) {
    var rows = kanjiOf(card.w).map(function (k) {
      var l = kanjiMates(k, card.gk);
      if (!l.length) return '';
      var all = l.length <= KW_OPEN || (view.kopen && view.kopen[view.name === 'study' || view.name === 'quiz' ? view.pos + k : k]);
      return '<div class="krow"><span class="kk" lang="ja">' + k + '</span><div class="kws">' + l.map(function (x, i) {
        return '<button class="kw" data-gk="' + esc(x.gk) + '" data-k="' + k + '"' + (all || i < KW_OPEN ? '' : ' hidden') + ' title="' + STATUS_TR[x.st] + '"><i class="dot ' + x.st + '"></i><span lang="ja">' + esc(WORDS.get(x.gk).w) + '</span></button>';
      }).join('') + (all ? '' : '<button class="kmore" data-k="' + k + '">+' + (l.length - KW_OPEN) + ' daha</button>') + '</div></div>';
    }).join('');
    return rows ? '<div class="klinks"><div class="exn">Ortak kanjili ' + (EXAM_POOL ? 'sınav kelimeleri' : 'kelimeler') + '</div>' + rows + '</div>' : '';
  }
  function openWord(gk, via) {
    view.y = window.scrollY;
    go({ name: 'word', card: CARD.get(WORDS.get(gk).decks[0] + '/' + gk), via: via, back: view });
  }
  function goBackTo(b) { go(b); window.scrollTo(0, b.y || 0); }
  // karttan bu kelimeye kadar geçilen görünümler: [çalışma kartı, kelime, kelime, …, şimdiki]
  function wordPath() {
    var p = [view];
    while (p[0].name === 'word') p.unshift(p[0].back);
    return p;
  }
  // adımlar satranç notasyonu gibi tek satırda: 1 小学校  2 小説  3 説明; kelimeye hangi kanjiden geçildiği o kanjinin
  // renginden anlaşılır. Adıma dokununca oraya dönülür, sonrası silinir. Uzayınca şerit yana kayar, son adım görünür.
  function pathHTML(path) {
    return '<nav class="wpath" aria-label="Geçtiğin kelimeler"><ol>' + path.map(function (x, i) {
      var w = esc(x.name === 'swipe' ? x.list[x.pos].p.slice(0, 6) + '…' : (x.card || x.queue[x.pos]).w), on = x === view;
      if (x.via) w = w.replace(x.via, '<b>' + x.via + '</b>');
      return '<li><button class="ps' + (on ? ' on" aria-current="step' : '') + '" data-i="' + i + '" title="' + (on ? 'Şu anki kelime' : i ? 'Bu kelimeye dön' : 'Karta dön') + '">' +
        '<span class="pn tnum">' + (i + 1) + '</span><span lang="ja">' + w + '</span></button></li>';
    }).join('') + '</ol></nav>';
  }
  function bindPath(path) {
    var wp = app.querySelector('.wpath');
    var fade = function () { // yalnızca devamı olan kenar solar
      wp.classList.toggle('fl', wp.scrollLeft > 2);
      wp.classList.toggle('fr', wp.scrollLeft + wp.clientWidth < wp.scrollWidth - 2);
    };
    wp.scrollLeft = wp.scrollWidth; fade();
    wp.addEventListener('scroll', fade, { passive: true });
    wp.addEventListener('wheel', function (e) { // fare tekerleği şeridi yana kaydırır
      if (wp.scrollWidth <= wp.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); wp.scrollLeft += e.deltaY;
    }, { passive: false });
    wp.querySelectorAll('.ps:not(.on)').forEach(function (b) { b.addEventListener('click', function () { goBackTo(path[+b.dataset.i]); }); });
  }
  function renderWord() {
    var c = view.card, path = wordPath();
    app.innerHTML = '<div class="wrap wordpage"><div class="wordnav"><button class="back" id="tocard" aria-label="Karta dön" title="Karta dön">←</button>' + pathHTML(path) + '</div>' +
      '<div class="front"><div class="bigword" lang="ja">' + rubyW(c.w, c.r) + '</div><div class="answer"><div class="meaning">' + esc(c.m) + '</div>' +
      (prefs.adapt ? '' : '<div class="counts">' + countsHTML(c.gk) + '</div>') + '</div></div>' + exsHTML(c) + '</div>';
    document.getElementById('tocard').addEventListener('click', function () { goBackTo(path[0]); });
    bindPath(path);
    bindExs();
  }
  document.addEventListener('keydown', function (e) { if (view.name === 'word' && e.key === 'Escape') { e.stopImmediatePropagation(); goBackTo(view.back); } });
  // ---------- bağlamda oku ----------
  // Karttaki örnek cümlenin etiketine (ör. 第12回 · 7. cümle ↗) dokununca o cümlenin asıl destesi sırayla açılır,
  // cümle vurgulanır; "← Karta dön" çalışma oturumuna kaldığı yerden döner. Ayar: Bağlamda oku (prefs.ctxlink).
  function ctxSrc(d, si) {
    var s = d.sents[si];
    if (s.src) return s.src;            // Dilbilgisi uygulaması ve Kanji Kare: cümlenin asıl destesi
    if (d.kare) return null;
    if (d.hidden) return null;         // sınav modunda yerine sınav cümleleri gelen deste
    if (d === TATO || s.tid) return null; // Tatoeba: tek cümle, bağlamı yok
    return [d.id, si];
  }
  function openRead(id, si) {
    var back = view.name === 'study' || view.name === 'quiz' || view.name === 'word' || view.name === 'favs' ? view : null;
    if (back) back.y = window.scrollY;
    go({ name: 'read', deck: deckById(id), at: si, back: back, open: new Set([si]) });
    var el = document.getElementById('rd-' + si);
    if (el) el.scrollIntoView({ block: 'center' });
  }
  function readInner(s, open) {
    return '<span class="ja" lang="ja"><span class="rn tnum">' + s.n + '</span>' + (open ? furiHTML(s.g, 0, 0) : esc(plainOf(s.g))) + '</span><span></span>' +
      (open ? trHTML(s, 'span') : '');
  }
  function renderRead() {
    var v = view, d = v.deck;
    var h = '<div class="wrap">';
    h += '<button class="back" id="back">← ' + (v.back ? (v.back.name === 'favs' ? 'Beğendiklerim' : v.back.name === 'word' ? 'Kelimeye dön' : 'Karta dön') : 'Bölümler') + '</button>';
    h += '<div class="deckhead"><h1>' + esc(d.title) + '</h1><span class="muted tnum">' + d.sents.length + ' cümle · dokun: furigana ve çeviri</span>' + (d.p ? '<span class="pat">' + esc(d.p) + '</span>' : '') + '</div>';
    h += '<ul class="sents rd">' + d.sents.map(function (s, i) {
      var open = v.open.has(i);
      return '<li><div class="sent' + (open ? ' open' : '') + (i === v.at ? ' hit' : '') + '" id="rd-' + i + '" role="button" tabindex="0" aria-expanded="' + open + '" data-i="' + i + '">' + readInner(s, open) + '</div></li>';
    }).join('') + '</ul></div>';
    app.innerHTML = h;
    document.getElementById('back').addEventListener('click', readBack);
    app.querySelector('.rd').addEventListener('click', function (e) {
      var el = e.target.closest('.sent'); if (!el) return;
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && el.contains(sel.anchorNode)) return;
      var i = +el.dataset.i, open = !v.open.has(i);
      if (open) v.open.add(i); else v.open.delete(i);
      el.classList.toggle('open', open); el.setAttribute('aria-expanded', open);
      el.innerHTML = readInner(d.sents[i], open);
    });
  }
  function readBack() {
    var b = view.back;
    if (!b) { go({ name: 'home' }); return; }
    go(b); window.scrollTo(0, b.y || 0);
  }
  document.addEventListener('keydown', function (e) { if (view.name === 'read' && e.key === 'Escape') { e.stopImmediatePropagation(); readBack(); } });
  // ---------- ortak tekrar ----------
  var REV_MIN = 5;
  function reviewKeys() {
    var out = [];
    WORDS.forEach(function (w, gk) { var s = stats.get(gk); if (s && s.r >= REV_MIN && status(gk) === 'r') out.push(gk); });
    return out;
  }
  // Kartlar kelimenin ilk destesindeki kartıdır; ✓/✗ basışları normal kaydedilir (durum kelimeyle ortak)
  var REV = { id: 'rev', title: TT('共通復習'), jt: '共通復習', sents: [], cards: [] };
  function startReview() {
    var ks = fkOrder(reviewKeys(), function (gk) { return [gk]; });
    if (!prefs.more) ks = ks.slice(0, ROUND_MAX);
    if (!ks.length) return;
    go({ name: 'study', deck: REV, queue: ks.map(function (gk) { return CARD.get(WORDS.get(gk).decks[0] + '/' + gk); }), goal: Math.min(ROUND_MAX, ks.length), pos: 0, flipped: false, shownAt: Date.now(), hist: [], g: 0, r: 0, font: takeFont(), fk: false });
  }
  // Cevap bekletme: kart her ilk gösterildiğinde "Cevabı göster" prefs.waitSec saniye boyunca kapalı (buton, karta dokunma, Boşluk/Enter)
  var revealAt = 0, revealKey = null, revealTimer = 0;
  function armReveal(key) {
    if (!prefs.wait) { revealAt = 0; return; }
    if (key !== revealKey) { revealKey = key; revealAt = Date.now() + prefs.waitSec * 1000; }
    var b = document.querySelector('.big.reveal'), left = revealAt - Date.now();
    clearTimeout(revealTimer);
    if (!b || left <= 0) return;
    b.classList.add('wait'); b.setAttribute('aria-disabled', 'true');
    b.style.setProperty('--wait', left + 'ms');
    revealTimer = setTimeout(function () { b.classList.remove('wait'); b.removeAttribute('aria-disabled'); }, left);
  }
  function waiting() { return prefs.wait && Date.now() < revealAt; }
  // Kaydırma kilidi: kart çevrilince Öğrendim/Öğrenemedim sayfa sonuna kadar kaydırılana dek kapalı (buton ve 1/2/←/→)
  function gated() { return prefs.scrollGate && view.name === 'study' && view.flipped && !view.scrolled; }
  function checkGate() {
    if (view.name !== 'study' || !view.flipped || view.scrolled) return;
    var el = document.documentElement;
    if (!prefs.scrollGate || window.innerHeight + window.scrollY >= el.scrollHeight - 4) view.scrolled = true;
    document.querySelectorAll('.answerbar .big.good, .answerbar .big.bad').forEach(function (b) {
      b.classList.toggle('gate', !view.scrolled);
      if (view.scrolled) b.removeAttribute('aria-disabled'); else b.setAttribute('aria-disabled', 'true');
    });
  }
  window.addEventListener('scroll', checkGate, { passive: true });
  window.addEventListener('resize', checkGate);
  function flip() {
    if (view.name !== 'study' || view.flipped || waiting()) return;
    view.flipped = true; view.flippedAt = Date.now(); view.scrolled = false; renderStudy();
    var yes = document.getElementById('yes'); if (yes) yes.focus({ preventScroll: true });
  }
  function answer(ok) {
    var v = view; if (v.name !== 'study' || !v.flipped) return;
    if (gated()) { toast('Önce kartı sonuna kadar kaydır'); return; }
    var card = v.queue[v.pos];
    var w = record(card, ok, Date.now() - v.shownAt, v.extraShown, v.yaz ? 1 : 0, frontInfo(v)); // yazmada yanlış hep 1 kırmızı
    v.hist.push({ pos: v.pos, ok: ok, ev: cur.e[cur.e.length - 1] });
    v.taps = {};
    if (ok) v.g++; else v.r++;
    v.pos++; v.flipped = false; v.shownAt = Date.now();
    if (v.pos >= v.queue.length) { endRound(v, false, w); return; }
    zorYaz(v);
    var reached = !v.done && v.pos >= v.goal;
    if (reached) saveRound(v);
    renderStudy(); window.scrollTo(0, 0);
    if (reached) toast('Oturum tamamlandı ✓ · ' + v.goal + ' kart · istersen devam et, ✕ ile çık' + (w > 1 ? ' · ' + w + ' kırmızı eklendi' : ''));
    else if (w > 1) toast('Öğrendiğin kelimeyi unuttun · ' + w + ' kırmızı eklendi');
  }
  function undo() {
    var v = view; if (v.name !== 'study' || !v.hist.length) return;
    var last = v.hist.pop();
    unrecord(last.ev);
    v.taps = {};
    if (last.ok) v.g--; else v.r--;
    v.pos = last.pos; zorYaz(v); v.flipped = true; v.scrolled = true; v.shownAt = Date.now();
    renderStudy(); toast('Son cevap geri alındı');
  }
  function endRoundEarly() {
    var v = view;
    if (kilitli(v)) { toast('Önce bugünün Fukushū\'su: ' + fkKalan() + ' tur kaldı'); return; }
    if (v.hist.length) endRound(v, true);
    else if (v.deck === REV || v.evden) go({ name: 'home' });
    else go({ name: 'deck', deck: v.deck });
  }

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (view.name !== 'study') return;
    var k = e.key;
    if (view.yaz && (!view.flipped || !yazAnlam(view, yazTur(view)))) { // yazarken tuşlar kutunundur; klavye dönüşümü sürerken Esc de
      if (e.isComposing || e.keyCode === 229) return;
      if (k === 'Escape') endRoundEarly();
      else if (view.flipped && (k === 'Enter' || k === ' ') && !e.repeat && !(e.target.closest && e.target.closest('button, a, summary'))) { e.preventDefault(); yazIleri(); }
      return;
    }
    if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('.tw, #ctxshow')) return; // kelime düğmesi kendi tıklamasını yapar
    if (!view.flipped && (k === ' ' || k === 'Enter')) { e.preventDefault(); flip(); }
    else if (view.flipped && (k === '1' || k === 'ArrowLeft')) { e.preventDefault(); answer(true); }
    else if (view.flipped && (k === '2' || k === 'ArrowRight')) { e.preventDefault(); answer(false); }
    else if (k === 'z' || k === 'Z' || k === 'Backspace') { e.preventDefault(); undo(); }
    else if (k === 'Escape') { endRoundEarly(); }
  });

  // ---------- çeviri testi ----------
  // Kelimenin çevirisi beş şıktan seçilir; Türkçe ve İngilizce ayrı testlerdir. İçerik data/quiz.js'te (tools/build_quiz.js),
  // içeriği olmayan kelimeler sorulmaz (düğmede hazır / toplam yazar). Cevaptan önce cümle gösterilmez ki bağlamdan bulunmasın; yazımı aynı olup okunuşu
  // farklı kart varsa hangisi olduğu belli olsun diye okunuş yazılır. Doğru = 1 yeşil, yanlış ya da Bilmiyorum = 1 kırmızı
  // (yeşil kelimede de 1). Önce yeşil olmayan kelimeler gelir.
  var QUIZ = window.QUIZ_DATA || {}, QLANG = { tr: 'Türkçe', en: 'İngilizce' }, HOMO = null;
  function sameSpelling(card) {
    if (!HOMO) { HOMO = new Map(); WORDS.forEach(function (w) { HOMO.set(w.w, (HOMO.get(w.w) || 0) + 1); }); }
    return HOMO.get(card.w) > 1;
  }
  function quizCards(cards) { return cards.filter(function (c) { return QUIZ[c.gk]; }); }
  // cümlelerdeki kelimelerin kartları, kelime başına bir kez
  function sentCards(list) {
    var seen = new Set(), out = [];
    list.forEach(function (e) {
      e.gks.forEach(function (gk) {
        if (seen.has(gk) || !QUIZ[gk]) return;
        for (var i = 0; i < e.ids.length; i++) { var c = CARD.get(e.ids[i] + '/' + gk); if (c) { seen.add(gk); out.push(c); return; } }
      });
    });
    return out;
  }
  function quizBtns(cards) {
    var n = quizCards(cards).length;
    return n ? Object.keys(QLANG).map(function (l) {
      return '<button class="btn" data-quiz="' + l + '" title="Kelimenin ' + QLANG[l] + ' çevirisini 5 şıktan seç · doğru 1 yeşil, yanlış 1 kırmızı">Çeviri testi: ' + QLANG[l] + ' · ' + n + (n < cards.length ? ' / ' + cards.length : '') + '</button>';
    }).join('') : '';
  }
  function bindQuiz(cards, title) {
    app.querySelectorAll('[data-quiz]').forEach(function (b) { b.addEventListener('click', function () { startQuiz(b.dataset.quiz, quizCards(cards()), title); }); });
  }
  function startQuiz(lang, cards, title) {
    var rest = shuffle(cards.filter(function (c) { return status(c.gk) !== 'g'; }));
    var q = rest.concat(shuffle(cards.filter(function (c) { return status(c.gk) === 'g'; })));
    if (!prefs.more) q = q.slice(0, ROUND_MAX);
    if (!q.length) return;
    view.y = window.scrollY;
    go({ name: 'quiz', lang: lang, title: title, from: view, font: takeFont(), pos: 0, pick: null, shownAt: Date.now(), hist: [], g: 0, r: 0,
      queue: q.map(function (c) { return { c: c, o: shuffle(QUIZ[c.gk][lang === 'en' ? 1 : 0].map(function (_, i) { return i; })) }; }) });
  }
  function renderQuiz() {
    var v = view, it = v.queue[v.pos], card = it.c, opts = QUIZ[card.gk][v.lang === 'en' ? 1 : 0], done = v.pick !== null;
    var h = '<div class="study' + fontAttrs(v) + '">';
    h += '<div class="studytop"><button class="iconbtn" id="quit" aria-label="Testten çık">✕</button>' +
      '<span class="title">' + esc(v.title) + '</span><span class="muted tnum">' + (v.pos + 1) + ' / ' + v.queue.length + '</span>' +
      '<span class="spacer"></span><span class="tally"><span class="g">✓ ' + v.g + '</span><span class="r">✗ ' + v.r + '</span></span>' +
      '<button class="iconbtn" id="undo"' + (v.hist.length ? '' : ' disabled') + ' title="Son cevabı geri al">↶ Geri al</button></div>';
    h += '<div class="progress"><i style="width:' + ((v.pos + (done ? 1 : 0)) / v.queue.length * 100) + '%"></i></div>' + fontTag(v);
    h += '<div class="card quiz' + (done ? ' revealed' : '') + '"><div class="front"><div class="bigword" lang="ja">' + (done || sameSpelling(card) ? rubyW(card.w, card.r) : esc(card.w)) + '</div>' +
      (done ? '<div class="meaning">' + esc(card.m) + '</div>' + (prefs.adapt ? '' : '<div class="counts">' + countsHTML(card.gk) + '</div>') : '<div class="hint">' + QLANG[v.lang] + ' çevirisi hangisi?</div>') + '</div>';
    h += '<div class="opts" role="group" aria-label="' + QLANG[v.lang] + ' çevirisi">' + it.o.map(function (oi, i) {
      var cls = !done ? '' : oi === 0 ? ' ok' : oi === v.pick ? ' no' : ' off';
      return '<button class="opt' + cls + '" data-o="' + oi + '"' + (done ? ' disabled' : '') + '><span class="k tnum">' + (i + 1) + '</span><span' + (v.lang === 'en' ? ' lang="en"' : '') + '>' + esc(opts[oi]) + '</span>' +
        (done && oi === 0 ? '<b aria-label="doğru cevap">✓</b>' : done && oi === v.pick ? '<b aria-label="senin cevabın, yanlış">✗</b>' : '') + '</button>';
    }).join('') + '</div>' + (done ? exsHTML(card) : '') + '</div>';
    h += '<div class="answerbar one">' + (done
      ? '<button class="big reveal" id="qnext">' + (v.pos + 1 < v.queue.length ? 'Sonraki' : 'Testi bitir') + '<small class="kbd">Boşluk</small></button>'
      : '<button class="big" id="qskip">Bilmiyorum<small class="kbd">6 veya 0</small></button>') + '</div></div>';
    app.innerHTML = h;
    document.getElementById('quit').addEventListener('click', endQuiz);
    document.getElementById('undo').addEventListener('click', undoQuiz);
    if (done) { document.getElementById('qnext').addEventListener('click', nextQuiz); bindExs(); return; }
    document.getElementById('qskip').addEventListener('click', function () { pickQuiz(-1); });
    app.querySelectorAll('.opt').forEach(function (b) { b.addEventListener('click', function () { pickQuiz(+b.dataset.o); }); });
  }
  function pickQuiz(oi) {
    var v = view; if (v.name !== 'quiz' || v.pick !== null) return;
    var ok = oi === 0;
    var it = v.queue[v.pos];
    record(it.c, ok, Date.now() - v.shownAt, false, 1, { src: v.lang, pick: ok ? undefined : oi < 0 ? '' : QUIZ[it.c.gk][v.lang === 'en' ? 1 : 0][oi] });
    v.hist.push({ pos: v.pos, ok: ok, ev: cur.e[cur.e.length - 1] });
    if (ok) v.g++; else v.r++;
    v.pick = oi; renderQuiz();
    document.getElementById('qnext').focus({ preventScroll: true });
  }
  function nextQuiz() {
    var v = view; if (v.name !== 'quiz' || v.pick === null) return;
    if (v.pos + 1 >= v.queue.length) { endQuiz(); return; }
    v.pos++; v.pick = null; v.taps = {}; v.shownAt = Date.now();
    renderQuiz(); window.scrollTo(0, 0);
  }
  function undoQuiz() {
    var v = view; if (v.name !== 'quiz' || !v.hist.length) return;
    var last = v.hist.pop();
    unrecord(last.ev);
    if (last.ok) v.g--; else v.r--;
    v.pos = last.pos; v.pick = null; v.taps = {}; v.shownAt = Date.now();
    renderQuiz(); window.scrollTo(0, 0); toast('Son cevap geri alındı');
  }
  function endQuiz() {
    var v = view;
    flushNow(); goBackTo(v.from);
    if (v.hist.length) toast('Çeviri testi · ✓ ' + v.g + ' · ✗ ' + v.r);
  }
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || view.name !== 'quiz' || e.repeat) return;
    var k = e.key, v = view, onBtn = e.target.closest && e.target.closest('button, a, summary');
    if (k === 'Escape') { e.stopImmediatePropagation(); endQuiz(); }
    else if (k === 'z' || k === 'Z' || k === 'Backspace') { e.preventDefault(); undoQuiz(); }
    else if (v.pick === null && /^[1-5]$/.test(k)) { e.preventDefault(); pickQuiz(v.queue[v.pos].o[+k - 1]); }
    else if (v.pick === null && (k === '6' || k === '0')) { e.preventDefault(); pickQuiz(-1); }
    else if (v.pick !== null && (k === ' ' || k === 'Enter') && !onBtn) { e.preventDefault(); nextQuiz(); } // odaktaki düğme kendi tıklamasını yapar
  });

  // ---------- export ----------
  function iso(t) { return new Date(t).toISOString(); }
  // basışlardaki cümle özetlerinin metni (yalnızca kullanılanlar); metni artık bulunmayan özet listede yer almaz
  function sentenceTexts(evs) {
    var need = new Set(evs.map(function (e) { return e.sent; }).filter(Boolean)), out = {}, decks = new Set();
    function add(s) { var p = plainOf(s.g), h = hashOf(p); if (need.has(h)) out[h] = p; }
    if (!need.size) return out;
    CARD.forEach(function (c) { decks.add(c.deck); });
    decks.forEach(function (d) { d.sents.forEach(add); });
    Object.keys(window.EXAM_GRAMMAR || {}).forEach(function (id) { EXAM_GRAMMAR[id].sents.forEach(add); });
    return out;
  }
  function buildExport() {
    recompute();
    var evs = allEvents();
    var words = [];
    var tot = { g: 0, y: 0, r: 0, n: 0 };
    WORDS.forEach(function (w, gk) {
      var s = stats.get(gk);
      tot[status(gk)]++;
      words.push({
        word: w.w, reading: w.r, meaning: w.m, decks: w.decks.map(function (id) { return rawT(deckById(id)); }),
        status: STATUS_TR[status(gk)],
        extraSentence: EXTRA[gk] ? 'tatoeba:' + EXTRA[gk].id : null,
        green: s ? s.g : 0, red: s ? s.r : 0,
        firstAt: s ? iso(s.firstAt) : null, lastAt: s ? iso(s.lastAt) : null,
        byDeck: s ? Object.keys(s.byDeck).reduce(function (o, id) { var x = deckById(id); o[x ? rawT(x) : id] = { green: s.byDeck[id].g, red: s.byDeck[id].r }; return o; }, {}) : {}
      });
    });
    var days = {};
    function localDay(t) { var x = new Date(t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
    evs.forEach(function (ev) { var day = localDay(ev.t); days[day] = days[day] || { green: 0, red: 0 }; days[day][ev.res ? 'green' : 'red']++; });
    return {
      app: '漢字の授業 214–342 · kelime kartları',
      exportedAt: new Date().toISOString(),
      timezone: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return null; } })(),
      storage: 'tarayıcı',
      rounds: lsGet('kk.rounds', []),
      userDecks: lsGet('kk.userdecks', []),
      kareDecks: kareList(),
      favoriteSentences: SFAVS,
      swipeTime: lsGet('kk.kaysure', []), // kaydırma modunda geçen süre: [[baş, son], …] saniye
      sentenceUnderstood: SANLA, // kaydırma modu: cümle -> [1 anladım | -1 anlamadım, an, üst üste kaç kez anlaşıldı]
      notes: 'status = kelimenin son cevabı (kırmızı=öğrenemedim; yeşil ise toplam yeşil > toplam kırmızı → öğrendim, değilse kısmen). Aynı kelime birden çok bölümde geçiyorsa sayaçlar kelime başına toplanır, byDeck bölüm kırılımını verir. events[].ms = kart gösterildikten cevaba kadar geçen süre. events[].extraShown = cevap verilirken kartta Tatoeba ek cümlesi görünüyordu (yalnızca daha önce kırmızı basılmış kelimelerde gösterilir). events[].weight = 3: öğrenilmiş (yeşil) kelime unutulup kırmızıya basıldı, kırmızı sayaçlarına 3 olarak eklendi; summary.redPresses basış sayısıdır, words[].red ve decks[].redPresses ağırlıklı toplamdır. events[].source = basışın kaynağı (yoksa eski kayıt, bilinmiyor); events[].sentence = cevaplanırken ön yüzde görünen cümlenin özeti, metni sentences içinde; events[].sentenceHidden = hidden: cümle gizliydi, opened: gizliydi ama açıldı; events[].picked = çeviri testinde seçilen yanlış şık (boş metin = Bilmiyorum).',
      summary: {
        words: WORDS.size, cards: CARD.size, learned: tot.g, partial: tot.y, notLearned: tot.r, new: tot.n,
        greenPresses: evs.filter(function (e) { return e.res; }).length,
        redPresses: evs.filter(function (e) { return !e.res; }).length,
        firstActivity: evs.length ? iso(evs[0].t) : null,
        lastActivity: evs.length ? iso(evs[evs.length - 1].t) : null,
        byDay: days
      },
      decks: DECKS.map(function (d) {
        var c = deckCounts(d);
        return { id: d.id, title: rawT(d), cards: d.cards.length, learned: c.g, partial: c.y, notLearned: c.r, new: c.n, greenPresses: c.pg, redPresses: c.pr };
      }),
      words: words,
      events: evs.map(function (ev) {
        var slash = ev.ck.indexOf('/'), gk = ev.ck.slice(slash + 1), d = deckById(liveDeckId(ev.ck.slice(0, slash), gk)), bar = gk.indexOf('|');
        var o = { at: iso(ev.t), deck: d ? rawT(d) : ev.ck.slice(0, slash), word: gk.slice(0, bar), reading: gk.slice(bar + 1), result: ev.res ? 'green' : 'red', ms: ev.ms, extraShown: !!ev.x };
        if (ev.w > 1) o.weight = ev.w;
        if (ev.src) o.source = SRC[ev.src] || ev.src;
        if (ev.sent) o.sentence = ev.sent;
        if (ev.hid) o.sentenceHidden = ev.hid === 2 ? 'opened' : 'hidden';
        if (typeof ev.pick === 'string') o.picked = ev.pick;
        return o;
      }),
      sentences: sentenceTexts(evs),
      furiganaFixes: FIXES
    };
  }
  function downloadJSON() {
    var data = JSON.stringify(buildExport(), null, 2);
    var name = 'kanji-kartlari-' + new Date().toISOString().slice(0, 10) + '.json';
    // telefonda paylaşım menüsü (Dosyalar'a kaydet, AirDrop, mesaj…); ana ekran uygulamasında indirme bağlantısı takılabiliyor
    var file = typeof File === 'function' ? new File([data], name, { type: 'application/json' }) : null;
    if (file && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).then(function () { fileSaved(); toast('JSON paylaşıldı'); }, function (e) {
        if (!e || e.name !== 'AbortError') saveBlob(data, name);
      });
      return;
    }
    saveBlob(data, name);
  }
  function saveBlob(data, name) {
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = name; document.body.appendChild(a); a.click(); a.remove();
      fileSaved(); toast('JSON indirildi');
    } catch (e) { showJson(data); }
  }
  function showJson(data) {
    var el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML = '<div class="panel" role="dialog" aria-label="JSON verisi"><strong>JSON verisi</strong><p class="sub">Bu görünümde dosya indirilemedi. Metni kopyalayıp bir .json dosyasına yapıştırabilirsin.</p><textarea id="json-text" readonly></textarea><div class="actions" style="margin:0"><button class="btn primary" id="json-copy">Kopyala</button><button class="btn" id="json-close">Kapat</button></div></div>';
    document.body.appendChild(el);
    var ta = el.querySelector('#json-text'); ta.value = data;
    el.querySelector('#json-close').addEventListener('click', function () { el.remove(); });
    el.addEventListener('click', function (e) { if (e.target === el) el.remove(); });
    el.querySelector('#json-copy').addEventListener('click', function () {
      var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(data) : Promise.reject();
      p.then(function () { toast('Kopyalandı'); }, function () { ta.focus(); ta.select(); toast('Metin seçildi, kopyalayabilirsin'); });
    });
  }

  // ---------- kayıt penceresi: bulut (bulut.js) ve dosya ----------
  function fileSaved() { lsSet('kk.indirme', Date.now()); if (saveDlg) drawSave(); }
  function ago(t) {
    var m = Math.round((Date.now() - t) / 60000);
    return m < 1 ? 'az önce' : m < 60 ? m + ' dakika önce' : m < 1440 ? Math.round(m / 60) + ' saat önce' : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  }
  function cloudText(d) {
    if (!d.eposta) return 'Yalnız bu cihazda';
    if (d.bitti) return 'Bulut oturumu kapandı · yeniden gir';
    if (d.calisiyor) return 'Buluta kaydediliyor…';
    if (d.hata) return 'Buluta kaydedilemedi · bu cihazda duruyor';
    if (d.bekliyor) return 'Birazdan buluta kaydedilecek';
    return d.saat ? 'Bulutta · ' + ago(d.saat) : 'Bulut bekleniyor';
  }
  function saveLine() {
    var el = document.getElementById('save-line'), d = KKBulut.durum; if (!el) return;
    el.textContent = cloudText(d).replace(/^./, function (c) { return c.toLocaleLowerCase('tr'); });
    document.getElementById('save-btn').className = 'rbtn' + (!d.eposta ? '' : d.bitti || d.hata ? ' bad' : ' ok'); // simgedeki nokta
  }
  var saveDlg = null, saveMail = '', saveMsg = '';
  function openSave() {
    if (saveDlg) return;
    saveDlg = document.createElement('dialog');
    saveDlg.className = 'save'; saveDlg.setAttribute('aria-labelledby', 'save-h');
    saveDlg.innerHTML = '<div class="hd"><h2 id="save-h">Kayıt</h2><button class="iconbtn" id="save-x" aria-label="Kapat">✕</button></div>' +
      '<section id="save-cloud"></section>' +
      '<section><h3>Dosya</h3><p>Hesap gerektirmez. İndirdiğin dosya sende kalır; yükleyince eksik basışlar eklenir, var olanlar silinmez.</p>' +
      '<div class="acts"><button class="btn" id="dl">JSON indir</button><input type="file" id="ul-file" class="vh"><label class="btn" for="ul-file">JSON yükle</label></div>' +
      '<p class="sub" id="save-file"></p></section>';
    document.body.appendChild(saveDlg);
    saveMsg = ''; saveMail = '';
    saveDlg.addEventListener('close', function () { saveDlg.remove(); saveDlg = null; });
    saveDlg.addEventListener('click', function (e) { if (e.target === saveDlg) saveDlg.close(); });
    saveDlg.querySelector('#save-x').addEventListener('click', function () { saveDlg.close(); });
    saveDlg.querySelector('#dl').addEventListener('click', downloadJSON);
    var ul = saveDlg.querySelector('#ul-file');
    ul.addEventListener('change', function () { if (ul.files[0]) importFile(ul.files[0]); ul.value = ''; if (saveDlg) saveDlg.close(); });
    drawSave(); saveDlg.showModal();
  }
  function saveTry(btn, fn) {
    saveMsg = ''; btn.disabled = true;
    fn().then(function () { drawSave(true); }, function (e) { saveMsg = e.message; drawSave(true); });
  }
  // form yazılırken eşitleme haberi gelirse kutu yeniden çizilmez (force: adım değişti)
  function drawSave(force) {
    if (!saveDlg) return;
    var t = lsGet('kk.indirme', 0), box = saveDlg.querySelector('#save-cloud'), d = KKBulut.durum;
    saveDlg.querySelector('#save-file').textContent = t ? 'Son indirme: ' + ago(t) : 'Bu cihazdan henüz dosya indirilmedi.';
    if (!force && box.querySelector('form')) return;
    var h = '<h3>Bulut</h3>', inn = d.eposta && !d.bitti;
    if (inn) h += '<p><b>' + esc(d.eposta) + '</b></p><p id="save-state">' + esc(d.hata || cloudText(d)) + '</p>' +
      '<p class="sub">Çalıştıkça kendiliğinden kaydedilir. Aynı hesapla girdiğin cihazlarda sürer; Kanji Kare ve Kanji Bağlantı da bu kaydı okur.</p>' +
      '<div class="acts"><button class="btn primary" id="save-now"' + (d.calisiyor ? ' disabled' : '') + '>Şimdi kaydet</button><button class="btn" id="save-out">Çıkış yap</button></div>';
    else if (saveMail) h += '<p><b>' + esc(saveMail) + '</b> adresine altı haneli bir kod gönderildi. Gelmediyse istenmeyen klasörüne bak.</p>' +
      '<form><input id="save-in" inputmode="numeric" autocomplete="one-time-code" maxlength="9" required aria-label="Altı haneli kod" placeholder="000000"><button class="btn primary">Gir</button></form>' +
      '<div class="acts"><button class="btn" id="save-back">Başka adres ya da yeni kod</button></div>';
    else h += (d.bitti ? '<p>Oturumun kapanmış. Bu cihazdaki kaydın duruyor; yeniden girince eşitlenir.</p>' : '<p>doomreader hesabınla gir: ilerlemen buluta da kaydedilir, öteki cihazlarında ve oyunlarda dosya yüklemeden sürer. Bu cihazdaki kayıt silinmez, buluttakiyle birleşir.</p>') +
      '<form><input id="save-in" type="email" autocomplete="email" maxlength="254" required aria-label="E-posta" placeholder="e-posta adresin" value="' + esc(d.eposta) + '"><button class="btn primary">Kod gönder</button></form>' +
      '<p class="sub">Şifre yok; e-postana kod gelir. Kodu Resend gönderir, adresinin kendisi sunucuda saklanmaz.</p>';
    h += '<p class="err" role="alert">' + esc(saveMsg) + '</p>';
    box.innerHTML = h;
    var q = function (s) { return box.querySelector(s); }, f = q('form'), inp = q('#save-in');
    if (f && force) inp.focus();
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = inp.value.trim(), b = f.querySelector('button');
      if (!saveMail) { saveTry(b, function () { return KKBulut.kodIste(v).then(function () { saveMail = v.toLowerCase(); }); }); return; }
      var son = KKBulut.onceki();
      if (son && son !== saveMail && cur.e.length + sessions.size && !confirm('Bu cihaz daha önce ' + son + ' hesabına bağlıydı. Buradaki ilerleme ' + saveMail + ' hesabına da eklensin mi?')) return;
      saveTry(b, function () { return KKBulut.gir(saveMail, v).then(function () { saveMail = ''; }, function (e) { if (KKBulut.durum.eposta && !KKBulut.durum.bitti) saveMail = ''; throw e; }); });
    });
    if (q('#save-back')) q('#save-back').addEventListener('click', function () { saveMail = ''; saveMsg = ''; drawSave(true); });
    if (q('#save-now')) q('#save-now').addEventListener('click', function (e) { flushNow(); saveTry(e.currentTarget, KKBulut.esitle); });
    if (q('#save-out')) q('#save-out').addEventListener('click', function (e) { flushNow(); saveTry(e.currentTarget, KKBulut.cik); });
  }
  document.addEventListener('kk:bulut', function () { saveLine(); drawSave(); });

  // Kanji Kare'den gelen bağlantı (#deste=kare…) desteyi doğrudan açar
  (function () {
    var m = location.hash.match(/^#deste=(kare\w+)$/), d = m && deckById(m[1]);
    if (m) history.replaceState(null, '', location.pathname + location.search);
    if (d) view = { name: 'deck', deck: d };
  })();
  recompute();
  render();
  initStore();
  zorBasla(view.name === 'home' ? null : view);
})();
