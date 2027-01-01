// Kayıt penceresi: bulut ve dosya.
import { lsGet, lsSet } from './depo.js';
import { ago, esc } from './araclar.js';
import { cur, flushNow, sessions } from './kayit.js';
import { geriHazirla } from './ekran.js';
import { downloadJSON, importFile } from './aktar.js';

// ---------- kayıt penceresi: bulut (bulut.js) ve dosya ----------
function fileSaved() { lsSet('kk.indirme', Date.now()); if (saveDlg) drawSave(); }
function cloudText(d) {
  if (!d.eposta) return 'Yalnız bu cihazda';
  if (d.bitti) return 'Bulut oturumu kapandı · yeniden gir';
  if (d.calisiyor) return 'Buluta kaydediliyor…';
  if (d.hata) return 'Buluta kaydedilemedi · bu cihazda duruyor';
  if (d.bekliyor) return 'Birazdan buluta kaydedilecek';
  return d.saat ? 'Bulutta · ' + ago(d.saat) : 'Bulut bekleniyor';
}
function saveLine() {
  var el = document.getElementById('save-line'), d = KKBulut.durum; if (!el) return;
  el.textContent = cloudText(d).replace(/^./, function (c) { return c.toLocaleLowerCase('tr'); });
  var sb = document.getElementById('save-btn'); if (sb) sb.className = 'rbtn' + (!d.eposta ? '' : d.bitti || d.hata ? ' bad' : ' ok'); // simgedeki nokta
}
var saveDlg = null, saveMail = '', saveMsg = '';
function openSave() {
  if (saveDlg) return;
  saveDlg = document.createElement('dialog');
  saveDlg.className = 'save'; saveDlg.setAttribute('aria-labelledby', 'save-h');
  saveDlg.innerHTML = '<div class="hd"><h2 id="save-h">Kayıt</h2><button class="iconbtn" id="save-x" aria-label="Kapat">✕</button></div>' +
    '<section id="save-cloud"></section>' +
    '<section><h3>Dosya</h3><p>Hesap gerektirmez. İndirdiğin dosya sende kalır; yükleyince eksik basışlar eklenir, var olanlar silinmez.</p>' +
    '<div class="acts"><button class="btn" id="dl">JSON indir</button><input type="file" id="ul-file" class="vh"><label class="btn" for="ul-file">JSON yükle</label></div>' +
    '<p class="sub" id="save-file"></p></section>';
  document.body.appendChild(saveDlg);
  saveMsg = ''; saveMail = '';
  saveDlg.addEventListener('close', function () { saveDlg.remove(); saveDlg = null; });
  saveDlg.addEventListener('click', function (e) { if (e.target === saveDlg) saveDlg.close(); });
  saveDlg.querySelector('#save-x').addEventListener('click', function () { saveDlg.close(); });
  saveDlg.querySelector('#dl').addEventListener('click', downloadJSON);
  var ul = saveDlg.querySelector('#ul-file');
  ul.addEventListener('change', function () { if (ul.files[0]) importFile(ul.files[0]); ul.value = ''; if (saveDlg) saveDlg.close(); });
  drawSave(); saveDlg.showModal(); geriHazirla();
}
function saveTry(btn, fn) {
  saveMsg = ''; btn.disabled = true;
  fn().then(function () { drawSave(true); }, function (e) { saveMsg = e.message; drawSave(true); });
}

// form yazılırken eşitleme haberi gelirse kutu yeniden çizilmez (force: adım değişti)
function drawSave(force) {
  if (!saveDlg) return;
  var t = lsGet('kk.indirme', 0), box = saveDlg.querySelector('#save-cloud'), d = KKBulut.durum;
  saveDlg.querySelector('#save-file').textContent = t ? 'Son indirme: ' + ago(t) : 'Bu cihazdan henüz dosya indirilmedi.';
  if (!force && box.querySelector('form')) return;
  var h = '<h3>Bulut</h3>', inn = d.eposta && !d.bitti;
  if (inn) h += '<p><b>' + esc(d.eposta) + '</b></p><p id="save-state">' + esc(d.hata || cloudText(d)) + '</p>' +
    '<p class="sub">Çalıştıkça kendiliğinden kaydedilir. Aynı hesapla girdiğin cihazlarda sürer; Kanji Kare ve Kanji Bağlantı da bu kaydı okur.</p>' +
    '<div class="acts"><button class="btn primary" id="save-now"' + (d.calisiyor ? ' disabled' : '') + '>Şimdi kaydet</button><button class="btn" id="save-out">Çıkış yap</button></div>';
  else if (saveMail) h += '<p><b>' + esc(saveMail) + '</b> adresine altı haneli bir kod gönderildi. Gelmediyse istenmeyen klasörüne bak.</p>' +
    '<form><input id="save-in" inputmode="numeric" autocomplete="one-time-code" maxlength="9" required aria-label="Altı haneli kod" placeholder="000000"><button class="btn primary">Gir</button></form>' +
    '<div class="acts"><button class="btn" id="save-back">Başka adres ya da yeni kod</button></div>';
  else h += (d.bitti ? '<p>Oturumun kapanmış. Bu cihazdaki kaydın duruyor; yeniden girince eşitlenir.</p>' : '<p>doomreader hesabınla gir: ilerlemen buluta da kaydedilir, öteki cihazlarında ve oyunlarda dosya yüklemeden sürer. Bu cihazdaki kayıt silinmez, buluttakiyle birleşir.</p>') +
    '<form><input id="save-in" type="email" autocomplete="email" maxlength="254" required aria-label="E-posta" placeholder="e-posta adresin" value="' + esc(d.eposta) + '"><button class="btn primary">Kod gönder</button></form>' +
    '<p class="sub">Şifre yok; e-postana kod gelir. Kodu Resend gönderir, adresinin kendisi sunucuda saklanmaz.</p>';
  h += '<p class="err" role="alert">' + esc(saveMsg) + '</p>';
  box.innerHTML = h;
  var q = function (s) { return box.querySelector(s); }, f = q('form'), inp = q('#save-in');
  if (f && force) inp.focus();
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = inp.value.trim(), b = f.querySelector('button');
    if (!saveMail) { saveTry(b, function () { return KKBulut.kodIste(v).then(function () { saveMail = v.toLowerCase(); }); }); return; }
    var son = KKBulut.onceki();
    if (son && son !== saveMail && cur.e.length + sessions.size && !confirm('Bu cihaz daha önce ' + son + ' hesabına bağlıydı. Buradaki ilerleme ' + saveMail + ' hesabına da eklensin mi?')) return;
    saveTry(b, function () { return KKBulut.gir(saveMail, v).then(function () { saveMail = ''; }, function (e) { if (KKBulut.durum.eposta && !KKBulut.durum.bitti) saveMail = ''; throw e; }); });
  });
  if (q('#save-back')) q('#save-back').addEventListener('click', function () { saveMail = ''; saveMsg = ''; drawSave(true); });
  if (q('#save-now')) q('#save-now').addEventListener('click', function (e) { flushNow(); saveTry(e.currentTarget, KKBulut.esitle); });
  if (q('#save-out')) q('#save-out').addEventListener('click', function (e) { flushNow(); saveTry(e.currentTarget, KKBulut.cik); });
}
document.addEventListener('kk:bulut', function () { saveLine(); drawSave(); });

export { fileSaved, openSave, saveDlg, saveLine };
