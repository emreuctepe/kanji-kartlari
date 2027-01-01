// Beğendiklerim.
import { lsGet, lsSet } from './depo.js';
import { app, esc, toast } from './araclar.js';
import { parcali } from './parcali.js';
import { SENTS, SENT_BY_P } from './veri.js';
import { furiHTML, trHTML } from './cumle.js';
import { EKRANLAR, anaListe, go, view } from './ekran.js';
import { openRead } from './oku.js';

// ---------- beğendiklerim (cümleler) ----------
// Kart çevrilince örnek cümlenin ☆'ına dokununca cümle kk.sfavs'a girer: { "düz cümle metni": { t: eklenme anı, note: "not" } }.
// Aynı cümle birden çok destede geçse de tek kayıt. Beğendiklerim sayfası yalnızca okuma ve not içindir;
// cümleye dokununca furigana ve çeviri, ↗ ile bağlamda oku. JSON indir/yükle ile taşınır.
var SFAVS = lsGet('kk.sfavs', {});
function sfavsOku() { SFAVS = lsGet('kk.sfavs', {}); }
function saveSfavs() { lsSet('kk.sfavs', SFAVS); KKBulut.degisti(); }
function favList() {
  // cümleler henüz inmemişse hepsi sayılır; inince artık hiçbir destede olmayanlar listeden düşer
  return Object.keys(SFAVS).filter(function (p) { return !SENTS.length || SENT_BY_P.has(p); })
    .sort(function (a, b) { return SFAVS[b].t - SFAVS[a].t; });
}
function toggleSfav(p) {
  if (SFAVS[p]) {
    if (SFAVS[p].note && !confirm('Bu cümlenin notu da silinecek. Beğendiklerimden çıkarılsın mı?')) return false;
    delete SFAVS[p];
  } else SFAVS[p] = { t: Date.now(), note: '' };
  saveSfavs();
  return true;
}
function begeniSayisi() { return favList().length; }
function favHomeHTML() {
  var n = begeniSayisi();
  return '<li><button class="deck" data-deck="fav"><span class="t">★ Beğendiklerim</span><span class="n tnum">' + n + ' cümle</span>' +
    '<span class="meta">' + (n ? 'Beğendiğin cümleler · dokun: furigana ve çeviri · not al' : 'Kart çevrilince örnek cümlenin yanındaki ☆ ile cümle ekle') + '</span></button></li>';
}
function favInner(e, open) {
  return '<span class="ja" lang="ja">' + (open ? furiHTML(e.g, 0, 0) : esc(e.p)) + '</span><span></span>' +
    (open ? trHTML(e, 'span') : '');
}
function renderFavs() {
  var v = view, ps = favList();
  v.open = v.open || new Set();
  var h = '<div class="wrap">';
  h += '<button class="back" id="back">← Bölümler</button>';
  h += '<div class="deckhead"><h1>★ Beğendiklerim</h1><span class="muted tnum">' + ps.length + ' cümle</span></div>';
  if (!ps.length) h += '<p class="sub">Henüz beğendiğin cümle yok. Çalışırken kartı çevir; örnek cümlenin üstündeki ☆ işaretine dokun.</p>';
  h += '<ul class="favs" id="favs"></ul></div>';
  app.innerHTML = h;
  document.getElementById('back').addEventListener('click', function () { go(anaListe()); });
  parcali(document.getElementById('favs'), ps, function (p, k) {
    var e = SENT_BY_P.get(p), open = v.open.has(p), at = e.at && e.at[0];
    return '<li class="fav-item" data-k="' + k + '"><div class="sent' + (open ? ' open' : '') + '" role="button" tabindex="0" aria-expanded="' + open + '">' + favInner(e, open) + '</div>' +
      '<div class="fav-top"><span class="src">' + esc(e.src[0]) + '</span>' +
      (at ? '<button class="ctxlink" data-cd="' + esc(at[0]) + '" data-ci="' + at[1] + '" title="Destesinde önü ve arkasıyla oku">bağlamda oku ↗</button>' : '') +
      '<span class="spacer"></span><button class="iconbtn fav-del" aria-label="Beğendiklerimden çıkar" title="Beğendiklerimden çıkar">★</button></div>' +
      '<textarea class="fav-note" rows="1" placeholder="Not ekle…" aria-label="Not">' + esc(SFAVS[p].note || '') + '</textarea></li>';
  }, v, function (li) {
    var p = ps[+li.dataset.k], e = SENT_BY_P.get(p), ta = li.querySelector('.fav-note'), sent = li.querySelector('.sent'), timer = null;
    function fit() { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
    function keep() { if (SFAVS[p]) { SFAVS[p].note = ta.value; saveSfavs(); } }
    fit();
    ta.addEventListener('input', function () { fit(); clearTimeout(timer); timer = setTimeout(keep, 300); });
    ta.addEventListener('blur', keep);
    function tog() {
      var open = !v.open.has(p);
      if (open) v.open.add(p); else v.open.delete(p);
      sent.classList.toggle('open', open); sent.setAttribute('aria-expanded', open); sent.innerHTML = favInner(e, open);
    }
    sent.addEventListener('click', function () {
      var sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed && sent.contains(sel.anchorNode)) return;
      tog();
    });
    sent.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tog(); } });
    var cl = li.querySelector('.ctxlink');
    if (cl) cl.addEventListener('click', function () { keep(); openRead(cl.dataset.cd, +cl.dataset.ci); });
    li.querySelector('.fav-del').addEventListener('click', function () {
      keep();
      if (toggleSfav(p)) { renderFavs(); toast('Beğendiklerimden çıkarıldı'); }
    });
  });
}

EKRANLAR.favs = { ciz: renderFavs, gerek: function () { return ['hepsi']; } };

export { SFAVS, favHomeHTML, saveSfavs, sfavsOku, toggleSfav };
