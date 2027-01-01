// Birden çok modülün kullandığı sayılar. Hiçbir modüle bağlı değildir; böylece modüller birbirini beklerken değer boş kalmaz.
var ROUND_MAX = 20; // oturum hedefi: bu kadar kart cevaplanınca tamamlanmış sayılır
var TASK_TURS = 3;  // günlük görevde ve zorunlu Fukushū'da istenen tur
var FORGOT_W = 3;   // öğrenilmiş (yeşil) kelime unutulunca yazılan kırmızı
var REV_MIN = 5;    // Ortak tekrar'a girmek için en az kırmızı
var WELL_D = 3;     // iyi bilinen: ✓ sayısı ✗ sayısından en az bu kadar fazla
var HARD_D = 8;     // adaptif furiganada zor kelime: ✗ sayısı ✓ sayısından en az bu kadar fazla
var CUMLE_ZORUNLU = 5; // dokunarak geçmede cevaptan önce görülecek cümle; günün kelimesinde yerin kaydedildiği aralık
var GUN_KART = 20;  // tanıtımda bir çalışma günü sayılmak için kart

export { CUMLE_ZORUNLU, FORGOT_W, GUN_KART, HARD_D, REV_MIN, ROUND_MAX, TASK_TURS, WELL_D };
