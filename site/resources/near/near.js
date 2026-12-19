(function () {
  var form = document.getElementById('near-form');
  var input = document.getElementById('near-q');
  var list = document.getElementById('near-list');
  var status = document.getElementById('near-status');
  var results = document.getElementById('near-results');
  if (!form || !input || !list || !results) return;

  var base = '/resources/near/data/';
  var help = null;
  var helpLoading = null;
  var places = null;
  var placesLoading = null;
  var zipFiles = {};
  var suggestions = [];
  var active = -1;

  var MAP_SEARCHES = [
    ['AAC evaluations', 'AAC evaluation augmentative communication'],
    ['Speech therapy for children', 'pediatric speech therapy'],
    ['Speech therapy for adults', 'speech therapy adults'],
    ["Children's hospitals", "children's hospital"],
    ['Early intervention (birth to 3)', 'early intervention program'],
    ['Autism services', 'autism services'],
    ['Disability services and support', 'developmental disability services'],
    ['Medical equipment suppliers', 'durable medical equipment supplier']
  ];

  var FINDERS = [
    ['Find a certified speech-language pathologist', 'https://find.asha.org/pro/', 'ASHA ProFind'],
    ['Help with school and the IEP', 'https://www.parentcenterhub.org/find-your-center', 'Parent Center finder'],
    ['Early intervention for babies and toddlers', 'https://ectacenter.org/contact/ptccoord.asp', "Your state's Part C program"],
    ['Free legal help when the answer is no', 'https://www.ndrn.org/about/ndrn-member-agencies/', 'Protection and Advocacy agencies'],
    ['Local disability chapters', 'https://thearc.org/find-a-chapter/', 'The Arc'],
    ['Local autism support', 'https://autismsociety.org/local-support/', 'Autism Society'],
    ['Job-related technology for teens and adults', 'https://rsa.ed.gov/about/states', 'Vocational rehabilitation agencies'],
    ['Anything else nearby', 'https://211.org/about-us/your-local-211', '211, or dial 2-1-1']
  ];

  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    });
  }

  function loadHelp() {
    if (help) return Promise.resolve(help);
    if (helpLoading) return helpLoading;
    helpLoading = getJSON(base + 'help.json').then(function (d) {
      help = d;
      help.byAbbr = {};
      for (var i = 0; i < d.states.length; i++) help.byAbbr[d.states[i].abbr] = i;
      return help;
    }, function (err) {
      helpLoading = null;
      throw err;
    });
    return helpLoading;
  }

  function loadPlaces() {
    if (places) return Promise.resolve(places);
    if (placesLoading) return placesLoading;
    placesLoading = fetch(base + 'places.tsv')
      .then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then(function (text) {
        var rows = text.split('\n');
        var out = [];
        for (var i = 0; i < rows.length; i++) {
          var c = rows[i].split('\t');
          if (c.length < 4) continue;
          out.push({ name: c[0], si: +c[1], lat: +c[2] / 100, lon: +c[3] / 100, key: norm(c[0]), rank: i });
        }
        places = out;
        return out;
      });
    placesLoading.catch(function () {
      placesLoading = null;
    });
    return placesLoading;
  }

  function loadZip(zip) {
    var d = zip.charAt(0);
    if (!zipFiles[d]) {
      zipFiles[d] = getJSON(base + 'zips-' + d + '.json');
      zipFiles[d].catch(function () {
        delete zipFiles[d];
      });
    }
    return zipFiles[d].then(function (z) {
      return z[zip] || null;
    });
  }

  function norm(s) {
    return String(s)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[.'’]/g, '')
      .replace(/\bsaint\b/g, 'st')
      .replace(/\bsainte\b/g, 'ste')
      .replace(/\bfort\b/g, 'ft')
      .replace(/\bmount\b/g, 'mt')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function stateOf(text) {
    var t = norm(text);
    if (!t || !help) return -1;
    for (var i = 0; i < help.states.length; i++) {
      var s = help.states[i];
      if (t === s.abbr.toLowerCase() || t === norm(s.name)) return i;
    }
    if (t === 'usvi' || t === 'virgin islands') return help.byAbbr.VI;
    if (t === 'washington dc' || t === 'dc') return help.byAbbr.DC;
    return -1;
  }

  function parse(raw) {
    var q = raw.replace(/\s+/g, ' ').trim();
    var zip = q.match(/^(\d{5})(?:-\d{4})?$/);
    if (zip) return { zip: zip[1] };
    var whole = stateOf(q);
    if (whole >= 0 && q.indexOf(',') < 0) return { stateOnly: whole, name: '', si: whole };
    var si = -1;
    var name = q;
    var comma = q.lastIndexOf(',');
    if (comma >= 0) {
      si = stateOf(q.slice(comma + 1));
      if (si >= 0) name = q.slice(0, comma);
    } else {
      var m = q.match(/^(.*\S)\s+([A-Za-z]{2})$/);
      if (m && stateOf(m[2]) >= 0) {
        si = stateOf(m[2]);
        name = m[1];
      }
    }
    return { name: name.trim(), si: si };
  }

  function matches(name, si, limit) {
    var key = norm(name);
    if (!key || !places) return [];
    var exact = [];
    var starts = [];
    var words = [];
    for (var i = 0; i < places.length; i++) {
      var p = places[i];
      if (si >= 0 && p.si !== si) continue;
      if (p.key === key) exact.push(p);
      else if (p.key.indexOf(key) === 0) starts.push(p);
      else if (p.key.indexOf(' ' + key) >= 0) words.push(p);
      if (exact.length >= limit) break;
    }
    return exact.concat(starts, words).slice(0, limit);
  }

  function label(p) {
    var s = help.states[p.si];
    return p.name + ', ' + (s.abbr.length === 2 ? s.abbr : s.name);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function link(text, href) {
    var a = el('a', null, text);
    a.href = href;
    if (/^https?:/.test(href)) a.rel = 'noopener';
    return a;
  }

  function telLink(phone) {
    return link(phone, 'tel:+1' + phone.replace(/\D/g, ''));
  }

  function miles(a, b) {
    var R = 3958.8;
    var toRad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toRad;
    var dLon = (b.lon - a.lon) * toRad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function distanceText(m) {
    if (m < 5) return 'in or right next to your area';
    if (m < 100) return 'about ' + Math.round(m / 5) * 5 + ' miles away';
    return 'about ' + Math.round(m / 10) * 10 + ' miles away';
  }

  function nearestClinics(point, limit) {
    var seen = {};
    var out = [];
    var list2 = help.clinics
      .map(function (c) {
        return { c: c, d: miles(point, c) };
      })
      .sort(function (a, b) {
        return a.d - b.d;
      });
    for (var i = 0; i < list2.length && out.length < limit; i++) {
      var key = list2[i].c.url + '|' + list2[i].c.name;
      if (seen[key]) continue;
      seen[key] = true;
      out.push(list2[i]);
    }
    return out;
  }

  function section(title) {
    var s = el('section', 'near-card');
    s.appendChild(el('h3', null, title));
    return s;
  }

  function render(place) {
    var st = help.states[place.si];
    var where = place.name ? place.name + ', ' + st.name : st.name;
    var searchPlace = place.name ? place.name + ', ' + (st.abbr.length === 2 ? st.abbr : st.name) : st.name;
    results.textContent = '';

    var head = el('div', 'near-head');
    head.appendChild(el('h2', null, 'Help near ' + where));
    if (place.zip) head.appendChild(el('p', 'near-sub', 'ZIP code ' + place.zip));
    results.appendChild(head);

    var at = section("Your state's free assistive technology program");
    var atP = el('p');
    atP.appendChild(link(st.program, st.url));
    if (st.phone) {
      atP.appendChild(document.createTextNode(' · '));
      atP.appendChild(telLink(st.phone));
    }
    at.appendChild(atP);
    at.appendChild(el('p', 'near-note', 'Borrow devices to try at home, see them in person, get help with funding, and find used equipment. Free for anyone in ' + st.name + '.'));
    if (st.abbr === 'CA') {
      var rc = el('p');
      rc.appendChild(document.createTextNode('In California, people with developmental disabilities also have a regional center that can help with AAC evaluations and devices. '));
      rc.appendChild(link('Find your regional center', 'https://www.dds.ca.gov/rc/lookup/'));
      rc.appendChild(document.createTextNode('.'));
      at.appendChild(rc);
    }
    results.appendChild(at);

    var clinics = section('AAC clinics we checked, nearest first');
    var near;
    if (place.lat != null) {
      near = nearestClinics(place, 5).filter(function (x) {
        return x.d <= 500;
      });
    } else {
      near = help.clinics
        .filter(function (c) {
          return c.st === st.abbr;
        })
        .map(function (c) {
          return { c: c, d: null };
        });
    }
    if (near.length) {
      var ul = el('ul', 'near-list');
      near.forEach(function (x) {
        var li = el('li');
        li.appendChild(link(x.c.name, x.c.url));
        var meta = x.c.city + ', ' + x.c.st + (x.d != null ? ', ' + distanceText(x.d) : '');
        li.appendChild(el('span', 'near-meta', meta));
        if (x.c.phone) {
          var ph = el('span', 'near-meta');
          ph.appendChild(telLink(x.c.phone));
          li.appendChild(ph);
        }
        ul.appendChild(li);
      });
      clinics.appendChild(ul);
      clinics.appendChild(el('p', 'near-note', 'Most need a referral from a doctor. Call first to ask about wait times and insurance.'));
    } else {
      clinics.appendChild(el('p', null, "We haven't checked a clinic within 500 miles yet. The searches below will find speech therapists near you, and your state's AT program can point you to AAC evaluators."));
    }
    results.appendChild(clinics);

    var maps = section('Search near ' + searchPlace);
    var mul = el('ul', 'near-chips');
    MAP_SEARCHES.forEach(function (m) {
      var li = el('li');
      var a = link(m[0], 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(m[1] + ' near ' + searchPlace));
      a.target = '_blank';
      li.appendChild(a);
      mul.appendChild(li);
    });
    maps.appendChild(mul);
    maps.appendChild(el('p', 'near-note', 'Opens Google Maps in a new tab. Search results aren\'t checked by BridgeAAC.'));
    results.appendChild(maps);

    var finders = section('Local finders');
    finders.appendChild(el('p', 'near-note', 'Type "' + (place.zip || searchPlace) + '" or pick ' + st.name + ' on each site.'));
    var ful = el('ul', 'near-list');
    FINDERS.forEach(function (f) {
      var li = el('li');
      li.appendChild(link(f[2], f[1]));
      li.appendChild(el('span', 'near-meta', f[0]));
      ful.appendChild(li);
    });
    finders.appendChild(ful);
    results.appendChild(finders);

    var more = el('p', 'near-more');
    more.appendChild(link('Ways to pay for a device, grants and more', '/resources/#who-pays'));
    results.appendChild(more);

    status.textContent = 'Showing help near ' + where + '.';
    status.classList.add('visually-hidden');
    var q = place.zip || (place.name ? label(place) : st.name);
    history.replaceState(null, '', '?q=' + encodeURIComponent(q));
    results.focus({ preventScroll: true });
    results.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function closeList() {
    list.hidden = true;
    list.textContent = '';
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    suggestions = [];
    active = -1;
  }

  function showList(items) {
    suggestions = items;
    active = -1;
    list.textContent = '';
    if (!items.length) {
      closeList();
      return;
    }
    items.forEach(function (p, i) {
      var li = el('li', 'near-option', label(p));
      li.id = 'near-opt-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.addEventListener('mousedown', function (e) {
        e.preventDefault();
      });
      li.addEventListener('click', function () {
        choose(p);
      });
      list.appendChild(li);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function setActive(i) {
    var opts = list.querySelectorAll('.near-option');
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    for (var k = 0; k < opts.length; k++) opts[k].setAttribute('aria-selected', k === active ? 'true' : 'false');
    input.setAttribute('aria-activedescendant', opts[active].id);
    opts[active].scrollIntoView({ block: 'nearest' });
  }

  function choose(p) {
    input.value = label(p);
    closeList();
    render(p);
  }

  function suggest() {
    var raw = input.value;
    var parsed = help ? parse(raw) : null;
    if (!parsed || parsed.zip || parsed.stateOnly != null || norm(parsed.name).length < 2) {
      closeList();
      return;
    }
    loadPlaces().then(function () {
      if (input.value !== raw) return;
      showList(matches(parsed.name, parsed.si, 8));
    });
  }

  function failed() {
    status.textContent = "Something went wrong loading the place list. Check your connection and try again.";
  }

  function run(raw) {
    status.classList.remove('visually-hidden');
    var value = raw.replace(/\s+/g, ' ').trim();
    if (!value) {
      status.textContent = 'Type a city, town or ZIP code.';
      input.focus();
      return;
    }
    status.textContent = 'Searching…';
    loadHelp()
      .then(function () {
        var parsed = parse(value);
        if (parsed.zip) {
          return loadZip(parsed.zip).then(function (z) {
            if (!z) {
              status.textContent = "We couldn't find ZIP code " + parsed.zip + '. Check the number, or type your city instead.';
              return;
            }
            var point = { zip: parsed.zip, name: '', lat: z[0], lon: z[1], si: z[2] };
            if (!(z[3] >= 0)) return render(point);
            return loadPlaces()
              .then(function () {
                var p = places[z[3]];
                if (p && p.si === point.si) point.name = p.name;
              })
              .catch(function () {})
              .then(function () {
                render(point);
              });
          });
        }
        if (parsed.stateOnly != null) {
          render({ name: '', si: parsed.stateOnly, lat: null, lon: null });
          return;
        }
        return loadPlaces().then(function () {
          var found = matches(parsed.name, parsed.si, 8);
          var key = norm(parsed.name);
          var exact = found.filter(function (p) {
            return p.key === key;
          });
          if (exact.length === 1 || (exact.length > 1 && parsed.si >= 0)) {
            input.value = label(exact[0]);
            render(exact[0]);
            return;
          }
          if (exact.length > 1) {
            showList(exact);
            status.textContent = 'There are ' + (exact.length >= 8 ? 'several places' : exact.length + ' places') + ' called ' + exact[0].name + '. Pick yours from the list, or add the state.';
            return;
          }
          if (found.length === 1) {
            input.value = label(found[0]);
            render(found[0]);
            return;
          }
          if (found.length > 1) {
            showList(found);
            status.textContent = 'Pick your place from the list.';
            return;
          }
          if (parsed.si >= 0) {
            render({ name: parsed.name, si: parsed.si, lat: null, lon: null });
            status.classList.remove('visually-hidden');
            status.textContent = "We didn't find " + parsed.name + ' in our list, so here is help for all of ' + help.states[parsed.si].name + '.';
            return;
          }
          status.textContent = "We couldn't find “" + value + '”. Check the spelling, add the state (like "Springfield, MO"), or try your ZIP code.';
        });
      })
      .catch(failed);
  }

  input.addEventListener('focus', function () {
    loadHelp().then(loadPlaces).catch(function () {});
  });
  input.addEventListener('input', function () {
    if (help) suggest();
    else loadHelp().then(suggest).catch(failed);
  });
  input.addEventListener('keydown', function (e) {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === 'Escape') {
      closeList();
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      choose(suggestions[active]);
    }
  });
  input.addEventListener('blur', function () {
    setTimeout(closeList, 150);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    closeList();
    run(input.value);
  });

  var start = new URLSearchParams(location.search).get('q');
  if (start) {
    input.value = start;
    run(start);
  }
})();
