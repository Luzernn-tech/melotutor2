/* MeloTutor Creator Programme page (optional programme). All rules are enforced in the database. */
(function () {
  'use strict';
  var sb = window.sb, $ = function (id) { return document.getElementById(id); }, view = $('view'), S = null, path = '';
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function usd(n) { return '$' + Number(n).toFixed(2); }
  function rate(p, l) { var r = (S.rates || []).filter(function (x) { return x.path === p && x.level === l; })[0]; return r ? Number(r.rate_usd) : 0; }
  var PLAT = ['TikTok', 'Instagram', 'YouTube', 'X', 'Facebook', 'WhatsApp Status', 'Other'];

  function ratesTable() {
    var rows = (S.levels || []).map(function (l) { return '<tr><td>Level ' + l.level + ' · ' + esc(l.name) + '</td><td>' + l.min_posts + '+</td><td>' + usd(rate('A', l.level)) + '</td><td>' + usd(rate('B', l.level)) + '</td></tr>'; }).join('');
    return '<table class="mcp-table"><thead><tr><th>Level</th><th>Approved posts</th><th>Path A</th><th>Path B</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function joinView() {
    var f = S.flags || {};
    if (f.mcp_active === false) { view.innerHTML = head('The programme is closed right now') + '<div class="mcp-card">Check back soon.</div>'; return; }
    var a = f.path_a_active !== false, b = f.path_b_active !== false;
    view.innerHTML = head('Earn by making content about <em>MeloTutor</em>') +
      '<div class="mcp-note">This is completely optional. Your tutoring, tasks and certificate work exactly the same whether you join or not.</div>' +
      '<div class="mcp-card"><h2>Choose your path</h2><div class="mcp-grid">' +
      '<button class="mcp-path" data-p="A" aria-pressed="false" ' + (a ? '' : 'disabled') + '><b>Path A · Faceless</b><span class="mcp-rate">' + usd(rate('A', 1)) + ' <small>per approved post</small></span><small>Screen recordings, slideshows, edits and memes. Your face is not needed.</small></button>' +
      '<button class="mcp-path" data-p="B" aria-pressed="false" ' + (b ? '' : 'disabled') + '><b>Path B · Face to camera</b><span class="mcp-rate">' + usd(rate('B', 1)) + ' to ' + usd(rate('B', 5)) + ' <small>per approved post</small></span><small>Pay rises with your level. You and the MeloTutor platform both on screen. No AI at all.</small></button>' +
      '</div><p class="mcp-sub" style="margin-top:12px">Your path cannot be changed after you join.</p>' +
      '<div style="margin-top:12px"><button class="mcp-btn" id="goTerms" disabled>Read the terms and join</button></div></div>' +
      '<div class="mcp-card"><h2>Pay per approved post</h2>' + ratesTable() + '<p class="mcp-sub" style="margin-top:10px">Up to 5 paid posts a day. Reach 3 a day to build your streak.</p></div>';
    view.querySelectorAll('.mcp-path').forEach(function (b) { b.onclick = function () { path = b.dataset.p; view.querySelectorAll('.mcp-path').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); $('goTerms').disabled = false; }; });
    $('goTerms').onclick = openTerms;
  }

  function head(t) { return '<div><h1 class="mcp-h1">' + t + '</h1><p class="mcp-sub">Make real posts about MeloTutor, send us a screenshot as proof, and get paid for each approved post.</p></div>'; }

  function openTerms() {
    var m = $('termsModal'), body = $('termsBody'), ok = $('termsOk'), go = $('termsJoin');
    m.hidden = false; body.scrollTop = 0; ok.checked = false; ok.disabled = true; go.disabled = true; $('termsMsg').textContent = '';
    $('refWarn').hidden = false;
    $('refWarn').textContent = S.has_referrals ? 'You have invited people with the Referral Programme. Joining will switch Referral rewards off for your account for good.' : 'Joining switches the Referral Programme off for your account for good. If you would rather invite friends, cancel now.';
    function check() { if (body.scrollTop + body.clientHeight >= body.scrollHeight - 12) ok.disabled = false; }
    body.onscroll = check; setTimeout(check, 100);
    ok.onchange = function () { go.disabled = !ok.checked; };
    $('termsCancel').onclick = function () { m.hidden = true; };
    go.onclick = function () {
      go.disabled = true; $('termsMsg').textContent = 'Joining…'; $('termsMsg').className = 'mcp-msg';
      sb.rpc('mcp_join', { p_path: path }).then(function (r) {
        if (r.error) { $('termsMsg').textContent = r.error.message; $('termsMsg').className = 'mcp-msg err'; go.disabled = false; return; }
        m.hidden = true; load();
      });
    };
  }

  function ring(v, n) { return '<div class="mcp-ring" style="--v:' + v + '"><i>' + n + '</i></div>'; }

  function homeView() {
    var lvl = (S.levels || []).filter(function (l) { return l.level === S.level; })[0] || { name: '' }, nx = S.next_level, pct = 100, left = 0;
    if (nx) { var cur = (S.levels || []).filter(function (l) { return l.level === S.level; })[0]; var span = nx.min_posts - (cur ? cur.min_posts : 0); pct = Math.min(100, Math.round((S.approved_total - (cur ? cur.min_posts : 0)) / span * 100)); left = Math.max(0, nx.min_posts - S.approved_total); }
    var goalPct = Math.min(100, Math.round(S.today_approved / S.daily_goal * 100)), capLeft = Math.max(0, S.daily_cap - S.today_submitted);
    view.innerHTML = head('Creator <em>dashboard</em>') +
      '<div class="mcp-stats"><div class="mcp-stat"><div class="l">Path</div><div class="v">' + (S.path === 'A' ? 'A · Faceless' : 'B · Face') + '</div></div>' +
      '<div class="mcp-stat"><div class="l">Level</div><div class="v">' + S.level + ' · ' + esc(lvl.name) + '</div></div>' +
      '<div class="mcp-stat"><div class="l">Pay per post</div><div class="v">' + usd(rate(S.path, S.level)) + '</div></div>' +
      '<div class="mcp-stat"><div class="l">Streak</div><div class="v">' + S.streak + ' day' + (S.streak === 1 ? '' : 's') + '</div></div></div>' +
      '<div class="mcp-card"><div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">' + ring(goalPct, S.today_approved + '/' + S.daily_goal) +
      '<div style="flex:1;min-width:200px"><h2>Today\'s goal</h2><p class="mcp-sub" style="margin:0">Submit 3 to 5 video posts a day, all at once. Get ' + S.daily_goal + ' approved to grow your streak. Submitted today: ' + S.today_submitted + '.</p></div></div></div>' +
      '<div class="mcp-card"><h2>' + (nx ? 'Next: Level ' + nx.level + ' · ' + esc(nx.name) : 'You are at the top level') + '</h2><div class="mcp-bar"><i style="width:' + pct + '%"></i></div><p class="mcp-sub" style="margin:0">' + S.approved_total + ' approved posts' + (nx ? ' · ' + left + ' to go' : '') + '</p></div>' +
      '<div class="mcp-card"><h2>Submit a post</h2>' + (S.today_submitted === 0 ? submitForm() : '<p class="mcp-sub">You have submitted today\'s posts. Come back tomorrow.</p>') + '</div>' +
      '<div class="mcp-card" id="rules"><h2>Programme rules</h2><p class="mcp-sub" style="margin:0 0 8px"><b>Breaking any rule below means your posts are rejected and not paid.</b> Repeated or serious breaches can remove you from the programme.</p><ol class="mcp-sub" style="margin:0;padding-left:20px;line-height:1.75">' +
        '<li><b>Post first, submit later.</b> Submit your posts only <b>24 hours or more after they went live</b>. A post made on Monday at 10:00 can be submitted from Tuesday at 10:00.</li>' +
        '<li><b>Submit 3 to 5 posts at once, once a day.</b> Never 1 or 2. Paste the link to each post in the form.</li>' +
        '<li><b>Videos only.</b> Photos, screenshots and slideshows of still images are rejected.</li>' +
        '<li><b>Hashtags:</b> every caption needs at least two hashtags, and they must include <b>#melotutor</b> and <b>#mcp</b>.</li>' +
        '<li><b>Say it in the video.</b> In the video, clearly say that the post is for the MeloTutor Creator Programme (MCP), as well as promoting MeloTutor.</li>' +
        '<li><b>Public links that work.</b> Private, deleted or broken links are rejected.</li>' +
        '<li><b>Original content only.</b> No reused or copied videos, and the same video cannot be submitted twice.</li>' +
        '<li><b>Honest content.</b> No false claims about earnings or about MeloTutor.</li>' +
        '<li><b>How you get paid:</b> each approved post pays the amount shown for your path and level in the pay table. What you earn from posts fills your balance: it unlocks the same amount of your task earnings for withdrawal, and if you have no task earnings yet it shows in your balance directly.</li>' +
        '<li><b>Path A:</b> your face stays off camera. <b>Path B:</b> your face and the platform are both visible, with no AI.</li></ol>' +
        '<p class="mcp-sub" style="margin:10px 0 0">We open and check every link by hand. <a href="mcp-guides">Read the full guide</a></p></div>' +
      '<div class="mcp-card"><h2>Your posts</h2><div id="hist">Loading…</div></div>' +
      '<div class="mcp-note">The Referral Programme is switched off for your account because you are in the Creator Programme. <a href="merge-programmes">See what is coming next</a>.</div>';
    if (S.today_submitted === 0) wireForm(); history();
    if (location.hash === '#rules') { var rr = document.getElementById('rules'); if (rr) rr.scrollIntoView(); }
  }

  function submitForm() {
    return '<form class="mcp-form" id="pf" novalidate><p class="mcp-sub" style="margin:0 0 6px">Post your videos first. Then, <b>24 or more hours later</b>, paste the links to <b>3 to 5 video posts</b> (Reels, TikToks or Shorts, <b>never Stories</b>) and send them together. Submitting 1 or 2 is not accepted.</p>' +
      '<label>Platform<select id="pfPlat">' + PLAT.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></label>' +
      [1, 2, 3, 4, 5].map(function (i) { return '<label>Post link ' + i + (i > 3 ? ' (optional)' : '') + '<input class="pfUrl" type="text" inputmode="url" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://"></label>'; }).join('') +
      '<label class="agree"><input type="checkbox" id="pfOk"> All of these are <b>videos</b> (not photos or screenshots), each caption has at least two hashtags including <b>#melotutor</b> and <b>#mcp</b>, and each was posted 24 or more hours ago. I understand that posts breaking the rules are rejected and not paid</label>' +
      '<label>Short note (optional)<textarea id="pfNote" maxlength="300" rows="2"></textarea></label>' +
      '<div class="mcp-msg" id="pfMsg" role="alert"></div><div><button class="mcp-btn" id="pfGo" type="submit">Submit posts for review</button></div></form>';
  }
  function say(t, c) { var m = $('pfMsg'); if (m) { m.textContent = t; m.className = 'mcp-msg ' + (c || ''); } }
  function sha256(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }); }

  /* Share buttons (TikTok Lite etc.) paste extra words after the link. Keep only the link. */
  function cleanLink(v) {
    v = String(v || '').trim(); if (!v) return '';
    var m = v.match(/https?:\/\/[^\s]+/i); if (m) v = m[0];
    return v.replace(/\/this$/i, '').replace(/[.,;)]+$/, '');
  }
  function wireForm() {
    Array.prototype.forEach.call(document.querySelectorAll('.pfUrl'), function (i) {
      i.addEventListener('change', function () { i.value = cleanLink(i.value); });
      i.addEventListener('paste', function () { setTimeout(function () { i.value = cleanLink(i.value); }, 0); });
    });
    $('pf').onsubmit = function (e) {
      e.preventDefault();
      var urls = Array.prototype.map.call(document.querySelectorAll('.pfUrl'), function (i) { return cleanLink(i.value); }).filter(Boolean);
      if (urls.length < 3) return say('Submit at least 3 posts at a time. 1 or 2 are not accepted.', 'err');
      if (urls.some(function (u) { return !/^https?:\/\/\S{8,}$/i.test(u); })) return say('Each link must be the full post link, starting with https://', 'err');
      if (urls.some(function (u) { return /\/(stories|story)(\/|\?|$)/i.test(u) || /instagram\.com\/s\//i.test(u); })) return say('That looks like a Story link. Stories vanish after 24 hours and cannot be approved. Post a Reel, TikTok or Short and paste that link.', 'err');
      if (!$('pfOk').checked) return say('Tick the box to confirm your posts are videos with the required hashtags, posted 24+ hours ago.', 'err');
      $('pfGo').disabled = true; say('Sending…');
      sb.rpc('mcp_submit_batch', { p_platform: $('pfPlat').value, p_urls: urls, p_note: $('pfNote').value.trim() }).then(function (r) {
        $('pfGo').disabled = false;
        if (r.error) return say(r.error.message, 'err');
        say('Submitted. We will review your posts soon.', 'ok'); load();
      }).catch(function (err) { $('pfGo').disabled = false; say((err && err.message) || 'Could not submit. Try again.', 'err'); });
    };
  }

  function history() {
    sb.from('mcp_posts').select('id,platform,post_url,status,reject_reason,submitted_at,rate_usd').order('submitted_at', { ascending: false }).limit(30).then(function (r) {
      var rows = r.data || [], el = $('hist'); if (!el) return;
      el.innerHTML = rows.length ? rows.map(function (p) {
        var lab = p.status === 'pending' ? 'Pending review' : p.status === 'approved' ? 'Approved · KSh ' + Math.round(Number(p.rate_usd || 0) * 130) : 'Rejected';
        return '<div class="mcp-post"><div><b>' + esc(p.platform) + '</b><div class="mcp-sub" style="margin:2px 0 0;font-size:13px">' + new Date(p.submitted_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</div>' +
          (p.status === 'rejected' && p.reject_reason ? '<div class="mcp-reason">Reason: ' + esc(p.reject_reason) + '</div>' : '') + '</div><span class="mcp-pill ' + p.status + '">' + lab + '</span></div>';
      }).join('') : '<p class="mcp-sub">No posts yet. Your first one will show here.</p>';
    });
  }

  function load() {
    sb.rpc('mcp_status').then(function (r) {
      if (r.error || !r.data || r.data.error) { view.innerHTML = '<div class="mcp-card">Please <a href="login?next=mcp">sign in</a> to see the Creator Programme.</div>'; return; }
      S = r.data; S.joined ? homeView() : joinView();
    });
  }
  sb.auth.getSession().then(function (s) { if (!s.data.session) location.replace('login?next=mcp'); else load(); });
})();
