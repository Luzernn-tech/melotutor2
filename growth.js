/* MeloTutor growth layer: live proof, signed-in call-to-action, certificate-to-checkout link, testimonials.
   Everything here fails quietly: if the database is unreachable the page still works. */
(function () {
  'use strict';
  var sb = window.sb;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var n = function (v) { return (Number(v) || 0).toLocaleString('en-US'); };

  /* 1. real numbers, only shown when they are real */
  function loadStats() {
    if (!sb) return;
    sb.rpc('public_stats').then(function (r) {
      if (r.error || !r.data) return;
      var d = r.data, items = [];
      if (d.certified_tutors > 0) items.push('<div><strong>' + n(d.certified_tutors) + '</strong><span>verified tutors</span></div>');
      if (d.sessions_completed > 0) items.push('<div><strong>' + n(d.sessions_completed) + '</strong><span>sessions taught</span></div>');
      if (d.paid_out_kes > 0) items.push('<div><strong>KSh ' + n(d.paid_out_kes) + '</strong><span>paid to tutors</span></div>');
      if (d.open_briefs > 0) items.push('<div><strong>' + n(d.open_briefs) + '</strong><span>open learner briefs</span></div>');
      var box = $('#trustStrip');
      if (box && items.length) { box.innerHTML = items.join(''); box.hidden = false; }
    }).catch(function () { });
  }

  /* 2. testimonials: appear only when an admin has added and approved real ones */
  function loadVoices() {
    if (!sb) return;
    sb.from('testimonials').select('name,role,country,quote').eq('approved', true).order('sort').limit(6).then(function (r) {
      if (r.error || !r.data || !r.data.length) return;
      $('#voicesGrid').innerHTML = r.data.map(function (t) {
        return '<figure class="voice"><blockquote>“' + esc(t.quote) + '”</blockquote><figcaption><b>' + esc(t.name) + '</b><span>' + esc([t.role, t.country].filter(Boolean).join(' · ')) + '</span></figcaption></figure>';
      }).join('');
      $('#voices').hidden = false;
    }).catch(function () { });
  }

  /* 3. signed-in people get "Go to dashboard", not "Start earning" */
  function adaptCtas() {
    if (!sb) return;
    sb.auth.getSession().then(function (r) {
      if (!(r.data && r.data.session)) return;
      document.querySelectorAll('[data-cta="primary"]').forEach(function (a) {
        a.textContent = /→/.test(a.textContent) ? 'Go to dashboard →' : 'Dashboard';
        a.setAttribute('href', 'dashboard');
      });
      var sub = document.querySelector('#stickyCta span'); if (sub) sub.textContent = 'Welcome back';
      var st = document.querySelector('#stickyCta strong'); if (st) st.textContent = 'Your tutor dashboard';
      var cc = $('#certCta'); if (cc) cc.setAttribute('href', 'certification');
    }).catch(function () { });
  }

  /* 4. certificate preview -> checkout: remember the name, keep the price in step with the fee box */
  function wireCertCta() {
    var input = $('#certInputName'), cta = $('#certCta'), price = $('#certCtaPrice'), fee = $('#feePriceDisplay');
    if (input) input.addEventListener('input', function () {
      try { localStorage.setItem('mt_cert_name', input.value.trim()); } catch (e) { }
    });
    function sync() {
      if (!price || !fee) return;
      var m = fee.textContent.trim().match(/^(\S+(?:\s\S+)?)\s+certificate fee/);
      var t = m ? m[1] : fee.textContent.trim().split(' certificate')[0];
      if (t) price.textContent = '· ' + t;
    }
    sync();
    if (fee && window.MutationObserver) new MutationObserver(sync).observe(fee, { childList: true, characterData: true, subtree: true });
  }

  /* 5. sticky bar: leave room for the help buttons, hide while a dialog is open */
  function stickyBar() {
    var bar = $('#stickyCta'); if (!bar) return;
    document.body.classList.add('has-sticky');
    var obs = new MutationObserver(function () {
      var open = document.querySelector('.backdrop:not([hidden]), .cmodal:not([hidden])');
      bar.classList.toggle('away', !!open);
    });
    obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }

  loadStats(); loadVoices(); adaptCtas(); wireCertCta(); stickyBar();
})();
