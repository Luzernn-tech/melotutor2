/* MeloTutor admin: UI helpers and dependency-free SVG charts. */
(function () {
  var U = window.AUI = {};
  var $ = U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.n = function (v) { return (Number(v) || 0).toLocaleString('en-US'); };
  U.kes = function (v) { return 'KSh ' + U.n(v); };
  U.money = function (cur, v) { return (cur ? cur + ' ' : '') + U.n(v); };
  var TZ = 'Africa/Nairobi';
  U.date = function (d) { if (!d) return '-'; return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }); };
  U.dt = function (d) { if (!d) return '-'; return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TZ }); };
  U.ago = function (d) {
    if (!d) return 'never';
    var s = (Date.now() - new Date(d).getTime()) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 2592000) return Math.floor(s / 86400) + ' d ago';
    return U.date(d);
  };
  U.initials = function (n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + ((p[1] || '')[0] || '')).toUpperCase(); };
  U.tag = function (s) {
    var k = String(s || '').toLowerCase(), c = '';
    if (/^(paid|approved|issued|completed|active|available|rewarded|done|open|true)$/.test(k)) c = 'ok';
    else if (/(pending|processing|awaiting|scheduled|upcoming|submitted|review)/.test(k)) c = 'warn';
    else if (/(rejected|declined|failed|cancel|void|overdue|missed)/.test(k)) c = 'bad';
    return '<span class="tag ' + c + '">' + U.esc(String(s || '-').replace(/_/g, ' ')) + '</span>';
  };
  U.ic = function (name) {
    var P = {
      home: 'M3 11l9-8 9 8M5 10v10h14V10', users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
      check: 'M20 6L9 17l-5-5', cal: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4', cash: 'M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
      task: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9', req: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
      gift: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
      bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0', log: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h8',
      star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z', trend: 'M3 17l6-6 4 4 8-8M15 7h6v6'
    };
    return '<svg viewBox="0 0 24 24"><path d="' + (P[name] || P.home) + '"/></svg>';
  };

  /* toast / modal / drawer */
  U.toast = function (msg, kind) {
    var t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg;
    $('#toasts').appendChild(t); setTimeout(function () { t.remove(); }, kind === 'err' ? 6000 : 3200);
  };
  U.modal = function (html, wire) {
    var m = $('#modal'); $('#modalCard').innerHTML = html; m.hidden = false;
    var close = U.closeModal = function () { m.hidden = true; };
    m.onclick = function (e) { if (e.target === m) close(); };
    U.$$('[data-close]', m).forEach(function (b) { b.onclick = close; });
    if (wire) wire($('#modalCard'), close);
  };
  U.confirm = function (title, text, okLabel, danger) {
    return new Promise(function (res) {
      U.modal('<h3>' + U.esc(title) + '</h3><p class="sub">' + U.esc(text || '') + '</p><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn ' + (danger ? 'no' : 'btn-primary') + '" id="cfOk">' + U.esc(okLabel || 'Confirm') + '</button></div>', function (c, close) {
        $('#cfOk', c).onclick = function () { close(); res(true); };
        $('#modal').onclick = function (e) { if (e.target === $('#modal')) { close(); res(false); } };
        U.$$('[data-close]', c).forEach(function (b) { b.onclick = function () { close(); res(false); }; });
      });
    });
  };
  U.prompt = function (title, label, opts) {
    opts = opts || {};
    return new Promise(function (res) {
      U.modal('<h3>' + U.esc(title) + '</h3><p class="sub">' + U.esc(opts.sub || '') + '</p><div class="form"><label>' + U.esc(label) + '<input class="input" id="prIn" type="' + (opts.type || 'text') + '" value="' + U.esc(opts.value || '') + '" placeholder="' + U.esc(opts.ph || '') + '"></label></div><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="prOk">' + U.esc(opts.ok || 'Save') + '</button></div>', function (c, close) {
        $('#prIn', c).focus();
        $('#prOk', c).onclick = function () { var v = $('#prIn', c).value.trim(); close(); res(v); };
        U.$$('[data-close]', c).forEach(function (b) { b.onclick = function () { close(); res(null); }; });
      });
    });
  };
  U.drawer = function (html, wire) {
    var d = $('#drawer'); $('#drawerCard').innerHTML = html; d.hidden = false;
    var close = U.closeDrawer = function () { d.hidden = true; };
    d.onclick = function (e) { if (e.target === d) close(); };
    U.$$('[data-close]', d).forEach(function (b) { b.onclick = close; });
    if (wire) wire($('#drawerCard'), close);
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (U.closeModal) U.closeModal(); if (U.closeDrawer) U.closeDrawer(); } });

  /* charts */
  var NS = 'http://www.w3.org/2000/svg';
  U.PALETTE = ['#d9541e', '#8a7a5c', '#f0a67d', '#5f5a50', '#c9b99a', '#a4401a', '#e8cdb0', '#b5ab98'];
  function tipFor(host) {
    var t = document.createElement('div'); t.className = 'tip'; t.hidden = true; host.appendChild(t); return t;
  }
  function niceMax(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))); var m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
  function labelDate(d, short) { var x = new Date(d + 'T00:00:00'); return x.toLocaleDateString('en-GB', short ? { day: 'numeric', month: 'short' } : { weekday: 'short', day: 'numeric', month: 'short' }); }

  /* area/line chart. data: [{x:'2026-12-01'|label, y:number}] */
  U.area = function (host, data, o) {
    o = o || {}; host.classList.add('chart'); host.innerHTML = '';
    if (!data || !data.length) { host.innerHTML = '<div class="empty">No data yet</div>'; return; }
    var W = 640, H = o.h || 220, L = 34, R = 10, T = 12, B = 26, iw = W - L - R, ih = H - T - B;
    var max = niceMax(Math.max.apply(null, data.map(function (d) { return d.y; })) || 1);
    var px = function (i) { return L + (data.length === 1 ? iw / 2 : i * iw / (data.length - 1)); }, py = function (v) { return T + ih - v / max * ih; };
    var color = o.color || 'var(--pri)';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(o.label || 'chart') + '"><defs><linearGradient id="g' + (o.id || 'a') + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>';
    for (var g = 0; g <= 4; g++) { var gy = T + ih - g / 4 * ih; svg += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text class="axis" x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + U.n(Math.round(max * g / 4)) + '</text>'; }
    var step = Math.max(1, Math.ceil(data.length / 6));
    data.forEach(function (d, i) { if (i % step === 0 || i === data.length - 1) svg += '<text class="axis" x="' + px(i) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle') + '">' + U.esc(o.fmtX ? o.fmtX(d.x) : labelDate(d.x, true)) + '</text>'; });
    var line = data.map(function (d, i) { return (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(d.y).toFixed(1); }).join(' ');
    svg += '<path d="' + line + ' L' + px(data.length - 1) + ' ' + (T + ih) + ' L' + px(0) + ' ' + (T + ih) + ' Z" fill="url(#g' + (o.id || 'a') + ')"/><path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
    data.forEach(function (d, i) { svg += '<circle class="dot" cx="' + px(i) + '" cy="' + py(d.y) + '" r="4.5" data-i="' + i + '"/>'; });
    svg += '<rect class="ov" x="' + L + '" y="' + T + '" width="' + iw + '" height="' + ih + '" fill="transparent"/></svg>';
    host.innerHTML = svg; var tip = tipFor(host), dots = U.$$('.dot', host), s = $('svg', host);
    var move = function (e) {
      var r = s.getBoundingClientRect(), cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left, x = cx / r.width * W;
      var i = Math.max(0, Math.min(data.length - 1, Math.round((x - L) / iw * (data.length - 1))));
      dots.forEach(function (d, k) { d.style.opacity = k === i ? 1 : 0; });
      tip.hidden = false; tip.textContent = (o.fmtX ? o.fmtX(data[i].x) : labelDate(data[i].x)) + ': ' + U.n(data[i].y) + (o.unit ? ' ' + o.unit : '');
      tip.style.left = (px(i) / W * r.width) + 'px'; tip.style.top = (py(data[i].y) / H * r.height) + 'px';
    };
    var out = function () { tip.hidden = true; dots.forEach(function (d) { d.style.opacity = 0; }); };
    s.addEventListener('mousemove', move); s.addEventListener('touchmove', move, { passive: true }); s.addEventListener('mouseleave', out); s.addEventListener('touchend', out);
  };

  /* vertical bars. data: [{x,y}] */
  U.bars = function (host, data, o) {
    o = o || {}; host.classList.add('chart'); host.innerHTML = '';
    if (!data || !data.length) { host.innerHTML = '<div class="empty">No data yet</div>'; return; }
    var W = 640, H = o.h || 220, L = 34, R = 10, T = 12, B = 26, iw = W - L - R, ih = H - T - B;
    var max = niceMax(Math.max.apply(null, data.map(function (d) { return d.y; })) || 1), bw = iw / data.length, color = o.color || 'var(--pri)';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(o.label || 'chart') + '">';
    for (var g = 0; g <= 4; g++) { var gy = T + ih - g / 4 * ih; svg += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text class="axis" x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + U.n(Math.round(max * g / 4)) + '</text>'; }
    var step = Math.max(1, Math.ceil(data.length / 7));
    data.forEach(function (d, i) {
      var h = d.y / max * ih, x = L + i * bw + bw * .18, w = bw * .64;
      svg += '<rect class="bar" data-i="' + i + '" x="' + x + '" y="' + (T + ih - h) + '" width="' + w + '" height="' + Math.max(h, d.y ? 2 : 0) + '" rx="4" fill="' + color + '"/>';
      if (i % step === 0) svg += '<text class="axis" x="' + (L + i * bw + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + U.esc(o.fmtX ? o.fmtX(d.x) : labelDate(d.x, true)) + '</text>';
    });
    svg += '</svg>'; host.innerHTML = svg; var tip = tipFor(host), s = $('svg', host);
    U.$$('.bar', host).forEach(function (b) {
      b.addEventListener('mouseenter', function () {
        var i = +b.getAttribute('data-i'), r = s.getBoundingClientRect();
        tip.hidden = false; tip.textContent = (o.fmtX ? o.fmtX(data[i].x) : labelDate(data[i].x)) + ': ' + U.n(data[i].y) + (o.unit ? ' ' + o.unit : '');
        tip.style.left = ((L + i * bw + bw / 2) / W * r.width) + 'px'; tip.style.top = ((T + ih - data[i].y / max * ih) / H * r.height) + 'px';
      });
      b.addEventListener('mouseleave', function () { tip.hidden = true; });
    });
  };

  /* donut + legend. data: [{l,v}] */
  U.donut = function (host, data, o) {
    o = o || {}; host.innerHTML = '';
    var tot = data.reduce(function (a, d) { return a + d.v; }, 0);
    if (!tot) { host.innerHTML = '<div class="empty">No data yet</div>'; return; }
    var r = 54, c = 2 * Math.PI * r, off = 0, segs = '';
    data.forEach(function (d, i) { var len = d.v / tot * c; segs += '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + U.PALETTE[i % 8] + '" stroke-width="18" stroke-dasharray="' + len.toFixed(2) + ' ' + (c - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 70 70)"><title>' + U.esc(d.l) + ': ' + d.v + '</title></circle>'; off += len; });
    host.innerHTML = '<div class="donut-wrap"><svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="' + U.esc(o.label || 'breakdown') + '">' + segs + '<text x="70" y="68" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor">' + U.n(tot) + '</text><text x="70" y="85" text-anchor="middle" font-size="10" fill="var(--muted)">' + U.esc(o.center || 'total') + '</text></svg><div class="legend">' +
      data.map(function (d, i) { return '<div class="li"><i style="background:' + U.PALETTE[i % 8] + '"></i>' + U.esc(d.l) + '<b>' + U.n(d.v) + '</b></div>'; }).join('') + '</div></div>';
  };

  /* horizontal bars. data: [{l,v}] */
  U.hbars = function (host, data) {
    var max = Math.max.apply(null, data.map(function (d) { return d.v; }).concat([1]));
    host.innerHTML = data.length ? '<div class="hbar">' + data.map(function (d) { return '<div class="r"><span>' + U.esc(d.l) + '</span><div class="t"><i style="width:' + (d.v / max * 100) + '%"></i></div><b>' + U.n(d.v) + '</b></div>'; }).join('') + '</div>' : '<div class="empty">No data yet</div>';
  };

  /* fill missing days so charts show zeros. rows: [{d,n}] */
  U.fillDays = function (rows, days) {
    var map = {}; (rows || []).forEach(function (r) { map[String(r.d).slice(0, 10)] = r.n; });
    var out = [], now = new Date(Date.now() + 3 * 3600e3);
    for (var i = days - 1; i >= 0; i--) { var k = new Date(now.getTime() - i * 864e5).toISOString().slice(0, 10); out.push({ x: k, y: map[k] || 0 }); }
    return out;
  };
  U.csv = function (name, rows) {
    if (!rows.length) return U.toast('Nothing to export', 'err');
    var keys = Object.keys(rows[0]);
    var body = [keys.join(',')].concat(rows.map(function (r) { return keys.map(function (k) { var v = r[k] == null ? '' : String(r[k]); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); })).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' })); a.download = name; a.click();
  };
})();
