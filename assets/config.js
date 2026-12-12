// Pricing follows the "Money Making" switch. When it is off, everything is free and unlimited,
// and the plan lines in the FAQ say so. On true or on any error the page stays as written.
// app_config is a public RPC; the publishable key is public.
(function () {
  'use strict';
  var URL_ = 'https://okltmpxuhjkdfudnoiis.supabase.co', KEY = 'sb_publishable_092FdlsfnmdUpdKMlalydQ_kfIjr4U8';
  // The page carries both versions of the plan copy ([data-plan="paid"] / [data-plan="free"]);
  // site.css shows the one that matches <html data-plan>.
  function plan(free) {
    if (free) document.documentElement.setAttribute('data-plan', 'free');
    else document.documentElement.removeAttribute('data-plan');
  }

  // Last known answer, so a returning visitor in free mode never sees the paid copy flash.
  var CK = 'brobuddy_money_making';
  var cachedOff = false;
  try { cachedOff = localStorage.getItem(CK) === 'off'; if (cachedOff) plan(true); } catch (e) {}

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
      plan(c.money_making === false);
    })
    .catch(function () {})
    .then(function () { clearTimeout(timer); });
})();
