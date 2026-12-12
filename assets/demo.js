// "Try screen-drawing" preview. BroBuddy flies to a switch in a sample window and draws a
// hand-drawn lasso, an arrow and a numbered pin (Catmull-Rom strokes: white core, sky-blue
// glow). The help fades as you learn: full lasso, then just a ring, then nothing.
(function () {
  'use strict';
  var root = document.querySelector('[data-demo]');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var screen = $('.screen'), target = $('[data-target]'), status = $('[data-status]'), label = $('#swLabel');
  var glow = $('.ink-glow'), core = $('.ink-core'), pin = $('.pin'), buddy = $('.buddy');
  var levels = root.querySelectorAll('[data-level]');
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var MSG = {
    idle: ['Press “Show me” to start.', 'Bấm “Chỉ cho tôi” để bắt đầu.'],
    g1: ['Step 1: turn on the BroBuddy switch.', 'Bước 1: bật công tắc BroBuddy.'],
    g2: ['Second time: a ring marks the switch. Turn it on.', 'Lần thứ hai: một vòng tròn đánh dấu công tắc. Hãy bật công tắc.'],
    g3: ['No hint this time. Turn on the BroBuddy switch.', 'Lần này không có gợi ý. Hãy bật công tắc BroBuddy.'],
    d1: ['Done. Next time you get just a ring.', 'Xong. Lần sau chỉ còn một vòng nhỏ.'],
    d2: ['Done. Next time there is no hint at all.', 'Xong. Lần sau sẽ không còn gợi ý nào.'],
    d3: ['Done, with no help. Press “Start over” to see the full lasso again.', 'Xong, không cần trợ giúp. Bấm “Làm lại từ đầu” để xem lại vòng khoanh đầy đủ.'],
    x: ['Hint dismissed.', 'Đã ẩn gợi ý.']
  };
  var level = 1, active = false, msg = 'idle', timers = [], fadeTimer = 0, seed = 1;

  function say(k) { msg = k; status.textContent = MSG[k][document.documentElement.lang === 'vi' ? 1 : 0]; }
  document.addEventListener('brobuddy:lang', function () { say(msg); });

  // The demo's BroBuddy is a copy of the hero's vector mascot.
  var art = document.querySelector('.mascot .bb'), bb = null;
  if (art) {
    bb = art.cloneNode(true);
    bb.classList.remove('is-blink', 'is-wave');
    bb.querySelector('.bb-look').removeAttribute('transform');
    buddy.appendChild(bb);
    pose('normal');
  }
  function pose(p) { if (bb) bb.setAttribute('data-pose', p); }
  function wave() {
    if (!bb || reduce.matches) return;
    bb.classList.remove('is-wave'); void bb.getBoundingClientRect(); bb.classList.add('is-wave');
  }

  // ---- geometry ----
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; }
  function rel(el) {
    var a = el.getBoundingClientRect(), b = screen.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }
  // Uniform Catmull-Rom through the points, written as cubic Béziers.
  function spline(p) {
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]]
        .map(function (v) { return v.toFixed(1); }).join(' ');
    }
    return d;
  }
  // A loop drawn by hand: it wobbles, drifts outward and overshoots its start.
  function loop(cx, cy, rx, ry, wobble, turns) {
    var pts = [], n = 20;
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = -2.3 + t * Math.PI * 2 * turns, g = 1 + t * (turns - 1) * 0.7;
      pts.push([cx + Math.cos(a) * rx * g + rnd() * wobble, cy + Math.sin(a) * ry * g + rnd() * wobble]);
    }
    return spline(pts);
  }
  function arrow(from, to) {
    var dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len, bow = len * 0.22, pts = [];
    for (var i = 0; i <= 4; i++) {
      var t = i / 4, k = Math.sin(t * Math.PI) * bow;
      pts.push([from[0] + dx * t + nx * k + (i % 4 ? rnd() * 3 : 0), from[1] + dy * t + ny * k + (i % 4 ? rnd() * 3 : 0)]);
    }
    var a = Math.atan2(to[1] - pts[3][1], to[0] - pts[3][0]);
    function barb(off) { return [to[0] - Math.cos(a + off) * 13, to[1] - Math.sin(a + off) * 13]; }
    return [spline(pts), spline([barb(0.5), to, barb(-0.5)])];
  }

  // ---- ink ----
  function stroke(d, dur, delay) {
    [glow, core].forEach(function (svg) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
      if (reduce.matches || !p.animate) return;
      var L = p.getTotalLength();
      p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
        { duration: dur, delay: delay, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    });
  }
  function wipe() {
    clearTimeout(fadeTimer);
    timers.forEach(clearTimeout); timers = [];
    glow.textContent = ''; core.textContent = '';
    glow.classList.remove('pulse'); core.classList.remove('pulse');
    pin.classList.remove('show');
    root.classList.remove('is-fading');
  }
  function later(fn, ms) { timers.push(setTimeout(fn, reduce.matches ? 0 : ms)); }

  function setSwitch(on) { target.setAttribute('aria-checked', String(on)); }
  function paintLevel() {
    levels.forEach(function (li) {
      if (+li.getAttribute('data-level') === level) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
  }

  function show() {
    wipe(); setSwitch(false); active = true; seed = 11;
    if (level === 3) { say('g3'); return; }
    var t = rel(target), cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    if (level === 2) {
      stroke(loop(cx, cy, t.w / 2 + 9, t.h / 2 + 9, 0, 1), 450, 0);
      glow.classList.add('pulse'); core.classList.add('pulse');
      say('g2'); return;
    }
    // Level 1: fly over, lasso the switch, draw the arrow, drop the pin.
    var bw = buddy.offsetWidth, bh = buddy.offsetHeight, sh = screen.clientHeight;
    var bx = Math.max(4, t.x - bw - 44), by = Math.min(sh - bh - 4, t.y + t.h + 14);
    buddy.style.transform = 'translate(' + (bx - buddy.offsetLeft) + 'px,' + (by - buddy.offsetTop) + 'px)';
    pose('artist');
    var rx = t.w / 2 + 12, ry = t.h / 2 + 10;
    var tip = [bx + bw * 0.886, by + bh * 0.443], end = [cx - rx * 0.5 - 4, cy + ry + 7], parts = arrow(tip, end);
    later(function () {
      stroke(loop(cx, cy, rx, ry, 3.5, 1.14), 750, 0);
      stroke(parts[0], 320, 700);
      stroke(parts[1], 160, 1000);
    }, 620);
    later(function () {
      // Beside the lasso in the same row. On a narrow screen that would cover the row's
      // name, so the pin takes the corner BroBuddy just left.
      var pw = pin.offsetWidth, left = cx - rx - pw - 10, fits = left > rel(label).x + rel(label).w + 8;
      pin.style.left = (fits ? left : screen.clientWidth - pw - 12) + 'px';
      pin.style.top = (fits ? cy - pin.offsetHeight / 2 : sh - pin.offsetHeight - 12) + 'px';
      pin.classList.add('show');
    }, 1500);
    say('g1');
  }

  function end(key) {
    active = false;
    timers.forEach(clearTimeout); timers = [];
    root.classList.add('is-fading');                 // ink and pin fade out, then go
    clearTimeout(fadeTimer); fadeTimer = setTimeout(wipe, reduce.matches ? 0 : 480);
    buddy.style.transform = '';
    pose('normal');
    say(key);
  }

  $('[data-show]').addEventListener('click', show);
  $('[data-reset]').addEventListener('click', function () {
    level = 1; paintLevel(); setSwitch(false);
    if (active) end('idle'); else { wipe(); say('idle'); }
  });
  target.addEventListener('click', function () {
    var on = target.getAttribute('aria-checked') !== 'true';
    setSwitch(on);
    if (!active || !on) return;
    var key = 'd' + level;
    level = Math.min(3, level + 1); paintLevel();
    end(key); wave();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && active) end('x');
  });
  // The drawing is positioned in pixels, so a width change makes it stale.
  var width = screen.clientWidth;
  addEventListener('resize', function () {
    if (screen.clientWidth === width) return;
    width = screen.clientWidth;
    if (active) end('x');
  });

  say('idle');
})();
