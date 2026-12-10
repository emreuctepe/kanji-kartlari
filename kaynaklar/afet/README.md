# Afet Japoncası — kaynak taraması (2026-11-16)

Amaç: afet durumunda sık kullanılan Japonca terim ve cümleler için güvenilir kaynakları toplamak. Bu aşamada **hiçbir şey çevrilmedi**; tablolardaki her Japonca, Türkçe ve İngilizce metin kaynağında geçtiği haliyle alındı. Deste henüz oluşturulmadı.

Deste için hedeflenen çeviri biçimi (sonraki aşama): 1) morfolojik Türkçe, 2) normal Türkçe çeviri, 3) İngilizce. Aşağıda hangi kaynakta hangisinin **hazır** bulunduğu belirtildi.

## Klasör yapısı

- `0N_*.md` — kaynaklardan çıkarılmış, okunabilir tablolar
- `indirilen/` — ham dosyalar (PDF/XLSX). `.gitignore` ile repoya girmez; telif nedeniyle public repoya koymamak için.

## Çıkarılan kaynaklar (önem sırasıyla)

| Dosya | Kaynak | Diller | İçerik | Güvenilirlik |
|---|---|---|---|---|
| [01_jma_cok_dilli_sozluk_ja_en.md](01_jma_cok_dilli_sozluk_ja_en.md) | 気象庁 (Japonya Meteoroloji Ajansı), 「気象情報等に関する多言語辞書」, son güncelleme 2026-11-12 | ja, en (dosyada 14 dil; **tr yok**) | 1054 satır: 198 uyarı cümlesi (情報文), 187 "ne yapmalı" cümlesi (対応行動), 669 terim. Deprem erken uyarısı, tsunami, özel uyarılar, yağmur/tayfun/yanardağ, tahliye bilgisi | En yüksek: resmî, güncel, devlet çevirisi. Lisans: 公共データ利用規約 1.0 (kaynak gösterilerek) |
| [02_aichi_polis_kontrol_listesi_ja_tr_en.md](02_aichi_polis_kontrol_listesi_ja_tr_en.md) | 愛知県警察 (Aichi Polisi), 「災害対策チェックリスト（自助編）」 | **ja, tr, en** | Deprem anında/sonrasında yapılacaklar, ShakeOut, 171 afet mesaj hattı, acil çanta ve stok listesi (~100 satır) | Yüksek: resmî kurum ve resmî Türkçe çeviri. **Türkçesi hazır tek kaynak.** Türkçe/İngilizce yer yer serbest çeviri |
| [03_kochi_hayatta_kalma_japoncasi_ja_en.md](03_kochi_hayatta_kalma_japoncasi_ja_en.md) | 高知県 (Kōchi Vilayeti), Nankai Çukuru Depremi rehberi, "Learn Necessary Japanese to Survive" | ja, rōmaji, en | 24 temel terim + 6 kalıp cümle (○○に連れて行ってください vb.) | Yüksek: resmî. Bir terim güncel değil (aşağıya bakın) |
| [04_clair_siginak_isaret_panosu_ja_en.md](04_clair_siginak_isaret_panosu_ja_en.md) | 自治体国際化協会 (CLAIR), 「多言語指さしボード」 (2021) | ja (+furigana), en (panoda 14 dil; **tr yok**) | Sığınakta görevli ↔ afetzede cümleleri: 26 cümle + 8 ihtiyaç maddesi | Yüksek: belediyeler için ulusal kurum |

## İndirildi ama md'ye çevrilmedi

| Dosya (`indirilen/`) | Kaynak | Neden |
|---|---|---|
| `jma_eew_tsunami_dict_2015.pdf` | 気象庁・内閣府・観光庁, 緊急地震速報・津波警報の多言語辞書 (2015) | PDF'teki Japonca metin bozuk çıkıyor (font sorunu). İçeriği 01'deki 2026 Excel'inde zaten var, onun eski sürümü. "やさしい日本語" sütunu var ama okunamıyor. |
| `shizuoka_hinanen.pdf` | 静岡県, yabancılar için afet rehberi (İngilizce, 24 sf.) | Henüz okunmadı. Arama özetine göre "afette kullanılan Japonca terimler" bölümü ve 避難場所/避難所 ayrımı var. |
| `iwate_booklet_en.pdf` | 岩手県, Disaster Preparedness Booklet (İngilizce) | Henüz okunmadı. Arama özetine göre 緊急地震速報 ve tsunami uyarı terimleri rōmaji+İngilizce. |
| `cao_training_EN.pdf` | 内閣府, "Disseminating disaster information to foreign nationals" eğitim materyali | Kelime listesi değil, yöntem belgesi. Bağlam için tutuldu. |
| `moj_isa_001451220.pdf` | 出入国在留管理庁 (Göçmen İdaresi) PDF'i | Türkçe arama sonucu olarak çıktı; içeriği kontrol edilmedi. |

## Bulunan ama alınmayan / ulaşılamayan kaynaklar

- **Türkçe kaynaklar** genel olarak zayıf. Japonca–Türkçe bir afet sözlüğü bulunamadı. Japon kurumlarının Türkçe malzemesi olarak yalnızca Aichi Polisi broşürü çıktı (yukarıda 02). Saitama Polisi'nin Türkçe dosyası ve Göçmen İdaresi'nin iki Türkçe PDF bağlantısı 404 verdi.
- **TermQuake** (Boğaziçi Üniv. Çeviribilim, 2023 depremi sonrası, 30 dilli deprem terim bankası): https://itbf.bogazici.edu.tr/en/news/academic/1/bogazici-university-students-create-an-earthquake-terminology-dictionary-in-30-languages/3091. Japonca içerip içermediği ve indirme bağlantısı doğrulanamadı; açılıp bakılmalı. Türkçe ayağı için potansiyel olarak en önemli eksik kaynak.
- **AFAD, Açıklamalı Afet Yönetimi Terimleri Sözlüğü** (Türkçe–İngilizce, Japonca yok): https://preventionweb.net/publication/annotative-dictionary-disaster-management-terms/aciklamali-afet-yonetimi-terimleri. Türkçe karşılıkların resmî terim olarak doğrulanmasında işe yarar (ör. 余震 → "artçı sarsıntı").
- **消防庁 (FDMA) çok dilli sözlüğü** (~7.000 madde, 15 dil; yangın/tahliye anonsları): arama özetlerinde geçiyor, indirme sayfası bulunamadı.
- **弘前大学 「やさしい日本語」** (災害基礎用語100, 言い換え126語): resmî araştırma kaynağı; sitesi bulunamadı/kontrol edilmedi.
- **The Japan Times**, "Important emergency Japanese vocabulary": https://www.japantimes.co.jp/japan-disaster-information/important-emergency-japanese-vocabulary. Gazete kaynağı, ikincil; resmî kaynaklarla çakışıyor.
- **CLAIR 災害時多言語表示シート** (https://dis.clair.or.jp/): sığınak tabelaları üreten çevrim içi araç; dosya olarak indirilemiyor.

## Dikkat edilecekler

- **避難勧告 artık yok.** Mayıs 2021'de Afet Önlemleri Temel Kanunu değişikliğiyle 避難勧告 kaldırıldı, tek kademe 避難指示 kaldı (内閣府「避難情報に関するガイドライン」2021). Kochi listesi (03) ve 2015 JMA PDF'i eski sistemi içeriyor; 01 (2026 Excel) güncel.
- JMA'daki İngilizceler kurumun kendi resmî çevirileri: "Warning", "Advisory" gibi terimler sistem terimi olarak sabit kullanılıyor. Deste çevirisinde bunlara uymak tutarlılık sağlar.
- Aichi'nin Türkçesi Japoncanın birebir çevirisi değil (ör. 屋外に飛び出さない → "Dışarı çıkmayın"). Normal çeviri olarak kullanılabilir. Morfolojik çeviri yine de Japoncadan yapılmalı.

## Sonraki adım için öneri (deste öncesi konuşulacak)

1. 01'den 情報文 + 対応行動 cümlelerinin en sık kullanılanlarını seçmek (tümü 385 cümle; yer adlarıyla dolu şablonlar çıkarılabilir).
2. 02 (Aichi) ve 04 (CLAIR) cümleleri: kısa, günlük, öğrenmeye çok uygun.
3. Türkçe normal çeviri yalnızca 02'de hazır; diğerleri için çevirinin bizim tarafımızdan yapılması gerekecek (İngilizce resmî karşılık referans alınarak).
