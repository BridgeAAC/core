(function () {
  var strip = document.querySelector('[data-strip]');
  var synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

  function say(text, done) {
    if (!synth || !text) {
      if (done) done();
      return;
    }
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;
    var finished = false;
    var end = function () {
      if (finished) return;
      finished = true;
      if (done) done();
    };
    u.onend = end;
    u.onerror = end;
    setTimeout(end, 400 + text.length * 120);
    synth.speak(u);
  }

  if (strip) {
    var list = strip.querySelector('ol');
    var empty = strip.querySelector('[data-empty]');
    var speakBtn = strip.querySelector('[data-speak]');
    var clearBtn = strip.querySelector('[data-clear]');
    var status = strip.querySelector('[data-status]');
    var max = 8;

    if (!synth) {
      speakBtn.title = 'This browser cannot speak. The app has its own voices.';
    }

    var sentence = function () {
      var out = [];
      for (var i = 0; i < list.children.length; i++) out.push(list.children[i].getAttribute('data-word'));
      return out.join(' ');
    };

    var render = function () {
      var n = list.children.length;
      empty.hidden = n > 0;
      clearBtn.disabled = n === 0;
      speakBtn.disabled = n === 0 || !synth;
      for (var i = 0; i < n; i++) list.children[i].classList.toggle('is-newest', i === n - 1);
    };

    var cards = document.querySelectorAll('[data-card]');
    for (var c = 0; c < cards.length; c++) {
      cards[c].addEventListener('click', function (e) {
        var btn = e.currentTarget;
        var word = btn.getAttribute('data-word');
        if (list.children.length >= max) list.removeChild(list.firstElementChild);
        var li = document.createElement('li');
        li.className = 'chip';
        li.setAttribute('data-word', word);
        li.setAttribute('data-type', btn.getAttribute('data-type'));
        var img = document.createElement('img');
        img.src = btn.querySelector('img').getAttribute('src');
        img.alt = '';
        img.width = 40;
        img.height = 40;
        var span = document.createElement('span');
        span.textContent = word;
        li.appendChild(img);
        li.appendChild(span);
        list.appendChild(li);
        btn.setAttribute('data-state', 'picked');
        setTimeout(function () {
          btn.removeAttribute('data-state');
        }, 320);
        render();
        status.textContent = 'Message: ' + sentence();
        say(word);
      });
    }

    var lightTimer = null;
    var light = function (index) {
      for (var i = 0; i < list.children.length; i++) list.children[i].classList.toggle('is-speaking', i === index);
    };

    speakBtn.addEventListener('click', function () {
      var text = sentence();
      if (!text) return;
      var n = list.children.length;
      var step = 0;
      strip.setAttribute('data-state', 'speaking');
      light(0);
      clearInterval(lightTimer);
      lightTimer = setInterval(function () {
        step += 1;
        if (step < n) light(step);
      }, 420);
      say(text, function () {
        clearInterval(lightTimer);
        light(-1);
        strip.removeAttribute('data-state');
      });
    });

    clearBtn.addEventListener('click', function () {
      if (synth) synth.cancel();
      while (list.firstChild) list.removeChild(list.firstChild);
      strip.removeAttribute('data-state');
      status.textContent = 'Message cleared';
      render();
    });

    render();
  }

  var track = document.querySelector('[data-news-track]');
  if (track) {
    var prev = document.querySelector('[data-news-prev]');
    var next = document.querySelector('[data-news-next]');
    var step = function (dir) {
      var card = track.querySelector('.news-card');
      var gap = parseFloat(window.getComputedStyle(track).columnGap) || 20;
      var amount = card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: dir * amount, behavior: reduce ? 'auto' : 'smooth' });
    };
    var sync = function () {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    track.addEventListener('scroll', sync);
    window.addEventListener('resize', sync);
    sync();
  }

  var layouts = document.querySelector('[data-layouts]');
  if (layouts) {
    var tabs = layouts.querySelectorAll('[role="tab"]');
    var pick = function (index, focus) {
      for (var i = 0; i < tabs.length; i++) {
        var on = i === index;
        tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
        tabs[i].tabIndex = on ? 0 : -1;
        document.getElementById(tabs[i].getAttribute('aria-controls')).hidden = !on;
      }
      if (focus) tabs[index].focus();
    };
    for (var t = 0; t < tabs.length; t++) {
      (function (index) {
        tabs[index].addEventListener('click', function () { pick(index, false); });
        tabs[index].addEventListener('keydown', function (e) {
          var to = -1;
          if (e.key === 'ArrowRight') to = (index + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') to = (index - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') to = 0;
          else if (e.key === 'End') to = tabs.length - 1;
          if (to < 0) return;
          e.preventDefault();
          pick(to, true);
        });
      })(t);
    }
    layouts.querySelector('[role="tablist"]').hidden = false;
    layouts.classList.add('is-tabbed');
    pick(0, false);
  }
})();
