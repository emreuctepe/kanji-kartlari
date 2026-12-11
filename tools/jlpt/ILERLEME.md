# JLPT destesi — ilerleme

Yarıda kesilirse buradan devam et. Her faz bitince işaretle (☑).

## Yapı (kullanıcı isteği, 2026-11-16)
- Ana listede "Ortak tekrar"dan hemen sonra, en başta: **JLPT** klasörü
- JLPT > **N5–N4** (sonra N3–N2 ve N1 gelecek)
- N5–N4 > desteler: her destede 20 cümle, karışık (N5/N4 ve bölümler karışık)
- Eksik cümleler (boşluklu soru, ★ sıralama, seçmeli) önce doğru cevapla tamamlanıp tam cümle yapılır
- Kaynak: ~/İndirilenler/JLPT/ — N5/N4 × V (文字・語彙), G (文法・読解), R (?), script (聴解 metni); her birinin "(1)" ikinci seti var
- Ara çıktı: `tools/jlpt/n5n4_cumleler.md` (ham tam cümleler, kaynağa göre) → sonra `tools/decks/jlNN.txt`

## Araçlar
- `tools/jlpt/pdftext.py` + `glyphs.py`/`label.py`: PDF'ten metin (Adobe-Japan1 CMap gerekir: adobe-type-tools/cmap-resources UniJIS-UTF32-H → scratchpad/cmap/). "(1)" dosyaları + script'ler metinli → `tools/jlpt/metin/*.txt` (rakamlar glif şeklinden çözüldü). Diğer V/G/R taranmış JPEG → sayfa görüntüsü okunarak.

## Fazlar
- [x] 1. PDF'leri oku, tam cümleleri md'ye yaz (dosya dosya; aşağıdaki tabloyu güncelle)
- [x] 2. Cümleleri karıştırıp 20'lik deste txt'lerine çevir (furigana, çeviri, kelime)
  - Dağılım SABİT: `tools/jlpt/karisik.txt` (760 cümle = 38 deste, jl1–jl38). Yeniden karıştırma!
  - Her deste `tools/decks/jlN.txt`, başlık `@ jlN N5–N4 · N`; biçim jl1.txt'teki gibi (// kaynak etiketi, furigana tüm kanjilerde, Türkçe ekler tireli, yalnız kanjili kelimeler, kelime destede ilk geçtiği cümlede).
  - Yazınca `python3 tools/build_decks.py` (decks.js'e ekler) ve aşağıdaki listeye işle.
  - Bitenler: jl1–jl38 (hepsi; 1926 kart)
- [x] 3. app.js: JLPT > N5–N4 iç içe klasör, Ortak tekrardan sonra (FOLDERS/PARENT/leaves; JLPT kendi kilit zinciri — ana destelerin kilidini etkilemez). Tarayıcıda denendi.
- [x] 4. Derle, tarayıcıda dene, commit + push

## N3, N2, N1 (kullanıcı isteği 2026-12-10: her seviye ayrı alt klasör)
- JLPT > N5–N4 / **N3** / **N2** / **N1**; id önekleri: N3 `j3dN`, N2 `j2dN`, N1 `j1dN`; başlık `N3 · N`.
- Her seviye kendi kilit zinciri (app.js CHAINS).
- Metin: `metin2/*.txt` (pdftext.py çıktısı; CMap /run/host/usr/share/poppler/cMap/Adobe-Japan1/UniJIS-UTF32-H'den kopyalandı).
  Taranmış V/G/R (ilk dosyalar) → sayfa JPEG'leri (ext.py) görüntüden okundu.
- Faz 1 çıktısı: `n3_cumleler.md`, `n2_cumleler.md`, `n1_cumleler.md`
- Faz 2 dağılımı: `python3 karistir.py nX_cumleler.md jXd 20261210 karisik_nX.txt` (bir kez; yeniden karıştırma!)
- Kontrol: `python3 check.py karisik_n3.txt` (furiganasız kanji + metin birebir)

Durum:
- [x] N3 Faz 1 (471 cümle) → karisik_n3.txt (24 deste)
- [x] N3 desteler j3d1–j3d24 (hepsi; check.py tamam)
- [x] N2 Faz 1 (446 cümle; taranmış N2R 問題12 A/B ve 問題14 eklendi) → karisik_n2.txt (seed 20261211, 23 deste)
- [x] N2 desteler j2d1–j2d23 (hepsi; check.py tamam)
- [ ] N1 Faz 1
- [x] app.js alt klasörler (JL_LEVELS, her seviye ayrı CHAINS) + İngilizce çeviri ayarı (prefs.en; tools/en/61–69.txt, build_decks.py uygular). Tarayıcıda denendi.
