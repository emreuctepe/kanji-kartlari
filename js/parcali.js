// Uzun listeler: ilk ADET satır hemen çizilir, kalanı sona yaklaştıkça eklenir. Kaç satır çizildiği görünümde (v.kac) durur;
// böylece başka ekrandan geri dönünce sayfa eski yerine kaydırılabilir.
var ADET = 60;
// eklendi(li): her yeni satır için çağrılır (isteğe bağlı)
function parcali(ul, list, satir, v, eklendi) {
  var i = 0, son = null;
  function ekle(n) {
    var h = '';
    for (var s = Math.min(list.length, i + n); i < s; i++) h += satir(list[i], i);
    var once = ul.children.length; ul.insertAdjacentHTML('beforeend', h); v.kac = i;
    if (eklendi) for (var k = once; k < ul.children.length; k++) eklendi(ul.children[k]);
    if (i >= list.length && son) { ul.gozcu.disconnect(); son.remove(); son = null; }
  }
  if (ul.gozcu) { ul.gozcu.disconnect(); if (ul.nextSibling && ul.nextSibling.className === 'liste-son') ul.nextSibling.remove(); }
  ul.innerHTML = ''; ekle(Math.max(ADET, v.kac || 0));
  if (i >= list.length) return;
  son = document.createElement('div'); son.className = 'liste-son'; ul.after(son);
  ul.gozcu = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { ekle(ADET); if (son) { ul.gozcu.unobserve(son); ul.gozcu.observe(son); } } }, { rootMargin: '0px 0px 1500px 0px' });
  ul.gozcu.observe(son);
}

export { parcali };
