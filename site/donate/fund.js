(function () {
  var box = document.querySelector('.fund');
  var total = document.getElementById('fundTotal');
  var bar = document.getElementById('fundBar');
  var fill = document.getElementById('fundFill');
  if (!box || !total || !bar || !fill || !window.fetch) return;
  var money = function (cents) {
    return '$' + Math.floor(cents / 100).toLocaleString('en-US');
  };
  fetch('/api/fundraiser', { headers: { Accept: 'application/json' } })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.ok || typeof data.raisedCents !== 'number') return;
      var goal = data.goalCents || Number(box.getAttribute('data-goal')) || 100000;
      var pct = Math.min(100, Math.round((data.raisedCents / goal) * 100));
      total.textContent = '';
      var strong = document.createElement('strong');
      strong.textContent = money(data.raisedCents);
      total.appendChild(strong);
      total.appendChild(document.createTextNode(
        data.raisedCents >= goal
          ? ' raised. We reached our ' + money(goal) + ' goal. Thank you!'
          : ' raised of our ' + money(goal) + ' goal'
      ));
      fill.style.width = Math.max(pct, data.raisedCents > 0 ? 2 : 0) + '%';
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-label', 'Fundraiser progress');
      bar.setAttribute('aria-valuemin', '0');
      bar.setAttribute('aria-valuemax', '100');
      bar.setAttribute('aria-valuenow', String(pct));
      bar.hidden = false;
    })
    .catch(function () {});
})();
