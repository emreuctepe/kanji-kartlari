// Bir ekranın telefonda sağlam olup olmadığına bakar; sayfanın içinde çalışır. Dönen: sorunların listesi (boşsa sağlam).
//   taşma: sayfa yana kayıyor · kesik: düğmenin ya da başlığın yazısı sığmıyor · dokunma: dokunulan yer 38 pikselden alçak ya da dar · üst üste: iki düğme birbirini örtüyor
module.exports = () => {
  const out = [], W = innerWidth, ad = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.classList[0] ? '.' + e.classList[0] : ''} "${(e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 18)}"`;
  const gor = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('[hidden], [inert], details:not([open]) > :not(summary)'); };
  const kok = document.querySelector('dialog[open], .sheet') || document.body;
  if (document.documentElement.scrollWidth > W + 1) {
    const s = [...document.body.querySelectorAll('*')].filter(e => gor(e) && e.getBoundingClientRect().right > W + 1).sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0];
    out.push(`taşma ${document.documentElement.scrollWidth - W}px ${s ? ad(s) : ''}`);
  }
  // kaydırılan kutuların içi de sayfadan taşmasın (yan kaydırma yalnız dikey yazıda istenir)
  for (const e of kok.querySelectorAll('.swi, .s-sayfa, .card, .settings, .streak, .summary, dialog')) if (gor(e) && e.scrollWidth > e.clientWidth + 12 && !document.body.classList.contains('tate') && !/vertical/.test(getComputedStyle(e).writingMode) && !e.querySelector('.tatebox, .tate')) out.push(`kutu taşıyor ${e.scrollWidth - e.clientWidth}px ${ad(e)}`);
  const dugme = [...kok.querySelectorAll('button, a[href], select, input, summary, .toggle')].filter(e => gor(e) && !e.disabled && e.type !== 'hidden' && !e.matches('.toggle input, .satir input, .vh'));
  // yazının kendi kutusu ölçülür: ::before ile verilen dokunma payı sayılmaz
  for (const e of dugme) if (!e.matches('input, select, .sonuc') && /* .sonuc: okunuş satır kutusunun üstüne taşar, kesilmez */ getComputedStyle(e).display !== 'inline') { const a = document.createRange(); a.selectNodeContents(e); const r = a.getBoundingClientRect(), k = e.getBoundingClientRect(); if (r.width > k.width + 2 || r.height > k.height + 4) out.push(`kesik ${ad(e)}`); }
  // dokunma alanı: ortadan yukarı-aşağı ve sağa-sola aynı düğmeye değen uzunluk (::before ile genişletilen alan da sayılır)
  const alt = Math.min(innerHeight - 30, ...[...kok.querySelectorAll('.answerbar, .konu-alt')].filter(gor).map(e => e.getBoundingClientRect().top)); // altta duran düğmelerin arkasına kayan seçenekler sayılmaz
  const gorunen = dugme.filter(e => { const r = e.getBoundingClientRect(); return r.top >= 30 && (r.bottom <= alt || e.closest('.answerbar, .konu-alt')) && r.left >= 0 && r.right <= W; });
  for (const e of gorunen) {
    if (e.matches('.tw, .aw, .day, .kw, .kmore, .sww-w, [data-adapt]') || e.closest('ruby, .ctx, .ja')) continue; // metnin içindeki kelimeler satır aralığı kadar
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hedef = e.closest('label') || e, ben = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || h.closest('label, button, a, summary') === hedef); };
    if (!ben(x, y)) { const h = document.elementFromPoint(x, y); if (h && !h.closest('.toast, .alt, .answerbar, .konu-alt')) out.push(`örtülü ${ad(e)} ← ${ad(h)}`); continue; }
    const uz = (dx, dy) => { let n = 0; while (n < 30 && ben(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; }, b = uz(0, -1) + uz(0, 1) + 1, g = uz(-1, 0) + uz(1, 0) + 1;
    if (b < 38 || g < 38) out.push(`dokunma ${g}×${b} ${ad(e)}`);
  }
  // aynı düzlemde iki düğme üst üste binmiş mi
  for (let i = 0; i < dugme.length; i++) for (let j = i + 1; j < Math.min(dugme.length, i + 12); j++) {
    const a = dugme[i], b = dugme[j]; if (a.contains(b) || b.contains(a)) continue; const r = a.getBoundingClientRect(), s = b.getBoundingClientRect();
    const ak = e => { for (let k = e; k; k = k.parentElement) if (/fixed|sticky/.test(getComputedStyle(k).position)) return true; return false; };
    if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2 && ak(a) === ak(b) && !a.matches('.tw, .aw')) out.push(`üst üste ${ad(a)} / ${ad(b)}`);
  }
  return [...new Set(out)];
};
