# Deprem Japoncası — kolaydan zora

Kaynaklar (hepsi resmî; metinler kaynaktaki gibi, **hiçbir şey çevrilmedi**):
- **JMA**: 気象庁「気象情報等に関する多言語辞書」(2026-11-12 sürümü), yalnız 「緊急地震速報・地震情報」 ve 「地震から身を守る行動」 kategorileri. Tsunami uyarısı satırları (No. 821–824, 909, 912) ve başlık niteliğindeki üç satır (814–816) çıkarıldı. Ayrıntı: [01_jma_cok_dilli_sozluk_ja_en.md](01_jma_cok_dilli_sozluk_ja_en.md)
- **Aichi**: 愛知県警察「災害対策チェックリスト」, yalnız deprem bölümleri (sarsıntı sırası/sonrası, ShakeOut, ev içi önlemler). **Türkçe sütunu yalnız bu kaynakta var (resmî çeviri).** Ayrıntı: [02_aichi_polis_kontrol_listesi_ja_tr_en.md](02_aichi_polis_kontrol_listesi_ja_tr_en.md)
- **Kōchi**: 高知県「Learn Necessary Japanese to Survive」 terim ve kalıp cümleleri (津波 hariç). Ayrıntı: [03_kochi_hayatta_kalma_japoncasi_ja_en.md](03_kochi_hayatta_kalma_japoncasi_ja_en.md)
- CLAIR sığınak panosu depreme özgü olmadığı için alınmadı; tsunami de şimdilik dışarıda.

## Sıralama yöntemi

Mekanik bir puan, küçükten büyüğe: `karakter sayısı + 1,5×kanji sayısı + 8×(senin destelerinde hiç geçmeyen her farklı kanji) + 3×(destelerinde 5 kereden az geçen her farklı kanji)`. Kanji bilgisi data/decks.js'teki tüm deste cümlelerinden sayıldı (2026-11-16). Yer tutucular (○○, ●, × …) tek karakter sayıldı. 212 satır puana göre dörde bölündü. "Yeni kanji" sütunu, destelerinde hiç geçmeyen kanjileri gösterir.

Not: 避難勧告 2021'de kaldırıldı (bkz. [README](README.md)); Kōchi listesinde olduğu için duruyor.

Tür: terim · bilgi (uyarı/bildirim metni) · davranış (ne yapmalı) · cümle (kalıp) · başlık

## Seviye 1 — Temel (53)

| # | 日本語 | English | Türkçe (kaynakta) | Tür | Yeni kanji | Kaynak |
|---|---|---|---|---|---|---|
| 1 | 深さ | Depth |  | terim |  | JMA No.762 |
| 2 | 5強 | 5-upper |  | terim |  | JMA No.856 |
| 3 | 6強 | 6-upper |  | terim |  | JMA No.858 |
| 4 | 逃げる | Escape/Run Away |  | terim |  | Kōchi |
| 5 | 警報 | Warning |  | terim |  | JMA No.749, Kōchi |
| 6 | 情報 | Information |  | terim |  | JMA No.750 |
| 7 | 震度 | seismic intensity |  | terim |  | JMA No.752, Kōchi |
| 8 | 震源 | Hypocenter |  | terim |  | JMA No.757, Kōchi |
| 9 | 地方 | Area |  | terim |  | JMA No.768 |
| 10 | 地域 | Sub-prefecture region |  | terim |  | JMA No.770 |
| 11 | あわてない | Stay calm. Do not panic. Overreaction can incite mass panic.  Panic leads to injury. |  | davranış |  | JMA No.794 |
| 12 | 東経 | East longitude |  | terim |  | JMA No.838 |
| 13 | 地震 | Earthquake |  | terim |  | Kōchi |
| 14 | 避難 | Evacuate/Escape/Take Shelter |  | terim |  | Kōchi |
| 15 | 危険 | Danger/Dangerous |  | terim |  | Kōchi |
| 16 | 高台 | Elevation/High Ground |  | terim |  | Kōchi |
| 17 | 消火 | Extinguish a Fire |  | terim |  | Kōchi |
| 18 | 断水 | Water Supply Disruption |  | terim |  | Kōchi |
| 19 | 死者 | Deceased |  | terim |  | Kōchi |
| 20 | じっとする | Keep still | Hareket etmemek | davranış |  | Aichi |
| 21 | 震度３ | Seismic intensity of 3 |  | terim |  | JMA No.848 |
| 22 | 震度４ | Seismic intensity of 4 |  | terim |  | JMA No.849 |
| 23 | 震度７ | Seismic intensity of 7 |  | terim |  | JMA No.854 |
| 24 | 5弱 | 5-lower |  | terim |  | JMA No.855 |
| 25 | 6弱 | 6-lower |  | terim |  | JMA No.857 |
| 26 | 揺れ | Sway/Shake |  | terim |  | Kōchi |
| 27 | マグニチュード | Magnitude |  | terim |  | JMA No.751 |
| 28 | 震度３～４ | seismic intensity 3 – 4 |  | terim |  | JMA No.755 |
| 29 | ゆっくりすべり | Slow Slip |  | terim |  | JMA No.883 |
| 30 | シェイクアウト | ShakeOut | Sarsıntı Tatbikatı | terim |  | Aichi |
| 31 | しせいをひくく | Crouch down | Çömelmek | davranış |  | Aichi |
| 32 | あたまをまもり | Protect your head | Kafayı korumak | davranış |  | Aichi |
| 33 | 地域名 | Region name |  | terim |  | JMA No.766 |
| 34 | 調査中 | Under Analysis |  | terim |  | JMA No.874 |
| 35 | 避難所 | Shelter |  | terim |  | Kōchi |
| 36 | 注意報 | Advisory Warning |  | terim |  | Kōchi |
| 37 | ○○が痛いです。 | My ○○ hurts. |  | cümle |  | Kōchi |
| 38 | 震央 | Epicenter |  | terim |  | JMA No.758 |
| 39 | 北緯 | North latitude |  | terim |  | JMA No.837 |
| 40 | ひずみ変化 | Strain Change |  | terim |  | JMA No.914 |
| 41 | 余震 | Aftershocks |  | terim |  | Kōchi |
| 42 | 安否 | One’s Safety |  | terim |  | Kōchi |
| 43 | 停電 | Power Outage |  | terim |  | Kōchi |
| 44 | 震源深さ | Epicenter depth |  | terim |  | JMA No.763 |
| 45 | 深さ不明 | Unknown depth |  | terim |  | JMA No.847 |
| 46 | 震度５強 | Seismic intensity of 5-upper |  | terim |  | JMA No.850 |
| 47 | 震度６強 | Seismic intensity of 6-upper |  | terim |  | JMA No.851 |
| 48 | :n秒後 | After :n seconds |  | terim |  | JMA No.765 |
| 49 | 震源の深さ | Hypocenter depth |  | terim |  | JMA No.836 |
| 50 | コンセントを抜く | Disconnect any plugs from their sockets | Prizi çıkarın | davranış |  | Aichi |
| 51 | 地震情報 | Earthquake information |  | terim |  | JMA No.747 |
| 52 | 最大震度 | Maximum seismic intensity |  | terim |  | JMA No.753 |
| 53 | 震度速報 | seismic intensity information |  | terim |  | JMA No.754 |

## Seviye 2 — Kolay (53)

| # | 日本語 | English | Türkçe (kaynakta) | Tür | Yeni kanji | Kaynak |
|---|---|---|---|---|---|---|
| 54 | 発生日時 | Date and time of occurrence |  | terim |  | JMA No.760 |
| 55 | 都道府県 | Prefecture |  | terim |  | JMA No.769 |
| 56 | 後発地震 | Subsequent Earthquake |  | terim |  | JMA No.884 |
| 57 | 避難指示 | Evacuation Order |  | terim |  | Kōchi |
| 58 | 火事・火災 | Fire |  | terim |  | Kōchi |
| 59 | 行方不明 | Missing |  | terim |  | Kōchi |
| 60 | ドア・窓を開ける | Open doors and windows | Kapı ve pencereleri açın | davranış |  | Aichi |
| 61 | 震度５弱 | Seismic intensity of 5-lower |  | terim |  | JMA No.852 |
| 62 | 震度６弱 | Seismic intensity of 6-lower |  | terim |  | JMA No.853 |
| 63 | ○○が欲しいです。 | I want ○○. |  | cümle |  | Kōchi |
| 64 | 落ち着いてください | Stay Calm. Do not panic. |  | davranış |  | JMA No.782 |
| 65 | モーメントマグニチュード | Moment magnitude scale |  | terim |  | JMA No.882 |
| 66 | 十数回に１回 | Once in a dozen or so times |  | terim |  | JMA No.903 |
| 67 | 揺れている時 | When an earthquake is occurring | Bir deprem meydana geldiğinde | başlık |  | Aichi |
| 68 | 想定震源域 | Probable Source Region |  | terim |  | JMA No.879 |
| 69 | 震央地名 | Place name of epicenter |  | terim |  | JMA No.759 |
| 70 | 北緯・東経 | Latitude and longitude |  | terim |  | JMA No.761 |
| 71 | 震度を修正する | Seismic intensity has been revised. |  | bilgi |  | JMA No.833 |
| 72 | 調査終了 | Analysis Complete |  | terim |  | JMA No.877 |
| 73 | 巨大地震 | Megathrust Earthquake |  | terim |  | JMA No.885 |
| 74 | 避難勧告 | Evacuation Advisory |  | terim |  | Kōchi |
| 75 | 救助 | Relief/Aid |  | terim | 救 | Kōchi |
| 76 | 出火防止 | Fire prevention | Yangını önlemek için | terim |  | Aichi |
| 77 | 揺れがおさまったら | When an earthquake stops | Deprem durduğunda | başlık |  | Aichi |
| 78 | ○○に電話をしてください。 | Please call ○○. |  | cümle |  | Kōchi |
| 79 | 深さは700km以上 | The depth is 700km or more |  | terim |  | JMA No.839 |
| 80 | 緊急地震速報 | Earthquake Early Warning (EEW) |  | terim |  | JMA No.748 |
| 81 | むりに火を消そうとしない | Do not worry about turning off the gas in the kitchen. |  | davranış |  | JMA No.791 |
| 82 | 地震が発生しました。 | An earthquake has just occurred. |  | bilgi |  | JMA No.819 |
| 83 | 震源要素不明 | The hypocenter is unknown. |  | terim |  | JMA No.846 |
| 84 | 長周期地震動 | Long-Period Ground Motion |  | terim |  | JMA No.862 |
| 85 | 数百回に１回 | Once in several hundred times |  | terim |  | JMA No.904 |
| 86 | ○○に連れて行ってください。 | Please take me to ○○. |  | cümle |  | Kōchi |
| 87 | 屋外に飛び出さない | Don’t rush outside | Dışarı çıkmayın | davranış |  | Aichi |
| 88 | 大規模地震 | Large-scale Earthquake |  | terim |  | JMA No.880 |
| 89 | 〇日以内に△事例 | △ cases within 〇 days |  | terim |  | JMA No.901 |
| 90 | 電気ブレｰカーを落とす | Turn off the circuit breaker | Ana şalteri indirin | davranış |  | Aichi |
| 91 | 脱出口確保 | Secure an escape | Kaçış yolları bulun | davranış |  | Aichi |
| 92 | 警報対象の地域 | Regions expected to be affected |  | terim |  | JMA No.767 |
| 93 | 家族が家の中にいます。 | My family is in the house. |  | cümle |  | Kōchi |
| 94 | ガラス飛散防止 | Shatterproof glass | Kırılan cam parçalarını önlemek | terim |  | Aichi |
| 95 | 震度５弱以上 | seismic intensity of 5-lower or more |  | terim |  | JMA No.756 |
| 96 | あわてて外へ飛び出さない | Do not rush outside. |  | davranış |  | JMA No.790 |
| 97 | 人は揺れを感じない。 | Imperceptible to people, but recorded by seismometers. |  | davranış |  | JMA No.804 |
| 98 | もうすぐ大きく揺れます | Strong tremors will soon hit. |  | bilgi |  | JMA No.774 |
| 99 | しっかりと頭を守ってください | Protect your head. |  | davranış |  | JMA No.784 |
| 100 | 大きな家具からは離れる | Stay away from unstable objects such as shelves and cabinets. |  | davranış |  | JMA No.789 |
| 101 | 巨大地震注意 | Megathrust Earthquake Attention |  | terim |  | JMA No.876 |
| 102 | 救援物資 | Emergency Provisions |  | terim | 救 | Kōchi |
| 103 | 強い地震が発生しました | A major earthquake has just occurred. |  | bilgi |  | JMA No.776 |
| 104 | 傾斜計 | Tiltmeter |  | terim | 斜 | JMA No.915 |
| 105 | 消火器等の活用 | Use a fire extinguisher | Yangın tüpünü kullanın | davranış |  | Aichi |
| 106 | 家具の転倒防止 | Tip-resistant furniture | Mobilyaların düşmesini önlemek | terim |  | Aichi |

## Seviye 3 — Orta (53)

| # | 日本語 | English | Türkçe (kaynakta) | Tür | Yeni kanji | Kaynak |
|---|---|---|---|---|---|---|
| 107 | 倒れてくるものに気をつけてください | Watch out for falling objects. |  | davranış |  | JMA No.786 |
| 108 | 危ない場所から離れてください | Keep away from hazardous areas. |  | davranış |  | JMA No.787 |
| 109 | 耐震性が高い | Resistance to earthquakes is high |  | davranış | 耐 | JMA No.817 |
| 110 | 耐震性が低い | Resistance to earthquakes is low |  | davranış | 耐 | JMA No.818 |
| 111 | 長周期地震動階級 | Long-Period Ground Motion class |  | terim |  | JMA No.863 |
| 112 | 落石やがけ崩れに注意 | Watch out for rockfalls and landslides. |  | davranış |  | JMA No.803 |
| 113 | 震源・震度に関する情報 | Information on hypocenter and seismic intensity |  | terim |  | JMA No.835 |
| 114 | M8を超える巨大地震 | Massive earthquake of Magnitude 8 and above |  | terim |  | JMA No.845 |
| 115 | つり革、手すりにしっかりつかまる | Hold on tight to a strap or a handrail. |  | davranış |  | JMA No.801 |
| 116 | 長周期地震動階級○ | Long-Period Ground Motion class of X |  | terim |  | JMA No.864 |
| 117 | 〇日から×日以内に△事例 | △ cases within 〇 to X days |  | terim |  | JMA No.902 |
| 118 | 火が出たら落ち着いて消火 | If a fire occurs, stay calm and extinguish it. | Bir yangın çıkarsa sakin olup yangını söndürün | davranış |  | Aichi |
| 119 | 食器の飛び出し防止 | Securing table ware | Mutfak gereçlerinin savrulmasını önlemek | terim |  | Aichi |
| 120 | ○秒後に大きく揺れます | XX seconds to the arrival of strong tremors. |  | bilgi |  | JMA No.775 |
| 121 | 今後の情報に注意してください。 | Check the information which will be issued from now on. |  | bilgi |  | JMA No.827 |
| 122 | 上から落ちてくるものに気をつけてください | Watch out for falling objects. |  | davranış |  | JMA No.785 |
| 123 | ガスの元栓を閉める | Shut off the main gas valve | Gaz ana vanasını kapatın | davranış | 栓 | Aichi |
| 124 | 震度３以上が観測された地域 | The areas where a seismic intensity of 3 or more was recorded. |  | terim |  | JMA No.842 |
| 125 | 主要動到達予想時刻 | Expected arrival time of strong tremors |  | terim |  | JMA No.764 |
| 126 | 揺れがおさまるまで身を守ってください | Be prepared for strong tremors. |  | davranış |  | JMA No.783 |
| 127 | 巨大地震警戒 | Megathrust Earthquake Alert |  | terim | 戒 | JMA No.875 |
| 128 | ブロック塀の倒壊に注意 | Look out for collapsing concrete-block walls. |  | davranış | 塀 | JMA No.797 |
| 129 | 地震です　 落ち着いて　身を守ってください | An earthquake has just occurred. Stay calm and secure your personal safety. |  | bilgi |  | JMA No.773 |
| 130 | 震源要素を訂正します。 | Information related to the hypocenter has been corrected. |  | bilgi | 訂 | JMA No.834 |
| 131 | 震度５弱以上未入電 | Unable to get information about seismic intensity of 5-lower or stronger |  | terim |  | JMA No.844 |
| 132 | ○○語を話すことができる人を見つけてください。 | Can you please find me a person who speaks ○○? |  | cümle |  | Kōchi |
| 133 | 自動販売機の転倒に注意 | Keep away from vending machines. |  | davranış |  | JMA No.798 |
| 134 | ビルからの壁の落下に注意 | Look out for collapsing walls. |  | davranış | 壁 | JMA No.800 |
| 135 | 震度３以上が観測された市町村 | The municipalities where a seismic intensity of 3 or more was recorded. |  | terim |  | JMA No.843 |
| 136 | 震度○程度の揺れが予想されます | The seismic intensity is expected to be X. |  | bilgi |  | JMA No.777 |
| 137 | 地震への備えの再確認をしてください | Please reassess your earthquake preparedness |  | davranış |  | JMA No.911 |
| 138 | 転倒の恐れのある家具等から離れる | Keep away from furniture that could fall | Düşebilecek mobilyalardan uzak durun | davranış |  | Aichi |
| 139 | 強い揺れに警戒してください。 | Watch out for strong tremors. |  | bilgi | 戒 | JMA No.820 |
| 140 | 長周期地震動に関する観測情報 | Information on Long-Period Ground Motion |  | terim |  | JMA No.861 |
| 141 | 震度３以上が観測された地域はありません。 | There are no areas that recorded a seismic intensity of 3 or stronger. |  | terim |  | JMA No.859 |
| 142 | 南海トラフ地震関連解説情報 | Nankai Trough earthquake-related commentary |  | terim |  | JMA No.873 |
| 143 | 扉を開けて避難路を確保する | If you are near a door, open it to create an escape route. |  | davranış | 扉 | JMA No.792 |
| 144 | 看板や割れたガラスの落下に注意 | Be careful of falling signs and broken glass. |  | davranış |  | JMA No.799 |
| 145 | この地震により観測された最大震度は●です | This earthquake resulted in ● of the maximum seismic intensity recorded. |  | bilgi |  | JMA No.841 |
| 146 | 机の下などに隠れ、落下物から身を守る | Move under a desk and protect yourself against falling objects | Masanın altı gibi bir yere saklayıp düşen şeylerden kendinizi koruyun | davranış |  | Aichi |
| 147 | 震度○程度以上の揺れが予想されます | The seismic intensity is expected to be X or greater. |  | bilgi |  | JMA No.778 |
| 148 | 震度３以上が観測された市町村はありません。 | There are no municipalities that record a seismic intensity of 3 or stronger. |  | terim |  | JMA No.860 |
| 149 | 南海トラフ地震臨時情報 | Nankai Trough Earthquake Extra Information |  | terim | 臨 | JMA No.872 |
| 150 | 地震の規模（マグニチュード）は●●と推定されます | The magnitude of the earthquake is estimated at ●●. |  | bilgi |  | JMA No.840 |
| 151 | 先ほど発表した緊急地震速報を取り消します | JMA has cancelled the EEW. |  | bilgi |  | JMA No.781 |
| 152 | その場で、頭を保護し、揺れに備えて身構える | Protect your head and prepare for strong tremors. |  | davranış |  | JMA No.795 |
| 153 | この地震について、緊急地震速報を発表しています。 | Earthquake Early Warning is in effect for this earthquake. |  | bilgi |  | JMA No.828 |
| 154 | 屋内にいる人の中には、揺れをわずかに感じる人がいる。 | Felt slightly by some people keeping quiet in buildings. |  | davranış |  | JMA No.805 |
| 155 | この地震による津波の心配はありません。 | This earthquake poses no tsunami risk. |  | bilgi | 津 | JMA No.826 |
| 156 | 北海道・三陸沖後発地震注意情報 | Off the coast of Hokkaido and Sanriku Subsequent Earthquake Advisory |  | terim |  | JMA No.878 |
| 157 | 南海トラフ沿いの地震に関する評価検討会 | Nankai Trough Earthquake Assessment Committee |  | terim |  | JMA No.881 |
| 158 | 吊り下がっている照明などの下からは退避する | Keep away from lamps and other hanging objects. |  | davranış | 吊 | JMA No.796 |
| 159 | 長周期地震動階級○以上が観測された地域 | The areas where a Long-Period Ground Motion class of X or more were recorded |  | terim |  | JMA No.865 |

## Seviye 4 — Zor (53)

| # | 日本語 | English | Türkçe (kaynakta) | Tür | Yeni kanji | Kaynak |
|---|---|---|---|---|---|---|
| 160 | 長周期地震動階級○程度の揺れが予想されます | The Long-Period Ground Motion class is expected to be X. |  | bilgi |  | JMA No.779 |
| 161 | 頭を保護し、じょうぶな机の下など安全な場所に避難する | Protect your head and shelter under a table. |  | davranış |  | JMA No.788 |
| 162 | この地震により観測された最大長周期地震動階級は○です | This earthquake resulted in X of the maximum Long-Period Ground Motion class recorded. |  | bilgi |  | JMA No.866 |
| 163 | 長周期地震動階級○程度以上の揺れが予想されます | The Long-Period Ground Motion class is expected to be X or greater. |  | bilgi |  | JMA No.780 |
| 164 | この地震と南海トラフ地震との関連性について検討した結果 | As a result of analyzing the relationship between this earthquake and the Nankai Trough Earthquake |  | bilgi |  | JMA No.890 |
| 165 | 伊豆東部の地震活動の見通しに関する情報 | Information on Seismic Activity in the Eastern Izu District |  | terim | 伊 | JMA No.913 |
| 166 | 固定していない家具のほとんどが移動したり倒れたりし、飛ぶこともある｡ | Most unsecured furniture moves and topples over, or may even be thrown through the air. |  | davranış |  | JMA No.813 |
| 167 | あわててスピードを落とさない ハザードランプを点灯し、ゆっくりと車を停める | Do not slow down suddenly. To reduce the risk of accidents, avoid sudden braking or swerving. Turn on your hazard lights and slow down gently. |  | davranış | 灯 | JMA No.793 |
| 168 | 今回のすべりが発生した場所では、これまでに同様なすべりを観測したことはありません。 | No similar slip has ever been observed in the area where this slip occurred. |  | bilgi |  | JMA No.893 |
| 169 | 今後、概ね４日、長くて１週間程度、地震活動が活発になるおそれがあります | Seismic activity may become active for approximately four days, or up to about a week |  | bilgi |  | JMA No.916 |
| 170 | 高層ビル高層階では非常に大きな揺れとなっていた可能性があります。 | The upper floors of high-rise buildings may have experienced very strong swaying. |  | bilgi |  | JMA No.871 |
| 171 | 地盤の状況等により、更に揺れが大きくなる場合があります。 | The shaking may become even stronger depending on ground conditions and other factors. |  | bilgi | 盤 | JMA No.918 |
| 172 | 大半の人が、行動に支障を感じる。固定していない家具が倒れることがある。 | Many people find it hard to move. Unsecured furniture may topple over. |  | davranış |  | JMA No.810 |
| 173 | この地震で緊急地震速報を発表しましたが、強い揺れは観測されませんでした。 | Earthquake Early Warning was issued for this earthquake, however no strong tremors were observed. |  | bilgi |  | JMA No.832 |
| 174 | 屋内にいる人のほとんどが、揺れを感じる。棚にある食器類が音を立てることがある。 | Felt by most people in buildings.  Dishes in cupboards may rattle. |  | davranış |  | JMA No.807 |
| 175 | エレベーターを利用しない エレベーターの中にいる場合は、最寄りの階に停止させすぐにおりる | Do not use elevators.  If you are in an elevator, stop at the nearest floor and get off immediately. |  | davranış |  | JMA No.802 |
| 176 | この地震について、緊急地震速報を発表しています。この地震の最大震度は２でした。 | Earthquake Early Warning is in effect for this earthquake. Its maximum seismic intensity was 2. |  | bilgi |  | JMA No.829 |
| 177 | この地震について、緊急地震速報を発表しています。この地震の最大震度は１でした。 | Earthquake Early Warning is in effect for this earthquake. Its maximum seismic intensity was 1. |  | bilgi |  | JMA No.830 |
| 178 | マグマがさらに浅部へ上昇した場合、地震活動がさらに活発になることがあります | If magma rises further to shallower depths, seismic activity may intensify. |  | bilgi |  | JMA No.917 |
| 179 | 今後の政府や自治体などからの呼びかけ等に応じた防災対応をとってください | Please take disaster prevention measures in accordance with any requests from the government and local authorities. |  | bilgi |  | JMA No.886 |
| 180 | 屋内にいる人の大半が、揺れを感じる。電灯などのつり下げ物が、わずかに揺れる。 | Felt by many people keeping quiet in buildings. Hanging objects such as lamps swing slightly. |  | davranış | 灯 | JMA No.806 |
| 181 | 室内にいたほとんどの人が揺れを感じる。ブラインドなどの吊り下げものが大きく揺れる。 | Felt by most people in buildings. Hanging objects such as window blinds swing significantly. |  | bilgi | 吊 | JMA No.867 |
| 182 | 特定の期間中に大規模地震が必ず発生するということをお知らせするものではありません | This does not mean that a Large-scale Earthquake will definitely occur during a specific period. |  | bilgi |  | JMA No.889 |
| 183 | 緊急地震速報 ○○県で地震発生 強い揺れに備えてください（気象庁） | Earthquake Early Warning Strong shaking is expected soon.  Stay calm and seek shelter nearby. (Japan Meteorological Agency) |  | bilgi | 庁 | JMA No.772 |
| 184 | 過去の地震では、多くの方が倒れてきた家具の下敷きになって亡くなったり、大けがをしたりしました。 | In past earthquakes, many people were crushed to death or got injured under fallen furniture. | Geçmişteki depremlerde birçok insan düşen mobilyalardan ölmüş veya ağır yaralanmıştır. | bilgi |  | Aichi |
| 185 | この地震について、緊急地震速報を発表しています。この地震で震度１以上は観測されていません。 | Earthquake Early Warning is in effect for this earthquake. There was no observation of seismic intensity 1 or above. |  | bilgi |  | JMA No.831 |
| 186 | 立っていることができず、揺れにほんろうされる。固定していない家具の大半が移動し、倒れるものもある。 | It is impossible to remain standing or move without crawling. People are at the mercy of shaking. Many unsecured furniture moves, and may topple over. |  | bilgi |  | JMA No.870 |
| 187 | 室内で大きな揺れを感じ、行動に支障を感じる。キャスター付き什器がわずかに動く。 | Many people find it difficult to walk without holding onto something stable. Furniture on casters move slightly. |  | bilgi | 什 | JMA No.868 |
| 188 | ほとんどの人が驚く。電灯などのつり下げ物は大きく揺れ、座りの悪い置物が倒れることがある。 | Most people are startled. .Hanging objects such as lamps swing significantly, and unstable ornaments may fall. |  | davranış | 灯 | JMA No.808 |
| 189 | 大地震が発生したときには、「家具は必ず倒れるもの」と考えて防災対策を講じておく必要があります。 | Remember that furniture will always fall over in a powerful earthquake. You need to take precautions. | Büyük bir deprem meydana geldiğinde mobilyaların düşebileceğini akılda tutarak önlem almanız gerekmektedir. | bilgi |  | Aichi |
| 190 | 大半の人が恐怖を覚え、物につかまりたいと感じる。棚にある食器類、書棚の本が落ちることがある。 | Many people are frightened and feel the need to hold onto something stable.Dishes in cupboards and items on bookshelves may fall. |  | davranış |  | JMA No.809 |
| 191 | この地震により、日本の沿岸では若干の海面変動があるかもしれませんが、被害の心配はありません。 | Although there may be slight sea-level changes in coastal regions/ this earthquake has caused no damage to Japan. |  | bilgi | 岸 | JMA No.825 |
| 192 | 立っていることが困難になる。ドアが開かなくなることがある｡壁のタイルや窓ガラスが破損、落下することがある。 | It is difficult to remain standing.Doors may become wedged shut.Wall tiles and windows may sustain damage and fall. |  | davranış | 壁 | JMA No.811 |
| 193 | 南海トラフ地震の発生可能性が平常時と比べて相対的に高まったと考えられる現象ではありませんでした。 | This was not a phenomenon that suggests the probability of a Nankai Trough Earthquake is relatively higher than normal times. |  | bilgi |  | JMA No.896 |
| 194 | 今後プレート境界面でのすべりが鈍化し、大規模地震の発生に至らない場合も考えられます。 | it is also possible that the slip along the plate boundary will slow down in the future and will not lead to a Large-scale Earthquake. |  | bilgi | 至 | JMA No.895 |
| 195 | この情報は、大規模地震の発生可能性が平常時と比べて相対的に高まっていることをお知らせするものです | This information is to notify you that the probability of a Large-scale Earthquake occurring is relatively higher than normal times. |  | bilgi |  | JMA No.910 |
| 196 | 立っていることができず、揺れに翻弄される。固定していない家具のほとんどが移動し、倒れるものが多くなる。 | It is impossible to remain standing or move without crawling. People may be thrown through the air.Most unsecured furniture moves, and is more likely to topple over. |  | davranış | 弄 | JMA No.812 |
| 197 | 活動期間の予測は一回のマグマ上昇に基づくため、複数回の上昇が起きた 場合はさらに長引くことがあります。 | The predicted duration of activity is based on a single magma ascent, so if multiple ascents occur, it may last even longer. |  | bilgi |  | JMA No.919 |
| 198 | 南海トラフ地震で被害が想定される地域の方は、個々の状況に応じて、身の安全を守る行動を取ってください | If you live in an area where damage is expected from a Nankai Trough Earthquake, please take steps to protect your own safety according to your individual circumstances. |  | bilgi |  | JMA No.887 |
| 199 | 立っていることが困難になる。キャスター付き什器が大きく動き、固定していない家具が移動し、倒れるものもある。 | It is difficult to remain standing. Furniture on casters move significantly. Some unsecured furniture moves, and may topple over. |  | bilgi | 什 | JMA No.869 |
| 200 | 緊急地震速報（気象庁） ○○県で地震 強い揺れに警戒 強い揺れが予想される地域　○○県、○○県、○○県 | Earthquake Early Warning issued by the Japan Meteorological Agency (JMA) An earthquake has just occurred in XX Prefecture. Watch out for strong tremors. Strong tremors are expected to reach the prefectures of XX, XX and XX. |  | bilgi | 庁戒 | JMA No.771 |
| 201 | 続けて地震が発生する可能性は、先に発生した地震が起こった直後ほど高く、時間を経るにつれて低くなっていきますが、ゼロになるわけではありません。 | The probability of subsequent earthquakes occurring is higher immediately after the initial earthquake and decreases over time, but does not go down to zero. |  | bilgi |  | JMA No.888 |
| 202 | 南海トラフ沿いのプレート境界で通常とは異なるゆっくりすべりが発生していることが推定されます。この通常とは異なるゆっくりすべりの発生により、 | An unusual slow slip is estimated to be occurring at the plate boundary along the Nankai Trough. Due to the occurrence of this unusual slow slip, |  | bilgi |  | JMA No.894 |
| 203 | 南海トラフ地震の想定震源域では、大規模地震の発生可能性が平常時に比べて相対的に高まっていると考えられます。 | In the probable source region of the Nankai Trough Earthquake, the probability of a Large-scale Earthquake occurring is considered to be relatively higher than normal times. |  | bilgi |  | JMA No.891 |
| 204 | 世界の事例ではMw○．○以上の地震発生後に同じ領域で、Mw８クラス以上の地震が７日以内に発生する頻度は××程度となります。 | In global cases, the frequency of an earthquake with a moment magnitude of 8.0 or larger occurring within 7 days in the same region after an earthquake of moment magnitude ○．○ or higher is approximately ××. |  | bilgi |  | JMA No.900 |
| 205 | この地震は日本海溝・千島海溝沿いの巨大地震の想定震源域に影響を与える場所で発生したMw〇．〇の地震 | This earthquake, with a moment magnitude of 〇．〇, occurred in a location that affects the probable source region of megaquakes along the Japan and Chishima Trenches. |  | bilgi | 溝 | JMA No.907 |
| 206 | 南海トラフ地震には多様性があり、大規模地震が発生した場合の震源域は、今回の地震の周辺だけにとどまる場合もあれば、南海トラフ全域に及ぶ場合も考えられます。 | Nankai Trough Earthquakes are diverse, and if a Large-scale Earthquake occurs, the source region may be limited to the area around the earthquake or it may extend along the entire trough. |  | bilgi |  | JMA No.905 |
| 207 | 南海トラフ地震の想定震源域内の〇〇沖付近におけるプレート境界面でのゆっくりすべりに伴うものであり、すべりの規模は××日△△時の時点でMw□．□程度と推定されます。 | This is due to a slow slip on the plate boundary near the coast of 〇〇 within the probable source region of the Nankai Trough Earthquake, and the moment magnitude of the slip is estimated to be approximately Mw□.□ as of △△:00 on day XX. |  | bilgi | 伴 | JMA No.892 |
| 208 | この地震は、〇・〇方向に圧力軸をもつ逆断層型で、南海トラフ地震の想定震源域内における陸のプレートとフィリピン海プレートの境界の一部がずれ動いたことにより発生したMw×．×の地震と評価されました。 | This earthquake was evaluated as a reverse fault type with the maximum compression axis oriented in the 〇-〇 direction and a moment magnitude of X.X. It was estimated to have occurred within the probable source region of the Nankai Trough Earthquake caused by the displacement of a part of the boundary between the Philippine Sea plate and overriding plate. |  | bilgi |  | JMA No.898 |
| 209 | 最大規模の地震が発生した場合、関東地方から九州地方にかけての広い範囲で強い揺れが、また、関東地方から沖縄地方にかけての太平洋沿岸で高い津波が想定されています。 | In the event of an earthquake of the largest scale, strong shaking is expected across a wide area from the Kanto region to the Kyushu region, and high tsunami waves are expected along the Pacific coast from the Kanto region to the Okinawa region. |  | bilgi | 岸津 | JMA No.906 |
| 210 | この地震の発生により、北海道の根室沖から東北地方の三陸沖にかけての巨大地震の想定震源域では、Ｍｗ８クラス以上の新たな大規模地震が発生する可能性が平常時と比べて相対的に高まっていると考えられます。 | Due to the occurrence of this earthquake, it is believed that the probability of a new Large-scale Earthquake of Mw 8 or larger occurring in the probable source region of a megathrust earthquake, stretching from off the coast of Nemuro in Hokkaido to off the coast of Sanriku in the Tohoku region, is relatively higher than normal times. |  | bilgi |  | JMA No.908 |
| 211 | 過去の世界の大規模地震の統計データでは、１９０４年から２０１４年に発生したMw○．○以上の大規模地震××事例のうち、その後隣接領域でMw８クラス以上の地震が発生した事例は、最初の大規模地震の発生から□□あり、その後の発生頻度は時間とともに減少します。 | According to statistical data on Large-scale Earthquakes worldwide, of the XX large earthquakes of Mw○.○ or larger that occurred between 1904 and 2014, there were □□ cases of earthquakes of Mw8 or larger occurring in adjacent areas after the first large earthquake, and the frequency of subsequent occurrences decreases over time. |  | bilgi |  | JMA No.899 |
| 212 | 南海トラフ沿いの大規模地震（M８から９クラス）は、「平常時」においても今後３０年以内に発生する確率が〇〇から△△％であり、昭和東南海地震・昭和南海地震の発生から既に××年（以上）が経過していることから切迫性の高い状態です。このため、いつ地震が発生してもおかしくないことに留意し、日頃から地震への備えを確実に実施しておくことが重要です。 | The probability of a Large-scale Earthquake (M8 to 9 class) along the Nankai Trough occurring within the next 30 years, even under "normal times," is between 〇〇 and △△%. Given that XX years (or more) have already passed since the 1944 Tonankai Earthquake and 1946 Nankai Earthquake, the risk of an imminent earthquake is high. For this reason, it is important to remember that an earthquake could occur at any time and ensure you take measures to prepare for earthquakes on a daily basis. |  | bilgi | 既 | JMA No.897 |
