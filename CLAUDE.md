# 漢字の授業 Kartları

Konuşma dili Türkçe. Ne olduğu ve kayıt biçimi `README.md` içinde. Bu repo herkese açık: diğer projelerin iç yapısını
buraya yazma. `oyun/` eski kopyadır; oyunun aslı doomreader'da, geliştirme orada yapılır.

## Açık plan: ortak öğrenci günlüğü

> **Her yeni oturumda, ilk cevabında kullanıcıya bu planı bir iki cümleyle hatırlat** (nerede kalındığı ve sıradaki adım),
> sonra istediği işe geç. Kullanıcı bunu açıkça istedi. Kendisi başla demeden plana başlama. Adım bitince
> aşağıdaki "Durum"u iki repoda da güncelle; plan tamamlanınca ya da kullanıcı vazgeçince bu bölümü kaldır.

**Durum (27 Aralık 2026):** Tasarım önerildi, yazımına başlanmadı. Sıradaki: 1. adım.

**Amaç:** Kelime kartları (kanji-kartlari), Kanji Bağlantı oyunu ve ileride dergi (doomreader) aynı öğrenci günlüğüne
yazsın. Günlükten: oyunda "biliyor ama aklına gelmiyor" kelimelerden 3 kelimelik ipucu, öğrenmeye en yatkın kelimeler,
beceri başına seviye tahmini. Eski biçimlere uymak şart değil; kullanıcı iki projede de baştan değiştirmeye razı.

**İlke:** Her olay saklanır; durum, seviye ve ipucu seçimi saklanmaz, günlükten hesaplanır. Yalnızca kelime başına
toplam (✓5 ✗2) tutmak yasak: unutma zamanını ve öğrenme hızını kalıcı siler.

**Bir olayda:**
- kelime (iki projede aynı, hiç değişmeyen numara), an, süre
- yer: kart, test, oyun, okuma
- beceri: anlamını tanıma, okunuşunu bilme, kendisi üretme, metinde anlama
- sonuç: bildi, yardımla bildi, bilemedi, yalnızca gördü
- yardım: yok, cümle, ilk hece, cevap
- bağlam: hangi cümle ya da oyunda hangi kanji
- neyle karıştırdı: seçtiği ya da yazdığı yanlış kelime

**Adımlar:**
1. Ortak kelime numaraları ve günlük biçimi
2. Kartlar bu günlüğe yazar; eski basışlar "kaynağı bilinmeyen kart olayı" olarak aktarılır, hiçbiri kaybolmaz
3. Oyun aynı günlüğe yazar (yanlış denemeler ve kelime başına süre dahil)
4. Ortak hesap ve eşitleme; kullanıcı geçmişini indirebilmeli ve silebilmeli
5. İpucu ve seviye algoritmaları; en son dergi

**Ölçülenler:** Kartlarda 6249 kelime var, oyunun sözlüğünde birebir bulunan 3101 (好き, 畑 yok). 6000 olaylık deneme günlüğü
sütun sütun ve gzip'li 37 KB; bugünkü JSON aynı ölçekte 4,2 MB. İki site ayrı adreste, tarayıcı kaydını paylaşamaz.

**Bugünkü hâl:** Basışlar `kk.sessions` içinde. 27 Aralık 2026'dan beri kaynak, ön yüzdeki cümle, cümlenin gizli olup olmadığı
ve testteki yanlış şık da yazılıyor. doomreader'daki oyun "JSON indir" dosyasının `events` listesini okur; yeni sisteme
geçilene kadar `events` alan adlarını değiştirme.
