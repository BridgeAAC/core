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

  var tabs = document.querySelectorAll('[data-tab]');
  if (tabs.length && 'IntersectionObserver' in window) {
    var byId = {};
    for (var t = 0; t < tabs.length; t++) byId[tabs[t].getAttribute('href').slice(1)] = tabs[t];
    var setCurrent = function (id) {
      for (var k in byId) {
        if (k === id) byId[k].setAttribute('aria-current', 'true');
        else byId[k].removeAttribute('aria-current');
      }
    };
    var seen = {};
    var io = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) seen[entries[i].target.id] = entries[i].isIntersecting ? entries[i].intersectionRatio : 0;
        var best = null;
        var bestRatio = 0;
        for (var id in seen) {
          if (seen[id] > bestRatio) {
            best = id;
            bestRatio = seen[id];
          }
        }
        if (best) setCurrent(best);
      },
      { threshold: [0, 0.15, 0.3, 0.5, 0.75], rootMargin: '-15% 0px -35% 0px' },
    );
    for (var id in byId) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    }
  }
})();
