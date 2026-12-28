(function () {
  var q = document.getElementById('hpQ'), list = document.getElementById('hpList'), none = document.getElementById('hpNone');
  var tabs = document.querySelectorAll('.hp-tabs button'), topic = 'all';
  function apply() {
    var term = q.value.trim().toLowerCase(), shown = 0, groups = {};
    list.querySelectorAll('details.q').forEach(function (d) {
      var ok = (topic === 'all' || d.dataset.g === topic) && (!term || d.textContent.toLowerCase().indexOf(term) > -1);
      d.hidden = !ok; if (ok) { shown++; groups[d.dataset.g] = 1; if (term) d.open = true; }
    });
    list.querySelectorAll('h2[data-g]').forEach(function (h) { h.hidden = !groups[h.dataset.g]; });
    none.hidden = shown > 0;
  }
  q.addEventListener('input', apply);
  tabs.forEach(function (b) { b.addEventListener('click', function () {
    topic = b.dataset.t; tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); apply();
  }); });
  var h = (location.hash || '').slice(1), t = h && document.getElementById(h);
  if (t && t.tagName === 'DETAILS') { t.open = true; setTimeout(function () { t.scrollIntoView({ block: 'center' }); }, 60); }
})();
