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
      '<button class="mcp-path" data-p="A" aria-pressed="false" ' + (a ? '' : 'disabled') + '><b>Path A · Faceless</b><span class="mcp-rate">from ' + usd(rate('A', 1)) + ' <small>per approved post</small></span><small>Screen recordings, slideshows, edits and memes. Your face is not needed.</small></button>' +
      '<button class="mcp-path" data-p="B" aria-pressed="false" ' + (b ? '' : 'disabled') + '><b>Path B · Face to camera</b><span class="mcp-rate">from ' + usd(rate('B', 1)) + ' <small>per approved post</small></span><small>You and the MeloTutor platform both on screen. No AI at all. Higher pay.</small></button>' +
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
      '<div style="flex:1;min-width:200px"><h2>Today\'s goal</h2><p class="mcp-sub" style="margin:0">Get ' + S.daily_goal + ' posts approved today to grow your streak. You have submitted ' + S.today_submitted + ' of ' + S.daily_cap + ' allowed today.</p></div></div></div>' +
      '<div class="mcp-card"><h2>' + (nx ? 'Next: Level ' + nx.level + ' · ' + esc(nx.name) : 'You are at the top level') + '</h2><div class="mcp-bar"><i style="width:' + pct + '%"></i></div><p class="mcp-sub" style="margin:0">' + S.approved_total + ' approved posts' + (nx ? ' · ' + left + ' to go' : '') + '</p></div>' +
      '<div class="mcp-card"><h2>Submit a post</h2>' + (capLeft ? submitForm() : '<p class="mcp-sub">You have reached today\'s limit of ' + S.daily_cap + ' posts. Come back tomorrow.</p>') + '</div>' +
      '<div class="mcp-card"><h2>Your posts</h2><div id="hist">Loading…</div></div>' +
      '<div class="mcp-note">The Referral Programme is switched off for your account because you are in the Creator Programme. <a href="merge-programmes">See what is coming next</a>.</div>';
    if (capLeft) wireForm(); history();
  }

  function submitForm() {
    return '<form class="mcp-form" id="pf" novalidate><label>Platform<select id="pfPlat">' + PLAT.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></label>' +
      '<label>Link to your post<input id="pfUrl" type="url" inputmode="url" placeholder="https://"></label>' +
      '<label>Screenshot 1: the post page<input id="pfFile" type="file" accept="image/png,image/jpeg,image/webp"></label>' +
      '<label>Screenshot 2: the hashtags in your caption<input id="pfFile2" type="file" accept="image/png,image/jpeg,image/webp"></label>' +
      '<label>Date you posted<input id="pfDate" type="date"></label>' +
      '<label class="agree"><input type="checkbox" id="pfTags"> My post includes <b>#melotutor</b> and <b>#mcp</b> (required, posts without both are rejected)</label>' +
      '<label class="agree"><input type="checkbox" id="pf24"> I took both screenshots at least 24 hours after posting</label>' +
      '<label>Short note (optional)<textarea id="pfNote" maxlength="300" rows="2"></textarea></label>' +
      '<div class="mcp-msg" id="pfMsg" role="alert"></div><div><button class="mcp-btn" id="pfGo" type="submit">Submit for review</button></div></form>';
  }
  function say(t, c) { var m = $('pfMsg'); if (m) { m.textContent = t; m.className = 'mcp-msg ' + (c || ''); } }
  function sha256(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }); }

  function wireForm() {
    (function () { var d = new Date(Date.now() - 864e5); $('pfDate').max = d.toISOString().slice(0, 10); })();
    $('pf').onsubmit = function (e) {
      e.preventDefault(); var f = $('pfFile').files[0], f2 = $('pfFile2').files[0], url = $('pfUrl').value.trim(), dt = $('pfDate').value;
      if (!/^https?:\/\/\S{4,}$/i.test(url)) return say('Enter the full link to your post.', 'err');
      if (!f || !f2) return say('Add both screenshots: the post page and the hashtags.', 'err');
      if (!dt) return say('Enter the date you posted.', 'err');
      if (!$('pfTags').checked) return say('Add #melotutor and #mcp to your post, then tick the box.', 'err');
      if (!$('pf24').checked) return say('Screenshots must be taken at least 24 hours after posting.', 'err');
      var bad = [f, f2].some(function (x) { return !/^image\/(png|jpeg|webp)$/.test(x.type) || x.size > 5 * 1024 * 1024; });
      if (bad) return say('Use PNG, JPG or WebP images under 5 MB.', 'err');
      $('pfGo').disabled = true; say('Uploading…');
      var uid;
      function up1(file) {
        return file.arrayBuffer().then(sha256).then(function (hash) {
          var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg', p = uid + '/' + hash.slice(0, 24) + '.' + ext;
          return sb.storage.from('mcp-proofs').upload(p, file, { contentType: file.type, upsert: false }).then(function (up) {
            if (up.error && !/exist|duplicate/i.test(up.error.message)) throw up.error;
            return { p: p, hash: hash };
          });
        });
      }
      sb.auth.getSession().then(function (s) { uid = s.data.session.user.id; return Promise.all([up1(f), up1(f2)]); })
        .then(function (u) {
          return sb.rpc('mcp_submit_post', { p_platform: $('pfPlat').value, p_url: url, p_note: $('pfNote').value.trim(), p_shot: u[0].p, p_hash: u[0].hash, p_shot2: u[1].p, p_hash2: u[1].hash, p_posted_on: dt });
        }).then(function (r) {
          $('pfGo').disabled = false;
          if (r.error) return say(r.error.message, 'err');
          say('Submitted. We will review it soon.', 'ok'); load();
        }).catch(function (err) { $('pfGo').disabled = false; say((err && err.message) || 'Could not submit. Try again.', 'err'); });
    };
  }

  function history() {
    sb.from('mcp_posts').select('id,platform,post_url,status,reject_reason,submitted_at,rate_usd').order('submitted_at', { ascending: false }).limit(30).then(function (r) {
      var rows = r.data || [], el = $('hist'); if (!el) return;
      el.innerHTML = rows.length ? rows.map(function (p) {
        var lab = p.status === 'pending' ? 'Pending review' : p.status === 'approved' ? 'Approved · ' + usd(p.rate_usd) : 'Rejected';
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
