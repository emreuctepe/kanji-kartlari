// Günlük çalışma: süre, seri, görevler.
import { TASK_TURS } from './sabitler.js';
import { lsGet } from './depo.js';
import { DAY_SHIFT, dayKey, esc, toast } from './araclar.js';
import { allEvents } from './kayit.js';
import { hedefler, prefs, savePrefs } from './ayarlar.js';
import { TT } from './trdil.js';
import { render } from './ekran.js';
import { openEntry } from './deste.js';

// ---------- günlük çalışma (streak) ----------
// Kutular hedefin yüzdesine göre renklenir (kırmızı → turuncu → amber → açık yeşil → yeşil) ve süre oranında
// aşağıdan dolar; hiç çalışılmayan geçmiş gün kırmızı kesikli çerçeve ve ✕ ile gösterilir.
// Aktif süre basışlardan ölçülür: ardışık iki basış arası en fazla GAP_CAP sayılır, daha uzun boşluk mola demektir
// (o zaman yalnızca kartın ekranda kaldığı süre, yine en fazla GAP_CAP). Gün 04:00'te başlar.
var GAP_CAP = 90000, STRIP_DAYS = 14;
function dayLabel(t) { var d = new Date(t - DAY_SHIFT); return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' }); }

// kk.ping: eski (salt okunur) 共通復習 basışlarının zaman damgaları; yalnızca süre için okunur
function dailyActivity() {
  var pts = allEvents().map(function (ev) { return { t: ev.t, ms: ev.ms }; });
  lsGet('kk.ping', []).forEach(function (t) { pts.push({ t: t, ms: 15000 }); });
  // kaydırma: aralığın içine sık noktalar konur; kart basışlarıyla çakışan süre iki kez sayılmaz
  lsGet('kk.kaysure', []).forEach(function (x) {
    for (var t = x[0]; t < x[1]; t += 60) pts.push({ t: t * 1000, kay: true });
    pts.push({ t: x[1] * 1000, kay: true });
  });
  pts.sort(function (a, b) { return a.t - b.t; });
  var days = {}, prev = 0;
  pts.forEach(function (p) {
    var gap = p.t - prev, k = dayKey(p.t);
    var d = days[k] || (days[k] = { ms: 0, n: 0, t: p.t });
    d.ms += gap <= GAP_CAP ? gap : Math.min(p.ms || 0, GAP_CAP);
    if (!p.kay) d.n++;
    prev = p.t;
  });
  return days;
}
function streakHTML() {
  var goal = prefs.goal * 60000, days = dailyActivity(), now = Date.now();
  function at(i) { return days[dayKey(now - i * 86400000)] || { ms: 0, n: 0 }; }
  // seviye hedefin yüzdesine göre: 0 = <1 dk, 1 = <%25, 2 = <%50, 3 = <%75, 4 = <%100, 5 = hedef tamam
  function level(ms) { if (ms < 60000) return 0; var p = ms / goal; return p >= 1 ? 5 : p >= .75 ? 4 : p >= .5 ? 3 : p >= .25 ? 2 : 1; }
  var today = at(0), streak = today.ms >= goal ? 1 : 0;
  for (var i = 1; at(i).ms >= goal; i++) streak++;
  var min = Math.floor(today.ms / 60000), pct = Math.min(100, today.ms / goal * 100);
  // daraltılmış görünüm (prefs.smin): yalnızca üst satır + kısa özet (Japonya'ya kalan gün, bugünkü görevler)
  var tk = dayTasks(now), tc = taskTurs(tk, now), tl = tk.filter(function (k) { return TASKS[k].open; });
  var tdone = tl.filter(function (k) { return tc[k] >= TASK_TURS; }).length;
  var tleft = geziKalan(now);
  var mini = [tleft >= 0 ? 'son ' + tleft + ' gün' : '', prefs.gorev ? 'görevler ' + tdone + ' / ' + tl.length + (tdone === tl.length ? ' ✓' : '') : ''].filter(Boolean).join(' · ');
  var h = '<div class="streak' + (prefs.smin ? ' min' : '') + '"><div class="streak-top">' +
    '<span class="streak-n' + (streak ? '' : ' off') + '">🔥 <b class="tnum">' + streak + '</b> gün</span>' +
    '<span class="streak-today tnum">Bugün <b>' + min + '</b> / ' + prefs.goal + ' dk' + (today.ms >= goal ? ' ✓' : '') + '</span>' +
    '<label class="streak-goal"><span class="streak-goal-ad">Hedef </span><select id="opt-goal" aria-label="Günlük hedef">' + hedefler().map(function (g) {
      return '<option value="' + g + '"' + (g === prefs.goal ? ' selected' : '') + '>' + g + ' dk</option>';
    }).join('') + '</select></label>' +
    '<span class="streak-mini muted tnum">' + mini + '</span>' +
    '<button class="iconbtn streak-tog" id="streak-tog" aria-expanded="' + !prefs.smin + '" aria-label="' + (prefs.smin ? 'Genişlet' : 'Daralt') + '" title="' + (prefs.smin ? 'Genişlet' : 'Daralt') + '">' + (prefs.smin ? '▾' : '▴') + '</button></div>';
  h += '<div class="bar streak-bar"><i class="l' + level(today.ms) + '" style="width:' + pct + '%"></i></div><div class="days">';
  var hits = 0, sum = 0, miss = 0, low = 0, n = 0, ilk = Math.min.apply(null, Object.keys(days).map(function (k) { return days[k].t; }));
  for (var j = STRIP_DAYS - 1; j >= 0; j--) {
    var d = at(j), t = now - j * 86400000, lv = level(d.ms), past = j > 0, once = past && !(dayStart(t) >= dayStart(ilk)); // ilk çalışmadan önceki günler sayılmaz
    if (d.ms >= goal) hits++;
    if (past && !once) { n++; sum += d.ms; if (lv === 0) miss++; else if (lv < 3) low++; }
    var epic = allTasksDone(t), info = dayLabel(t) + ' · ' + Math.round(d.ms / 60000) + ' dk · ' + d.n + ' basış' + (epic ? ' · 🇯🇵 bütün görevler tamam' : '');
    var cls = epic ? 'l5 epic' : lv === 0 ? (past && !once ? 'miss' : '') : 'l' + lv;
    var fill = epic ? 100 : lv ? Math.max(15, Math.min(100, d.ms / goal * 100)) : 0;
    h += '<button class="day ' + cls + (j === 0 ? ' today' : '') + '" data-info="' + esc(info) + '" aria-label="' + esc(info) + '">' +
      (fill ? '<i style="height:' + fill.toFixed(0) + '%"></i>' : '') + (epic ? '<span>🇯🇵</span>' : '') + '</button>';
  }
  var avg = Math.round(sum / Math.max(1, n) / 60000);
  h += '</div><p class="streak-sum muted tnum">Son ' + STRIP_DAYS + ' gün: <b class="' + (hits * 2 < STRIP_DAYS ? 'neg' : 'pos') + '">' + hits + ' / ' + STRIP_DAYS + '</b> hedef' +
    ' · ort. <b class="' + (avg < prefs.goal ? 'neg' : 'pos') + '">' + avg + ' dk</b>/gün' +
    ' · <b class="' + (miss ? 'neg' : '') + '">' + miss + '</b> kayıp gün' +
    ' · <b class="' + (low ? 'neg' : '') + '">' + low + '</b> gün yarı altı</p>';
  h += (prefs.gorev ? tasksHTML() : '') + '</div>';
  return h;
}

// ---------- günlük görevler ----------
// Haftanın gününe göre çalışılacak desteler; her biri günde en az TASK_TURS tur. Tur: görevin destelerinden birinde
// (ya da klasörün birleşik destesinde) başlayıp yarıda bırakılmadan sonuna kadar bitirilen bir oturum. Biten
// oturumlar kk.rounds'ta tutulur ({t: bitiş anı, d: [deste id]}), JSON indir/yükle ile birlikte taşınır.
// open: dokununca açılacak klasör/deste; deste henüz yoksa (open: null) ❗️ ile gösterilir.
var TASKS = {
  'gu': { t: '文法演習', open: 'guf', re: /^gu\d/ },
  'gram': { t: '2年文法', open: 'gram', re: /^gp\d+$/ },
  'k11': { t: '第11–20回', open: 'kai1', re: /^(1[1-9]|20)$/ },
  'k61': { t: '第61–69回', open: 'kai6', re: /^6\d$/ },
  'edeb': { t: '文学研究入門', open: 'edebf', re: /^edeb\d+$/ },
  'jedeb': { t: '日本文学入門', open: 'jedebf', re: /^(jedeb|kumo|hana)\d+$/ },
  'ya': { t: '文章表現', open: 'yaf', re: /^(y67|y89|ya\d+)$/ },
  'tarih': { t: '歴史', open: null },
  'fk': { t: '復習', open: 'all', fk: true }
};
Object.keys(TASKS).forEach(function (k) { TASKS[k].t = TT(TASKS[k].t); });

// getDay(): 1 Pazartesi … 5 Cuma; görev olmayan günlerde (hafta sonu) yalnızca Fukushū (Tüm kelimeler → 復習) görevi
var WEEK_FK = ['fk'];
var WEEK = { 1: ['gu', 'gram', 'k11'], 2: ['gram', 'k61', 'edeb'], 3: ['k11'], 4: ['jedeb'], 5: ['ya', 'tarih'] };
var DAY_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

// 10 Aralık 2026'dan itibaren her güne bir Fukushū görevi de eklenir (önceki günlerin 🇯🇵 kutuları değişmesin diye tarihli)
var FK_DAILY_FROM = new Date(2026, 11, 10).getTime();
function dayTasks(t) {
  var w = WEEK[new Date(t - DAY_SHIFT).getDay()];
  if (!w) return WEEK_FK;
  return t - DAY_SHIFT >= FK_DAILY_FROM ? w.concat('fk') : w;
}

// o günün (deste hazır olan) bütün görevleri TASK_TURS tura ulaştı mı
function allTasksDone(t) {
  if (!prefs.gorev) return false;
  var keys = dayTasks(t), live = keys.filter(function (k) { return TASKS[k].open; });
  if (!live.length) return false;
  var c = taskTurs(keys, t);
  return live.every(function (k) { return c[k] >= TASK_TURS; });
}
function taskTurs(keys, t) {
  var dk = dayKey(t), count = {};
  keys.forEach(function (k) { count[k] = 0; });
  lsGet('kk.rounds', []).forEach(function (r) {
    if (dayKey(r.t) !== dk) return;
    for (var i = 0; i < keys.length; i++) {
      var x = TASKS[keys[i]], re = x.re;
      if (x.fk ? r.fk : re && !r.fk && r.d.some(function (id) { return re.test(id); })) { count[keys[i]]++; break; }
    }
  });
  return count;
}

// ---------- görevler ----------
// Gezi tarihi (prefs.gezi, 'YYYY-AA-GG'): kalan gün; boşsa ya da geçmişse -1
function dayStart(t) { var d = new Date(t - DAY_SHIFT); d.setHours(0, 0, 0, 0); return d.getTime(); }
function geziKalan(t) {
  var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(prefs.gezi || ''); if (!m) return -1;
  return Math.round((new Date(+m[1], m[2] - 1, +m[3]) - dayStart(t)) / 86400000);
}
// bugünkü süre (dakika) ve çalışılan günlerdeki kart sayıları (tanıtım: b anından sonrası)
function bugunDk() { var d = dailyActivity()[dayKey(Date.now())]; return d ? Math.floor(d.ms / 60000) : 0; }
function gunKartlari(b) { var g = {}; allEvents().forEach(function (e) { if (e.t >= b) { var k = dayKey(e.t); g[k] = (g[k] || 0) + 1; } }); return g; }
function tasksHTML() {
  var t = Date.now(), wd = new Date(t - DAY_SHIFT).getDay(), keys = dayTasks(t);
  var h = '<div class="tasks"><div class="tasks-head"><b>' + DAY_TR[wd] + ' görevleri</b>';
  var c = taskTurs(keys, t), live = keys.filter(function (k) { return TASKS[k].open; });
  var done = live.filter(function (k) { return c[k] >= TASK_TURS; }).length;
  h += '<span class="muted tnum">' + done + ' / ' + live.length + (done === live.length ? ' ✓' : '') + '</span></div><ul>';
  keys.forEach(function (k) {
    var x = TASKS[k];
    if (!x.open) { h += '<li class="task missing"><span>❗️ ' + esc(x.t) + '</span><span class="muted">deste henüz yok</span></li>'; return; }
    var n = Math.min(c[k], TASK_TURS), ok = n >= TASK_TURS;
    h += '<li class="task' + (ok ? ' ok' : '') + '"><button data-task="' + x.open + '"><span>' + (ok ? '✅ ' : '◻️ ') + esc(x.t) + '</span>' +
      '<span class="tnum">' + n + ' / ' + TASK_TURS + ' tur</span></button></li>';
  });
  h += '</ul></div>';
  return h;
}
function bindStreak() {
  var tog = document.getElementById('streak-tog');
  if (tog) tog.addEventListener('click', function () {
    prefs.smin = !prefs.smin; savePrefs();
    tog.closest('.streak').classList.toggle('min', prefs.smin);
    tog.textContent = prefs.smin ? '▾' : '▴';
    tog.setAttribute('aria-expanded', !prefs.smin);
    tog.setAttribute('aria-label', prefs.smin ? 'Genişlet' : 'Daralt'); tog.title = tog.getAttribute('aria-label');
  });
  var sel = document.getElementById('opt-goal');
  if (sel) sel.addEventListener('change', function () { prefs.goal = +sel.value; savePrefs(); render(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-task]'), function (b) {
    b.addEventListener('click', function () { openEntry(b.getAttribute('data-task')); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.day'), function (b) {
    b.addEventListener('click', function () { toast(b.getAttribute('data-info')); });
  });
}

export { GAP_CAP, bindStreak, bugunDk, gunKartlari, streakHTML, taskTurs };
