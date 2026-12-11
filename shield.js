/* MeloTutor task integrity shield. Deterrence only: a web page cannot see other apps or screenshots,
   so every submission is still reviewed by the team before anyone is paid. */
(function () {
  'use strict';
  var sb = window.sb; if (!sb) return;
  var taskId = new URLSearchParams(location.search).get('id');
  var email = '', tabSwitches = 0, lastLog = 0, wmTimer = 0;

  function $(id) { return document.getElementById(id); }
  function log(kind) {
    var now = Date.now(); if (now - lastLog < 4000) return; lastLog = now;
    sb.from('task_flags').insert({ task_id: taskId || null, kind: kind }).then(function () {}, function () {});
  }
  function inWork(t) { return t && t.closest && t.closest('#tWork, #tRules'); }

  function start() {
    var css = document.createElement('style');
    css.textContent =
      '#tWork,#tRules{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
      '#tWork textarea,#tWork input,#tWork [contenteditable]{-webkit-user-select:text;user-select:text}' +
      '.shield-blur #tWork{filter:blur(12px);pointer-events:none}.shield-blur::after{content:"Return to this tab to continue";position:fixed;inset:0;display:grid;place-items:center;font:600 18px Inter,sans-serif;color:var(--text,#111);z-index:60;pointer-events:none}' +
      '.shield-banner{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line-strong,#ccc);background:var(--surface2,#f6f1e4);border-radius:14px;padding:12px 14px;margin:0 0 14px;font-size:13.5px;line-height:1.5;color:var(--text,#111)}' +
      '.shield-banner b{display:block;margin-bottom:2px}' +
      '#shieldWm{position:fixed;inset:0;z-index:50;pointer-events:none;overflow:hidden;opacity:.07;color:var(--text,#000);font:600 13px Inter,sans-serif}' +
      '#shieldWm span{position:absolute;white-space:nowrap;transform:rotate(-24deg)}' +
      '@media print{body{display:none!important}}';
    document.head.appendChild(css);

    var html = '<div class="shield-banner" role="note"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;margin-top:2px"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/></svg><div><b>No AI tools. Type your own answers.</b>AI tools are not allowed on tasks. Copying, pasting and switching tabs are blocked, and every submission is checked by our team before it is paid.</div></div>';
    ['tRules', 'tWork'].forEach(function (id) {
      var el = $(id); if (el && !el.querySelector('.shield-banner')) el.insertAdjacentHTML('afterbegin', html);
    });

    function wm() {
      var box = $('shieldWm'); if (!box) { box = document.createElement('div'); box.id = 'shieldWm'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box); }
      var t = (email || 'MeloTutor') + ' · ' + new Date().toISOString().slice(0, 16).replace('T', ' '), out = '';
      for (var y = 0; y < 14; y++) for (var x = 0; x < 4; x++) out += '<span style="top:' + (y * 110 - 40) + 'px;left:' + (x * 340 - 60 + (y % 2) * 120) + 'px">' + t.replace(/</g, '') + '</span>';
      box.innerHTML = out;
    }
    wm(); wmTimer = setInterval(wm, 30000);

    ['copy', 'cut', 'paste', 'drop', 'dragstart', 'contextmenu', 'selectstart'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (!inWork(e.target) && ev !== 'paste') return;
        if (ev === 'selectstart' && e.target.closest && e.target.closest('textarea,input')) return;
        e.preventDefault();
        if (ev === 'paste' || ev === 'copy' || ev === 'cut' || ev === 'drop') log(ev);
      }, true);
    });

    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
      var block = k === 'printscreen' || k === 'f12' || (mod && ['p', 's', 'c', 'v', 'x', 'u', 'a'].indexOf(k) > -1) || (mod && e.shiftKey && ['i', 'j', 'c', 's', '3', '4', '5'].indexOf(k) > -1);
      if (block) { e.preventDefault(); e.stopPropagation(); log('shortcut_' + k); }
    }, true);
    document.addEventListener('keyup', function (e) {
      if ((e.key || '').toLowerCase() === 'printscreen') { try { navigator.clipboard.writeText(''); } catch (x) {} log('printscreen'); }
    }, true);

    function away() { document.documentElement.classList.add('shield-blur'); tabSwitches++; log('tab_switch'); }
    function back() { document.documentElement.classList.remove('shield-blur'); }
    document.addEventListener('visibilitychange', function () { document.hidden ? away() : back(); });
    window.addEventListener('blur', function () { if (!$('tWork').hidden) away(); });
    window.addEventListener('focus', back);
  }

  Promise.all([
    sb.from('app_flags').select('enabled').eq('key', 'task_shield_active').maybeSingle(),
    sb.auth.getSession()
  ]).then(function (r) {
    var on = !(r[0] && r[0].data && r[0].data.enabled === false);
    var s = r[1] && r[1].data && r[1].data.session; email = s && s.user ? (s.user.email || s.user.id) : '';
    if (on) start();
  }).catch(function () { start(); });
})();
