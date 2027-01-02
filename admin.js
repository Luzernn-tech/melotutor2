/* MeloTutor admin panel. Every action goes through Supabase RLS / admin_* RPCs, so only admins can use it. */
(function () {
  'use strict';
  var U = window.AUI, $ = U.$, esc = U.esc, sb = window.sb;
  var main = $('#main'), SECTIONS = [
    ['today', 'Today', 'home', 'What happened today and what needs you'], ['overview', 'Overview', 'home', 'Growth, revenue and what needs you'], ['users', 'Users', 'users', 'Everyone who joined, with filters'],
    ['approvals', 'Approvals', 'check', 'Applications, certificates, orders, reservations'], ['sessions', 'Sessions', 'cal', 'Upcoming, overdue and recurring'],
    ['money', 'Payouts', 'cash', 'Withdrawals and earnings'], ['tasks', 'Tasks', 'task', 'Teaching tasks and submissions'],
    ['requests', 'Learner requests', 'req', 'Requests tutors can reserve'], ['referrals', 'Referrals', 'gift', 'Invites and rewards'],
    ['announce', 'Announcements', 'bell', 'Banners and messages'], ['funnel', 'Funnel', 'check', 'Where visitors drop off'], ['email', 'Email', 'bell', 'Message users by email'], ['mcp', 'Creator posts', 'task', 'Review proof screenshots'], ['flags', 'Switches', 'log', 'Turn features on or off'], ['audit', 'Audit log', 'log', 'Every admin action']
  ];
  var cur = 'overview', STATS = null, tok = 0;

  /* ---------- helpers ---------- */
  function rpc(name, args, okMsg) {
    return sb.rpc(name, args || {}).then(function (r) {
      if (r.error) { U.toast(r.error.message, 'err'); return null; }
      if (okMsg) U.toast(okMsg, 'ok'); return r.data == null ? true : r.data;
    });
  }
  function q(p) { return p.then(function (r) { if (r.error) { U.toast(r.error.message, 'err'); return []; } return r.data || []; }); }
  function profMap(ids) {
    ids = Array.from(new Set(ids.filter(Boolean))); if (!ids.length) return Promise.resolve({});
    return q(sb.from('profiles').select('id,full_name,username,email').in('id', ids)).then(function (rows) { var m = {}; rows.forEach(function (p) { m[p.id] = p; }); return m; });
  }
  function nm(p, fb) { return p ? (p.full_name || p.username || p.email || fb) : (fb || 'Unknown'); }
  function userCell(p, fb, sub) { var n = nm(p, fb); return '<div class="cell-user"><span class="av">' + esc(U.initials(n)) + '</span><div><b>' + esc(n) + '</b><span>' + esc(sub || (p && p.email) || '') + '</span></div></div>'; }
  function table(heads, rows, empty) {
    if (!rows.length) return '<div class="empty">' + esc(empty || 'Nothing here') + '</div>';
    return '<div class="tbl-wrap"><table class="t"><thead><tr>' + heads.map(function (h) { return '<th' + (h[0] === '#' ? ' class="num"' : '') + '>' + esc(h.replace(/^#/, '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function wireActions(root, fn) {
    U.$$('[data-act]', root).forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); fn(b.dataset.act, b.dataset, b); }); });
  }
  function busy(b, on) { if (b) b.disabled = on; }
  function render(html) { main.innerHTML = html; }
  function loading() { main.innerHTML = '<div class="kpis"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div><div class="skeleton" style="height:260px"></div>'; }
  function delta(a, b) { if (!b) return a ? '<span class="d up">new this period</span>' : '<span class="d">no change</span>'; var p = Math.round((a - b) / b * 100); return '<span class="d ' + (p >= 0 ? 'up' : 'down') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '% vs previous</span>'; }

  /* ---------- navigation ---------- */
  function buildNav() {
    $('#nav').innerHTML = SECTIONS.map(function (s) { return '<a href="#' + s[0] + '" data-s="' + s[0] + '">' + U.ic(s[2]) + '<span>' + s[1] + '</span><span class="cnt" id="cnt-' + s[0] + '" hidden></span></a>'; }).join('');
  }
  function go() {
    var h = (location.hash || '#today').slice(1); if (!SECTIONS.some(function (s) { return s[0] === h; })) h = 'overview';
    cur = h; var s = SECTIONS.filter(function (x) { return x[0] === h; })[0];
    U.$$('#nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.s === h); });
    $('#pageTitle').textContent = s[1]; $('#pageSub').textContent = s[3]; document.title = s[1] + ' | MeloTutor Admin';
    $('#sidebar').classList.remove('open'); $('#scrim').hidden = true; window.scrollTo(0, 0);
    load();
  }
  function load() {
    var my = ++tok; loading();
    var fn = { today: vToday, overview: vOverview, users: vUsers, approvals: vApprovals, sessions: vSessions, money: vMoney, tasks: vTasks, requests: vRequests, referrals: vReferrals, announce: vAnnounce, funnel: vFunnel, email: vEmail, mcp: vMcp, flags: vFlags, audit: vAudit }[cur];
    Promise.resolve().then(function () { return fn(function () { return my === tok; }); }).catch(function (e) { render('<div class="card p"><div class="empty">Could not load: ' + esc(e.message || e) + '</div></div>'); });
  }
  function setBadge(id, n) { var b = $('#cnt-' + id); if (!b) return; b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
  function fetchStats() {
    return sb.rpc('admin_stats').then(function (r) {
      if (r.error) throw new Error(r.error.message);
      STATS = r.data; var qs = STATS.queues || {};
      setBadge('approvals', (qs.certificates_pending || 0) + (qs.applications_pending || 0) + (qs.reservations_pending || 0));
      setBadge('money', qs.withdrawals_processing || 0); setBadge('tasks', qs.submissions_pending || 0);
      setBadge('sessions', (STATS.sessions || {}).overdue || 0);
      sb.rpc('admin_mcp_pending').then(function (m) { if (m && m.data) { setBadge('mcp', m.data.posts || 0); var el = $('#cnt-mcp'); if (el) el.title = (m.data.posts || 0) + ' posts from ' + (m.data.creators || 0) + ' creators waiting'; } });
      return STATS;
    });
  }

  /* ---------- TODAY ---------- */
  function vToday(alive) {
    return sb.rpc('admin_today').then(function (r) {
      if (!alive()) return; if (r.error || !r.data) throw new Error(r.error ? r.error.message : 'No data');
      var d = r.data, n = U.n;
      var cmp = function (a, b) { var t = a - b; return '<span class="d ' + (t >= 0 ? 'up' : 'down') + '">' + (t >= 0 ? '\u25b2 ' : '\u25bc ') + Math.abs(t) + ' vs yesterday (' + b + ')</span>'; };
      var kpi = function (label, v, sub) { return '<div class="card kpi"><div class="k">' + label + '</div><div class="v">' + v + '</div><div class="sub">' + (sub || '') + '</div></div>'; };
      var conv = d.pay_clicks_today ? Math.round(d.sales_today / d.pay_clicks_today * 100) + '% of pay taps' : 'no pay taps yet';
      var todo = function (label, count, hash, extra) { return '<a class="card p todo' + (count ? ' on' : '') + '" href="#' + hash + '" style="display:flex;justify-content:space-between;align-items:center;gap:12px;text-decoration:none;color:inherit"><span><b>' + label + '</b>' + (extra ? '<br><span class="muted">' + extra + '</span>' : '') + '</span><span class="tag ' + (count ? 'warn' : 'ok') + '">' + (count ? count + ' waiting' : 'All clear') + '</span></a>'; };
      var max = Math.max.apply(null, (d.week || []).map(function (x) { return Math.max(x.signups, x.sales * 5, 1); }));
      var bars = (d.week || []).map(function (x) { var dt = new Date(x.day + 'T00:00:00'); return '<div style="flex:1;display:grid;gap:4px;justify-items:center"><div style="display:flex;align-items:flex-end;gap:3px;height:90px"><i title="' + x.signups + ' signups" style="width:11px;border-radius:5px 5px 0 0;background:#0e6b63;height:' + Math.max(4, x.signups / max * 100) + '%"></i><i title="' + x.sales + ' sales" style="width:11px;border-radius:5px 5px 0 0;background:#d9541e;height:' + Math.max(4, x.sales * 5 / max * 100) + '%"></i></div><small class="muted">' + dt.toLocaleDateString('en-GB', { weekday: 'short' }) + '</small><small><b>' + x.sales + '</b></small></div>'; }).join('');
      render('<div class="kpis">' + kpi('Sales today', n(d.sales_today), cmp(d.sales_today, d.sales_yesterday) + ' \u00b7 ' + conv) + kpi('Signups today', n(d.signups_today), cmp(d.signups_today, d.signups_yesterday)) + kpi('Pay taps today', n(d.pay_clicks_today), cmp(d.pay_clicks_today, d.pay_clicks_yesterday)) + kpi('Certificate views', n(d.views_cert_today), 'Emails sent today: ' + n(d.emails_sent_today) + ' \u00b7 waiting: ' + n(d.emails_waiting)) + '</div>' +
        '<div class="card p"><div class="card-head"><div><h2>Needs you</h2><p class="sub">Tap a row to open it.</p></div></div><div style="display:grid;gap:10px">' +
        todo('Tasks to review', d.tasks_to_review, 'tasks') + todo('Withdrawals waiting', d.withdrawals_waiting, 'money', d.withdrawals_waiting ? U.kes(d.withdrawals_waiting_kes) + ' to send' : '') + todo('Creator posts to review', d.creator_posts, 'mcp') + todo('Certificates pending', d.certs_pending, 'approvals') + '</div></div>' +
        '<div class="card p" style="margin-top:14px"><div class="card-head"><div><h2>Last 7 days</h2><p class="sub"><span style="color:#0e6b63">\u25a0</span> signups &nbsp; <span style="color:#d9541e">\u25a0</span> sales (bar is 5\u00d7 scale, number below is sales)</p></div></div><div style="display:flex;gap:6px;align-items:flex-end">' + bars + '</div></div>');
    });
  }
  function subChecks(s, t) {
    var out = [], sec = s.submitted_at && s.started_at ? (new Date(s.submitted_at) - new Date(s.started_at)) / 1000 : null, lim = (t.time_limit_min || 0) * 60;
    if (sec != null) { var m = Math.floor(sec / 60), ss = Math.round(sec % 60); out.push('<span class="muted">Took ' + m + 'm ' + ss + 's of ' + t.time_limit_min + 'm</span>'); if (lim && sec < lim * 0.25) out.push('<span class="tag bad">Very fast</span>'); else if (lim && sec < lim * 0.4) out.push('<span class="tag warn">Fast</span>'); }
    var chars = 0, parts = 0; if (s.answers && typeof s.answers === 'object') Object.keys(s.answers).forEach(function (k) { chars += String(s.answers[k] == null ? '' : s.answers[k]).length; parts++; });
    if (t.kind === 'translation' || t.kind === 'questions') { out.push('<span class="muted">' + chars + ' characters</span>'); var need = t.kind === 'translation' ? (t.source_text || '').length * 0.6 : 90 * Math.max(parts, 1); if (need && chars < need) out.push('<span class="tag bad">Short</span>'); }
    var g = s.integrity || {}; if (g.pasteAttempts > 0) out.push('<span class="tag warn">Paste tried \u00d7' + g.pasteAttempts + '</span>'); if (g.copyAttempts > 0) out.push('<span class="tag warn">Copy tried \u00d7' + g.copyAttempts + '</span>');
    if (g.keystrokes != null && g.keystrokes < 20 && t.kind !== 'marking') out.push('<span class="tag bad">Barely typed</span>');
    return out.join('<br>');
  }
  /* ---------- OVERVIEW ---------- */
  function vOverview(alive) {
    return fetchStats().then(function (S) {
      if (!alive()) return;
      var u = S.users || {}, o = S.orders || {}, qs = S.queues || {}, m = S.money || {}, se = S.sessions || {}, rf = S.referrals || {};
      var kpi = function (label, v, d, ic, link) { return '<div class="card kpi' + (link ? ' link' : '') + '"' + (link ? ' data-go="' + link + '"' : '') + '><div class="k">' + label + '<span class="ic">' + U.ic(ic) + '</span></div><div class="v">' + v + '</div>' + (d || '') + '</div>'; };
      var rev = (o.revenue || []).map(function (r) { return U.money(r.cur, r.total); }).join(' + ') || '0';
      var rev30 = (o.revenue || []).map(function (r) { return U.money(r.cur, r.last_30d); }).join(' + ') || '0';
      render(
        '<div class="kpis">' +
        kpi('Total users', U.n(u.total), '<span class="d">' + U.n(u.active_7d) + ' active this week</span>', 'users', 'users') +
        kpi('Joined today', U.n(u.today), '<span class="d">' + U.n(u.last_24h) + ' in the last 24 h</span>', 'trend', 'users') +
        kpi('Joined this month', U.n(u.this_month), delta(u.this_month, u.last_month), 'star', 'users') +
        kpi('Revenue, last 30 days', rev30, '<span class="d">' + U.n(o.paid_30d) + ' paid certificates</span>', 'cash', 'approvals') +
        kpi('Needs approval', U.n((qs.certificates_pending || 0) + (qs.applications_pending || 0) + (qs.reservations_pending || 0)), '<span class="d">' + U.n(qs.certificates_pending) + ' certs · ' + U.n(qs.applications_pending) + ' applications · ' + U.n(qs.reservations_pending) + ' reservations</span>', 'check', 'approvals') +
        kpi('Payouts to process', U.n(qs.withdrawals_processing), '<span class="d">' + U.kes(qs.withdrawals_processing_kes) + ' waiting</span>', 'cash', 'money') +
        '</div>' +
        '<div class="card p"><div class="card-head"><div><h2>New users</h2><p class="sub">Tap a window to see who joined. Days follow Nairobi time.</p></div></div><div class="win">' +
        [['today', 'Today', u.today], ['24h', 'Last 24 hours', u.last_24h], ['7d', 'Last 7 days', u.last_7d], ['30d', 'Last 30 days', u.last_30d], ['month', 'This month', u.this_month], ['last_month', 'Last month', u.last_month]].map(function (w) { return '<button type="button" data-win="' + w[0] + '"><span class="n">' + U.n(w[2]) + '</span><span class="l">' + w[1] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="g2"><div class="card p"><div class="card-head"><div><h2>Signups per day</h2><p class="sub">Last 30 days</p></div></div><div id="chSign"></div></div>' +
        '<div class="card p"><h2>Where users come from</h2><p class="sub">Top countries</p><div id="chCountry"></div></div></div>' +
        '<div class="g2e"><div class="card p"><h2>Signups per month</h2><p class="sub">Last 6 months</p><div id="chMonth"></div></div>' +
        '<div class="card p"><h2>Paid certificates per day</h2><p class="sub">Last 30 days · all time revenue ' + esc(rev) + '</p><div id="chPaid"></div></div></div>' +
        '<div class="g2e"><div class="card p"><h2>Sessions completed per day</h2><p class="sub">Last 14 days · ' + U.n(se.upcoming) + ' upcoming, ' + U.n(se.overdue) + ' overdue</p><div id="chSess"></div></div>' +
        '<div class="card p"><h2>Tutor levels</h2><p class="sub">Where tutors sit today</p><div id="chLevel"></div></div></div>' +
        '<div class="g3"><div class="card p"><h2>Tutor money</h2><p class="sub">KSh</p><dl class="dl"><dt>Pending</dt><dd>' + U.kes(m.earnings_pending) + '</dd><dt>Available</dt><dd>' + U.kes(m.earnings_available) + '</dd><dt>Withdrawn, all time</dt><dd>' + U.kes(m.withdrawn_paid) + '</dd><dt>Withdrawn, 30 days</dt><dd>' + U.kes(m.withdrawn_30d) + '</dd></dl></div>' +
        '<div class="card p"><h2>Referrals</h2><p class="sub">Invites and rewards</p><dl class="dl"><dt>Joined</dt><dd>' + U.n(rf.joined) + '</dd><dt>Rewarded</dt><dd>' + U.n(rf.rewarded) + '</dd><dt>Voided</dt><dd>' + U.n(rf.void) + '</dd><dt>Paid out</dt><dd>' + U.kes(rf.paid_kes) + '</dd></dl></div>' +
        '<div class="card p"><h2>Work queue</h2><p class="sub">Click to open</p><dl class="dl"><dt>Submissions</dt><dd><a href="#tasks">' + U.n(qs.submissions_pending) + ' to review</a></dd><dt>Active tasks</dt><dd>' + U.n((S.tasks || {}).active) + '</dd><dt>Active in 24 h</dt><dd>' + U.n(u.active_24h) + ' users</dd><dt>Orders</dt><dd>' + (Object.keys(o.by_status || {}).map(function (k) { return esc(k.replace(/_/g, ' ')) + ' ' + o.by_status[k]; }).join(' · ') || '-') + '</dd></dl></div></div>' +
        '<p class="muted" style="font-size:12px">Updated ' + U.dt(S.generated_at) + '</p>');
      U.area($('#chSign'), U.fillDays(S.signups_daily, 30), { id: 's', unit: 'users', label: 'Signups per day' });
      U.donut($('#chCountry'), (S.countries || []).map(function (c) { return { l: (window.MT_COUNTRY && c.c ? MT_COUNTRY.name(c.c) : '') || c.c || 'Unknown', v: c.n }; }), { center: 'users' });
      U.bars($('#chMonth'), (S.signups_monthly || []).map(function (r) { return { x: r.m, y: r.n }; }), { unit: 'users', fmtX: function (x) { return new Date(String(x).slice(0, 7) + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }); } });
      U.bars($('#chPaid'), U.fillDays((o.paid_daily || []), 30), { color: 'var(--ac)', unit: 'paid' });
      U.bars($('#chSess'), U.fillDays(se.daily, 14), { color: 'var(--ac)', unit: 'sessions' });
      U.hbars($('#chLevel'), (S.levels || []).map(function (l) { return { l: 'L' + l.level + ' ' + (l.name || ''), v: l.n }; }));
      U.$$('[data-go]', main).forEach(function (c) { c.onclick = function () { location.hash = c.dataset.go; }; });
      U.$$('[data-win]', main).forEach(function (b) { b.onclick = function () { USERS.win = b.dataset.win; USERS.off = 0; location.hash = 'users'; }; });
    });
  }

  /* ---------- USERS ---------- */
  var USERS = { win: 'all', q: '', country: '', off: 0, limit: 25, rows: [] };
  var WINS = [['all', 'All time'], ['today', 'Today'], ['24h', 'Last 24 h'], ['7d', 'This week'], ['30d', 'Last 30 days'], ['month', 'This month'], ['last_month', 'Last month']];
  function exportLeads() {
    U.toast('Preparing the list\u2026');
    q(sb.from('certificate_orders').select('user_id,status,created_at').limit(5000)).then(function (orders) {
      var done = {}, wait = {};
      orders.forEach(function (o) {
        if (o.status === 'paid' || o.status === 'completed' || o.status === 'issued' || o.status === 'scheduled') done[o.user_id] = 1;
        else if (o.status === 'awaiting_payment' && (!wait[o.user_id] || o.created_at < wait[o.user_id])) wait[o.user_id] = o.created_at;
      });
      var ids = Object.keys(wait).filter(function (i) { return !done[i]; }), out = [], i = 0;
      function next() {
        if (i >= ids.length) return finish();
        var part = ids.slice(i, i + 150); i += 150;
        return q(sb.from('profiles').select('id,full_name,email,phone,country_code').in('id', part)).then(function (rows) { out = out.concat(rows || []); return next(); });
      }
      function finish() {
        var cell = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
        var lines = ['name,email,phone,country,started_on'].concat(out.filter(function (p) { return p.email; }).map(function (p) { return [p.full_name, p.email, p.phone, p.country_code, (wait[p.id] || '').slice(0, 10)].map(cell).join(','); }));
        var blob = new Blob([lines.join('\n')], { type: 'text/csv' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'unpaid-certificate-leads.csv'; document.body.appendChild(a); a.click(); a.remove();
        U.toast((lines.length - 1) + ' people exported', 'ok');
      }
      return next();
    });
  }
  function vUsers(alive) {
    return rpc('admin_users_page', { p_search: USERS.q || null, p_window: USERS.win, p_country: USERS.country || null, p_limit: USERS.limit, p_offset: USERS.off }).then(function (rows) {
      if (!alive()) return; rows = rows || []; USERS.rows = rows;
      var total = rows.length ? rows[0].total_count : 0;
      render('<div class="card p"><div class="toolbar"><div class="chips">' + WINS.map(function (w) { return '<button class="fchip' + (USERS.win === w[0] ? ' on' : '') + '" data-w="' + w[0] + '">' + w[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="toolbar" style="margin-top:12px"><input class="input search" id="uq" type="search" placeholder="Search name, email, username or phone" value="' + esc(USERS.q) + '"><input class="input" id="uc" style="width:110px" maxlength="2" placeholder="Country" value="' + esc(USERS.country) + '" title="Two letter country code, e.g. KE"><button class="btn btn-ghost" id="uexp">Export CSV</button></div></div>' +
        '<div class="card p"><div class="card-head"><div><h2>' + U.n(total) + ' ' + (total === 1 ? 'user' : 'users') + '</h2><p class="sub">' + esc((WINS.filter(function (w) { return w[0] === USERS.win; })[0] || [])[1]) + '</p></div></div>' +
        table(['User', 'Country', 'Joined', 'Last seen', 'Level', '#Sessions', '#Available', 'Certified'], rows.map(function (r) {
          return '<tr class="click" data-id="' + r.id + '"><td>' + userCell(r, r.email, r.email) + '</td><td>' + esc(r.country_code || '-') + '</td><td class="nowrap">' + U.date(r.created_at) + '</td><td class="nowrap">' + U.ago(r.last_sign_in_at) + '</td><td>L' + (r.level || 1) + '</td><td class="num">' + U.n(r.sessions_done) + '</td><td class="num">' + U.n(r.available_kes) + '</td><td>' + (r.certified ? U.tag('issued') : '<span class="muted">No</span>') + '</td></tr>';
        }), 'No users match') +
        '<div class="pager"><span>' + (total ? (USERS.off + 1) + '-' + Math.min(USERS.off + USERS.limit, total) + ' of ' + U.n(total) : '') + '</span><span><button class="btn btn-ghost sm" id="pPrev"' + (USERS.off ? '' : ' disabled') + '>Previous</button> <button class="btn btn-ghost sm" id="pNext"' + (USERS.off + USERS.limit < total ? '' : ' disabled') + '>Next</button></span></div></div>');
      var tb = main.querySelector('.toolbar'); if (tb) { tb.insertAdjacentHTML('beforeend', '<button class="btn btn-ghost sm" id="uLeads" style="margin-left:auto">Export unpaid certificate leads</button>'); $('#uLeads').onclick = exportLeads; }
      U.$$('[data-w]').forEach(function (b) { b.onclick = function () { USERS.win = b.dataset.w; USERS.off = 0; load(); }; });
      var t; $('#uq').oninput = function () { clearTimeout(t); var v = this.value; t = setTimeout(function () { USERS.q = v.trim(); USERS.off = 0; load(); }, 450); };
      $('#uc').onchange = function () { USERS.country = this.value.trim().toUpperCase(); USERS.off = 0; load(); };
      $('#pPrev').onclick = function () { USERS.off = Math.max(0, USERS.off - USERS.limit); load(); }; $('#pNext').onclick = function () { USERS.off += USERS.limit; load(); };
      $('#uexp').onclick = function () { U.csv('melotutor-users.csv', USERS.rows.map(function (r) { return { name: r.full_name, email: r.email, country: r.country_code, joined: r.created_at, last_seen: r.last_sign_in_at, level: r.level, sessions: r.sessions_done, available_kes: r.available_kes }; })); };
      U.$$('tr.click', main).forEach(function (tr) { tr.onclick = function () { openUser(tr.dataset.id); }; });
    });
  }
  function openUser(id) {
    U.drawer('<div class="skeleton" style="height:300px"></div>');
    rpc('admin_user_detail', { p_user: id }).then(function (d) {
      if (!d) return U.closeDrawer();
      var u = d.user || {}, p = d.profile || {}, lv = d.level || {}, rf = d.referrals || {};
      var list = function (arr, f, none) { return arr && arr.length ? arr.slice(0, 8).map(f).join('') : '<p class="muted" style="margin:0">' + none + '</p>'; };
      U.drawer('<div class="card-head"><div class="cell-user"><span class="av">' + esc(U.initials(p.full_name || u.email)) + '</span><div><b>' + esc(p.full_name || u.email) + '</b><span>' + esc(u.email) + '</span></div></div><button class="btn btn-ghost sm" data-close>Close</button></div>' +
        '<div class="card p"><dl class="dl"><dt>Joined</dt><dd>' + U.dt(u.created_at) + '</dd><dt>Last sign-in</dt><dd>' + U.ago(u.last_sign_in_at) + '</dd><dt>Country</dt><dd>' + esc(p.country_code || p.country || '-') + '</dd><dt>Phone</dt><dd>' + esc(p.phone || '-') + '</dd><dt>Username</dt><dd>' + esc(p.username || '-') + '</dd><dt>Level</dt><dd>' + esc(lv.level || lv.current_level || 1) + (lv.name ? ' · ' + esc(lv.name) : '') + '</dd><dt>Invited by</dt><dd>' + esc(rf.invited_by || '-') + '</dd><dt>Invited / rewarded</dt><dd>' + U.n(rf.invited) + ' / ' + U.n(rf.rewarded) + '</dd></dl>' +
        '<div class="row-actions" style="justify-content:flex-start;margin-top:14px"><button class="btn btn-ghost sm" data-act="country">Set country</button><button class="btn btn-ghost sm" data-act="level">Set level</button><button class="btn btn-primary sm" data-act="credit">Credit earning</button><button class="btn btn-ghost sm" data-act="msg">Send message</button></div></div>' +
        '<div class="card p"><h2>Certificate orders</h2>' + list(d.orders, function (o) { return '<p style="margin:6px 0">' + U.tag(o.status) + ' ' + esc(o.currency) + ' ' + U.n(o.amount) + ' <span class="muted">' + U.date(o.created_at) + '</span></p>'; }, 'None') + '</div>' +
        '<div class="card p"><h2>Sessions</h2>' + list(d.sessions, function (s) { return '<p style="margin:6px 0">' + U.tag(s.status) + ' ' + esc(s.topic || 'Session') + ' <span class="muted">' + U.dt(s.starts_at) + '</span></p>'; }, 'None') + '</div>' +
        '<div class="card p"><h2>Earnings</h2>' + list(d.earnings, function (e) { return '<p style="margin:6px 0">' + U.tag(e.status) + ' ' + U.kes(e.amount_kes) + ' <span class="muted">' + esc(e.note || '') + '</span></p>'; }, 'None') + '</div>' +
        '<div class="card p"><h2>Withdrawals</h2>' + list(d.withdrawals, function (w) { return '<p style="margin:6px 0">' + U.tag(w.status) + ' ' + U.kes(w.amount_kes) + ' <span class="muted">' + U.date(w.created_at) + '</span></p>'; }, 'None') + '</div>' +
        '<div class="card p"><h2>Task submissions</h2>' + list(d.submissions, function (s) { return '<p style="margin:6px 0">' + U.tag(s.status) + ' score ' + esc(s.score == null ? '-' : s.score) + ' <span class="muted">' + U.date(s.submitted_at) + '</span></p>'; }, 'None') + '</div>',
        function (c) {
          wireActions(c, function (a) {
            if (a === 'country') U.prompt('Set country', 'Two letter code, e.g. KE', { value: p.country_code || '', ok: 'Save' }).then(function (v) { if (!v) return; var code = v.toUpperCase(), name = (window.MT_COUNTRY && MT_COUNTRY.name(code)) || code; rpc('admin_set_user_country', { p_user: id, p_code: code, p_name: name }, 'Country updated').then(function () { openUser(id); }); });
            if (a === 'level') U.prompt('Set tutor level', 'Level number (1-5)', { type: 'number', value: lv.level || 1 }).then(function (v) { if (!v) return; rpc('admin_set_tutor_level', { p_user: id, p_level: parseInt(v, 10), p_note: 'Set from admin panel' }, 'Level updated').then(function () { openUser(id); }); });
            if (a === 'credit') creditModal(id, function () { openUser(id); });
            if (a === 'msg') msgModal(id);
          });
        });
    });
  }
  function creditModal(id, done) {
    U.modal('<h3>Credit earning</h3><p class="sub">Adds an available balance to this tutor and is recorded in the audit log.</p><div class="form"><label>Amount (KSh)<input class="input" id="cAmt" type="number" min="1"></label><label>Note<input class="input" id="cNote" placeholder="Reason"></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="cOk">Credit</button></div>', function (c, close) {
      $('#cOk', c).onclick = function () { var a = parseInt($('#cAmt', c).value, 10); if (!a || a < 1) return U.toast('Enter an amount', 'err'); rpc('admin_credit_earning', { p_user: id, p_amount: a, p_note: $('#cNote', c).value.trim() || 'Admin credit' }, 'Credited').then(function (r) { if (r) { close(); done && done(); } }); };
    });
  }
  function msgModal(id) {
    U.modal('<h3>Send message</h3><p class="sub">Appears in this user\'s notifications.</p><div class="form"><label>Title<input class="input" id="mT"></label><label>Message<textarea class="textarea" id="mB"></textarea></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="mOk">Send</button></div>', function (c, close) {
      $('#mOk', c).onclick = function () { var t = $('#mT', c).value.trim(); if (!t) return U.toast('Add a title', 'err'); q(sb.from('notifications').insert({ user_id: id, kind: 'admin', title: t, body: $('#mB', c).value.trim() })).then(function () { U.toast('Sent', 'ok'); close(); }); };
    });
  }

  /* ---------- APPROVALS ---------- */
  var AP = { tab: 'certificates', f: 'pending_verification' };
  function vApprovals(alive) {
    var T = {
      applications: { t: 'tutor_applications', ord: 'created_at', pst: ['pending', 'submitted', 'under_review', 'approved', 'rejected'], ok: ['approved', 'Approve'], no: ['rejected', 'Reject'], rpc: 'admin_set_application_status', key: 'user_id', arg: 'p_user' },
      certificates: { t: 'certificates', ord: 'created_at', pst: ['pending_verification', 'issued', 'rejected'], ok: ['issued', 'Issue'], no: ['rejected', 'Reject'], rpc: 'admin_set_certificate_status', key: 'id', arg: 'p_id' },
      orders: { t: 'certificate_orders', ord: 'created_at', pst: ['awaiting_payment', 'paid', 'scheduled', 'completed', 'cancelled'], ok: ['paid', 'Mark paid'], no: ['cancelled', 'Cancel'], rpc: 'admin_set_order_status', key: 'id', arg: 'p_id' },
      reservations: { t: 'slot_reservations', ord: 'created_at', pst: ['pending', 'approved', 'declined'], ok: ['approved', 'Approve'], no: ['declined', 'Decline'], rpc: 'admin_set_slot_reservation_status', key: 'id', arg: 'p_id' }
    }[AP.tab];
    return Promise.all([q(sb.from(T.t).select('*').order(T.ord, { ascending: false }).limit(600)), fetchStats().catch(function () { })]).then(function (r) {
      var all = r[0]; if (!alive()) return;
      return profMap(all.map(function (x) { return x.user_id || x.tutor_id; })).then(function (pm) {
        if (!alive()) return;
        var rows = all.filter(function (x) { return AP.f === 'all' || x.status === AP.f; });
        var counts = {}; all.forEach(function (x) { counts[x.status] = (counts[x.status] || 0) + 1; });
        var body = rows.slice(0, 200).map(function (x) {
          var uid = x.user_id || x.tutor_id, p = pm[uid], detail = '';
          if (AP.tab === 'applications') detail = esc(x.specialty || x.languages || '') + '<br><span class="muted">' + esc((x.experience || x.experience_note || '').slice(0, 90)) + '</span>';
          if (AP.tab === 'certificates') detail = esc(x.certificate_title || x.certificate_type || '');
          if (AP.tab === 'orders') detail = esc(x.currency) + ' ' + U.n(x.amount) + ' · ' + esc(x.country_code || '') + (x.paid_at ? '<br><span class="muted">paid ' + U.dt(x.paid_at) + '</span>' : '');
          if (AP.tab === 'reservations') detail = esc(x.learner_name || '') + (x.specialty ? ' · ' + esc(x.specialty) : '') + '<br><span class="muted">starts ' + U.date(x.preferred_start) + '</span>';
          var id = x[T.key];
          return '<tr><td>' + userCell(p, x.full_name || x.tutor_name || uid, x.email || x.tutor_email || (p && p.email)) + '</td><td>' + detail + '</td><td class="nowrap">' + U.dt(x[T.ord]) + '</td><td>' + U.tag(x.status) + '</td><td><div class="row-actions">' +
            ((x.status !== T.ok[0] && x.status !== 'completed') ? '<button class="btn ok sm" data-act="ok" data-id="' + id + '">' + T.ok[1] + '</button>' : '') + (x.status !== T.no[0] ? '<button class="btn no sm" data-act="no" data-id="' + id + '">' + T.no[1] + '</button>' : '') + '</div></td></tr>';
        });
        render('<div class="card p"><div class="tabs">' + [['certificates', 'Certificates'], ['orders', 'Orders'], ['reservations', 'Reservations'], ['applications', 'Applications']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (AP.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
          '<div class="chips" style="margin:14px 0">' + ['all'].concat(T.pst).map(function (s) { return '<button class="fchip' + (AP.f === s ? ' on' : '') + '" data-f="' + s + '">' + s.replace(/_/g, ' ') + (s !== 'all' ? ' (' + (counts[s] || 0) + ')' : '') + '</button>'; }).join('') + '</div>' +
          table(['Person', 'Details', 'Date', 'Status', ''], body, 'Nothing in this list') + (rows.length > 200 ? '<p class="muted">Showing the newest 200 of ' + rows.length + '.</p>' : '') + '</div>');
        U.$$('[data-tab]').forEach(function (b) { b.onclick = function () { AP.tab = b.dataset.tab; AP.f = AP.tab === 'orders' ? 'paid' : AP.tab === 'certificates' ? 'pending_verification' : 'pending'; load(); }; });
        U.$$('[data-f]').forEach(function (b) { b.onclick = function () { AP.f = b.dataset.f; load(); }; });
        wireActions(main, function (a, d, btn) {
          var st = a === 'ok' ? T.ok[0] : T.no[0], args = {}; args[T.arg] = d.id; args.p_status = st;
          U.confirm((a === 'ok' ? T.ok[1] : T.no[1]) + ' this item?', 'Status becomes "' + st.replace(/_/g, ' ') + '". The change is logged.', 'Yes, continue', a === 'no').then(function (y) { if (!y) return; busy(btn, true); rpc(T.rpc, args, 'Updated').then(load); });
        });
      });
    });
  }

  /* ---------- SESSIONS ---------- */
  function vSessions(alive) {
    var since = new Date(Date.now() - 14 * 864e5).toISOString();
    return Promise.all([q(sb.from('tutor_sessions').select('*').gte('starts_at', since).order('starts_at', { ascending: false }).limit(400)), q(sb.from('session_templates').select('*').order('created_at', { ascending: false }).limit(50)), fetchStats().catch(function () { })]).then(function (r) {
      if (!alive()) return; var ss = r[0], tp = r[1];
      return profMap(ss.map(function (s) { return s.tutor_id; })).then(function (pm) {
        if (!alive()) return; var now = Date.now();
        var overdue = ss.filter(function (s) { return s.status === 'upcoming' && new Date(s.starts_at) < now; });
        var rows = ss.slice(0, 150).map(function (s) {
          var od = s.status === 'upcoming' && new Date(s.starts_at) < now;
          return '<tr><td>' + userCell(pm[s.tutor_id], s.tutor_id) + '</td><td>' + esc(s.topic || '-') + '<br><span class="muted">' + esc(s.learner_name || '') + '</span></td><td class="nowrap">' + U.dt(s.starts_at) + '</td><td class="num">' + U.n(s.amount_kes) + '</td><td>' + U.tag(od ? 'overdue' : s.status) + '</td><td><div class="row-actions">' + (s.status === 'upcoming' ? '<button class="btn ok sm" data-act="done" data-id="' + s.id + '">Complete</button><button class="btn no sm" data-act="cancel" data-id="' + s.id + '">Cancel</button>' : '') + '</div></td></tr>';
        });
        render('<div class="kpis"><div class="card kpi"><div class="k">Overdue</div><div class="v">' + overdue.length + '</div><span class="d">upcoming but already past</span></div><div class="card kpi"><div class="k">Upcoming</div><div class="v">' + ss.filter(function (s) { return s.status === 'upcoming' && new Date(s.starts_at) >= now; }).length + '</div></div><div class="card kpi"><div class="k">Completed (14 d)</div><div class="v">' + ss.filter(function (s) { return s.status === 'completed'; }).length + '</div></div></div>' +
          '<div class="card p"><div class="card-head"><div><h2>Sessions</h2><p class="sub">Last 14 days and everything upcoming</p></div><div class="row-actions"><button class="btn btn-primary sm" id="sComplete">Complete all finished</button><button class="btn btn-ghost sm" id="sAddAll">Add session for everyone</button><button class="btn btn-ghost sm" id="sTpl">New recurring schedule</button></div></div>' + table(['Tutor', 'Topic', 'Starts', '#KSh', 'Status', ''], rows, 'No sessions') + '</div>' +
          '<div class="card p"><h2>Recurring schedules</h2><p class="sub">Create sessions automatically</p>' + table(['Topic', 'Time', 'Dates', '#KSh', 'Active'], tp.map(function (t) { return '<tr><td>' + esc(t.topic) + '<br><span class="muted">' + esc(t.learner_name || '') + '</span></td><td>' + esc(String(t.start_time || '').slice(0, 5)) + '</td><td class="nowrap">' + U.date(t.starts_on) + ' - ' + U.date(t.ends_on) + '</td><td class="num">' + U.n(t.amount_kes) + '</td><td><button class="btn ' + (t.active ? 'ok' : 'btn-ghost') + ' sm" data-act="tpl" data-id="' + t.id + '" data-on="' + (t.active ? 0 : 1) + '">' + (t.active ? 'Pause' : 'Resume') + '</button></td></tr>'; }), 'No schedules yet') + '</div>');
        wireActions(main, function (a, d, btn) {
          if (a === 'done') rpc('admin_set_session_status', { p_id: d.id, p_status: 'completed' }, 'Completed').then(load);
          if (a === 'cancel') U.confirm('Cancel this session?', 'The tutor will see it as cancelled.', 'Cancel session', true).then(function (y) { if (y) rpc('admin_set_session_status', { p_id: d.id, p_status: 'cancelled' }, 'Cancelled').then(load); });
          if (a === 'tpl') rpc('admin_set_session_template_active', { p_id: d.id, p_active: d.on === '1' }, 'Updated').then(load);
        });
        $('#sComplete').onclick = function () { U.confirm('Complete finished sessions?', 'Marks every past upcoming session as completed and releases earnings (up to 300).', 'Run').then(function (y) { if (y) rpc('admin_complete_finished_sessions', { p_limit: 300 }, 'Done').then(load); }); };
        $('#sAddAll').onclick = function () { sessionModal(false); };
        $('#sTpl').onclick = function () { sessionModal(true); };
      });
    });
  }
  function sessionModal(recurring) {
    U.modal('<h3>' + (recurring ? 'New recurring schedule' : 'Add a session for every tutor') + '</h3><p class="sub">' + (recurring ? 'Creates a session each weekday or day in the date range.' : 'Creates one session for every tutor at the time you choose.') + '</p><div class="form"><label>Topic<input class="input" id="sTopic" value="Conversation practice"></label><label>Learner name<input class="input" id="sLearn" value="MeloTutor learner"></label><div class="two"><label>Minutes<input class="input" id="sMin" type="number" value="30"></label><label>Pay (KSh)<input class="input" id="sAmt" type="number" value="500"></label></div>' +
      (recurring ? '<div class="two"><label>Time<input class="input" id="sTime" type="time" value="18:00"></label><label>Weekdays only<select class="select" id="sWk"><option value="1">Yes</option><option value="0">Every day</option></select></label></div><div class="two"><label>From<input class="input" id="sFrom" type="date"></label><label>Until<input class="input" id="sTo" type="date"></label></div>' : '<label>Starts<input class="input" id="sAt" type="datetime-local"></label>') +
      '</div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="sOk">Create</button></div>', function (c, close) {
        $('#sOk', c).onclick = function () {
          var v = function (i) { return $('#' + i, c).value; }, p;
          if (recurring) { if (!v('sFrom') || !v('sTo')) return U.toast('Pick dates', 'err'); p = rpc('admin_create_session_template', { p_topic: v('sTopic'), p_learner: v('sLearn'), p_time: v('sTime'), p_minutes: +v('sMin'), p_amount: +v('sAmt'), p_weekdays: v('sWk') === '1', p_starts: v('sFrom'), p_ends: v('sTo') }, 'Schedule created'); }
          else { if (!v('sAt')) return U.toast('Pick a start time', 'err'); p = rpc('admin_add_session_all', { p_learner: v('sLearn'), p_topic: v('sTopic'), p_starts: new Date(v('sAt')).toISOString(), p_minutes: +v('sMin'), p_amount: +v('sAmt') }, 'Sessions added'); }
          p.then(function (r) { if (r) { close(); load(); } });
        };
      });
  }

  /* ---------- PAYOUTS ---------- */
  var MN = { f: 'processing' };
  function vMoney(alive) {
    return Promise.all([q(sb.from('withdrawals').select('*').order('created_at', { ascending: false }).limit(400)), fetchStats(), sb.rpc('admin_float').then(function (x) { return x.data || null; }, function () { return null; })]).then(function (r) {
      if (!alive()) return; var all = r[0], S = r[1], m = S.money || {}, F = r[2];
      return profMap(all.map(function (w) { return w.tutor_id; })).then(function (pm) {
        if (!alive()) return; var rows = all.filter(function (w) { return MN.f === 'all' || w.status === MN.f; });
        var fcard = F ? '<div class="card p" style="margin-bottom:14px"><div class="card-head"><div><h2>Payout float</h2><p class="sub">Money you have put aside to send to tutors.</p></div><div class="row-actions"><button class="btn btn-primary sm" id="fAdd">Add deposit</button></div></div><div class="kpis" style="margin:0"><div class="card kpi"><div class="k">Float balance</div><div class="v" style="color:' + (F.balance < F.waiting ? '#bf4716' : '#0e6b63') + '">' + U.kes(F.balance) + '</div><span class="d">' + (F.balance < F.waiting ? 'Not enough for the ' + U.kes(F.waiting) + ' waiting' : 'Enough for the ' + U.kes(F.waiting) + ' waiting') + '</span></div><div class="card kpi"><div class="k">Deposited</div><div class="v">' + U.kes(F.deposited) + '</div></div><div class="card kpi"><div class="k">Sent to tutors</div><div class="v">' + U.kes(F.sent) + '</div></div></div>' + ((F.ledger || []).length ? '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">Recent deposits</summary>' + F.ledger.map(function (l) { return '<p style="margin:6px 0">' + U.dt(l.created_at) + ' &nbsp; <b>' + U.kes(l.amount_kes) + '</b> <span class="muted">' + esc(l.note || '') + '</span></p>'; }).join('') + '</details>' : '') + '</div>' : '';
        render(fcard + '<div class="kpis"><div class="card kpi"><div class="k">Waiting to pay</div><div class="v">' + U.kes((S.queues || {}).withdrawals_processing_kes) + '</div><span class="d">' + U.n((S.queues || {}).withdrawals_processing) + ' requests</span></div><div class="card kpi"><div class="k">Paid, 30 days</div><div class="v">' + U.kes(m.withdrawn_30d) + '</div></div><div class="card kpi"><div class="k">Tutors can withdraw</div><div class="v">' + U.kes(m.earnings_available) + '</div></div><div class="card kpi"><div class="k">Still pending</div><div class="v">' + U.kes(m.earnings_pending) + '</div><span class="d">not yet released</span></div></div>' +
          '<div class="card p"><div class="card-head"><div><h2>Withdrawals</h2></div><div class="row-actions"><button class="btn btn-ghost sm" id="mClear">Release pending earnings</button><button class="btn btn-ghost sm" id="mExp">Export CSV</button></div></div><div class="chips" style="margin-bottom:14px">' + ['processing', 'paid', 'failed', 'all'].map(function (s) { return '<button class="fchip' + (MN.f === s ? ' on' : '') + '" data-f="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
          table(['Tutor', 'Method', 'Destination', 'Send KSh', 'Requested', 'Status', ''], rows.slice(0, 200).map(function (w) { return '<tr><td>' + userCell(pm[w.tutor_id], w.tutor_id) + '</td><td>' + esc(w.method || '-') + '</td><td>' + (w.destination ? '<button type="button" class="btn btn-ghost sm" data-copy="' + esc(w.destination) + '" title="Tap to copy">' + esc(w.destination) + '</button>' : '-') + '</td><td class="num"><button type="button" class="btn btn-ghost sm" data-copy="' + (w.amount_kes - (w.fee_kes || 0)) + '" title="Tap to copy">' + U.n(w.amount_kes - (w.fee_kes || 0)) + '</button>' + (w.fee_kes ? '<br><span class="muted">fee ' + w.fee_kes + '</span>' : '') + '</td><td class="nowrap">' + U.dt(w.created_at) + '</td><td>' + U.tag(w.status) + (w.reference ? '<br><span class="muted">' + esc(w.reference) + '</span>' : '') + '</td><td><div class="row-actions">' + (w.status === 'processing' ? '<button class="btn ok sm" data-act="pay" data-id="' + w.id + '">Mark paid</button><button class="btn no sm" data-act="fail" data-id="' + w.id + '">Fail</button>' : '') + '</div></td></tr>'; }), 'No withdrawals') + '</div>');
        U.$$('[data-f]').forEach(function (b) { b.onclick = function () { MN.f = b.dataset.f; load(); }; });
        if ($('#fAdd')) $('#fAdd').onclick = function () { U.prompt('Add deposit', 'Amount in KSh you are adding to your float', { sub: 'Use a negative number to correct a mistake.' }).then(function (v) { if (v === null) return; var n = parseInt(String(v).replace(/[^0-9-]/g, ''), 10); if (!n) return U.toast ? U.toast('Enter an amount', 'err') : null; rpc('admin_add_float', { p_amount: n, p_note: null }, 'Deposit added').then(load); }); };
        U.$$('[data-copy]').forEach(function (b) { b.onclick = function () { var t = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.classList.add('copied'); var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; b.classList.remove('copied'); }, 900); }, function () {}); }; });
        $('#mExp').onclick = function () { U.csv('withdrawals.csv', rows.map(function (w) { return { id: w.id, tutor: nm(pm[w.tutor_id], w.tutor_id), amount_kes: w.amount_kes, method: w.method, destination: w.destination, status: w.status, reference: w.reference, created_at: w.created_at }; })); };
        $('#mClear').onclick = function () { U.confirm('Release pending earnings?', 'Moves finished-session earnings to available (up to 300).', 'Release').then(function (y) { if (y) rpc('admin_clear_pending', { p_limit: 300 }, 'Released').then(load); }); };
        wireActions(main, function (a, d) {
          if (a === 'pay') U.prompt('Mark as paid', 'Payment reference (M-Pesa code)', { sub: 'Saved with the withdrawal.' }).then(function (v) { if (v === null) return; rpc('admin_set_withdrawal_status', { p_id: d.id, p_status: 'paid', p_ref: v || null }, 'Marked paid').then(load); });
          if (a === 'fail') U.confirm('Mark as failed?', 'The amount returns to the tutor\'s balance.', 'Mark failed', true).then(function (y) { if (y) rpc('admin_set_withdrawal_status', { p_id: d.id, p_status: 'failed', p_ref: null }, 'Balance restored').then(load); });
        });
      });
    });
  }

  /* ---------- TASKS ---------- */
  var TK = { tab: 'review' };
  function vTasks(alive) {
    return Promise.all([q(sb.from('tasks').select('*').order('created_at', { ascending: false })), q(sb.from('submissions').select('*').order('started_at', { ascending: false }).limit(300)), q(sb.from('daily_tasks').select('task_id,position').eq('day', new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)).order('position'))]).then(function (r) {
      if (!alive()) return; var tasks = r[0], subs = r[1], slate = r[2] || [], tm = {}; tasks.forEach(function (t) { tm[t.id] = t; });
      return profMap(subs.map(function (s) { return s.user_id; })).then(function (pm) {
        if (!alive()) return; var pend = subs.filter(function (s) { return s.status === 'submitted' || s.status === 'pending' || s.status === 'review'; });
        var rv = TK.tab === 'review';
        render('<div class="card p"><div class="card-head"><div class="tabs" style="border:0"><button data-tab="review" class="' + (rv ? 'on' : '') + '">To review<span class="cnt">' + pend.length + '</span></button><button data-tab="all" class="' + (!rv ? 'on' : '') + '">Task library<span class="cnt">' + tasks.length + '</span></button></div>' + (rv ? (pend.length ? '<button class="btn btn-primary sm" id="tAll">Approve all (' + pend.length + ')</button>' : '') : '<button class="btn btn-primary sm" id="tNew">New task</button>') + '</div>' +
          (rv ? table(['Tutor', 'Task', 'Auto score', 'Checks', 'Submitted', ''], pend.map(function (s) { var t = tm[s.task_id] || {}; return '<tr><td>' + userCell(pm[s.user_id], s.user_id) + '</td><td>' + esc(t.title || '-') + '<br><span class="muted">' + esc(t.kind || '') + ' · pays ' + U.kes(t.payout_kes) + '</span></td><td>' + esc(s.score == null ? '-' : s.score + '/' + (t.max_score || '')) + '</td><td style="font-size:12.5px">' + subChecks(s, t) + '</td><td class="nowrap">' + U.dt(s.submitted_at) + '</td><td><div class="row-actions"><button class="btn btn-ghost sm" data-act="view" data-id="' + s.id + '">View</button><button class="btn ok sm" data-act="ap" data-id="' + s.id + '" data-pay="' + (t.payout_kes || 0) + '">Approve</button><button class="btn no sm" data-act="rj" data-id="' + s.id + '">Reject</button></div></td></tr>'; }), 'Nothing waiting for review') :
            table(['Task', 'Kind', '#Max', '#Pays KSh', 'Active', ''], tasks.map(function (t) { return '<tr><td><b>' + esc(t.title) + '</b></td><td>' + esc(t.kind) + '</td><td class="num">' + t.max_score + '</td><td class="num">' + U.n(t.payout_kes) + '</td><td>' + U.tag(t.is_active ? 'active' : 'paused') + '</td><td><div class="row-actions"><button class="btn btn-ghost sm" data-act="edit" data-id="' + t.id + '">Edit</button><button class="btn btn-ghost sm" data-act="tog" data-id="' + t.id + '" data-on="' + (t.is_active ? 0 : 1) + '">' + (t.is_active ? 'Pause' : 'Activate') + '</button></div></td></tr>'; }), 'No tasks')) + '</div>');
        U.$$('[data-tab]').forEach(function (b) { b.onclick = function () { TK.tab = b.dataset.tab; load(); }; });
        if (!rv) {
          var pool = tasks.filter(function (t) { return t.in_pool !== false && (t.kind !== 'transcription' || t.audio_path); }), fresh = pool.filter(function (t) { return !t.last_shown_on; }).length;
          main.insertAdjacentHTML('afterbegin', '<div class="card p" style="margin-bottom:14px"><div class="card-head"><div><h2>Daily rotation</h2><p class="sub">New set every day at 00:00 (Nairobi). Up to 4 tasks a day, and none repeat until every task in the pool has run.</p></div><button class="btn btn-ghost sm" id="tRot">Rotate now</button></div><p style="margin:0 0 8px"><b>Today:</b> ' + (slate.length ? slate.map(function (s) { var t = tm[s.task_id] || {}; return esc(t.title || '-'); }).join(' · ') : 'not set yet') + '</p><p class="muted" style="margin:0">' + pool.length + ' in the pool · ' + fresh + ' not yet shown · about ' + Math.floor(fresh / 4) + ' full days of new tasks left' + (fresh < 8 ? '. Add more tasks so they do not run out.' : '.') + '</p></div>');
          $('#tRot').onclick = function () { U.confirm('Pick a different set for today?', 'Today\'s 4 tasks are replaced by 4 others from the pool. Tutors mid-task can still finish.', 'Rotate').then(function (y) { if (y) rpc('admin_rotate_tasks', {}, 'Rotated').then(load); }); };
        }
        if (!rv) $('#tNew').onclick = function () { taskModal(null); };
        if (rv && $('#tAll')) $('#tAll').onclick = function () {
          var tot = pend.reduce(function (t, s) { return t + (Number((tm[s.task_id] || {}).payout_kes) || 0); }, 0);
          U.confirm('Approve all ' + pend.length + ' submissions?', 'Each tutor is paid the task\'s full payout (' + U.kes(tot) + ' in total), whatever their score. This cannot be undone.', 'Approve all').then(function (y) { if (!y) return; rpc('admin_approve_all_tasks', {}).then(function (x) { if (x && x.approved != null) U.toast(x.approved + ' approved, ' + U.kes(x.paid_kes) + ' credited', 'ok'); load(); }); });
        };
        wireActions(main, function (a, d) {
          var s = subs.filter(function (x) { return x.id === d.id; })[0], t = s ? tm[s.task_id] : tm[d.id];
          if (a === 'view') U.modal('<h3>' + esc((t || {}).title) + '</h3><p class="sub">' + esc(nm(pm[s.user_id])) + '</p>' + (t && t.audio_path ? '<audio id="rvAud" controls style="width:100%;margin-bottom:10px"></audio>' : '') + '<pre style="white-space:pre-wrap;font:inherit;background:var(--surface2);padding:12px;border-radius:10px;max-height:50vh;overflow:auto">' + esc(JSON.stringify(s.answers || s.answer || s.content || s, null, 2)) + '</pre><div class="modal-actions"><button class="btn btn-ghost" data-close>Close</button></div>');
          if (a === 'view' && t && t.audio_path) sb.storage.from('task-audio').createSignedUrl(t.audio_path, 3600).then(function (g) { var el = document.getElementById('rvAud'); if (el && g.data) el.src = g.data.signedUrl; });
          if (a === 'ap') U.prompt('Approve submission', 'Payout (KSh)', { type: 'number', value: d.pay, sub: 'Credited to the tutor.' }).then(function (v) { if (v === null) return; rpc('review_submission', { p_id: d.id, p_approve: true, p_note: null, p_payout: parseInt(v || 0, 10) }, 'Approved').then(load); });
          if (a === 'rj') U.prompt('Reject submission', 'Note to the tutor', { ok: 'Reject' }).then(function (v) { if (v === null) return; rpc('review_submission', { p_id: d.id, p_approve: false, p_note: v, p_payout: 0 }, 'Rejected').then(load); });
          if (a === 'tog') q(sb.from('tasks').update({ is_active: d.on === '1' }).eq('id', d.id)).then(function () { U.toast('Updated', 'ok'); load(); });
          if (a === 'edit') taskModal(t);
        });
      });
    });
  }
  function taskModal(t) {
    t = t || {};
    U.modal('<h3>' + (t.id ? 'Edit task' : 'New task') + '</h3><div class="form"><label>Title<input class="input" id="kT" value="' + esc(t.title || '') + '"></label><div class="two"><label>Kind<select class="select" id="kK">' + ['translation', 'transcription', 'questions', 'marking'].map(function (k) { return '<option' + (t.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label><label>Max score<input class="input" id="kM" type="number" value="' + (t.max_score || 100) + '"></label></div><div class="two"><label>Payout (KSh)<input class="input" id="kP" type="number" value="' + (t.payout_kes || 0) + '"></label><label>Time limit (min)<input class="input" id="kL" type="number" value="' + (t.time_limit_min || 10) + '"></label></div><label>Instructions<textarea class="textarea" id="kI">' + esc(t.instructions || '') + '</textarea></label><label>Source text <span class="hint">(translation and marking)</span><textarea class="textarea" id="kS">' + esc(t.source_text || '') + '</textarea></label><label>Context <span class="hint">(optional, e.g. topic and tone)</span><input class="input" id="kC" maxlength="120" value="' + esc(t.context || '') + '"></label><label>Audio file <span class="hint">(transcription, MP3 or M4A, up to 15 MB)</span><input class="input" id="kA" type="file" accept="audio/*">' + (t.audio_path ? '<span class="hint">Current audio is kept unless you choose a new file.</span>' : '') + '</label><label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="kPool"' + (t.id && t.in_pool === false ? '' : ' checked') + '> Include in the daily rotation <span class="hint">(max 4 tasks a day, no repeats until all have run)</span></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="kOk">Save</button></div>', function (c, close) {
      $('#kOk', c).onclick = function () {
        var v = function (i) { return $('#' + i, c).value; }; if (!v('kT').trim()) return U.toast('Add a title', 'err');
        var row = { title: v('kT').trim(), kind: v('kK'), max_score: +v('kM'), payout_kes: +v('kP'), time_limit_min: +v('kL'), instructions: v('kI'), source_text: v('kS'), context: v('kC').trim() || null, in_pool: $('#kPool', c).checked };
        var f = $('#kA', c).files[0];
        if (row.kind === 'transcription' && !f && !t.audio_path) return U.toast('Add the audio file', 'err');
        function save() { var p = t.id ? sb.from('tasks').update(row).eq('id', t.id) : sb.from('tasks').insert(Object.assign({ is_active: !row.in_pool }, row)); return p.then(function (r) { if (r.error) return U.toast(r.error.message, 'err'); U.toast('Saved', 'ok'); close(); load(); }); }
        if (!f) return save();
        if (f.size > 15 * 1024 * 1024) return U.toast('Audio must be under 15 MB', 'err');
        U.toast('Uploading audio\u2026');
        var ext = (f.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp3', path = 'clips/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
        var au = document.createElement('audio'), objUrl = URL.createObjectURL(f);
        new Promise(function (res) { au.onloadedmetadata = function () { res(Math.round(au.duration) || null); }; au.onerror = function () { res(null); }; au.src = objUrl; }).then(function (secs) {
          URL.revokeObjectURL(objUrl);
          return sb.storage.from('task-audio').upload(path, f, { contentType: f.type || 'audio/mpeg', upsert: false }).then(function (up) { if (up.error) return U.toast(up.error.message, 'err'); row.audio_path = path; row.audio_seconds = secs; return save(); });
        });
      };
    });
  }

  /* ---------- LEARNER REQUESTS ---------- */
  function vRequests(alive) {
    return q(sb.from('learner_requests').select('*').order('posted_at', { ascending: false }).limit(300)).then(function (rows) {
      if (!alive()) return;
      render('<div class="card p"><div class="card-head"><div><h2>Learner requests</h2><p class="sub">What tutors can reserve</p></div><button class="btn btn-primary sm" id="rNew">New request</button></div>' +
        table(['Learner', 'Goal', 'Schedule', '#Slots', '#Pays KSh', 'Status', ''], rows.map(function (r) { return '<tr><td><b>' + esc(r.learner_display_name) + '</b><br><span class="muted">' + esc(r.country || '') + ' · ' + esc(r.level || '') + '</span></td><td>' + esc((r.goal || '').slice(0, 70)) + '</td><td>' + esc(r.schedule_text || '') + '</td><td class="num">' + U.n(r.slots_available) + '</td><td class="num">' + U.n(r.payout_kes) + '</td><td>' + U.tag(r.status) + '</td><td><div class="row-actions"><button class="btn btn-ghost sm" data-act="tog" data-id="' + r.id + '" data-st="' + (r.status === 'open' ? 'closed' : 'open') + '">' + (r.status === 'open' ? 'Close' : 'Reopen') + '</button><button class="btn no sm" data-act="del" data-id="' + r.id + '">Delete</button></div></td></tr>'; }), 'No requests') + '</div>');
      $('#rNew').onclick = function () {
        U.modal('<h3>New learner request</h3><div class="form"><div class="two"><label>Learner name<input class="input" id="nN"></label><label>Country<input class="input" id="nC"></label></div><div class="two"><label>Level<input class="input" id="nL" placeholder="Beginner"></label><label>Category<input class="input" id="nCat" placeholder="Conversation"></label></div><label>Goal<textarea class="textarea" id="nG"></textarea></label><label>Schedule<input class="input" id="nS" placeholder="Mon & Wed, 6pm EAT"></label><div class="two"><label>Minutes<input class="input" id="nD" type="number" value="30"></label><label>Pay (KSh)<input class="input" id="nP" type="number" value="500"></label></div><label>Slots<input class="input" id="nSl" type="number" value="1"></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="nOk">Post</button></div>', function (c, close) {
          $('#nOk', c).onclick = function () { var v = function (i) { return $('#' + i, c).value.trim(); }; if (!v('nN')) return U.toast('Add a name', 'err'); sb.from('learner_requests').insert({ learner_display_name: v('nN'), country: v('nC'), level: v('nL'), category: v('nCat'), goal: v('nG'), schedule_text: v('nS'), duration_minutes: +v('nD'), payout_kes: +v('nP'), slots_available: +v('nSl'), status: 'open' }).then(function (r) { if (r.error) return U.toast(r.error.message, 'err'); U.toast('Posted', 'ok'); close(); load(); }); };
        });
      };
      wireActions(main, function (a, d) {
        if (a === 'tog') q(sb.from('learner_requests').update({ status: d.st }).eq('id', d.id)).then(function () { U.toast('Updated', 'ok'); load(); });
        if (a === 'del') U.confirm('Delete this request?', 'This cannot be undone.', 'Delete', true).then(function (y) { if (y) q(sb.from('learner_requests').delete().eq('id', d.id)).then(function () { U.toast('Deleted', 'ok'); load(); }); });
      });
    });
  }

  /* ---------- REFERRALS ---------- */
  function vReferrals(alive) {
    return sb.rpc('admin_referral_overview').then(function (r) {
      if (!alive()) return; if (r.error) return render('<div class="card p"><div class="empty">' + esc(r.error.message) + '</div></div>');
      var d = r.data || {}, t = d.totals || {}, rows = d.rows || [], top = d.top || [];
      function kpi(k, v) { return '<div class="card kpi"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>'; }
      var state = function (x) {
        if (x.status === 'void') return 'Voided';
        if (x.status === 'rewarded') return 'Rewarded';
        return x.referred_paid ? 'Paid, reward pending' : 'Joined, not certified yet';
      };
      render('<div class="kpis">' + kpi('Joined, waiting', U.n(t.joined)) + kpi('Rewarded', U.n(t.rewarded)) + kpi('Voided', U.n(t.void)) + kpi('Paid out', U.kes(t.paid_kes)) + kpi('Possible rewards', U.kes(t.pending_kes)) + '</div>' +
        '<div class="card p"><h2>Referrals</h2><p class="sub">A reward is paid when the invited person gets certified. Only a waiting referral can be voided.</p>' +
        (rows.length ? table(['Invited by', 'Friend', 'Status', 'Reward', 'Invited', 'Rewarded', ''], rows.map(function (x) {
          return '<tr><td>' + esc(x.referrer || '-') + (x.referrer_in_mcp ? ' <span class="muted">(MCP)</span>' : '') + '</td><td>' + esc(x.referred || '-') + '</td><td>' + esc(state(x)) + '</td><td>' + U.kes(x.reward_kes) + '</td><td>' + U.dt(x.created_at) + '</td><td>' + (x.rewarded_at ? U.dt(x.rewarded_at) : '-') + '</td><td>' + (x.id && x.status === 'joined' ? '<button class="btn no sm" data-act="void" data-id="' + x.id + '">Void</button>' : '') + '</td></tr>';
        }), '') : '<div class="empty">No referrals yet</div>') + '</div>' +
        (top.length ? '<div class="card p"><h2>Top inviters</h2>' + table(['Username', 'Invited', 'Rewarded'], top.map(function (x) { return '<tr><td>' + esc(x.username || x.full_name || '-') + '</td><td>' + U.n(x.invited) + '</td><td>' + U.n(x.rewarded) + '</td></tr>'; }), '') + '</div>' : ''));
      wireActions(main, function (a, dd) { U.confirm('Void this referral?', 'The reward is cancelled.', 'Void', true).then(function (y) { if (y) rpc('admin_void_referral', { p_id: dd.id }, 'Voided').then(load); }); });
    });
  }


  /* ---------- CREATOR PROGRAMME: review queue ---------- */
  var MC = { tab: 'pending' };
  var REASONS = ['Not a video (photo or screenshot post)', 'Video does not say it is for MCP', 'Missing #melotutor and #mcp hashtags', 'Fewer than two hashtags', 'Post link not working or private', 'Face not visible', 'Melotutor platform not shown', 'AI usage detected in Path B', 'Unclear/cropped screenshot', 'Duplicate post', 'Low quality / off-topic'];
  function vMcp(alive) {
    var pend = MC.tab === 'pending';
    return q(sb.from('mcp_posts').select('*').order('submitted_at', { ascending: pend }).limit(300)).then(function (all) {
      if (!alive()) return; var rows = all.filter(function (p) { return pend ? p.status === 'pending' : p.status !== 'pending'; });
      var ids = rows.map(function (p) { return p.user_id; });
      return Promise.all([profMap(ids), q(sb.from('mcp_profiles').select('user_id,mcp_level,mcp_path,streak').in('user_id', Array.from(new Set(ids)))),
        rows.length ? sb.storage.from('mcp-proofs').createSignedUrls(rows.reduce(function (acc, p) { acc.push(p.screenshot_path); if (p.screenshot2_path) acc.push(p.screenshot2_path); return acc; }, []), 3600) : Promise.resolve({ data: [] })]).then(function (r) {
        if (!alive()) return; var pm = r[0], lv = {}; r[1].forEach(function (x) { lv[x.user_id] = x; });
        var urls = {}; ((r[2] && r[2].data) || []).forEach(function (u) { if (u.signedUrl) urls[u.path] = u.signedUrl; });
        var by = {}; rows.forEach(function (p) { (by[p.user_id] = by[p.user_id] || []).push(p); });
        var cards = Object.keys(by).map(function (uid) {
          var ps = by[uid], m = lv[uid] || {}, np = ps.filter(function (p) { return p.status === 'pending'; }).length;
          return '<div class="card p mc-user"><div class="card-head">' + userCell(pm[uid], uid) + '<div class="chips"><span class="chip">Path ' + esc(m.mcp_path || ps[0].path) + '</span><span class="chip">Level ' + esc(m.mcp_level || 1) + '</span><span class="chip">' + ps.length + ' post' + (ps.length === 1 ? '' : 's') + '</span></div>' +
            (np > 1 ? '<button class="btn btn-primary" data-act="all" data-u="' + esc(uid) + '">Approve all pending (' + np + ')</button>' : '') + '</div><div class="mc-posts">' +
            ps.map(function (p) {
              return '<div class="mc-post"><a class="btn btn-primary" href="' + esc(p.post_url) + '" target="_blank" rel="noopener noreferrer" style="align-self:flex-start">Open post ↗</a>' + (p.screenshot_path ? '<a href="' + esc(urls[p.screenshot_path] || '#') + '" target="_blank" rel="noopener" class="mc-shot">' + (urls[p.screenshot_path] ? '<img src="' + esc(urls[p.screenshot_path]) + '" alt="Proof screenshot" loading="lazy">' : '<span>No preview</span>') + '</a>' +
                (p.screenshot2_path && urls[p.screenshot2_path] ? '<a href="' + esc(urls[p.screenshot2_path]) + '" target="_blank" rel="noopener" class="mc-shot"><img src="' + esc(urls[p.screenshot2_path]) + '" alt="Hashtag screenshot" loading="lazy"></a>' : '') : '') + '<div class="mc-info"><b>' + esc(p.platform) + '</b>' + (p.posted_on ? ' <span class="chip">Posted ' + esc(p.posted_on) + '</span>' : '') + ' <span class="chip">Path ' + esc(p.path) + '</span><div class="sub">' + esc(U.dt(p.submitted_at)) + '</div><a href="' + esc(p.post_url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.post_url.length > 60 ? p.post_url.slice(0, 60) + '…' : p.post_url) + '</a>' + (p.note ? '<div class="sub">' + esc(p.note) + '</div>' : '') +
                (p.status !== 'pending' ? '<div class="sub">' + esc(p.status) + (p.reject_reason ? ': ' + esc(p.reject_reason) : '') + '</div>' : '') + '</div>' +
                (p.status === 'pending' ? '<div class="mc-act"><button class="btn btn-primary" data-act="ok" data-id="' + esc(p.id) + '">Approve</button><button class="btn no" data-act="no" data-id="' + esc(p.id) + '">Reject</button></div>' : '') + '</div>';
            }).join('') + '</div></div>';
        }).join('');
        render('<div class="card p"><div class="card-head"><div class="tabs" style="border:0"><button data-tab="pending" class="' + (pend ? 'on' : '') + '">Pending</button><button data-tab="done" class="' + (!pend ? 'on' : '') + '">Reviewed</button></div></div></div>' + (cards || '<div class="card p"><div class="empty">' + (pend ? 'No posts waiting for review' : 'Nothing reviewed yet') + '</div></div>'));
        U.$$('[data-tab]').forEach(function (b) { b.onclick = function () { MC.tab = b.dataset.tab; load(); }; });
        wireActions(main, function (a, d, btn) {
          if (a === 'ok') { busy(btn, true); rpc('admin_mcp_review', { p_id: d.id, p_action: 'approve' }, 'Approved').then(load); }
          if (a === 'no') rejectModal(d.id);
          if (a === 'all') { var list = by[d.u].filter(function (p) { return p.status === 'pending'; }); U.confirm('Approve ' + list.length + ' posts?', 'Each is paid at the creator\'s current rate.', 'Approve all').then(function (y) { if (!y) return; busy(btn, true); list.reduce(function (pr, p) { return pr.then(function () { return rpc('admin_mcp_review', { p_id: p.id, p_action: 'approve' }); }); }, Promise.resolve()).then(function () { U.toast('Approved', 'ok'); load(); }); }); }
        });
      });
    });
  }
  function rejectModal(id) {
    U.modal('<h3>Reject post</h3><p class="sub">The creator will see this reason.</p><div class="form"><label>Reason<select class="select" id="rR">' + REASONS.map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('') + '<option value="">Other (write your own)</option></select></label><label id="rCw" hidden>Your reason<input class="input" id="rC" maxlength="200"></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn no" id="rOk">Reject</button></div>', function (c, close) {
      $('#rR', c).onchange = function () { $('#rCw', c).hidden = this.value !== ''; };
      $('#rOk', c).onclick = function () { var why = $('#rR', c).value || $('#rC', c).value.trim(); if (!why) return U.toast('Choose or write a reason', 'err'); rpc('admin_mcp_review', { p_id: id, p_action: 'reject', p_reason: why }, 'Rejected').then(function (r) { if (r) { close(); load(); } }); };
    });
  }

  /* ---------- SWITCHES + RATES ---------- */
  function vFlags(alive) {
    return Promise.all([q(sb.from('app_flags').select('*').order('key')), q(sb.from('mcp_rates').select('*').order('path').order('level'))]).then(function (r) {
      if (!alive()) return; var fl = r[0], rates = r[1];
      var order = ['mcp_active', 'path_a_active', 'path_b_active', 'referral_active', 'announcements_active', 'task_shield_active', 'withdraw_requires_path'];
      fl.sort(function (a, b) { return order.indexOf(a.key) - order.indexOf(b.key); });
      render('<div class="card p" style="max-width:640px"><h2>Feature switches</h2><p class="sub">Changes apply straight away.</p><div class="sw-list">' + fl.map(function (f) {
        return '<div class="sw-row"><div><b>' + esc(f.label || f.key) + '</b></div><button class="sw" role="switch" aria-checked="' + f.enabled + '" aria-label="' + esc(f.label || f.key) + '" data-act="flag" data-k="' + esc(f.key) + '"></button></div>';
      }).join('') + '</div></div>' +
      '<div class="card p" style="max-width:640px"><details><summary><b>Creator pay rates (USD per approved post)</b></summary><div class="form" style="margin-top:12px">' +
      ['A', 'B'].map(function (p) { return '<div><b>Path ' + p + '</b><div class="rate-row">' + rates.filter(function (x) { return x.path === p; }).map(function (x) { return '<label>L' + x.level + '<input class="input rate" type="number" step="0.05" min="0" data-p="' + p + '" data-l="' + x.level + '" value="' + Number(x.rate_usd).toFixed(2) + '"></label>'; }).join('') + '</div></div>'; }).join('') +
      '<div><button class="btn btn-primary" id="rSave">Save rates</button></div></div></details></div>');
      wireActions(main, function (a, d, btn) { if (a !== 'flag') return; var on = btn.getAttribute('aria-checked') !== 'true'; btn.setAttribute('aria-checked', String(on)); sb.from('app_flags').update({ enabled: on, updated_at: new Date().toISOString() }).eq('key', d.k).then(function (x) { if (x.error) { btn.setAttribute('aria-checked', String(!on)); U.toast(x.error.message, 'err'); } else U.toast('Saved', 'ok'); }); });
      $('#rSave').onclick = function () { var rowsOut = U.$$('.rate').map(function (i) { return { path: i.dataset.p, level: Number(i.dataset.l), rate_usd: Number(i.value) }; }); if (rowsOut.some(function (x) { return !(x.rate_usd >= 0) || x.rate_usd > 10; })) return U.toast('Check the rates', 'err'); sb.from('mcp_rates').upsert(rowsOut).then(function (x) { x.error ? U.toast(x.error.message, 'err') : U.toast('Rates saved', 'ok'); }); };
    });
  }

  /* ---------- dashboard banners (inside Announcements) ---------- */
  function bannersCard() {
    return q(sb.from('announcements').select('*').order('created_at', { ascending: false })).then(function (rows) {
      var AUD = { all: 'All users', tutors: 'Tutors', mcp: 'MCP creators' };
      main.insertAdjacentHTML('afterbegin', '<div class="card p" id="bn" style="margin-bottom:16px"><h2>Dashboard banners</h2><p class="sub">Shown at the top of the tutor dashboard. People can dismiss them.</p><div class="form"><label>Show to<select class="select" id="bA"><option value="all">All users</option><option value="tutors">Tutors</option><option value="mcp">MCP creators</option></select></label><label>Title<input class="input" id="bT" maxlength="80"></label><label>Message<textarea class="textarea" id="bB" maxlength="300"></textarea></label><label>Link <span class="hint">(optional)</span><input class="input" id="bL"></label><div><button class="btn btn-primary" id="bGo">Publish banner</button></div></div>' +
        (rows.length ? table(['Banner', 'Audience', 'Active', ''], rows.map(function (a) { return '<tr><td><b>' + esc(a.title) + '</b><div class="sub">' + esc(a.body) + '</div></td><td>' + esc(AUD[a.audience]) + '</td><td><button class="sw" role="switch" aria-checked="' + a.active + '" aria-label="Active" data-act="bon" data-id="' + esc(a.id) + '"></button></td><td><button class="btn btn-ghost" data-act="bedit" data-id="' + esc(a.id) + '">Edit</button> <button class="btn no" data-act="bdel" data-id="' + esc(a.id) + '">Delete</button></td></tr>'; }), '') : '') + '</div>');
      var bn = $('#bn');
      $('#bGo').onclick = function () { var t = $('#bT').value.trim(), b = $('#bB').value.trim(); if (!t || !b) return U.toast('Add a title and message', 'err'); sb.from('announcements').insert({ title: t, body: b, link: $('#bL').value.trim() || null, audience: $('#bA').value }).then(function (x) { x.error ? U.toast(x.error.message, 'err') : (U.toast('Published', 'ok'), load()); }); };
      wireActions(bn, function (a, d, btn) {
        var row = rows.filter(function (x) { return x.id === d.id; })[0];
        if (a === 'bon') { var on = btn.getAttribute('aria-checked') !== 'true'; sb.from('announcements').update({ active: on }).eq('id', d.id).then(function (x) { x.error ? U.toast(x.error.message, 'err') : (btn.setAttribute('aria-checked', String(on)), U.toast('Saved', 'ok')); }); }
        if (a === 'bdel') U.confirm('Delete this banner?', 'It disappears for everyone.', 'Delete', true).then(function (y) { if (y) sb.from('announcements').delete().eq('id', d.id).then(function () { load(); }); });
        if (a === 'bedit') U.modal('<h3>Edit banner</h3><div class="form"><label>Show to<select class="select" id="eA"><option value="all">All users</option><option value="tutors">Tutors</option><option value="mcp">MCP creators</option></select></label><label>Title<input class="input" id="eT" maxlength="80"></label><label>Message<textarea class="textarea" id="eB" maxlength="300"></textarea></label><label>Link<input class="input" id="eL"></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="eOk">Save</button></div>', function (c, close) {
          $('#eA', c).value = row.audience; $('#eT', c).value = row.title; $('#eB', c).value = row.body; $('#eL', c).value = row.link || '';
          $('#eOk', c).onclick = function () { sb.from('announcements').update({ title: $('#eT', c).value.trim(), body: $('#eB', c).value.trim(), link: $('#eL', c).value.trim() || null, audience: $('#eA', c).value }).eq('id', d.id).then(function (x) { x.error ? U.toast(x.error.message, 'err') : (close(), load()); }); };
        });
      });
    });
  }

  /* ---------- ANNOUNCEMENTS ---------- */
  function vFunnel(alive) {
    var days = Number((location.search.match(/[?&]d=(\d+)/) || [])[1]) || 7;
    return sb.rpc('admin_funnel', { p_days: days }).then(function (r) {
      if (!alive()) return; if (r.error) throw new Error(r.error.message);
      var f = r.data || {};
      var steps = [['Visited the homepage', f.visitors, 'Tracked from the day this panel went live'], ['Opened the signup page', f.signup_views, ''], ['Signed up', f.signups, ''], ['Started certification', f.cert_started, ''], ['Tapped Pay', f.pay_clicks, ''], ['Paid', f.paid, '']];
      var top = Math.max.apply(null, steps.map(function (s) { return Number(s[1]) || 0; }).concat([1]));
      var rows = steps.map(function (s, i) {
        var n = Number(s[1]) || 0, prev = i ? Number(steps[i - 1][1]) || 0 : 0, pct = i && prev ? Math.round(n / prev * 100) + '% of previous' : '';
        return '<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:10px"><b>' + esc(s[0]) + '</b><span><b>' + n + '</b> <span class="muted">' + pct + '</span></span></div><div style="height:12px;border-radius:99px;background:var(--surface2,#ebe4d5);margin-top:6px;overflow:hidden"><div style="height:100%;width:' + Math.max(2, Math.round(n / top * 100)) + '%;background:' + (i === steps.length - 1 ? '#0e9f6e' : '#d9541e') + ';border-radius:99px"></div></div></div>';
      }).join('');
      var rate = f.signups ? Math.round((f.paid || 0) / f.signups * 100) : 0;
      render('<div class="card p" style="max-width:720px"><div class="card-head"><div><h2>Sales funnel</h2><p class="sub">Last ' + days + ' days. Signups, certification and payments come from your real data. Visitor and button counts start when this panel went live' + (f.tracking_since ? ' (' + new Date(f.tracking_since).toLocaleDateString('en-GB') + ')' : '') + '.</p></div><div><select class="select" id="fDays">' + [1, 7, 30, 90].map(function (d) { return '<option value="' + d + '"' + (d === days ? ' selected' : '') + '>' + (d === 1 ? 'Today' : 'Last ' + d + ' days') + '</option>'; }).join('') + '</select></div></div>' + rows +
        '<p style="margin-top:16px"><b>' + rate + '%</b> of people who signed up in this period have paid.</p></div>');
      $('#fDays').onchange = function () { history.replaceState(null, '', location.pathname + '?d=' + this.value + location.hash); load(); };
    });
  }
  function vEmail(alive) {
    var SEG = [['all', 'All users'], ['unpaid_cert', 'Unpaid certificate leads'], ['certified', 'Certified tutors'], ['no_task', 'Never done a task']];
    return sb.rpc('admin_email_stats').then(function (r) {
      if (!alive()) return;
      if (r.error) return render('<div class="card p" style="max-width:720px"><h2>Email</h2><p class="sub">Could not load the email figures: ' + esc(r.error.message) + '</p></div>');
      var S = r.data || {}, bcs = S.broadcasts || [], waiting = S.queued || 0, cap = S.cap || 290, used = S.sent_24h || 0, room = Math.max(0, cap - used);
      var fmtT = function (t) { return t ? new Date(t).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'none yet'; };
      var tile = function (l, v, n) { return '<div style="padding:14px;border-radius:14px;background:var(--surface2,#ebe4d5)"><div class="muted" style="font-size:12px">' + l + '</div><div style="font-size:24px;font-weight:800;letter-spacing:-.02em">' + Number(v).toLocaleString('en-US') + '</div>' + (n ? '<div class="muted" style="font-size:12px">' + n + '</div>' : '') + '</div>'; };
      var dayRows = (S.days || []).map(function (d) { return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line,#e0d8c6)"><span>' + new Date(d.d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + '</span><b>' + d.n + ' sent</b></div>'; }).join('');
      var pct = Math.min(100, Math.round(used / cap * 100));
      var stats = '<div class="card p" style="max-width:720px"><div class="card-head"><div><h2>Email sending</h2><p class="sub">Exact figures. The limit is ' + cap + ' emails in any rolling 24 hours, not per calendar day.</p></div></div>' +
        '<div style="display:flex;justify-content:space-between;gap:10px;margin-top:6px"><b>' + used + ' of ' + cap + ' used in the last 24 hours</b><span class="muted">' + room + ' available now</span></div>' +
        '<div style="height:12px;border-radius:99px;background:var(--surface2,#ebe4d5);margin:8px 0;overflow:hidden"><div style="height:100%;width:' + pct + '%;border-radius:99px;background:' + (pct >= 100 ? '#b42318' : '#0e6b63') + '"></div></div>' +
        '<p class="muted" style="margin:0 0 14px;font-size:13px">' + (room === 0 && S.next_free_at ? 'Full. The next slot opens at ' + fmtT(S.next_free_at) + ' (Nairobi time). ' : '') + 'Last email sent: ' + fmtT(S.last_sent_at) + '.</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px">' + tile('Sent today (Nairobi)', S.sent_today || 0, 'since midnight') + tile('Waiting to send', waiting, 'sends automatically') + tile('Sent in total', S.sent_total || 0, '') + tile('Failed', S.failed || 0, 'will not retry') + tile('Skipped', S.skipped || 0, 'unsubscribed or not needed') + '</div>' +
        (dayRows ? '<h3 style="margin:18px 0 4px;font-size:14px">Last 7 days</h3>' + dayRows : '') + '</div>';
      render(stats + '<div class="card p" style="max-width:720px;margin-top:14px"><h2>Message users by email</h2><p class="sub">Sent from hello@melotutor.site. Replies go to your Gmail. Up to 290 emails go out in any 24 hours; anything left sends automatically every 15 minutes.</p><div class="form">' +
        '<div class="two"><label>Who gets it<select class="select" id="eSeg">' + SEG.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') + '</select></label><label>Country code <span class="hint">(optional, e.g. KE)</span><input class="input" id="eCty" maxlength="2"></label></div>' +
        '<p class="muted" id="eCnt" style="margin:0">Counting\u2026</p>' +
        '<label>Subject<input class="input" id="eSub" maxlength="120"></label>' +
        '<label>Message <span class="hint">(use {{name}} for their first name; leave a blank line between paragraphs)</span><textarea class="textarea" id="eBody" rows="9"></textarea></label>' +
        '<div class="two"><label>Button text <span class="hint">(optional)</span><input class="input" id="eCl" maxlength="40" placeholder="Finish my certification"></label><label>Button link <span class="hint">(https://)</span><input class="input" id="eCu" placeholder="https://melotutor.site/certification"></label></div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-ghost" id="eTest">Send me a test</button><button class="btn btn-primary" id="eGo">Queue and send</button></div><div class="muted" id="eMsg"></div></div></div>' +
        '<div class="card p" style="max-width:720px;margin-top:14px"><div class="card-head"><div><h2>Every message</h2><p class="sub">' + waiting + ' waiting to send. Automatic follow-ups are included.</p></div><button class="btn btn-ghost sm" id="eNext">Send next batch now</button></div>' +
        (bcs.length ? table(['Message', 'Sent', 'Waiting', 'Failed', 'Date'], bcs.map(function (b) { var s = b; return '<tr><td><b>' + esc(b.subject) + '</b><br><span class="muted">' + esc(b.segment) + (b.country ? ' \u00b7 ' + esc(b.country) : '') + '</span></td><td class="num">' + (s.sent || 0) + '</td><td class="num">' + (s.queued || 0) + '</td><td class="num">' + (s.failed || 0) + '</td><td class="nowrap">' + U.date(b.created_at) + '</td></tr>'; }), 'Nothing sent yet') : '<div class="empty">Nothing sent yet.</div>') + '</div>');
      function seg() { return $('#eSeg').value; }
      function cty() { return $('#eCty').value.trim().toUpperCase() || null; }
      function say(t, bad) { var m = $('#eMsg'); m.textContent = t; m.style.color = bad ? 'var(--err)' : ''; }
      function count() { sb.rpc('admin_email_count', { p_segment: seg(), p_country: cty() }).then(function (x) { $('#eCnt').textContent = x.error ? 'Could not count' : (x.data || 0) + ' people will receive this (people who unsubscribed are left out).'; }); }
      $('#eSeg').onchange = count; $('#eCty').oninput = count; count();
      function call(body) { return sb.functions.invoke('send-emails', { body: body }).then(function (x) { if (x.error) { var c = x.error.context; return (c && c.json ? c.json().catch(function () { return {}; }) : Promise.resolve({})).then(function (j) { throw new Error(j.error || x.error.message || 'Failed'); }); } return x.data || {}; }); }
      function fields() { return { subject: $('#eSub').value.trim(), body: $('#eBody').value.trim(), cta_label: $('#eCl').value.trim(), cta_url: $('#eCu').value.trim() }; }
      $('#eTest').onclick = function () { var f = fields(); if (f.subject.length < 3 || f.body.length < 10) return say('Add a subject and a message first.', true); say('Sending a test\u2026'); call(Object.assign({ action: 'test' }, f)).then(function () { say('Test sent to your account email. Check your inbox and spam.'); }).catch(function (e) { say(e.message, true); }); };
      $('#eGo').onclick = function () {
        var f = fields(); if (f.subject.length < 3 || f.body.length < 10) return say('Add a subject and a message.', true);
        if (f.cta_url && !/^https:\/\//i.test(f.cta_url)) return say('The button link must start with https://', true);
        U.confirm('Send this to ' + ($('#eCnt').textContent.match(/^\d+/) || ['?'])[0] + ' people?', 'It goes out now, up to 290 a day, and the rest follow automatically. You cannot recall it.', 'Send').then(function (y) {
          if (!y) return; say('Queuing\u2026');
          sb.rpc('admin_email_queue', { p_subject: f.subject, p_body: f.body, p_segment: seg(), p_country: cty(), p_cta_label: f.cta_label || null, p_cta_url: f.cta_url || null }).then(function (x) {
            if (x.error) return say(x.error.message, true);
            say((x.data.queued || 0) + ' queued. Sending the first batch\u2026');
            call({}).then(function (d) { U.toast((d.sent || 0) + ' sent', 'ok'); load(); }).catch(function (e) { say(e.message, true); });
          });
        });
      };
      $('#eNext').onclick = function () { call({}).then(function (d) { U.toast((d.sent || 0) + ' sent, ' + (d.waiting || 0) + ' waiting' + (d.stopped ? ' (stopped: ' + d.stopped + ')' : ''), d.stopped ? 'err' : 'ok'); load(); }).catch(function (e) { U.toast(e.message, 'err'); }); };
    });
  }

  function vAnnounce() {
    render('<div class="card p" style="max-width:640px"><h2>Send an announcement</h2><p class="sub">Shows in each user\'s notification bell.</p><div class="form"><label>Audience<select class="select" id="aA"><option value="all">Everyone</option><option value="certified">Certified tutors</option><option value="uncertified">Not certified yet</option><option value="country">One country</option></select></label><label id="aCw" hidden>Country code<input class="input" id="aC" maxlength="2" placeholder="KE"></label><label>Title<input class="input" id="aT" maxlength="80"></label><label>Message<textarea class="textarea" id="aB" maxlength="400"></textarea></label><label>Link <span class="hint">(optional, e.g. certification)</span><input class="input" id="aL"></label><div><button class="btn btn-primary" id="aGo">Send announcement</button></div></div></div>');
    main.insertAdjacentHTML('beforeend', '<div class="card p" id="cmCard" style="max-width:640px;margin-top:16px"><h2>Community link</h2><p class="sub">The WhatsApp link shown on every tutor\'s Community page.</p><div class="form"><label>WhatsApp invite link<input id="cmUrl" type="url" placeholder="https://chat.whatsapp.com/..."></label><div><button class="btn btn-primary" id="cmSave">Save link</button></div></div></div>');
    sb.from('site_settings').select('value').eq('key', 'community_url').maybeSingle().then(function (r) { if (r.data) $('#cmUrl').value = r.data.value || ''; });
    $('#cmSave').onclick = function () { var v = $('#cmUrl').value.trim(); if (v && !/^https:\/\/chat\.whatsapp\.com\//i.test(v)) return U.toast('Use a chat.whatsapp.com link', 'err'); sb.from('site_settings').upsert({ key: 'community_url', value: v, updated_at: new Date().toISOString() }).then(function (r) { U.toast(r.error ? r.error.message : 'Saved', r.error ? 'err' : 'ok'); }); };
    bannersCard();
    $('#aA').onchange = function () { $('#aCw').hidden = this.value !== 'country'; };
    $('#aGo').onclick = function () {
      var t = $('#aT').value.trim(), b = $('#aB').value.trim(); if (!t || !b) return U.toast('Add a title and message', 'err');
      var aud = $('#aA').value, args = { p_title: t, p_body: b, p_link: $('#aL').value.trim() || null, p_audience: aud, p_country: aud === 'country' ? $('#aC').value.trim().toUpperCase() : null };
      U.confirm('Send to ' + $('#aA').selectedOptions[0].text.toLowerCase() + '?', 'This goes out immediately and cannot be recalled.', 'Send').then(function (y) { if (y) rpc('admin_broadcast', args).then(function (n) { if (n !== null) { U.toast('Sent to ' + U.n(n) + ' users', 'ok'); $('#aT').value = $('#aB').value = ''; } }); });
    };
  }

  /* ---------- AUDIT ---------- */
  function vAudit(alive) {
    return q(sb.from('admin_audit').select('*').order('created_at', { ascending: false }).limit(300)).then(function (rows) {
      if (!alive()) return; return profMap(rows.map(function (x) { return x.admin_id; })).then(function (pm) {
        if (!alive()) return;
        render('<div class="card p"><h2>Audit log</h2><p class="sub">Newest 300 admin actions</p>' + table(['When', 'Admin', 'Action', 'Target', 'Detail'], rows.map(function (x) { return '<tr><td class="nowrap">' + U.dt(x.created_at) + '</td><td>' + esc(nm(pm[x.admin_id], 'Admin')) + '</td><td><b>' + esc(x.action) + '</b></td><td class="muted">' + esc(String(x.target || '').slice(0, 40)) + '</td><td class="muted">' + esc(JSON.stringify(x.detail || {}).slice(0, 110)) + '</td></tr>'; }), 'No actions yet') + '</div>');
      });
    });
  }

  /* ---------- boot ---------- */
  function gate(msg, signin) { $('#gateText').textContent = msg; if (signin) { $('#gateBtn').hidden = false; } $('#gate').hidden = false; }
  function boot() {
    if (!sb) return gate('Could not reach the server.');
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session; if (!s) return gate('Please sign in to open the admin panel.', true);
      return sb.rpc('is_admin').then(function (a) {
        if (a.error || a.data !== true) return gate('This account is not an administrator.');
        $('#meLine').textContent = s.user.email; $('#gate').hidden = true; $('#app').hidden = false;
        buildNav(); window.addEventListener('hashchange', go); go();
        fetchStats().catch(function () { });
        $('#refreshBtn').onclick = function () { var b = this; b.classList.add('spin'); load(); setTimeout(function () { b.classList.remove('spin'); }, 900); };
        $('#signOutBtn').onclick = function () { sb.auth.signOut().then(function () { location.href = 'login'; }); };
        $('#menuBtn').onclick = function () { $('#sidebar').classList.add('open'); $('#scrim').hidden = false; };
        $('#scrim').onclick = function () { $('#sidebar').classList.remove('open'); this.hidden = true; };
      });
    }).catch(function (e) { gate(e.message || 'Something went wrong.'); });
  }
  boot();
})();
