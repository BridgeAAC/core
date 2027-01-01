(function () {
  var totals = document.querySelectorAll('[data-fund-total]');
  var bars = document.querySelectorAll('[data-fund-bar]');
  var shorts = document.querySelectorAll('[data-fund-short]');
  if (!(totals.length || bars.length || shorts.length) || !window.fetch) return;
  var money = function (cents) {
    return '$' + Math.floor(cents / 100).toLocaleString('en-US');
  };
  fetch('/api/fundraiser', { headers: { Accept: 'application/json' } })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.ok || typeof data.raisedCents !== 'number') return;
      var raised = data.raisedCents;
      var goal = data.goalCents > 0 ? data.goalCents : 100000;
      var reached = raised >= goal;
      var pct = Math.min(100, Math.round((raised / goal) * 100));
      Array.prototype.forEach.call(totals, function (el) {
        el.textContent = '';
        var strong = document.createElement('strong');
        strong.textContent = money(raised);
        el.appendChild(strong);
        el.appendChild(document.createTextNode(
          reached ? ' raised. We reached our ' + money(goal) + ' goal. Thank you!' : ' raised of our ' + money(goal) + ' goal'
        ));
      });
      Array.prototype.forEach.call(shorts, function (el) {
        if (reached) el.textContent = money(raised) + ' raised, past our ' + money(goal) + ' goal. Thank you!';
        else if (raised >= 100) el.textContent = money(raised) + ' raised toward our ' + money(goal) + ' goal';
      });
      Array.prototype.forEach.call(bars, function (bar) {
        var fill = bar.querySelector('i');
        if (fill) fill.style.width = Math.max(pct, raised > 0 ? 2 : 0) + '%';
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-label', 'Fundraiser progress');
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', '100');
        bar.setAttribute('aria-valuenow', String(pct));
        bar.hidden = false;
      });
    })
    .catch(function () {});
})();
