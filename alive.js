/* Small touches that make the homepage feel alive: scroll reveal and the "Ways to earn" tabs. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- scroll reveal ---- */
  var targets = [].slice.call(document.querySelectorAll('.reveal, #learners, #certSection, #process, #standards, #onboarding, #advantages, .earn-grid > *, .task-types > *'));
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('alive');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el, i) {
      el.classList.add('rv');
      if (el.parentElement && /earn-grid|task-types/.test(el.parentElement.className)) el.style.transitionDelay = ([].indexOf.call(el.parentElement.children, el) * 70) + 'ms';
      io.observe(el);
    });
    setTimeout(function () { targets.forEach(function (el) { el.classList.add('in'); }); }, 6000); /* never leave anything hidden */
  }

  /* ---- ways to earn tabs ---- */
  var tabs = [].slice.call(document.querySelectorAll('.earn-tabs [role="tab"]'));
  if (!tabs.length) return;
  function show(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab, p = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (p) p.hidden = !on;
      if (on && p) [].forEach.call(p.querySelectorAll('.rv'), function (el) { el.classList.add('in'); });
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(t); });
    t.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
      if (n >= 0) { e.preventDefault(); show(tabs[(n + tabs.length) % tabs.length], true); }
    });
  });
  var map = { '#earn-create': 2, '#earn-tasks': 1, '#earn-teach': 0 };
  function fromHash() { var k = map[location.hash]; if (k != null) { show(tabs[k]); var s = document.getElementById('earn'); if (s) s.scrollIntoView(); } }
  fromHash(); window.addEventListener('hashchange', fromHash);
})();
