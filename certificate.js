/* =====================================================
   MELOTUTOR — CERTIFICATE RENDERER
   One design used on the homepage preview and in the tutor dashboard.
   MT_CERT.draw(canvas, { name, number, issued, sample })
   Needs qr.js (for the verification code). Fonts: Cormorant Garamond, Pinyon Script, Inter.
===================================================== */
(function () {
  'use strict';
  var NAVY = '#14213d', GOLD = '#a8832a', GOLD2 = '#d8bb6a', INK = '#344054', MUTE = '#667085';
  var SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
  var SCRIPT = "'Pinyon Script', 'Brush Script MT', cursive";
  var SANS = "Inter, system-ui, sans-serif";

  function titleCase(s) {
    return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s'-])([a-zà-ɏ])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }

  /* fine wave lines running around a rectangle: the security border pattern */
  function waveBand(c, x, y, w, h, band, lines, freq, color, alpha) {
    var per = 2 * (w + h);
    c.save(); c.lineWidth = 0.7; c.strokeStyle = color; c.globalAlpha = alpha;
    for (var k = 0; k < lines; k++) {
      c.beginPath();
      var ph = k * (Math.PI * 2 / lines);
      for (var s = 0; s <= per; s += 3) {
        var px, py, nx, ny;
        if (s < w) { px = x + s; py = y; nx = 0; ny = 1; }
        else if (s < w + h) { px = x + w; py = y + (s - w); nx = -1; ny = 0; }
        else if (s < 2 * w + h) { px = x + w - (s - w - h); py = y + h; nx = 0; ny = -1; }
        else { px = x; py = y + h - (s - 2 * w - h); nx = 1; ny = 0; }
        var off = (band / 2) * (1 + Math.sin(s / per * Math.PI * 2 * freq + ph)) * 0.5 + (band / 2) * 0.5 * Math.sin(s / per * Math.PI * 2 * (freq * 0.37) + ph * 2);
        var X = px + nx * (band / 2 + off - band / 4), Y = py + ny * (band / 2 + off - band / 4);
        if (s === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      }
      c.closePath(); c.stroke();
    }
    c.restore();
  }

  /* spirograph rosette (watermark and seal background) */
  function rosette(c, cx, cy, R, r, d, turns, color, alpha, lw) {
    c.save(); c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = lw || 0.8; c.beginPath();
    var steps = 1400 * turns;
    for (var i = 0; i <= steps; i++) {
      var t = i / 1400 * Math.PI * 2;
      var x = (R - r) * Math.cos(t) + d * Math.cos((R - r) / r * t);
      var y = (R - r) * Math.sin(t) - d * Math.sin((R - r) / r * t);
      if (i === 0) c.moveTo(cx + x, cy + y); else c.lineTo(cx + x, cy + y);
    }
    c.stroke(); c.restore();
  }

  function cornerOrnament(c, x, y, sx, sy) {
    c.save(); c.translate(x, y); c.scale(sx, sy);
    c.strokeStyle = GOLD; c.lineWidth = 1.2;
    for (var i = 1; i <= 6; i++) { c.globalAlpha = 1 - i * 0.12; c.beginPath(); c.arc(0, 0, 18 + i * 9, 0, Math.PI / 2); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = GOLD; c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function circularText(c, text, cx, cy, radius, startAngle, spread, font, color) {
    c.save(); c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    var n = text.length;
    for (var i = 0; i < n; i++) {
      var a = startAngle + spread * (i / (n - 1));
      c.save(); c.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius); c.rotate(a + Math.PI / 2);
      c.fillText(text[i], 0, 0); c.restore();
    }
    c.restore();
  }

  function seal(c, cx, cy) {
    /* ribbon tails */
    c.save();
    [[-1, -0.18], [1, 0.18]].forEach(function (s) {
      c.save(); c.translate(cx, cy + 40); c.rotate(s[1]);
      var g = c.createLinearGradient(0, 0, 0, 104); g.addColorStop(0, '#1f2f5a'); g.addColorStop(1, '#0f1b38');
      c.fillStyle = g; c.beginPath(); c.moveTo(s[0] * 6, 0); c.lineTo(s[0] * 62, 0); c.lineTo(s[0] * 62, 104); c.lineTo(s[0] * 34, 86); c.lineTo(s[0] * 6, 104); c.closePath(); c.fill();
      c.strokeStyle = GOLD2; c.lineWidth = 2; c.stroke(); c.restore();
    });
    c.restore();
    /* serrated gold disc */
    var pts = 56, R1 = 92, R2 = 84;
    c.save(); c.shadowColor = 'rgba(80,60,10,.35)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
    var g = c.createRadialGradient(cx - 28, cy - 32, 6, cx, cy, 96);
    g.addColorStop(0, '#fbeab0'); g.addColorStop(0.45, '#d8b65a'); g.addColorStop(1, '#9a7420');
    c.fillStyle = g; c.beginPath();
    for (var i = 0; i < pts * 2; i++) { var r = i % 2 ? R2 : R1, a = i / (pts * 2) * Math.PI * 2; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath(); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 72, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(110,80,10,.45)'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, 53, 0, Math.PI * 2); c.stroke();
    rosette(c, cx, cy, 50, 11, 22, 1, '#7a5a12', 0.35, 0.8);
    circularText(c, 'MELOTUTOR  \u00b7  OFFICIAL CREDENTIAL  \u00b7', cx, cy, 62, -Math.PI * 0.93, Math.PI * 1.86, '700 11px ' + SANS, '#5c4410');
    c.fillStyle = '#5c4410'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '700 40px ' + SERIF; c.fillText('M', cx, cy + 4);
    c.font = '700 8.5px ' + SANS; c.fillText('CERTIFIED TUTOR', cx, cy + 22);
    c.beginPath(); c.fillStyle = '#5c4410'; c.font = '700 10px ' + SANS; c.fillText('\u2605  \u2605  \u2605', cx, cy - 22);
  }

  function qr(c, text, x, y, size) {
    c.fillStyle = '#fff'; c.fillRect(x - 8, y - 8, size + 16, size + 16);
    c.strokeStyle = '#d0d5dd'; c.lineWidth = 1; c.strokeRect(x - 8, y - 8, size + 16, size + 16);
    if (!window.MT_QR) return;
    var q = window.MT_QR.make(text), n = q.size, cell = size / n;
    c.fillStyle = NAVY;
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(Math.floor(x + k * cell), Math.floor(y + r * cell), Math.ceil(cell), Math.ceil(cell));
  }

  function draw(cv, o) {
    o = o || {};
    if (!cv || !cv.getContext) return;
    var c = cv.getContext('2d'), W = cv.width, H = cv.height;
    var name = titleCase(o.name) || 'Tutor Name';
    var number = o.number || 'MT-00000000';
    var issued = o.issued || '';
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';

    /* paper tint at the edges so it reads as printed stock */
    var vg = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(238,240,247,.9)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);

    /* security rosette watermark */
    rosette(c, W / 2, H / 2 + 10, 300, 71, 140, 1, NAVY, 0.055, 0.9);
    rosette(c, W / 2, H / 2 + 10, 260, 53, 110, 1, GOLD, 0.06, 0.9);
    c.save(); c.globalAlpha = 0.035; c.fillStyle = NAVY; c.font = '700 520px ' + SERIF; c.textAlign = 'center'; c.fillText('M', W / 2, H / 2 + 190); c.restore();

    /* borders */
    c.strokeStyle = NAVY; c.lineWidth = 7; c.strokeRect(34, 34, W - 68, H - 68);
    waveBand(c, 50, 50, W - 100, H - 100, 34, 14, 46, NAVY, 0.45);
    waveBand(c, 50, 50, W - 100, H - 100, 34, 10, 31, GOLD, 0.5);
    c.strokeStyle = GOLD; c.lineWidth = 2; c.strokeRect(92, 92, W - 184, H - 184);
    c.strokeStyle = NAVY; c.lineWidth = 1; c.strokeRect(100, 100, W - 200, H - 200);
    cornerOrnament(c, 92, 92, 1, 1); cornerOrnament(c, W - 92, 92, -1, 1);
    cornerOrnament(c, 92, H - 92, 1, -1); cornerOrnament(c, W - 92, H - 92, -1, -1);

    /* micro-text line (hard to photocopy) */
    c.save(); c.fillStyle = MUTE; c.font = '600 7px ' + SANS;
    if ('letterSpacing' in c) c.letterSpacing = '2px';
    var micro = ('MELOTUTOR OFFICIAL CREDENTIAL \u00b7 ' + number + ' \u00b7 ').repeat(18);
    c.beginPath(); c.rect(150, 100, W - 300, H - 200); c.clip(); c.textAlign = 'left'; c.fillText(micro, 150, 118); c.fillText(micro, 150, H - 110); c.restore();

    /* header */
    var cx = W / 2;
    c.fillStyle = NAVY; c.beginPath(); c.arc(cx - 132, 178, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = GOLD2; c.font = '700 30px ' + SERIF; c.textAlign = 'center'; c.fillText('M', cx - 132, 189);
    c.fillStyle = NAVY; c.textAlign = 'left';
    c.font = '700 30px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '9px'; c.fillText('MELOTUTOR', cx - 92, 180);
    c.fillStyle = MUTE; c.font = '500 12px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '5px'; c.fillText('SWAHILI TUTORING NETWORK', cx - 90, 202);
    if ('letterSpacing' in c) c.letterSpacing = '0px';

    c.textAlign = 'center'; c.fillStyle = NAVY;
    c.font = '600 108px ' + SERIF; if ('letterSpacing' in c) c.letterSpacing = '12px'; c.fillText('CERTIFICATE', cx, 335);
    c.fillStyle = GOLD; c.font = '600 19px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '10px'; c.fillText('OF PROFESSIONAL COMPETENCE', cx, 378);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    var rg = c.createLinearGradient(cx - 200, 0, cx + 200, 0); rg.addColorStop(0, 'rgba(168,131,42,0)'); rg.addColorStop(0.5, GOLD); rg.addColorStop(1, 'rgba(168,131,42,0)');
    c.fillStyle = rg; c.fillRect(cx - 200, 398, 400, 2.5);

    c.fillStyle = MUTE; c.font = 'italic 500 32px ' + SERIF; c.fillText('This is to certify that', cx, 462);

    var size = 128; c.font = '400 ' + size + 'px ' + SCRIPT;
    while (c.measureText(name).width > W - 460 && size > 56) { size -= 4; c.font = '400 ' + size + 'px ' + SCRIPT; }
    c.fillStyle = NAVY; c.fillText(name, cx, 590);
    var nw = Math.min(c.measureText(name).width + 120, W - 300);
    c.fillStyle = GOLD2; c.fillRect(cx - nw / 2, 612, nw, 2);

    c.fillStyle = INK; c.font = '400 25px ' + SANS;
    c.fillText('has successfully completed the MeloTutor assessment and certification process', cx, 674);
    c.font = '400 25px ' + SANS;
    var a = 'and is recognised as a ', b = 'Certified Swahili Tutor', z = ', qualified to deliver';
    var wa = c.measureText(a).width; c.font = '700 25px ' + SANS; var wb = c.measureText(b).width; c.font = '400 25px ' + SANS; var wz = c.measureText(z).width;
    var x = cx - (wa + wb + wz) / 2; c.textAlign = 'left';
    c.fillStyle = INK; c.fillText(a, x, 716); x += wa;
    c.fillStyle = NAVY; c.font = '700 25px ' + SANS; c.fillText(b, x, 716); x += wb;
    c.fillStyle = INK; c.font = '400 25px ' + SANS; c.fillText(z, x, 716);
    c.textAlign = 'center'; c.fillText('one-to-one Swahili instruction across the MeloTutor network.', cx, 758);

    /* details row */
    c.fillStyle = MUTE; c.font = '600 12px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '4px';
    c.fillText('CERTIFICATE NO.', cx - 250, 812); c.fillText('DATE OF ISSUE', cx + 250, 812);
    c.fillStyle = NAVY; c.font = '700 26px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '2px';
    c.fillText(number, cx - 250, 846); c.fillText(issued || (o.sample ? 'Sample' : '\u2014'), cx + 250, 846);
    if ('letterSpacing' in c) c.letterSpacing = '0px';

    /* signatures */
    var sy = H - 195;
    [[250, 'Peter Mwasighwa', 'Authorised Academic Officer', 'Academic Director'], [W - 250, 'MeloTutor', 'Certification Registrar', 'MeloTutor Certification']].forEach(function (s) {
      c.fillStyle = NAVY; c.textAlign = 'center'; var fs = 58; c.font = '400 ' + fs + 'px ' + SCRIPT; while (c.measureText(s[1]).width > 300 && fs > 28) { fs -= 2; c.font = '400 ' + fs + 'px ' + SCRIPT; } c.fillText(s[1], s[0], sy);
      c.fillRect(s[0] - 150, sy + 14, 300, 1.6);
      c.font = '700 17px ' + SANS; c.fillText(s[2], s[0], sy + 44);
      c.fillStyle = MUTE; c.font = '400 15px ' + SANS; c.fillText(s[3], s[0], sy + 66);
    });

    /* seal */
    seal(c, cx, H - 262);

    /* QR verification (left) and status (right) */
    var url = 'https://melotutor.site/verify?no=' + encodeURIComponent(number);
    qr(c, url, 150, 772, 100);
    c.textAlign = 'left'; c.fillStyle = MUTE; c.font = '600 12px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '3px';
    c.fillText('SCAN TO VERIFY', 276, 806);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.fillStyle = NAVY; c.font = '600 14px ' + SANS; c.fillText('melotutor.site/verify', 276, 830);
    c.fillStyle = MUTE; c.font = '400 12px ' + SANS; c.fillText('Enter the certificate no.', 276, 850);
    c.textAlign = 'right'; c.fillStyle = MUTE; c.font = '600 12px ' + SANS; if ('letterSpacing' in c) c.letterSpacing = '3px';
    c.fillText('STATUS', W - 150, 806);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.fillStyle = '#047857'; c.font = '700 20px ' + SANS; c.fillText(o.sample ? 'Sample' : '\u2713 Verified tutor', W - 150, 834);
    c.fillStyle = MUTE; c.font = '400 12px ' + SANS; c.fillText('Valid while in good standing', W - 150, 854);
  }

  function ready(fn) {
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load("400 40px 'Pinyon Script'"), document.fonts.load("600 40px 'Cormorant Garamond'"), document.fonts.load("700 20px 'Cormorant Garamond'"), document.fonts.load('400 20px Inter'), document.fonts.load('700 20px Inter')]).then(fn, fn);
    } else fn();
  }

  window.MT_CERT = { draw: draw, ready: ready, titleCase: titleCase };
})();
