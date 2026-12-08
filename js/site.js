(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  var toggle = document.getElementById('themeToggle');
  function applyTheme(theme) {
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (toggle) {
      toggle.textContent = theme === 'dark' ? 'Light' : 'Dark';
      toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  applyTheme(saved === 'dark' ? 'dark' : 'light');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  var redirects = { fitoday: 'fitoday.html', usri: 'usri.html', hihello: 'hihello.html', word: 'wordtropolis.html' };
  var key = window.location.hash.replace('#', '');
  if (redirects[key]) window.location.replace(redirects[key]);

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Slides: numbering ---------- */
  var slides = [].slice.call(document.querySelectorAll('.slide[data-title]'));
  var numbered = slides.filter(function (s) { return s.querySelector('.eyebrow .num'); });
  numbered.forEach(function (s, i) {
    s.querySelector('.eyebrow .num').textContent = String(i + 1).padStart(2, '0');
  });

  /* ---------- Reveal: each scene staggers its own children ---------- */
  var scenes = [].slice.call(document.querySelectorAll('.slide, [data-scene]'));
  scenes.forEach(function (scene) {
    scene.querySelectorAll('[data-reveal]').forEach(function (el, i) {
      if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', Math.min(i, 10));
    });
  });
  var loose = [].slice.call(document.querySelectorAll('[data-reveal]')).filter(function (el) {
    return !el.closest('.slide, [data-scene]');
  });

  function enter(el) {
    el.classList.add('is-in');
    el.querySelectorAll('[data-count]').forEach(countUp);
    el.querySelectorAll('.envelope').forEach(function (env) {
      setTimeout(function () { env.classList.add('is-open'); env.setAttribute('aria-pressed', 'true'); }, reduce ? 0 : 500);
    });
  }

  if (reduce || !('IntersectionObserver' in window)) {
    scenes.concat(loose).forEach(enter);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { enter(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    scenes.concat(loose).forEach(function (el) { io.observe(el); });
  }

  /* ---------- Count up ---------- */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = target + suffix; return; }
    var start = null, dur = 1400;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Envelope: click to close and open again ---------- */
  document.querySelectorAll('.envelope').forEach(function (env) {
    env.setAttribute('role', 'button');
    env.setAttribute('tabindex', '0');
    env.setAttribute('aria-label', 'Open or close the envelope');
    function flip() {
      var open = env.classList.toggle('is-open');
      env.setAttribute('aria-pressed', open ? 'true' : 'false');
    }
    env.addEventListener('click', flip);
    env.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });
  });

  /* ---------- Progress bar, side rail, parallax ---------- */
  var bar = null, rail = null, links = [], count = null;
  if (slides.length > 2) {
    bar = document.createElement('div');
    bar.className = 'progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    rail = document.createElement('nav');
    rail.className = 'rail';
    rail.setAttribute('aria-label', 'Sections');
    count = document.createElement('div');
    count.className = 'rail-count';
    rail.appendChild(count);
    slides.forEach(function (s, i) {
      if (!s.id) s.id = 's' + (i + 1);
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.innerHTML = '<span></span>';
      a.firstChild.textContent = s.getAttribute('data-title');
      rail.appendChild(a);
      links.push(a);
    });
    document.body.appendChild(rail);
  }

  var parallax = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var current = -1;
  var ticking = false;

  function onScroll() {
    ticking = false;
    var vh = window.innerHeight;
    if (bar) {
      var max = document.documentElement.scrollHeight - vh;
      bar.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    }
    if (links.length) {
      var idx = 0;
      for (var i = 0; i < slides.length; i++) {
        if (slides[i].getBoundingClientRect().top < vh * 0.45) idx = i;
      }
      if (idx !== current) {
        if (links[current]) links[current].classList.remove('is-current');
        links[idx].classList.add('is-current');
        count.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
        current = idx;
      }
    }
    if (!reduce) {
      parallax.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var center = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.setProperty('--py', (center * -36).toFixed(1) + 'px');
      });
    }
  }
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  onScroll();

  /* ---------- Pager: one wheel gesture or key press = exactly one slide ---------- */
  var pagerOn = slides.length > 2 && root.classList.contains('snap');
  if (pagerOn) {
    var nav = document.querySelector('.nav');
    var mq = window.matchMedia('(min-width: 901px) and (min-height: 620px) and (pointer: fine)');
    var animating = false, locked = false, quietTimer = null, lastAbs = 0;
    function navH() { return nav ? nav.offsetHeight : 0; }
    function topOf(s) { return Math.round(s.getBoundingClientRect().top + window.scrollY - navH()); }
    function indexNow() {
      var y = window.scrollY, idx = -1;
      for (var i = 0; i < slides.length; i++) if (topOf(slides[i]) <= y + 8) idx = i;
      return idx;
    }
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function goTo(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var from = window.scrollY, to = topOf(slides[i]);
      if (reduce || Math.abs(to - from) < 2) { window.scrollTo({ top: to, behavior: 'instant' }); return; }
      animating = true; locked = true;
      var start = null, dur = 820;
      function step(t) {
        if (!start) start = t;
        var p = Math.min((t - start) / dur, 1);
        window.scrollTo({ top: from + (to - from) * ease(p), behavior: 'instant' });
        if (p < 1) requestAnimationFrame(step);
        else { animating = false; armQuiet(); }
      }
      requestAnimationFrame(step);
    }
    // Trackpads keep firing wheel events after a swipe; wait for them to stop
    function armQuiet() {
      clearTimeout(quietTimer);
      quietTimer = setTimeout(function () { if (!animating) locked = false; }, 160);
    }
    window.addEventListener('wheel', function (e) {
      if (!mq.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (document.querySelector('.lightbox.open')) return;
      var abs = Math.abs(e.deltaY);
      if (animating) { e.preventDefault(); lastAbs = abs; return; }
      if (locked) {
        // a fresh gesture is stronger than the fading tail of the last one
        if (abs > Math.max(lastAbs * 1.6, 24)) locked = false;
        else { e.preventDefault(); lastAbs = abs; armQuiet(); return; }
      }
      lastAbs = abs;
      if (abs < 2) return;
      var dir = e.deltaY > 0 ? 1 : -1;
      var i = indexNow();
      var vh = window.innerHeight;
      if (i >= 0) {
        var r = slides[i].getBoundingClientRect();
        // let tall slides (and the footer) scroll normally until their edge
        if (dir > 0 && r.bottom > vh + 2) return;
        if (dir < 0 && r.top < navH() - 2) return;
        if (dir > 0 && i === slides.length - 1) return;
      }
      if (dir < 0 && i <= 0) { if (i === 0 && window.scrollY > topOf(slides[0]) + 2) { e.preventDefault(); goTo(0); } return; }
      e.preventDefault();
      goTo(i + dir);
    }, { passive: false });

    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      if (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      if (document.querySelector('.lightbox.open')) return;
      var dir = 0;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j' || (e.key === ' ' && !e.shiftKey)) dir = 1;
      if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k' || (e.key === ' ' && e.shiftKey)) dir = -1;
      if (!dir || animating) return;
      var i = indexNow();
      if (dir > 0 && i === slides.length - 1) return;
      e.preventDefault();
      goTo(i + dir);
    });

    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); goTo(i); history.replaceState(null, '', a.getAttribute('href')); });
    });
  }

  /* ---------- Play videos only while visible ---------- */
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.2 });
    document.querySelectorAll('video[autoplay]').forEach(function (v) { vio.observe(v); });
  }

  /* ---------- Lightbox ---------- */
  var box = document.getElementById('lightbox');
  if (!box) return;
  var big = box.querySelector('img');
  var closeBtn = box.querySelector('.lightbox-close');
  var lastFocus = null;

  function open(src, alt) {
    lastFocus = document.activeElement;
    big.src = src;
    big.alt = alt || '';
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }
  function close() {
    box.classList.remove('open');
    big.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  document.querySelectorAll('.zoom img, img.zoom').forEach(function (img) {
    if (img.closest('a')) return;
    img.classList.add('lightbox-trigger');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.addEventListener('click', function () { open(img.currentSrc || img.src, img.alt); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img.currentSrc || img.src, img.alt); }
    });
  });

  box.addEventListener('click', function (e) { if (e.target !== big) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && box.classList.contains('open')) close();
  });
})();
