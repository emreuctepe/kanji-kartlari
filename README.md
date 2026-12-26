# 漢字の授業 Kartları

Kanji kelime kartları. Her basış tarayıcıda saklanır; internetsiz de çalışır.

**Telefona kurmak için** sayfayı aç:
- iPhone (Safari): Paylaş → Ana Ekrana Ekle
- Android (Chrome): ⋮ → Uygulamayı yükle

**Kanji Bağlantı oyunu** `oyun/` klasöründe: kelimeleri ortak kanjiyle birbirine bağla. Yalnızca sınav kelimelerini
(`data/exam.js`) kullanır. İpucu, çalışma kartı görünümünde bir pencerede açılır ve basamaklıdır: boşluklu ders cümlesi → Türkçesi → ilk hece → okunuş → cevap. Cevabı
gösterilen kelime 6 kelime sonra yeniden sorulur. Puan: kelime 10, her ek bağlantı +5, her ipucu basamağı −2, tekrarda
hatırlanan kelime 6 (`oyun/oyun.js` içinde `PUAN`). Test: `node --test tools/oyun-test/*.test.js`

**Çeviri testi** (destelerde ve すべての文 içinde): kelimenin Türkçe ya da İngilizce çevirisi beş şıktan seçilir. Şıklar
`tools/quiz/*.txt` dosyalarında; şimdilik 60–70. desteler dolu. Değişiklikten sonra: `node tools/build_quiz.js`

Ek örnek cümleler [Tatoeba](https://tatoeba.org)'dan (CC BY 2.0 FR).
