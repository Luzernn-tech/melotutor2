(function () {
  'use strict';
  var sb = window.sb; if (!sb) return;
  var id = ''; try { id = localStorage.getItem('mt_anon') || ''; if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); localStorage.setItem('mt_anon', id); } } catch (e) { id = ''; }
  var uid = null;
  function track(ev) {
    try { sb.from('funnel_events').insert({ anon_id: id || null, user_id: uid, event: ev, path: location.pathname.slice(0, 80) }).then(function () {}, function () {}); } catch (e) { /* tracking never blocks the page */ }
  }
  window.MT_TRACK = track;
  var p = location.pathname.replace(/\.html$/, '').replace(/^\//, '') || 'index';
  var map = { index: 'view_home', signup: 'view_signup', certification: 'view_certification' };
  Promise.resolve().then(function () { return sb.auth.getSession(); }).then(function (s) { uid = s && s.data && s.data.session ? s.data.session.user.id : null; }).catch(function () {}).then(function () { if (map[p]) track(map[p]); });
})();
