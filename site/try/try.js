(function () {
  var BETA_CONFIG = {
    iosTestflightUrl: 'https://testflight.apple.com/join/YeCD16Zv',
    androidPlayOptInUrl: '',
  };
  var targets = ['ios', 'android', 'desktop', 'web'];

  function detectPlatform() {
    var ua = navigator.userAgent || '';
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    if (/CrOS/i.test(ua)) return 'web';
    if (/Mac|Win|Linux/i.test(ua)) return 'desktop';
    return 'web';
  }

  function each(list, fn) {
    for (var i = 0; i < list.length; i++) fn(list[i], i);
  }

  function setActiveTab(target, focus) {
    each(document.querySelectorAll('.tab'), function (tab) {
      var active = tab.getAttribute('data-target') === target;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.setAttribute('tabindex', active ? '0' : '-1');
      if (active && focus) tab.focus();
    });
    each(document.querySelectorAll('.panel'), function (panel) {
      if (panel.id === 'panel-' + target) panel.classList.add('active');
      else panel.classList.remove('active');
    });
  }

  function wireLink(id, url, pendingLabel) {
    var el = document.getElementById(id);
    if (!el) return;
    if (url) {
      el.href = url;
      el.classList.remove('disabled');
    } else {
      el.removeAttribute('href');
      el.classList.add('disabled');
      el.setAttribute('aria-disabled', 'true');
      el.textContent = pendingLabel;
    }
  }

  function setStatus(el, kind, text) {
    el.className = 'join-status' + (kind ? ' ' + kind : '');
    el.textContent = text;
  }

  function post(url, body, done) {
    var xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch (e) {
        data = {};
      }
      done(xhr.status, data);
    };
    xhr.onerror = function () {
      done(0, {});
    };
    xhr.send(JSON.stringify(body));
  }

  function init() {
    wireLink('iosTestflightBtn', BETA_CONFIG.iosTestflightUrl, 'TestFlight link coming soon');
    wireLink('androidOptInBtn', BETA_CONFIG.androidPlayOptInUrl, 'Play Store opt-in coming soon');

    var form = document.getElementById('androidJoinForm');
    var emailInput = document.getElementById('androidEmail');
    var hpInput = document.getElementById('androidWebsite');
    var submitBtn = document.getElementById('androidSubmitBtn');
    var statusEl = document.getElementById('androidStatus');
    var optInBtn = document.getElementById('androidOptInBtn');

    if (form && emailInput && submitBtn && statusEl) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = emailInput.value.replace(/^\s+|\s+$/g, '');
        if (!email) return;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Adding...';
        setStatus(statusEl, '', '');
        post('/api/join-android-beta', { email: email, website: hpInput ? hpInput.value : '' }, function (status, data) {
          if (status >= 200 && status < 300 && data.ok) {
            setStatus(
              statusEl,
              'ok',
              data.alreadyMember
                ? 'You are already in the beta group. Use step 2 below to install from Google Play.'
                : 'Added! Use step 2 below to become a tester and install from Google Play.'
            );
            emailInput.value = '';
            var optUrl = data.optInUrl || BETA_CONFIG.androidPlayOptInUrl;
            if (optInBtn && optUrl) {
              optInBtn.href = optUrl;
              optInBtn.textContent = 'Opt in on Google Play';
              optInBtn.removeAttribute('aria-disabled');
              optInBtn.classList.remove('disabled');
            }
          } else if (status === 0) {
            setStatus(statusEl, 'err', 'Network error. Please check your connection and try again.');
          } else {
            setStatus(statusEl, 'err', data.error || 'Could not add that email. Please try again.');
          }
          submitBtn.disabled = false;
          submitBtn.textContent = 'Join Android beta';
        });
      });
    }

    var wrap = document.getElementById('devicePanels');
    if (wrap) wrap.classList.add('js-tabs');

    var hash = (window.location.hash || '').replace('#', '').toLowerCase();
    setActiveTab(targets.indexOf(hash) >= 0 ? hash : detectPlatform(), false);

    each(document.querySelectorAll('.tab'), function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute('data-target');
        if (target) setActiveTab(target, false);
      });
      tab.addEventListener('keydown', function (e) {
        var i = targets.indexOf(tab.getAttribute('data-target'));
        var key = e.key || e.keyCode;
        var next = -1;
        if (key === 'ArrowRight' || key === 'Right' || key === 39) next = (i + 1) % targets.length;
        else if (key === 'ArrowLeft' || key === 'Left' || key === 37) next = (i + targets.length - 1) % targets.length;
        else if (key === 'Home' || key === 36) next = 0;
        else if (key === 'End' || key === 35) next = targets.length - 1;
        if (next < 0) return;
        e.preventDefault();
        setActiveTab(targets[next], true);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
