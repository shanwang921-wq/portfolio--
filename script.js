/* 王珊 作品集 — 交互：明暗模式 / 滚动渐显 / 导航状态 */
(function () {
  'use strict';

  /* ---------- Theme toggle ---------- */
  var root = document.documentElement;
  var toggle = document.querySelector('[data-theme-toggle]');
  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  var theme = prefersDark ? 'dark' : 'light';
  applyTheme(theme);

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (toggle) {
      toggle.setAttribute('aria-label', '切换到' + (t === 'dark' ? '浅色' : '深色') + '模式');
      toggle.innerHTML =
        t === 'dark'
          ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
          : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';
    }
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      applyTheme(theme);
    });
  }

  /* ---------- Header scroll state ---------- */
  var header = document.getElementById('header');
  var onScroll = function () {
    if (window.scrollY > 8) {
      header.classList.add('header--scrolled');
    } else {
      header.classList.remove('header--scrolled');
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    // stagger siblings slightly
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
      io.observe(el);
    });
  }
})();

/* ---------- Hero orbit ring animation ---------- */
(function () {
  'use strict';

  var orbit = document.getElementById('orbit');
  var stage = document.getElementById('heroStage');
  if (!orbit || !stage) return;

  var items = orbit.querySelectorAll('.orbit-item');
  var n = items.length;
  if (!n) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Static layout when motion is reduced: show 3 items in a gentle arc
  if (reduceMotion) {
    var step = 360 / n;
    var r = 120;
    for (var i = 0; i < n; i++) {
      var a = -90 + i * step;
      items[i].style.transform =
        'translate(-50%, -50%) rotate(' + a + 'deg) translateX(' + r + 'px) rotate(' + -a + 'deg)';
    }
    return;
  }

  // State
  var baseAngle = 0;
  var speed = 0.14; // deg per frame (auto-rotation)
  var radius = 140;
  var stepAngle = 360 / n;

  var targetTiltX = 0; // mouse-driven
  var targetTiltY = 0;
  var tiltX = 0;
  var tiltY = 0;
  var lastMove = 0;
  var idleDelay = 2600; // ms before easing tilt back to neutral
  var hasPointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var maxTilt = 16; // degrees

  function measure() {
    var w = stage.clientWidth || 440;
    radius = Math.round(w * 0.34);
    // center each item on its orbit anchor via negative margins
    for (var i = 0; i < n; i++) {
      var iw = items[i].offsetWidth;
      var ih = items[i].offsetHeight;
      items[i].style.marginLeft = -iw / 2 + 'px';
      items[i].style.marginTop = -ih / 2 + 'px';
    }
  }

  function onMove(e) {
    if (!hasPointer) return;
    var rect = stage.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    // normalized -1..1 relative to stage center (clamped)
    var nx = (e.clientX - cx) / (rect.width / 2);
    var ny = (e.clientY - cy) / (rect.height / 2);
    nx = Math.max(-1, Math.min(1, nx));
    ny = Math.max(-1, Math.min(1, ny));
    targetTiltX = nx * maxTilt;
    targetTiltY = ny * maxTilt;
    lastMove = performance.now();
  }

  if (hasPointer) {
    window.addEventListener('mousemove', onMove, { passive: true });
    stage.addEventListener('mouseleave', function () {
      targetTiltX = 0;
      targetTiltY = 0;
    });
  }

  var lerp = function (a, b, t) { return a + (b - a) * t; };

  function frame(now) {
    baseAngle = (baseAngle + speed) % 360;

    // ease tilt toward target, or back to neutral when idle
    var idle = now - lastMove > idleDelay;
    var tx = idle ? 0 : targetTiltX;
    var ty = idle ? 0 : targetTiltY;
    tiltX = lerp(tiltX, tx, 0.06);
    tiltY = lerp(tiltY, ty, 0.06);

    // tilt the whole ring plane toward the cursor (3D parallax)
    orbit.style.transform =
      'rotateX(' + tiltY.toFixed(2) + 'deg) rotateY(' + (-tiltX).toFixed(2) + 'deg)';

    // position each item around the circle, kept upright
    for (var i = 0; i < n; i++) {
      var a = baseAngle + i * stepAngle;
      items[i].style.transform =
        'rotate(' + a.toFixed(2) + 'deg) translateX(' + radius + 'px) rotate(' + (-a).toFixed(2) + 'deg)';
    }

    requestAnimationFrame(frame);
  }

  measure();
  window.addEventListener('resize', measure);
  // start once fonts/layout settle
  requestAnimationFrame(frame);
})();