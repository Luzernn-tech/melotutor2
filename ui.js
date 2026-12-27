/* MeloTutor UI layer behaviour: collapsible sidebars, shortcuts. Adds behaviour only. */
(function () {
  'use strict';
  var body = document.body, page = body.getAttribute('data-page');
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function setNav(c) { body.classList.toggle('nav-collapsed', c); set('mt_nav', c ? '1' : '0'); }
  if (page !== 'app' && page !== 'admin') return;
  setNav(get('mt_nav') === '1');
  if (window.matchMedia && window.matchMedia('(max-width: 720px)').matches) Array.prototype.forEach.call(document.querySelectorAll('details.fold'), function (d) { d.removeAttribute('open'); });
  var ICON = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';
  function mk() {
    var host = document.querySelector('.side .brand') || document.querySelector('.sidebar .sb-brand');
    if (!host || document.querySelector('.nav-toggle')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'nav-toggle'; b.setAttribute('aria-label', 'Collapse sidebar'); b.title = 'Collapse sidebar ([)'; b.innerHTML = ICON;
    b.addEventListener('click', function (e) { e.preventDefault(); setNav(!body.classList.contains('nav-collapsed')); });
    host.appendChild(b);
  }
  mk();
  document.addEventListener('keydown', function (e) {
    var t = (e.target.tagName || '').toLowerCase();
    if (t === 'input' || t === 'textarea' || t === 'select' || e.target.isContentEditable) return;
    if (e.key === '[') setNav(!body.classList.contains('nav-collapsed'));
  });
})();

/* Skip link for keyboard users */
(function () {
  function init() {
    var m = document.querySelector('main, [role="main"]');
    if (!m || document.querySelector('.skip-link')) return;
    if (!m.id) m.id = 'main-content';
    var a = document.createElement('a');
    a.className = 'skip-link'; a.href = '#' + m.id; a.textContent = 'Skip to content';
    a.addEventListener('click', function () { m.setAttribute('tabindex', '-1'); m.focus(); });
    document.body.insertBefore(a, document.body.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
