/* Pins the hero so the page content slides over it like glass. */
(function () {
  var hero = document.querySelector('.hx'); if (!hero) return;
  function fit() {
    var head = document.querySelector('.top'), headH = head ? head.getBoundingClientRect().height : 0;
    var bn = document.querySelector('.bnav'), bnH = bn && getComputedStyle(bn).display !== 'none' ? bn.getBoundingClientRect().height : 0;
    hero.style.top = Math.round(headH + 8) + 'px';
  }
  fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(hero);
})();
