# Proje analizi: hız, telefon, mimari, tanıtım

1 Ocak 2027, `ee6fa04` sürümü. Bu aşamada uygulama koduna dokunulmadı; burada yalnız bulgular ve öneri var.
**Sonradan uygulandı; sonuç en altta: [Uygulandı](#uygulandı).**

## Sonuç

- **Yavaşlığın sebebi dil ya da kütüphane eksikliği değil.** Uygulama her açılışta bütün veriyi yüklüyor, uzun listeleri tek seferde çiziyor.
  Aynı JavaScript ile, liste parça parça çizilince en yavaş ekran 7,6 saniyeden 0,26 saniyeye indi (depo dışındaki deneme kopyasında ölçüldü).
- **Baştan yazmayı önermiyorum.** Öneri: aynı dil, parçalara bölünmüş kod, parça parça yüklenen veri, otomatik telefon testleri. Görünüm aynı kalır.
- **Önce düzeltilmesi gereken bir veri riski var:** kayıt okunamaz hâle gelirse uygulama ilk basışta onun üstüne yazıyor (bkz. Dayanıklılık 1).

## Nasıl ölçüldü

Chromium'da telefon benzetimi; işlemci 4 kat yavaşlatıldı (orta hızda telefon), bazı ölçümler 6 kat (yavaş telefon). Dosyalar GitHub Pages gibi gzip ile
sunuldu. Çalışma kaydı üretildi: 0, 2.000, 10.000 ve 25.000 basış. Ekranlar 280, 320, 360, 390 px genişlikte, yan çevrilmiş 844×390'da ve büyütülmüş yazıyla gezildi.

**Sınır:** gerçek iPhone'da ve Safari'de denenmedi. Süreler telefondan telefona değişir; önemli olan aralarındaki oran.
Mevcut 41 birim testi geçiyor, ama hepsi yan modüller için; `app.js`'i ve ekranları sınayan test yok.

## Hız

| Ne | Süre | Neden |
| --- | --- | --- |
| "Tüm kelimeler"i açmak | 7,6–8,8 sn | 6.249 satır, 62 bin öğe tek seferde çiziliyor (`renderDeck`, app.js:1588) |
| İlk ziyaret, yavaş 4G | 8,1 sn boş ekran | 1,25 MB (gzip) inip çalışmadan hiçbir şey çizilmiyor |
| İlk ziyaret, iyi 4G | 2,2 sn | aynı |
| "Tüm cümleler"den geri dönmek | 2,1–2,7 sn | 27 bin öğe siliniyor (`fillSents`, app.js:1745) |
| "Tüm cümleler"i açmak | 1,0–1,4 sn | aynı liste |
| İkinci açılış, 10.000 basış | 0,9 sn (yavaş telefonda 1,6) | model her açılışta baştan kuruluyor |
| Bir kartı cevaplamak | 19 → 41 → 114 → 252 ms | 0 → 2.000 → 10.000 → 25.000 basış; çalıştıkça yavaşlıyor |

Sebepler, etkisine göre:

1. **Uzun listeler bütün hâlde çiziliyor.** Denemede 60'arlı parça: 7,6 → 0,26 sn. Tek satır CSS (`content-visibility`) bile 1,2 sn'ye indirdi.
2. **Bütün veri açılışta yükleniyor.** `data/decks.js` 2,9 MB. Ana sayfaya yeten dizin (deste adları ve kelime listesi) yaklaşık 100 KB gzip;
   bir destenin kendisi ortanca 4,5 KB.
3. **Dilbilgisi uygulaması desteleri her açılışta hesaplanıyor** (app.js:134–180): 12 kalıp 5.300 cümlede aranıyor. Uygulama kodunun açılış süresinin yaklaşık %40'ı
   (240–350 ms). Sonuç hep aynı; önceden üretilebilir.
4. **Her basışta bütün geçmiş baştan işleniyor.** `record` → `recompute` bütün basışları sıralayıp sayıyor (app.js:469), `localSave` bütün oturumları okuyup yeniden yazıyor (app.js:526).
5. **Yazı tipi dosyası ilk çizimi bekletiyor** (index.html:18). Google Fonts 4 sn gecikince ekran 4,2 sn boş kaldı.
6. **İlk ziyarette her şey iki kez iniyor:** önce sayfa, sonra service worker. 49 istek, 3,7 MB; Kanji Kare hiç açılmasa da onun 1,2 MB'ı dahil.
7. **Her yeni sürümde paketin tamamı (yaklaşık 2,4 MB) yeniden iniyor.** Önbellek sürümü 80'e gelmiş; yalnız 1 Ocak'ta beş kez artmış.
8. Ana sayfa açılışta iki kez çiziliyor; Fukushū kilidi açıksa üçüncü çizim kart ekranı (app.js:2628–2631).

## Telefon ekranı

| Sorun | Nerede | Ölçü |
| --- | --- | --- |
| Günlük satırı taşıyor, sayfa yana kayıyor, daraltma düğmesi ekran dışında | ana sayfa | 320 px'te hep; 25 günlük seri ve 125 dakikayla 360 px'te 30, 375 px'te 15 px |
| Sağdaki yuvarlak düğmeler kelime düğmelerinin üstünde; altta kalan kelimeye basılamıyor | kaydırma modunun arka yüzü | 320, 360 ve 390 px'te, yan çevrilince de |
| Ayarların açıklaması görünmüyor: yalnız fareyle üstüne gelince çıkan `title` içinde | ayarlar | 22 kutunun 20'si |
| Telefonun Geri tuşu uygulamadan çıkarıyor, oturumun sırası kayboluyor (basışlar durur) | bütün ekranlar | adres geçmişi hiç kullanılmıyor |
| Dokunma alanları küçük (önerilen en az 44 px) | ☆ 24×21 · cümle bağlantısı 23 · ayar satırı 22 · gün kutusu 22×22 · ✕ 33×34 · ← 80×32 | 390 px |
| Başlık üç satıra bölünüyor ("Geri al") | çeviri testi, 320 px ve büyük yazı | |
| Çok küçük yazı, 320 px'te "Öğrenem…" diye kesiliyor | özet sayıları | 9,3 px |
| Hedef seçicisi 12 px: iPhone dokununca sayfayı yakınlaştırabilir | ana sayfa | iPhone'da denenmedi |
| Klavye sekmeleri sıkışıyor | Kanji Kare, 320 px ve altı | |

Kaydırma modundaki düğmelerin yazının üstünde durması bilinçli bir karardı; ön yüzde sorun yok. Öneri yalnız arka yüzde sağda boşluk bırakmak.

İyi durumda olanlar: kart, yazma, kayıt penceresi, konu seçimi ve Kanji Kare (yan çevrilmiş ekran dahil). Gezilen ekranların hiçbirinde JavaScript hatası çıkmadı.

## Dayanıklılık

Beşi de denendi ve oluştu:

1. **Bozuk kaydın üstüne yazılıyor.** `lsGet` okuyamadığı kaydı boş sayıyor (app.js:340), ilk basış da boş kaydı yazıyor. Kayıt bilerek yarım bırakıldı: 14.762 karakter, bir basıştan sonra 92.
   Nadir, ama olursa buluta girilmemiş cihazda geçmiş gider. Çözüm: okunamayan kaydı ayrı anahtara kopyala, kullanıcıya söyle.
2. **Veri dosyası inmezse ekran bomboş kalıyor.** Mesaj da "yeniden dene" düğmesi de yok.
3. **Yarıda kalan güncelleme sürümleri karıştırıyor.** `app.js` yeni, `decks.js` eski çalıştı; dosyalar önbellekte tek tek yenileniyor (sw.js).
4. **Geri tuşu ya da telefonun sekmeyi kapatması oturumu bitiriyor.** Yalnız zorunlu Fukushū kaldığı yeri hatırlıyor.
5. **Yeni kullanıcı kilitleniyor.** İlk 21 karttan sonra uygulama yeniden açılınca 3 tur (60 kart) Fukushū başladı ve çıkışı 🔒. Ayar varsayılan olarak açık.

## Mimari

- `app.js` tek kapanış içinde 2.632 satır, 208 üst düzey işlev. Veri, istatistik, kayıt ve 11 ekran iç içe; biri değişince öbürünün bozulmadığını gösteren test yok.
- Her ekran bütünüyle metin olarak kurulup yeniden basılıyor; 132 satırda olay bağlama var.
- Bir ayar dört yerde tanımlı: varsayılan, HTML, dinleyici, kullanım. Yeni ayar eklemek kolayca eksik kalıyor; tanıtım için de tek liste gerekiyor.
- `kk.*` kayıtlarını `app.js`, `bulut.js` ve `kare/` ayrı ayrı okuyup yazıyor; biçimi koruyan tek yer yok.
- Haftalık görev planı, günlük en az 60 dakika ve gezi tarihi kodun içinde (app.js:344, 1136–1150, 1501). Başkası açınca da bunları görüyor.
- `data/progress.js` (eski bir cihazdan taşınan kayıt) her ziyaretçiye iniyor; işi bittiyse kaldırılmalı.
- Ölü kod: `storageNote`, `.toolbar`, `.legend`, `.setio`, `.fonts`, `.tasks-note`; üç "GEÇİCİ" CSS bloğu kalıcılaşmış.

İyi olanlar: yan modüller (`fukushu.js`, `furigana.js`, `yazma.js`, `bulut.js`) küçük, saf ve testli. Bulut birleştirmesi basış silmiyor. Bunlar olduğu gibi kalmalı.

### Dil ve kütüphane

| Seçenek | Hıza etkisi | Risk | Görüş |
| --- | --- | --- | --- |
| Aynı dil, ES modülleri, parça parça veri | asıl kazanç burada | düşük; adım adım, her adım testli | **öneri** |
| Svelte ya da Preact'e geçmek | tek başına yok; aynı veri yine iner | 2.600 satır ve 11 ekran yeniden yazılır | gerek yok |
| Flutter ya da yerel uygulama | açılışı hızlandırabilir | her şey baştan; web adresi ve hızlı yayın değişir | yalnız mağazaya girmek istenirse |

### Hedef yapı

```
data/dizin.js            açılışta inen tek veri, yaklaşık 100 KB gzip (tools/ üretir)
data/deste/<id>.js       deste açılınca iner
kayit.js                 kk.* kayıtlarının tek sahibi; kartlar, oyun ve bulut bunu kullanır
istatistik.js            basış geldikçe yalnız o kelimeyi günceller
ayarlar.js               her ayar tek satır: ad, varsayılan, açıklama, hangi gün açılır
ekran/*.js               her ekran ayrı dosya
sw.js                    yeni sürüm ayrı önbelleğe bütün hâlde iner, tamamlanınca geçilir; kare/ ilk açılışında iner
tools/ekran-test/        telefon boylarında ekran ve taşma testleri
```

Hedefler: orta hızda telefonda ikinci açılış 0,5 sn altı, yavaş 4G'de ilk ziyaret 2,5 sn altı, hiçbir düğme 0,3 sn'den uzun beklemez.

## Tanıtım yolculuğu

Yeni kullanıcının bugün gördüğü: 17 satırlık liste, 13'ünün başlığı Japonca, 23 ayar, "13 kayıp gün" ve kendisine ait olmayan haftalık görevler.

**Kural:** her çalışma gününün sonunda tek bir yeni konu açılır: bir ayar, bir mod ya da bir deste grubu. Takvim günü değil, çalışılan gün sayılır; ara veren bir şey kaçırmaz.
Açılan şey bir kartla tanıtılır: ne işe yarar, şimdi dene.

| Gün | Açılan |
| --- | --- |
| 1 | Seviye sorusu, tek deste, 10 kart: çevir, Öğrendim / Öğrenemedim, Geri al |
| 2 | Ayar: Ön yüzde cümle |
| 3 | Fukushū: öğrendiklerini tekrar |
| 4 | Ayar: Cümledeki kelimeye dokununca ✗ |
| 5 | Günlük hedef ve seri (10 dakikadan başlar) |
| 6 | Ayar: Cevabı beklet |
| 7 | İkinci deste grubu ve ★ Beğendiklerim |
| 8 | Kaydırma modu ve iki ayarı |
| 9 | Ayar: Bağlamda oku, Ön yüzdeki cümleyi değiştir |
| 10 | Yazma |
| 11 | Ayar: Adaptif furigana |
| 12 | Kanji Kare ve Kanji Bağlantı |
| 13 | Çeviri testi, ayar: Adaptif çeviri |
| 14 | Bütün desteler ve kalan ayarlar |

Baştan beri açık: cümle puntosu, Türkçe arayüz, çeviriler, kayıt ve bulut, "Her şeyi aç".

**Ayarlardaki tuş: "Tanıtımı baştan başlat".** Yalnız yeni bir anahtar yazar (`kk.yol`: başlangıç anı, açılanlar). Basışlar, desteler ve `kk.prefs` değişmez.
Tanıtım sürerken henüz açılmamış ayarlar yeni kullanıcıdaki gibi davranır; tanıtım bitince ya da "Her şeyi aç" denince kişinin kendi ayarları aynen geri gelir.
Bunu test güvenceye alır: tuştan önceki ve sonraki `kk.*` kayıtları `kk.yol` dışında birebir aynı olmalı.

## Öneriler

1. **Kelime arama.** Uygulama sözlük gibi kullanılıyor ama kelime araması yok; arama yalnız "Tüm cümleler"de. Ana sayfanın üstüne kanji, kana ve Türkçe arayan bir kutu.
2. **Tek "Çalış" düğmesi.** Ana sayfa bugün ne yapılacağını seçsin: önce tekrar, sonra sıradaki deste.
3. **Sesli okuma.** Hiç ses yok. Telefonların kendi Japonca sesi ücretsiz kullanılabilir.
4. **Seviye belirleme.** 20 kelimelik kısa test; bilinen kelimeler 6.249 "yeni"nin içinden çıksın.
5. **Kişisel olanları ayara taşımak.** Haftalık görevler ve hedef tarih düzenlenebilir olsun, boşsa görünmesin.
6. **Yedek hatırlatması.** Buluta girmemiş kullanıcıya haftada bir. Safari, ana ekrana eklenmemiş sitelerin kaydını uzun süre açılmayınca silebilir.
7. **Kaydırma cevaplarını buluta eklemek.** `kk.sanla` bugün yalnız cihazda kalıyor.
8. **Çevirilerdeki tireleri açıklamak** ("öğretmen-i"): ilk görüldüğünde tek cümle.

## Sıra

| Aşama | İş | Görünüm |
| --- | --- | --- |
| 0. Güvenlik ağı | Telefon boylarında ekran testleri, bugünkü görüntüler karşılaştırma için saklanır | değişmez |
| 1. Hızlı kazanç | Listeler parça parça, hazır dilbilgisi desteleri, yazı tipi bekletmesin, bozuk kayıt koruması, hata ekranı, Geri tuşu, taşmalar ve dokunma alanları | yalnız bozuk yerler düzelir |
| 2. Veri | Dizin ve deste dosyaları, tek seferde inen ve bütün hâlde değişen sürüm | değişmez |
| 3. Kod | `app.js` modüllere ayrılır, kayıt ve ayarlar tek yerde | değişmez |
| 4. Tanıtım | Yolculuk ve ayarlardaki tuş | yeni kullanıcıda sade ana sayfa |
| 5. Öneriler | Arama, tek Çalış düğmesi, ses… | seçilenler |

## Karar bekleyenler (dördü de "evet")

1. Uygulamayı başkaları da kullanacak mı? Evetse haftalık görevler ve hedef tarih onlarda gizlenir.
2. Günde bir yenilik, 14 gün uygun mu? Bir "çalışma günü" kaç kart (öneri 20)?
3. Güne Fukushū ile başlama yeni kullanıcıda kapalı başlasın mı (öneri: evet, 14. günde tanıtılsın)?
4. Aşama 0 ve 1 ile başlanıyor mu?

## Uygulandı

| Ölçüm (işlemci 4 kat yavaş, 10.000 basış) | Önce | Sonra |
| --- | --- | --- |
| İlk ziyaret, yavaş 4G | 8,1 sn | 2,1 sn |
| İkinci açılış | 0,9 sn | 0,3 sn |
| Tüm kelimeler | 8 sn | 0,2 sn |
| Tüm cümleler, ilk açılış | | 0,5 sn |
| Cevap düğmesi | | 0,03 sn |

- **Telefon:** bütün ekranlar iki görünümde 280, 320, 360 ve 390 piksel genişlikte ve yan çevrilmiş ekranda otomatik denetleniyor.
- **Dayanıklılık:** okunamayan kayıt ayrılıyor, oturum kaldığı yerden sürüyor, Geri tuşu uygulamadan atmıyor, inmeyen dosyada yeniden deneme var,
  yeni sürüm ancak bütünüyle inince ve kart çalışılmıyorken geçiyor.
- **Görünüm:** Klasik duruyor; Sade (açık ve koyu) Ayarlar'dan seçiliyor.
- **Tanıtım:** 14 adım ve "Tanıtımı baştan başlat".
- **Öneriler:** sekizi de uygulandı. Haftalık görevler Ayarlar'dan açılıp kapanıyor ama içeriği hâlâ kodda (`js/gunluk.js`), düzenlenemiyor.

Denenmeyenler: gerçek bir iPhone; sunucunun kaydırma cevaplarını (`sanla`) kabul edip etmediği. Testler Chromium ile, sahte sunucuya karşı koşuyor.
