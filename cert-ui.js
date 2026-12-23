(function () {
  'use strict';
  /* show the account email in the trust line under the Pay button */
  var src = document.getElementById('chipEmail'), dst = document.getElementById('payEmail');
  if (!src || !dst) return;
  function sync() { var t = (src.textContent || '').trim(); if (t) dst.textContent = t; }
  sync();
  if ('MutationObserver' in window) new MutationObserver(sync).observe(src, { childList: true, characterData: true, subtree: true });
})();
