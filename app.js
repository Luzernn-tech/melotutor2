/* MeloTutor app shell: sidebar, view toggles, shortcuts. Adds behaviour only; main.js keeps all business logic. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  var body = document.body;

  /* sidebar collapse */
  function setNav(c) { body.classList.toggle('nav-collapsed', c); set('mt_nav', c ? '1' : '0'); var b = $('#navCollapse'); if (b) b.setAttribute('aria-label', c ? 'Expand sidebar' : 'Collapse sidebar'); }
  setNav(get('mt_nav', '0') === '1');
  var nc = $('#navCollapse'); if (nc) nc.addEventListener('click', function () { setNav(!body.classList.contains('nav-collapsed')); });

  /* buttons that proxy to existing handlers in main.js */
  $$('[data-proxy]').forEach(function (b) { b.addEventListener('click', function () { var t = document.getElementById(b.getAttribute('data-proxy')); if (t) t.click(); }); });

  /* earn links jump to the right tab */
  $$('[data-earn]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = document.getElementById('tab-' + a.getAttribute('data-earn')); if (t) setTimeout(function () { t.click(); }, 60);
    });
  });

  /* saved count mirrors */
  var sc = $('#savedCount');
  function mirror() { var v = sc ? sc.textContent : '0'; ['navSavedCount', 'bnavSaved'].forEach(function (id) { var e = document.getElementById(id); if (e) { e.textContent = v; e.hidden = v === '0'; } }); }
  if (sc) { new MutationObserver(mirror).observe(sc, { childList: true, characterData: true, subtree: true }); }
  mirror();

  /* segmented currency drives the existing dropdown options */
  var cs = $('#currSeg');
  function syncCurr() {
    var on = $('.currency-option.active'); var c = on ? on.getAttribute('data-curr') : 'USD';
    $$('button', cs).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-c') === c); });
  }
  if (cs) {
    $$('button', cs).forEach(function (b) {
      b.addEventListener('click', function () { var o = $('.currency-option[data-curr="' + b.getAttribute('data-c') + '"]'); if (o) o.click(); setTimeout(syncCurr, 30); });
    });
    var menu = $('#currencyMenu'); if (menu) new MutationObserver(syncCurr).observe(menu, { attributes: true, subtree: true, attributeFilter: ['class'] });
    syncCurr();
  }

  /* grid/table + density */
  var grid = $('#learnerGrid');
  function setView(v) { body.classList.toggle('v-table', v === 'table'); set('mt_view', v); $$('#viewSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === v); }); }
  function setDen(d) { body.classList.toggle('d-compact', d === 'compact'); set('mt_density', d); $$('#denSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-d') === d); }); }
  setView(get('mt_view', 'grid')); setDen(get('mt_density', 'comfy'));
  $$('#viewSeg button').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-v')); }); });
  $$('#denSeg button').forEach(function (b) { b.addEventListener('click', function () { setDen(b.getAttribute('data-d')); }); });

  /* search shortcut: "/" or Cmd/Ctrl+K */
  function focusSearch() { var i = $('#searchInput'); if (!i) return; var s = $('#learners'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { i.focus(); i.select(); }, 250); }
  var kb = $('#kbarBtn'); if (kb) kb.addEventListener('click', focusSearch);
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase(); var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); focusSearch(); }
    if (e.key === '[' && !typing) setNav(!body.classList.contains('nav-collapsed'));
  });

  /* scroll spy: highlights nav and updates the breadcrumb */
  var SWL = document.documentElement.lang === 'sw';
  var names = SWL ? { top: 'Mwanzo', learners: 'Maombi ya wanafunzi', earn: 'Kipato', certSection: 'Cheti', process: 'Jinsi inavyofanya kazi', standards: 'Viwango', onboarding: 'Usajili', advantages: 'Kwa nini MeloTutor' } : { top: 'Overview', learners: 'Learner requests', earn: 'Ways to earn', certSection: 'Certificate', process: 'How it works', standards: 'Standards', onboarding: 'Certification', advantages: 'Why MeloTutor' };
  var crumb = $('#crumbNow');
  var ids = ['learners', 'earn', 'certSection', 'process', 'standards', 'onboarding', 'advantages'];
  if ('IntersectionObserver' in window) {
    var cur = 'top';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { cur = e.target.id; if (crumb) crumb.textContent = names[cur] || 'Overview'; $$('#appNav [data-spy]').forEach(function (a) { a.classList.toggle('act', a.getAttribute('data-spy') === cur); }); } });
    }, { rootMargin: '-30% 0px -60% 0px' });
    ids.forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
})();
