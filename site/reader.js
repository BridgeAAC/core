(function () {
  var KEY = 'reader-prefs';
  var SIZES = ['Standard', 'Large', 'Larger', 'Largest'];
  var RATES = [
    { value: '0.8', label: 'Slower' },
    { value: '1', label: 'Normal' },
    { value: '1.2', label: 'Faster' }
  ];
  var root = document.documentElement;
  var synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var defaults = { size: 0, line: false, contrast: false, rate: '1' };
  var prefs = load();
  var reading = { on: false, paused: false, queue: [], index: 0, el: null };
  var launch, panel, status, playBtn, pauseBtn, stopBtn;

  function copy(src) {
    var out = {};
    for (var k in src) if (src.hasOwnProperty(k)) out[k] = src[k];
    return out;
  }

  function load() {
    var out = copy(defaults);
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      for (var k in out) if (saved.hasOwnProperty(k)) out[k] = saved[k];
    } catch (e) {
      return copy(defaults);
    }
    out.size = Math.max(0, Math.min(SIZES.length - 1, parseInt(out.size, 10) || 0));
    out.line = out.line === true;
    out.contrast = out.contrast === true;
    if (RATES.every(function (r) { return r.value !== String(out.rate); })) out.rate = '1';
    return out;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function applyPrefs() {
    root.setAttribute('data-read-size', String(prefs.size));
    root.setAttribute('data-read-line', prefs.line ? 'relaxed' : 'standard');
    root.setAttribute('data-contrast', prefs.contrast ? 'high' : 'standard');
  }

  function setPressed(selector, attr, value) {
    var buttons = panel.querySelectorAll(selector);
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute(attr) === String(value)));
    }
  }

  function syncPanel() {
    setPressed('[data-size]', 'data-size', prefs.size);
    setPressed('[data-line]', 'data-line', prefs.line ? 'relaxed' : 'standard');
    setPressed('[data-contrast]', 'data-contrast', prefs.contrast ? 'high' : 'standard');
    panel.querySelector('[data-rate]').value = prefs.rate;
  }

  function setStatus(text) {
    status.textContent = text;
  }

  function updateReadButtons() {
    playBtn.disabled = reading.on && !reading.paused;
    pauseBtn.disabled = !reading.on || reading.paused;
    stopBtn.disabled = !reading.on;
    playBtn.textContent = reading.paused ? 'Resume' : 'Read this page';
  }

  function sentences(text) {
    var parts = text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [text];
    var out = [];
    var chunk = '';
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i].trim();
      if (!s) continue;
      if ((chunk + ' ' + s).trim().length > 220 && chunk) {
        out.push(chunk);
        chunk = s;
      } else {
        chunk = (chunk + ' ' + s).trim();
      }
    }
    if (chunk) out.push(chunk);
    return out;
  }

  function readable(el) {
    if (el.closest && el.closest('.reader-panel, .reader-launch, .help-topics, .skip, nav, footer')) return false;
    if (el.offsetParent === null) return false;
    return true;
  }

  function collect() {
    var main = document.getElementById('main') || document.body;
    var nodes = main.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, dt, dd, caption, figcaption, td, th');
    var queue = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!readable(el)) continue;
      if (el.querySelector('p, li, h1, h2, h3, h4, blockquote, dd')) continue;
      var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) continue;
      var parts = sentences(text);
      for (var j = 0; j < parts.length; j++) queue.push({ text: parts[j], el: el });
    }
    return queue;
  }

  function highlight(el) {
    if (reading.el) reading.el.classList.remove('reader-current');
    reading.el = el;
    if (!el) return;
    el.classList.add('reader-current');
    var rect = el.getBoundingClientRect();
    if (rect.top < 80 || rect.bottom > window.innerHeight - 80) {
      el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  function finish(message) {
    reading.on = false;
    reading.paused = false;
    reading.queue = [];
    reading.index = 0;
    highlight(null);
    setStatus(message);
    updateReadButtons();
  }

  function speakNext() {
    if (!reading.on) return;
    if (reading.index >= reading.queue.length) {
      finish('Finished reading.');
      return;
    }
    var item = reading.queue[reading.index];
    highlight(item.el);
    var u = new SpeechSynthesisUtterance(item.text);
    u.lang = root.lang || 'en';
    u.rate = parseFloat(prefs.rate) || 1;
    var advance = function () {
      if (!reading.on) return;
      reading.index++;
      speakNext();
    };
    u.onend = advance;
    u.onerror = function (e) {
      if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
      advance();
    };
    synth.speak(u);
  }

  function startReading() {
    if (!synth) return;
    synth.cancel();
    reading.queue = collect();
    if (!reading.queue.length) {
      setStatus('There is nothing to read on this page.');
      return;
    }
    reading.on = true;
    reading.paused = false;
    reading.index = 0;
    setStatus('Reading.');
    updateReadButtons();
    speakNext();
  }

  function stopReading(message) {
    if (synth) synth.cancel();
    finish(message || 'Stopped.');
  }

  function pauseReading() {
    if (!reading.on || reading.paused || !synth) return;
    synth.pause();
    reading.paused = true;
    setStatus('Paused.');
    updateReadButtons();
  }

  function resumeReading() {
    if (!reading.paused || !synth) return;
    synth.resume();
    reading.paused = false;
    setStatus('Reading.');
    updateReadButtons();
  }

  function openPanel() {
    panel.hidden = false;
    launch.setAttribute('aria-expanded', 'true');
    var first = panel.querySelector('[data-size]');
    if (first) first.focus();
  }

  function closePanel(returnFocus) {
    panel.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    if (returnFocus) launch.focus();
  }

  function buildButton(attrs, label) {
    var b = document.createElement('button');
    b.type = 'button';
    for (var k in attrs) b.setAttribute(k, attrs[k]);
    b.textContent = label;
    return b;
  }

  function build() {
    launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'reader-launch';
    launch.setAttribute('aria-controls', 'reader-panel');
    launch.setAttribute('aria-expanded', 'false');
    launch.innerHTML = '<span aria-hidden="true" class="reader-aa">Aa</span><span class="reader-word">Reader</span>';

    panel = document.createElement('div');
    panel.id = 'reader-panel';
    panel.className = 'reader-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', 'reader-title');
    panel.innerHTML =
      '<div class="reader-head"><h2 id="reader-title">Reader</h2>' +
      '<button type="button" class="reader-close" data-close>Close</button></div>' +
      '<fieldset class="reader-group"><legend>Text size</legend><div class="reader-options" data-group="size"></div></fieldset>' +
      '<fieldset class="reader-group"><legend>Line spacing</legend><div class="reader-options" data-group="line"></div></fieldset>' +
      '<fieldset class="reader-group"><legend>Contrast</legend><div class="reader-options" data-group="contrast"></div></fieldset>' +
      '<fieldset class="reader-group reader-speech"><legend>Read aloud</legend>' +
      '<div class="reader-options" data-group="speech"></div>' +
      '<label class="reader-rate">Speed <select data-rate></select></label>' +
      '<p class="reader-status" role="status" aria-live="polite" data-status></p></fieldset>' +
      '<button type="button" class="reader-reset" data-reset>Reset to standard</button>';

    var sizeGroup = panel.querySelector('[data-group="size"]');
    for (var s = 0; s < SIZES.length; s++) {
      sizeGroup.appendChild(buildButton({ 'data-size': String(s) }, SIZES[s]));
    }
    var lineGroup = panel.querySelector('[data-group="line"]');
    lineGroup.appendChild(buildButton({ 'data-line': 'standard' }, 'Standard'));
    lineGroup.appendChild(buildButton({ 'data-line': 'relaxed' }, 'Relaxed'));
    var contrastGroup = panel.querySelector('[data-group="contrast"]');
    contrastGroup.appendChild(buildButton({ 'data-contrast': 'standard' }, 'Standard'));
    contrastGroup.appendChild(buildButton({ 'data-contrast': 'high' }, 'High contrast'));

    var speechGroup = panel.querySelector('[data-group="speech"]');
    playBtn = buildButton({ 'data-read': 'play' }, 'Read this page');
    pauseBtn = buildButton({ 'data-read': 'pause' }, 'Pause');
    stopBtn = buildButton({ 'data-read': 'stop' }, 'Stop');
    speechGroup.appendChild(playBtn);
    speechGroup.appendChild(pauseBtn);
    speechGroup.appendChild(stopBtn);

    var rate = panel.querySelector('[data-rate]');
    for (var r = 0; r < RATES.length; r++) {
      var opt = document.createElement('option');
      opt.value = RATES[r].value;
      opt.textContent = RATES[r].label;
      rate.appendChild(opt);
    }
    status = panel.querySelector('[data-status]');

    if (!synth) {
      speechGroup.hidden = true;
      var note = document.createElement('p');
      note.className = 'reader-status';
      note.textContent = 'Read aloud is not available in this browser.';
      panel.querySelector('.reader-speech').appendChild(note);
    }

    document.body.appendChild(panel);
    document.body.appendChild(launch);
    syncPanel();
    updateReadButtons();
  }

  function bind() {
    launch.addEventListener('click', function () {
      if (panel.hidden) openPanel();
      else closePanel(true);
    });

    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) {
        e.preventDefault();
        closePanel(true);
      }
    });

    panel.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'BUTTON' && t.tagName !== 'OPTION') return;
      if (t.hasAttribute('data-close')) return closePanel(true);
      if (t.hasAttribute('data-size')) prefs.size = parseInt(t.getAttribute('data-size'), 10);
      if (t.hasAttribute('data-line')) prefs.line = t.getAttribute('data-line') === 'relaxed';
      if (t.hasAttribute('data-contrast')) prefs.contrast = t.getAttribute('data-contrast') === 'high';
      if (t.hasAttribute('data-reset')) {
        prefs = copy(defaults);
        stopReading('Reset to standard.');
      }
      if (t.hasAttribute('data-read')) {
        var action = t.getAttribute('data-read');
        if (action === 'play') {
          if (reading.paused) resumeReading();
          else startReading();
        }
        if (action === 'pause') pauseReading();
        if (action === 'stop') stopReading('Stopped.');
      }
      if (t.hasAttribute('data-size') || t.hasAttribute('data-line') || t.hasAttribute('data-contrast') || t.hasAttribute('data-reset')) {
        applyPrefs();
        save();
        syncPanel();
      }
    });

    panel.querySelector('[data-rate]').addEventListener('change', function (e) {
      prefs.rate = e.target.value;
      save();
    });

    window.addEventListener('pagehide', function () {
      if (synth) synth.cancel();
    });
  }

  applyPrefs();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { build(); bind(); });
  } else {
    build();
    bind();
  }
})();
