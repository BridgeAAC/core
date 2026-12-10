(function () {
  try {
    var path = location.pathname;
    if (path !== '/' && path !== '/index.html') return;
    if (/[?&]home(=|&|$)/.test(location.search)) return;
    var mm = window.matchMedia;
    var installed =
      navigator.standalone === true ||
      (!!mm &&
        (mm('(display-mode: standalone)').matches ||
          mm('(display-mode: window-controls-overlay)').matches ||
          mm('(display-mode: minimal-ui)').matches));
    if (installed) {
      document.documentElement.style.visibility = 'hidden';
      location.replace('/app/' + location.search + location.hash);
    }
  } catch (e) {}
})();
