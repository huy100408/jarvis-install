// Hero mascot: follows the pointer on a damped spring, leans into the motion, blinks,
// waves and hops when pressed, and swaps poses. Touch devices and reduced motion get a
// still mascot whose poses and wave still work.
(function () {
  'use strict';
  var stage = document.querySelector('[data-stage]');
  if (!stage) return;
  var home = stage.querySelector('.mascot-home'), btn = stage.querySelector('.mascot');
  var svg = btn.querySelector('.bb'), look = svg.querySelector('.bb-look');
  var hero = stage.closest('.hero') || stage;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var fine = matchMedia('(hover: hover) and (pointer: fine)');
  function live() { return fine.matches && !reduce.matches; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  // ---- poses ----
  var pose = 'normal';
  stage.addEventListener('change', function (e) {
    if (e.target.name !== 'pose') return;
    pose = e.target.value;
    svg.setAttribute('data-pose', pose);
    stage.setAttribute('data-pose', pose);
    if (pose === 'sleeping') goHome();
  });

  // ---- blink ----
  (function blink() {
    setTimeout(function () {
      if (!document.hidden && !reduce.matches) {
        svg.classList.add('is-blink');
        setTimeout(function () { svg.classList.remove('is-blink'); }, 130);
      }
      blink();
    }, 2400 + Math.random() * 3600);
  })();

  // ---- spring ----
  // Stiffness K with damping ratio 0.8: settles fast with one small overshoot.
  var K = 150, C = 2 * Math.sqrt(K) * 0.8, PAD = 10;
  var x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, last = 0, held = false;

  function step(now) {
    var dt = Math.min(0.032, (now - last) / 1000), n = Math.ceil(dt / 0.008) || 1, h = dt / n;
    last = now;
    for (var i = 0; i < n; i++) {
      vx += (K * (tx - x) - C * vx) * h; vy += (K * (ty - y) - C * vy) * h;
      x += vx * h; y += vy * h;
    }
    var still = Math.abs(vx) + Math.abs(vy) < 2 && Math.abs(tx - x) + Math.abs(ty - y) < 0.3;
    if (still) { x = tx; y = ty; vx = vy = 0; }
    var s = clamp((Math.abs(vx) - Math.abs(vy)) / 3200, -0.1, 0.1);   // stretch along the motion
    btn.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' +
      clamp(vx * 0.03, -14, 14).toFixed(2) + 'deg) scale(' + (1 + s).toFixed(3) + ',' + (1 - s).toFixed(3) + ')';
    raf = still ? 0 : requestAnimationFrame(step);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
  function goHome() { tx = ty = 0; look.removeAttribute('transform'); if (live()) kick(); }

  hero.addEventListener('pointermove', function (e) {
    if (!live() || pose === 'sleeping' || e.pointerType === 'touch') return;
    var r = stage.getBoundingClientRect(), h = home.getBoundingClientRect();
    var cx = h.left + h.width / 2, cy = h.top + h.height / 2;
    // Eyes track the pointer.
    var dx = e.clientX - (cx + x), dy = e.clientY - (cy + y - h.height * 0.14), len = Math.hypot(dx, dy) || 1;
    look.setAttribute('transform', 'translate(' + (dx / len * 3.4).toFixed(1) + ' ' + (dy / len * 2.6).toFixed(1) + ')');
    if (held) return;   // pointer is on the mascot: stay put so it can be clicked
    // Stand just below-left of the pointer, inside the stage.
    tx = clamp(e.clientX - 62 - cx, r.left - h.left + PAD, r.right - h.right - PAD);
    ty = clamp(e.clientY + 58 - cy, r.top - h.top + PAD, r.bottom - h.bottom - PAD);
    kick();
  });
  hero.addEventListener('pointerleave', goHome);
  btn.addEventListener('pointerenter', function () { held = true; });
  btn.addEventListener('pointerleave', function () { held = false; });
  function reset() { if (raf) cancelAnimationFrame(raf); raf = 0; x = y = vx = vy = tx = ty = 0; btn.style.transform = ''; }
  reduce.addEventListener('change', reset);
  fine.addEventListener('change', reset);

  // ---- wave + hop ----
  function restart(el, cls, ms) {
    el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls);
    clearTimeout(el['_' + cls]); el['_' + cls] = setTimeout(function () { el.classList.remove(cls); }, ms);
  }
  stage.addEventListener('click', function (e) {
    if (e.target.closest('.poses')) return;
    restart(svg, 'is-wave', 950);
    if (reduce.matches) return;
    if (live()) { vy -= 640; kick(); } else restart(btn, 'is-hop', 520);
  });
})();
