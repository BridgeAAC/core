(function () {
  var select = document.getElementById('state-select');
  if (!select) return;
  select.addEventListener('change', function () {
    var row = select.value && document.getElementById(select.value);
    if (!row) return;
    history.replaceState(null, '', '#' + select.value);
    var marked = document.querySelectorAll('.state-table tr.is-picked');
    for (var i = 0; i < marked.length; i++) marked[i].classList.remove('is-picked');
    row.classList.add('is-picked');
    row.scrollIntoView({ block: 'center' });
    var link = row.querySelector('a');
    if (link) link.focus({ preventScroll: true });
  });
})();
