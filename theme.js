/* MeloTutor theme: light / dark. Remembers the choice; follows the phone until one is chosen.
   Put <script src="theme.js"></script> in <head> (it runs early so there is no flash). */
(function () {
  'use strict';
  var KEY = 'mt_theme', root = document.documentElement;
  function stored() { try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : ''; } catch (e) { return ''; } }
  function system() { return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function apply(m) {
    root.setAttribute('data-theme', m);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', m === 'dark' ? '#111111' : '#f3eee3');
  }
  apply(stored() || system());
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var on = function () { if (!stored()) apply(system()); };
    if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on);
  }
  var ICON = '<svg class="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>' +
             '<svg class="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function toggle() { var n = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(KEY, n); } catch (e) { /* ignore */ } apply(n); }
  function wire() {
    var btns = document.querySelectorAll('[data-theme-toggle]');
    if (!btns.length) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-theme-toggle', ''); b.className = 'theme-toggle floating';
      document.body.appendChild(b); btns = [b];
    }
    Array.prototype.forEach.call(btns, function (b) {
      b.classList.add('theme-toggle'); b.setAttribute('aria-label', 'Switch between light and dark theme'); b.title = 'Light / dark';
      if (!b.querySelector('svg')) b.innerHTML = ICON;
      b.addEventListener('click', toggle);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();

/* Safety: stop the site being framed by other sites (clickjacking / look-alike overlays), limit referrer leaks,
   and remind people where MeloTutor will and will not ask for details. */
(function () {
  'use strict';
  try { if (window.top !== window.self) { window.top.location = window.self.location; } } catch (e) { document.documentElement.style.display = 'none'; }
  if (!document.querySelector('meta[name="referrer"]')) {
    var m = document.createElement('meta'); m.name = 'referrer'; m.content = 'strict-origin-when-cross-origin'; document.head.appendChild(m);
  }
  var p = location.pathname.replace(/\/$/, '').split('/').pop().replace('.html', '');
  if (['login', 'signup', 'certification', 'payment'].indexOf(p) < 0) return;
  function add() {
    if (document.getElementById('mtSafe')) return;
    var d = document.createElement('p'); d.id = 'mtSafe';
    d.style.cssText = 'max-width:520px;margin:22px auto 28px;padding:0 16px;text-align:center;font:500 12.5px/1.5 Inter,system-ui,sans-serif;opacity:.7';
    d.textContent = 'Stay safe: only enter your password on melotutor.site. MeloTutor never asks for your password, PIN or card details by message, email or WhatsApp.';
    document.body.appendChild(d);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
