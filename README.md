# 漢字の授業 Kartları

Kanji kelime kartları. Her basış tarayıcıda saklanır; internetsiz de çalışır.

**Telefona kurmak için** sayfayı aç:
- iPhone (Safari): Paylaş → Ana Ekrana Ekle
- Android (Chrome): ⋮ → Uygulamayı yükle

**Kanji Bağlantı oyunu** `oyun/` klasöründe: kelimeleri ortak kanjiyle birbirine bağla. Yalnızca sınav kelimelerini
(`data/exam.js`) kullanır. İpucu, çalışma kartı görünümünde bir pencerede açılır ve basamaklıdır: boşluklu ders cümlesi → Türkçesi → ilk hece → okunuş → cevap. Cevabı
gösterilen kelime 6 kelime sonra yeniden sorulur. Puan: kelime 10, her ek bağlantı +5, her ipucu basamağı −2, tekrarda
hatırlanan kelime 6 (`oyun/oyun.js` içinde `PUAN`). Test: `node --test tools/oyun-test/*.test.js`

**Kanji Kare oyunu** `kare/` klasöründe: 5×5 tahtada 3 dakika, bota karşı ya da botsuz. Karedeki kanjiyi içeren bir kelime yazan kareyi alır;
yalnızca kendi karene (çapraz dahil) değen kareler alınabilir, bir kelime aynı karede ikinci kez kullanılamaz. Kelimeler bütün
destelerden, "Sınav için" açıksa sınav listesinden gelir. Tahtadaki kanjiler ve botun
kelimeleri kart renklerine göre seçilir; renkler her oyunun başında kayıttan yeniden okunur, oyun kayda yazmaz. Botun hızı
`kare/oyun.js` içinde `SEVIYE`, tahta oranları `KOTA`. Test: `node --test tools/kare-test/*.test.js`

**Kaydırma modu** (ana sayfada "Kaydır", destelerde "Cümleleri kaydır"): rastgele cümleler tam ekran, yukarı kaydırılır. Dokununca
arkası: kelimeler ve ortak kanjili kelimeler. Beğenilmeyen cümle bir daha çıkmaz, beğenilen ara sıra tekrar gelir, ★ Beğendiklerim'e
ekler; kelime basışı kaydedilmez. Oylar `kk.srate` içinde, JSON'da `sentenceRatings`.

**Çeviri testi** (destelerde ve すべての文 içinde): kelimenin Türkçe ya da İngilizce çevirisi beş şıktan seçilir. Şıklar
`tools/quiz/*.txt` dosyalarında; şimdilik 60–70. desteler dolu. Değişiklikten sonra: `node tools/build_quiz.js`

**Kayıt biçimi** ("JSON yükle" bunu okur; başka uygulamalar da aynı biçimde dosya üretebilir). Yeterli en küçük dosya:

```json
{ "events": [{ "at": "2026-12-27T10:00:00.000Z", "word": "会社", "reading": "かいしゃ", "result": "green", "ms": 3200, "source": "oyun" }] }
```

- `result`: `green` ya da `red`. Yüklenen her basış ✓/✗ sayılarına girer. Aynı an + aynı kelime ikinci kez yüklenmez.
- `source`: basışın kaynağı. Bu uygulama `kart`, `cümle fukushū`, `cümlede dokunma`, `çeviri testi (Türkçe)` ve
  `çeviri testi (İngilizce)` yazar; başka uygulama kendi adını yazabilir (`oyun`, `okuma`…). Yoksa kaynak bilinmiyordur.
- `sentence`: o an ön yüzde görünen cümlenin özeti (`app.js` içinde `hashOf`); metni dosyadaki `sentences` içinde.
- `sentenceHidden`: `hidden` cümle gizliydi, `opened` gizliydi ama açıldı.
- `picked`: çeviri testinde seçilen yanlış şık; boş metin "Bilmiyorum".

Ek örnek cümleler [Tatoeba](https://tatoeba.org)'dan (CC BY 2.0 FR).
