(function () {
  document.addEventListener('click', function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest && e.target.closest('a.video[data-video]');
    if (!link) return;
    var id = link.getAttribute('data-video');
    if (!/^[\w-]{11}$/.test(id)) return;
    e.preventDefault();
    var img = link.querySelector('img');
    var frame = document.createElement('div');
    frame.className = 'video-frame';
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    iframe.addEventListener('load', function () {
      [300, 800, 1500, 3000].forEach(function (ms) {
        setTimeout(function () {
          if (!iframe.contentWindow) return;
          iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unloadModule', args: ['captions'] }), 'https://www.youtube-nocookie.com');
        }, ms);
      });
    });
    iframe.title = img && img.alt ? img.alt : 'Video';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.appendChild(iframe);
    link.replaceWith(frame);
    iframe.focus();
  });
})();
