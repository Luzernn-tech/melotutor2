(function () {
  'use strict';
  /* Nyra: a calm, scripted rescue assistant. She appears only when someone tapped Pay,
     went to checkout, and came back without completing payment. */
  var sb = window.sb;
  var KEY = 'mt_nyra', SNOOZE = 'mt_nyra_snooze', SHOWN = 'mt_nyra_n';
  var SUPPORT = 'petermwasighwaa@gmail.com', WA = 'https://wa.me/254105961022';
  function waLink(t) { return WA + '?text=' + encodeURIComponent(t); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  function track(ev) { try { if (window.MT_TRACK) window.MT_TRACK(ev); } catch (e) { /* ignore */ } }

  /* remember that this person went to checkout */
  if (window.MT_TRACK && !window.MT_TRACK.__nyra) {
    var orig = window.MT_TRACK;
    window.MT_TRACK = function (ev) { if (ev === 'pay_click') { set(KEY, String(Date.now())); del(SNOOZE); } return orig(ev); };
    window.MT_TRACK.__nyra = true;
  }

  var user = null, root = null, hiddenAt = 0, active = false;

  var AV = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="nyg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f08a4b"/><stop offset="1" stop-color="#c8481a"/></linearGradient></defs>' +
    '<rect width="100" height="100" fill="url(#nyg)"/>' +
    '<path d="M14 100c2-20 16-30 36-30s34 10 36 30z" fill="#161616"/>' +
    '<path d="M40 70l10 14 10-14z" fill="#f3eee3"/>' +
    '<rect x="43" y="56" width="14" height="16" rx="6" fill="#7a4a2f"/>' +
    '<ellipse cx="50" cy="42" rx="17" ry="20" fill="#8d5a3b"/>' +
    '<path d="M31 40c-3-17 8-27 19-27s22 10 19 27c-3-8-8-13-19-13s-16 5-19 13z" fill="#1b1210"/>' +
    '<circle cx="50" cy="13" r="8" fill="#1b1210"/>' +
    '<circle cx="43" cy="43" r="1.8" fill="#1b1210"/><circle cx="57" cy="43" r="1.8" fill="#1b1210"/>' +
    '<path d="M44 51c3 3 9 3 12 0" stroke="#5a2a1a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<circle cx="33" cy="48" r="2.2" fill="#e9c46a"/><circle cx="67" cy="48" r="2.2" fill="#e9c46a"/></svg>';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function avatar() { var s = el('span', 'ny-av'); s.innerHTML = AV; return s; }

  function firstName() {
    var n = user && user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name || user.user_metadata.username);
    return n ? String(n).trim().split(/\s+/)[0] : '';
  }
  function payUrl() { return window.MT_PAY_URL_FOR ? window.MT_PAY_URL_FOR(user && user.email) : '#'; }
  function mailto(subject, body) { return 'mailto:' + SUPPORT + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); }

  function build() {
    if (root) return;
    root = el('div'); root.id = 'nyra'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Nyra, MeloTutor assistant');
    document.body.appendChild(root);
  }
  function fab() {
    root.textContent = '';
    var b = el('button', 'ny-fab'); b.type = 'button'; b.appendChild(avatar()); b.appendChild(el('span', '', 'Need a hand?'));
    b.onclick = function () { menu(); };
    root.appendChild(b); root.hidden = false;
  }
  function panel(msgs, opts, extra) {
    root.textContent = '';
    var p = el('div', 'ny-panel');
    var h = el('div', 'ny-head'); h.appendChild(avatar());
    var t = el('div'); t.appendChild(el('b', '', 'Nyra')); t.appendChild(el('small', '', 'MeloTutor assistant')); h.appendChild(t);
    var x = el('button', 'ny-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { snooze(); fab(); }; h.appendChild(x);
    p.appendChild(h);
    var body = el('div', 'ny-body');
    msgs.forEach(function (m) { body.appendChild(el('p', 'ny-msg', m)); });
    if (opts && opts.length) {
      var list = el('div', 'ny-opts');
      opts.forEach(function (o) {
        var a;
        if (o.href) {
          a = el('a', o.cta ? 'ny-cta' : 'ny-opt', o.label); a.href = o.href;
          if (o.blank) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
          a.addEventListener('click', function () { if (o.ev) track(o.ev); if (o.after) o.after(); });
        } else {
          a = el('button', o.cta ? 'ny-cta' : 'ny-opt', o.label); a.type = 'button';
          a.onclick = function () { if (o.ev) track(o.ev); o.go(); };
        }
        list.appendChild(a);
      });
      body.appendChild(list);
    }
    if (extra) body.appendChild(extra);
    p.appendChild(body); root.appendChild(p); root.hidden = false;
  }
  function snooze() { set(SNOOZE, String(Date.now() + 12 * 3600e3)); }
  function backBtn() { var b = el('button', 'ny-link', 'Back to options'); b.type = 'button'; b.onclick = menu; return b; }

  function checkPaid() {
    if (!sb || !user) return Promise.resolve('unknown');
    return sb.from('certificates').select('status').eq('user_id', user.id).eq('status', 'issued').limit(1).then(function (r) {
      if (r.data && r.data.length) return 'paid';
      return sb.from('certificate_orders').select('status').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).then(function (o) {
        var s = o.data && o.data[0] && o.data[0].status; return s === 'paid' ? 'confirming' : 'unpaid';
      });
    }).catch(function () { return 'unknown'; });
  }

  function menu() {
    var n = firstName();
    panel([
      (n ? 'Hi ' + n + ', ' : 'Hi, ') + "I'm Nyra, MeloTutor's assistant. I noticed you went to checkout but the payment has not gone through.",
      'No pressure at all. Could you tell me what happened? It takes ten seconds and I can point you the right way.'
    ], [
      { label: 'I already paid', ev: 'nyra_paid', go: paid },
      { label: 'The checkout looked unfamiliar', ev: 'nyra_unsure', go: unsure },
      { label: 'My payment did not work', ev: 'nyra_failed', go: failed },
      { label: 'I want to know what I get first', ev: 'nyra_info', go: info },
      { label: "I'll do it later", ev: 'nyra_later', go: later }
    ]);
  }
  function paid() {
    panel(['Thank you. Let me check for you now.'], null);
    checkPaid().then(function (s) {
      if (s === 'paid') { del(KEY); location.replace('dashboard'); return; }
      if (s === 'confirming') { panel(['Your payment has been received and your certificate is being issued. This page will open your dashboard in a moment.'], null); return; }
      var opts = [{ label: 'Check again', go: paid }];
      opts.push({ label: 'Chat with us on WhatsApp', href: waLink('Hi MeloTutor, I paid the $1.00 certification but my account is not unlocked. Account email: ' + ((user && user.email) || '')), blank: true, ev: 'nyra_contact' });
      if (user) opts.push({ label: 'Email us with my details', href: mailto('Payment not showing', 'Hi, I paid the $1.00 MeloTutor certification but my account is not unlocked.\nAccount email: ' + (user.email || '') + '\nPayment reference or email used at checkout: '), ev: 'nyra_contact' });
      panel(user
        ? ['I cannot see your payment yet. Confirmation can take a few minutes. Please make sure you paid with the same email as your account: ' + (user.email || '') + '.', 'If it has been more than 15 minutes, email us your payment reference and we will unlock your account.']
        : ['Please sign in with the same email address you used at checkout. Your dashboard opens automatically once your payment is confirmed.'],
        opts, backBtn());
    });
  }
  function unsure() {
    panel([
      'That is a fair concern. The payment page belongs to Chariow, our secure payment partner, so it looks different from MeloTutor.',
      'MeloTutor never sees your card or mobile money details. The total is a one-time $1.00, and it opens your tutor dashboard straight away.'
    ], [{ label: 'Continue to secure checkout', cta: true, href: payUrl(), blank: true, ev: 'nyra_retry', after: snooze }], backBtn());
  }
  function failed() {
    panel([
      'Sorry about that. A few things usually fix it: check you have enough balance, approve the prompt on your phone quickly, and try a different payment method if one is offered.',
      'You can try again now. If it still fails, email us and we will help you finish.'
    ], [
      { label: 'Try again', cta: true, href: payUrl(), blank: true, ev: 'nyra_retry', after: snooze },
      { label: 'Chat with us on WhatsApp', href: waLink('Hi MeloTutor, my $1.00 payment did not go through. Account email: ' + ((user && user.email) || '')), blank: true, ev: 'nyra_contact' },
      { label: 'Email us for help', href: mailto('Payment problem', 'Hi, I could not complete the $1.00 MeloTutor payment.\nAccount email: ' + ((user && user.email) || '') + '\nCountry and payment method I tried: '), ev: 'nyra_contact' }
    ], backBtn());
  }
  function info() {
    panel([
      'Of course. The one-time $1.00 certification opens your tutor dashboard. With it you can:',
      '\u2022 Complete up to 4 paid tasks a day\n\u2022 Take tutoring sessions from $4 an hour\n\u2022 Withdraw to mobile money, processed within 24 hours',
      'Earnings depend on the work you complete. Your certificate stays valid and is yours to keep.'
    ], [{ label: 'Continue to secure checkout', cta: true, href: payUrl(), blank: true, ev: 'nyra_retry', after: snooze }], backBtn());
  }
  function later() {
    snooze();
    panel(['No problem. Your account stays ready, and you can finish whenever you like. I will be here if you need me.'], [{ label: 'Close', go: fab }]);
  }

  function shouldShow() {
    var t = Number(get(KEY) || 0); if (!t) return false;
    if (Date.now() - t > 3 * 864e5) { del(KEY); return false; }
    if (Number(get(SNOOZE) || 0) > Date.now()) return false;
    if (Number(get(SHOWN) || 0) >= 4) return false;
    return true;
  }
  function trigger() {
    if (active || !shouldShow()) return;
    checkPaid().then(function (s) {
      if (s === 'paid') { del(KEY); return; }
      if (s === 'confirming') return;
      build(); active = true; set(SHOWN, String(Number(get(SHOWN) || 0) + 1)); track('nyra_shown'); menu();
    });
  }

  function init() {
    if (!sb) return;
    sb.auth.getSession().then(function (s) { user = s && s.data && s.data.session ? s.data.session.user : null; }).catch(function () {}).then(function () {
      var t = Number(get(KEY) || 0);
      if (t && Date.now() - t > 30000) setTimeout(trigger, 2500);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { hiddenAt = Date.now(); return; }
        if (hiddenAt && Date.now() - hiddenAt >= 15000) setTimeout(trigger, 800);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
