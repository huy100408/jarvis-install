// Pricing follows the "Money Making" switch. When it is off, everything is free and unlimited,
// so the pricing block shows one Free card and the plan FAQ lines say so. On true or on any
// error the page stays as written. app_config is a public RPC; the publishable key is public.
(function () {
  'use strict';
  var URL_ = 'https://okltmpxuhjkdfudnoiis.supabase.co', KEY = 'sb_publishable_092FdlsfnmdUpdKMlalydQ_kfIjr4U8';
  var vi = (document.documentElement.lang || 'en').slice(0, 2) === 'vi';

  function freeMode() {
    var grid = document.querySelector('[data-pricing-grid]');
    if (grid) {
      var first = grid.firstElementChild;
      while (grid.children.length > 1) grid.removeChild(grid.lastElementChild);
      if (grid.hasAttribute('data-pricing-plan')) {
        grid.style.maxWidth = '460px';
        first.removeAttribute('style');
        first.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:baseline"><span class="mono" style="font-size:12px;letter-spacing:.14em;color:var(--muted)">FREE</span><span style="font-size:30px;font-weight:600;letter-spacing:-.02em">0đ</span></div>' +
          '<div style="font-size:20px;font-weight:600">Free — unlimited</div>' +
          '<div style="font-size:15px;line-height:1.55;color:var(--muted)">No limits and no payment. Web search and system telemetry included.</div>' +
          '<a href="#install" class="btn-ghost" style="margin-top:auto;padding:13px;border-radius:12px;text-align:center;font-weight:600">Download free</a>';
      } else {
        first.removeAttribute('style');
        first.innerHTML = '<h3>Miễn phí — không giới hạn</h3><p>Không giới hạn số tin nhắn, không cần thanh toán. Có tìm kiếm web và theo dõi hệ thống. Chỉ cần đăng nhập bằng Google.</p>';
      }
    }
    document.querySelectorAll('[data-plans-head]').forEach(function (el) {
      el.textContent = vi ? 'Miễn phí, không giới hạn.' : 'Free and unlimited.';
    });
    document.querySelectorAll('[data-plans-faq]').forEach(function (el) {
      el.textContent = vi
        ? 'JARVIS hiện miễn phí và không giới hạn, không cần thanh toán.'
        : 'JARVIS is currently free and unlimited, with no payment needed.';
    });
  }

  // Last known answer, so a returning visitor in free mode never sees the paid copy flash.
  var CK = 'jarvis_money_making';
  var cachedOff = false;
  try { cachedOff = localStorage.getItem(CK) === 'off'; if (cachedOff) freeMode(); } catch (e) {}

  var ctl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
  fetch(URL_ + '/rest/v1/rpc/app_config', {
    method: 'POST',
    signal: ctl ? ctl.signal : undefined,
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: '{}'
  })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (c) {
      if (!c) return;
      try { localStorage.setItem(CK, c.money_making === false ? 'off' : 'on'); } catch (e) {}
      if (c.money_making === false) { if (!cachedOff) freeMode(); }
      else if (cachedOff) location.reload(); // switched back on: restore the paid copy
    })
    .catch(function () {})
    .then(function () { clearTimeout(timer); });
})();
