/* Sign up / log in: inline validation and a password strength hint.
   Progressive enhancement only: it never blocks or changes submission. */
(function () {
  function $(id) { return document.getElementById(id); }
  function field(el) { return el && el.closest('.field'); }
  function setErr(el, msg) {
    var f = field(el); if (!f) return;
    var e = f.querySelector('.field-err');
    if (!msg) { f.classList.remove('invalid'); el.removeAttribute('aria-invalid'); if (e) e.remove(); return; }
    f.classList.add('invalid'); el.setAttribute('aria-invalid', 'true');
    if (!e) { e = document.createElement('div'); e.className = 'field-err'; e.setAttribute('role', 'alert'); f.appendChild(e); }
    e.textContent = msg;
  }
  var rules = {
    authName: function (v) { return v.trim().split(/\s+/).filter(Boolean).length < 2 ? 'Enter at least two names.' : ''; },
    authUsername: function (v) { return /^[A-Za-z0-9_]{3,24}$/.test(v) ? '' : 'Use 3 to 24 letters, numbers or underscores.'; },
    authCountry: function (v) { return v ? '' : 'Select your country.'; },
    authEmail: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.'; },
    loginEmail: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.'; },
    authPassword: function (v) { return v.length >= 6 ? '' : 'Use at least 6 characters.'; },
    loginPassword: function (v) { return v ? '' : 'Enter your password.'; }
  };
  Object.keys(rules).forEach(function (id) {
    var el = $(id); if (!el) return;
    el.addEventListener('blur', function () { if (el.value !== '' || el.tagName === 'SELECT') setErr(el, rules[id](el.value)); });
    el.addEventListener('input', function () { if (field(el).classList.contains('invalid')) setErr(el, rules[id](el.value)); });
    el.addEventListener('change', function () { if (el.tagName === 'SELECT') setErr(el, rules[id](el.value)); });
  });
  /* password strength (signup only) */
  var pw = $('authPassword');
  if (pw) {
    var wrap = pw.closest('.field');
    var meter = document.createElement('div');
    meter.className = 'pw-meter'; meter.setAttribute('aria-live', 'polite');
    meter.innerHTML = '<span class="pw-bars"><i></i><i></i><i></i></span><span class="pw-lbl"></span>';
    wrap.appendChild(meter);
    pw.addEventListener('input', function () {
      var v = pw.value, s = 0;
      if (v.length >= 6) s = 1;
      if (v.length >= 9 && /[A-Za-z]/.test(v) && /\d/.test(v)) s = 2;
      if (v.length >= 12 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v)) s = 3;
      meter.setAttribute('data-s', v ? String(s) : '');
      meter.querySelector('.pw-lbl').textContent = !v ? '' : s === 0 ? 'Too short' : s === 1 ? 'Okay' : s === 2 ? 'Good' : 'Strong';
    });
  }
})();
