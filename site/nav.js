(function () {
  var drops = document.querySelectorAll('.nav .drop');
  if (!drops.length) return;
  function closeAll(except) {
    drops.forEach(function (d) { if (d !== except) d.removeAttribute('open'); });
  }
  drops.forEach(function (d) {
    d.addEventListener('toggle', function () { if (d.open) closeAll(d); });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.nav .drop')) closeAll(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('.nav .drop[open]');
    if (!open) return;
    open.removeAttribute('open');
    open.querySelector('summary').focus();
  });
  document.addEventListener('focusin', function (e) {
    if (!e.target.closest || !e.target.closest('.nav .drop')) closeAll(null);
  });
})();
