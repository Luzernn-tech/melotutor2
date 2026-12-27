/* Dashboard: proxy buttons (e.g. Sign out in the profile page click the real one). */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-proxy]');
    if (!b) return;
    var t = document.getElementById(b.getAttribute('data-proxy'));
    if (t) t.click();
  });
})();
