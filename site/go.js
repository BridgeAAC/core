(function () {
  var flag = 'bridgeaac-site';
  try {
    var path = location.pathname;
    if (path !== '/' && path !== '/index.html') {
      sessionStorage.setItem(flag, '1');
      return;
    }
    if (/[?&]home(=|&|$)/.test(location.search)) {
      sessionStorage.setItem(flag, '1');
      return;
    }
    var mm = window.matchMedia;
    var installed =
      navigator.standalone === true ||
      (!!mm &&
        (mm('(display-mode: standalone)').matches ||
          mm('(display-mode: window-controls-overlay)').matches ||
          mm('(display-mode: fullscreen)').matches ||
          mm('(display-mode: minimal-ui)').matches));
    var used = false;
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('bridgeaac.') === 0) {
        used = true;
        break;
      }
    }
    if (installed || (used && !sessionStorage.getItem(flag))) {
      document.documentElement.style.visibility = 'hidden';
      location.replace('/app/' + location.search + location.hash);
    } else {
      sessionStorage.setItem(flag, '1');
    }
  } catch (e) {}
})();
