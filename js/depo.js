// Kaydın okunması ve yazılması: bütün kk.* anahtarları buradan geçer. Hiçbir modüle bağlı değildir, ilk bu yüklenir.
//
// Okunamayan kayıt asla yerine yenisi yazılarak silinmez: ham hâli kk.bozuk.<anahtar>'a kopyalanır, kullanıcıya söylenir (bozuklar).
// Kopya sığmazsa o anahtara bu oturumda hiç yazılmaz.
var bozuklar = [], yazilmaz = new Set();
function bozukAyir(k, v) {
  if (bozuklar.some(function (b) { return b.k === k; })) return;
  var ad = 'kk.bozuk.' + k.replace(/^kk\./, ''), kopya = false;
  try { if (!localStorage.getItem(ad)) localStorage.setItem(ad, v); kopya = true; } catch (e) { yazilmaz.add(k); }
  bozuklar.push({ k: k, ad: kopya ? ad : k });
}
var TUR = { 'kk.sessions': 'nesne', 'kk.prefs': 'nesne', 'kk.sfavs': 'nesne', 'kk.sanla': 'nesne', 'kk.ctxseen': 'nesne', 'kk.yol': 'nesne', 'kk.rounds': 'dizi', 'kk.userdecks': 'dizi', 'kk.karedecks': 'dizi', 'kk.kaysure': 'dizi', 'kk.ping': 'dizi' };
function lsGet(k, def) {
  var v = null;
  try { v = localStorage.getItem(k); } catch (e) { return def; }
  if (!v) return def;
  try {
    var x = JSON.parse(v), t = TUR[k];
    if (!t || (t === 'dizi' ? Array.isArray(x) : x && typeof x === 'object' && !Array.isArray(x))) return x === null ? def : x;
  } catch (e) { /* aşağıda ayrılır */ }
  bozukAyir(k, v); return def;
}
function lsSet(k, v) { if (yazilmaz.has(k)) return false; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function lsSil(k) { try { localStorage.removeItem(k); } catch (e) { /* kayıt kapalı */ } }

export { bozuklar, lsGet, lsSet, lsSil };
