# 漢字の授業 Kartları

Kanji kelime kartları. Her basış tarayıcıda saklanır; internetsiz de çalışır.

**İki görünüm** (Ayarlar, `prefs.gorunum`): *Klasik* uygulamanın ilk hâli, *Sade* tek işe odaklı siyah beyaz görünüm (`js/sade.js`, `sade.css`).
Renk (`prefs.tema`): otomatik, açık, koyu. Yeni kullanıcı Sade ile, eskiden beri kullanan Klasik ile açar.

**Tanıtım yolculuğu** (`js/yol.js`, ekranları `js/tanitim.js`): ilk kez açan, düzeyini seçer ve yalnız o desteyle başlar; 20 kart cevaplanan her gün
bir özellik açılır (14 adım). Ayarlar'daki "Tanıtımı baştan başlat" hiçbir kaydı silmez: yalnız `kk.yol` yazılır, henüz açılmamış ayarlar geçici
olarak örtülür; "Her şeyi aç" hepsini geri getirir.

**Cevaptan önce cümleleri gör** (`prefs.scrollGate`: `false`, `true`, `'dokun'`): kapalı, kaydırarak ya da dokunarak. Dokunarak'ta kelime kartının arkasında
cümleler tek tek gelir (sol kenar geri); ilk `CUMLE_ZORUNLU` cümle görülmeden cevap düğmeleri çıkmaz. Yazmada bu seçenek kaydırarak gibi çalışır.

**Günün kelimesi** (Sade, `prefs.gunKelime`, `kk.gunkel`): günde bir kez, günün kartlarından önce, en çok ✗ alan kırmızı kelime; bütün cümleleri dokunarak geçilir.
Her parça kendi sayfasındadır (kelime, cümle, çevirisi, …, tavşan deliği, cevap); sayfalar kaymaz, sığmayan küçülür (`gunSigdir`).
Her `CUMLE_ZORUNLU` cümlede yer kaydedilir. Güne Fukushū ile başlama açıksa Fukushū önce gelir. Yarım kalan oturuma ve tur sayılarına karışmaz.

**Bugün** (`js/plan.js`): Sade'nin tek Başla düğmesi önce vakti gelen tekrarları (en çok 12), sonra kalınan destenin yeni kelimelerini getirir.
**Yarım kalan oturum** aynı gün kaldığı karttan sürer (`kk.oturum`, `kk.oturumyer`); Geri tuşu bekletir, ✕ bitirir.

**Kayıt.** Asıl kayıt tarayıcıdadır (`kk.*`). Sağ üstteki bulut düğmesinden doomreader hesabına girilirse bir kopyası buluta da yazılır ve aynı
hesaba girilen cihazlar birleşir; eşitleme basış silmez (`bulut.js`, testi `tools/kare-test/bulut.test.js`). Hesapsız yol: JSON indir / JSON yükle.
Kaydırma cevapları (`kk.sanla`) ayrı istekle gider; sunucu bu alanı reddederse yalnız onlar cihazda kalır, bir gün sonra yeniden denenir.
Ayarlar (`kk.prefs`) ve süren oyunlar cihazda kalır. Okunamayan kayıt silinmez, `kk.bozuk.*` altına ayrılır.

**Adaptif furigana** (Ayarlar, `prefs.adapt`): yeşil kelimelerin ve ✗ sayısı ✓ sayısını en az `HARD_D` geçenlerin okunuşu cümlelerde gizlenir.
Kelimeye dokununca okunuşu açılır ve ✗ eklenir (yeşilse `FORGOT_W`, değilse 1); tekrar dokununca geri alınır. Kartlardaki ✓/✗ satırı gizlenir.
Cümledeki kelimeleri kartlarla `furigana.js` eşleştirir (testi `tools/kare-test/furigana.test.js`).

**Yazma** (`yazma.js`): cevap hafızadan, Japonca klavyeyle yazılır. 1–2 yeşilde okunuşu, 3 ve üstünde Türkçesinden ve boşluklu cümleden Japoncası sorulur;
kelime kırmızıya dönse de zorluk yeşil sayısına göre kalır. Yazarak bilmek Fukushū beklemesini iki adım uzatır, çeviri testindeki ✓ uzatmaz.

**Bildiğini işaretleme** (知, kaydırma modunun arka yüzünde): açıkken cümlede dokunulan kelimeye ✗ yerine ✓ eklenir; ikinci dokunuş geri alır.

**Adaptif çeviri** (Ayarlar, `prefs.trAdapt`): büyük ihtimalle bilinen cümlenin çevirisi yerine "Çeviri" düğmesi çıkar (`bilinenCumle`): kaydırmada son cevabı ✓
olanlar; cevapsızsa bütün kelimeleri yeşil, beklemesi geçmemiş ve kartlarda olmayan kanjisi kalmamış olanlar.

**Fukushū** (`fukushu.js`): 20'lik dilimin 10'u en çok yanlış yapılan, 5'i bekleme süresi en çok geçen, 5'i rastgele kelime. Uygulama açılınca günün
3 turu bitmemişse Fukushū kendiliğinden başlar ve bitmeden çıkılmaz (Ayarlar, `prefs.fkZor`).

**Telefona kurmak için** sayfayı aç:
- iPhone (Safari): Paylaş → Ana Ekrana Ekle
- Android (Chrome): ⋮ → Uygulamayı yükle

**Kanji Bağlantı oyunu** artık burada değil: ana sayfadaki bağlantı https://doomreader.com/oyunlar/baglanti/ adresini açar.

**Kanji Kare oyunu** `kare/` klasöründe: 5×5 tahtada bota karşı ya da botsuz. Süreli mod 3 dakika, sıralı mod iki tarafa `TUR` hamle.
Kendi karene (çapraz dahil) değen kareler görülür ve yazılabilir. Kelimenin her kanjisi 1 güç, sözlükte en çok `NADIR` kelimede geçen kanjisi
varsa +1; bir karede gücü çok olan kareyi alır, eşitlikte kare boşa düşer, kendi karene yazmak onu güçlendirir. Bir kelime aynı karede ikinci
kez kullanılamaz. Kelimeler bütün destelerden, "Sınav için" açıksa sınav listesinden gelir. Tahta ve botun kelimeleri kart renklerine göre
seçilir; renkler her oyunun başında kayıttan okunur, oyun kart kaydına yazmaz. Kaçırılan üç kelime (`kare-geri` anahtarı) sonraki oyunun
tahtasına gelir, yazılırsa +`GERI_GUC`; `GERI_HAK` oyunda yazılmayan bırakılır. Oyun sonunda analiz: kaçırılan, botun ve oyuncunun kelimeleri;
"Deste oluştur" kaçırılanları ve botunkileri ana sayfadaki "Kanji Kare" klasörüne deste olarak koyar (`kk.karedecks`, JSON indir/yükle ile taşınır).
"Cümleler": çizilen kanjinin geçtiği cümleler, kırmızı ve sarı kelimeler önce (`banka.js`; `cizim.js` doomreader'daki Kanji Bağlantı'nın aynısı; `kanji-kalip.bin` ona ek olarak bu sözlüğün eksik kanjilerini de içerir).
Telefonda gömülü klavye (`klavye.js`): kolay, botsuz ve odada çizim, kana, QWERTY ya da telefonun klavyesi; ortada çizim ve kana; zorda yalnız çizim (`arayuz.js`: `TUSLAR`). Boyu duraklatma ekranından seçilir (`TUSBOY`).
Yalnız kanjisi çizilen kelime kabul edilir (食 → 食べる). Bilgisayarda klavye her seviyede açıktır.
Sınav kelimeleri seçeneği: yalnız Kanji in Context destelerinin (`data/exam.js`) sınav kelimeleri; ✓ sayısı ✗ sayısından en az `BILINEN` fazla olanlar yazılmaz, bot da yazmaz; cümle bankası da yalnız bu kelimelerin sınav destelerindeki cümlelerini gösterir.

Ayarlar `kare/oyun.js` içinde: `SEVIYE`, `KOTA`, `KOLAY`, `TUR`, `NADIR`, `KOSE`. Süren oyun `kare-oyun` anahtarında saklanır. Test: `node --test tools/kare-test/*.test.js`
`kare/sozluk.js` ve `kare/cumleler.js` üretilir; desteler ya da sınav listesi değişince: `node tools/build_kare.js`

**Kaydırma modu** (ana sayfada "Kaydır", destelerde "Cümleleri kaydır"): rastgele cümleler tam ekran, yukarı kaydırılır ya da dokunarak geçilir
(sol kenar geri; ayar `prefs.swTap`, kapalıyken dokunmak çevirir). Kartın arkası: kelimeler ve ortak kanjili kelimeler. ✓ anladım: cümle 30 gün çıkmaz, her yeniden anlaşılışta süre ikiye katlanır; ✗ anlamadım:
2 gün sonra öncelikle döner; ★ Beğendiklerim'e ekler. Kelimelerin rengi değişmez. Cevaplar `kk.sanla` içinde, JSON'da `sentenceUnderstood`.
Ana sayfadan girince önce konu seçilir (`data/konular.js`, elle etiketlendi; yeni cümleler için `node tools/konu_eksik.js`). 縦 düğmesi cümleyi dikey yazar.
Geçen süre günlük süreye eklenir (ayar `prefs.swSure`): `kk.kaysure`, JSON'da `swipeTime`; buluta gitmez.

**Çeviri testi** (destelerde ve すべての文 içinde): kelimenin Türkçe ya da İngilizce çevirisi beş şıktan seçilir. Şıklar
`tools/quiz/*.txt` dosyalarında; şimdilik 60–70. desteler dolu. Değişiklikten sonra: `node tools/build_quiz.js`

**Kayıt biçimi** ("JSON yükle" bunu okur; başka uygulamalar da aynı biçimde dosya üretebilir). Yeterli en küçük dosya:

```json
{ "events": [{ "at": "2026-12-27T10:00:00.000Z", "word": "会社", "reading": "かいしゃ", "result": "green", "ms": 3200, "source": "oyun" }] }
```

- `result`: `green` ya da `red`. Yüklenen her basış ✓/✗ sayılarına girer. Aynı an + aynı kelime ikinci kez yüklenmez.
- `source`: basışın kaynağı. Bu uygulama `kart`, `cümle fukushū`, `cümlede dokunma`, `okunuşu yazma`, `Türkçeden yazma`, `çeviri testi (Türkçe)` ve
  `çeviri testi (İngilizce)` yazar; başka uygulama kendi adını yazabilir (`oyun`, `okuma`…). Yoksa kaynak bilinmiyordur.
- `sentence`: o an ön yüzde görünen cümlenin özeti (`js/araclar.js` içinde `hashOf`); metni dosyadaki `sentences` içinde.
- `sentenceHidden`: `hidden` cümle gizliydi, `opened` gizliydi ama açıldı.
- `picked`: çeviri testinde seçilen yanlış şık; boş metin "Bilmiyorum".

Ek örnek cümleler [Tatoeba](https://tatoeba.org)'dan (CC BY 2.0 FR).

Kanji çizgileri [KanjiVG](https://kanjivg.tagaini.net)'den (© Ulrich Apel, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.tr));
çizim tanımanın kalıp dosyası `kare/kanji-kalip.bin` de aynı lisansladır (`tools/build_kalip.js` üretir).
Furiganayı kanji kanji bölen `okunus.js`'i `tools/build_okunus.js` üretir.

## Kod

Derleme adımı yok; tarayıcı `js/` içindeki modülleri doğrudan yükler. Giriş `js/ana.js`. Ekranlar `EKRANLAR` tablosuna kendilerini yazar
(`js/ekran.js`): ne çizileceği, hangi veri dosyasını beklediği, tuşları ve Geri davranışı. Kayda yalnız `js/depo.js` ve `js/kayit.js` dokunur.

| Değişen | Çalıştır |
|---|---|
| Uygulamaya giren herhangi bir dosya (`js/`, `*.css`, `index.html`, `kare/`, `data/v/`) | `node tools/build_sw.mjs` |
| `data/decks.js`, `extra.js`, `quiz.js`, `konular.js` | `node tools/build_veri.mjs`, sonra `node tools/build_sw.mjs` |

Unutulursa `surum.test.js` kalır. Telefonlar yeni sürümü arkada bütün hâlde indirir, sonraki açılışta ona geçer (`sw.js`, `js/guncelle.js`).

Testler (ikinci satır Playwright ister):

```
node --test tools/kare-test/*.test.js
node --test tools/ekran-test/*.test.js
```

İkincisi bütün ekranları iki görünümde beş telefon boyunda açar (taşma, kesilen yazı, dokunma alanı), akışları ve sürüm geçişini dener.
`node tools/ekran-test/hiz.js` hızı ölçer, `node tools/ekran-test/resim.js cikti.png sade` ekranların görüntüsünü çeker,
`node tools/ekran-test/karsilastir.js <eski sürümün klasörü>` klasik görünümü eski sürümle karşılaştırır.
