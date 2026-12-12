// Download counter. Totals live in Supabase (public.download_counts); a download is
// recorded only when it really starts, i.e. after the terms gate let the click through.
// The publishable key is public by design: it can only read the totals and call record_download.
(function () {
  'use strict';
  var URL_ = 'https://okltmpxuhjkdfudnoiis.supabase.co', KEY = 'sb_publishable_092FdlsfnmdUpdKMlalydQ_kfIjr4U8';
  var H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  var PLATFORM = { 'BroBuddy.dmg': 'mac', 'BroBuddy-Setup.exe': 'windows', 'Install-BroBuddy.cmd': 'windows_cmd', 'BroBuddy.ipa': 'ios' };
  var counts = null;
  var root = new URL('../', document.currentScript.src);   // site root, also from vi/ and guides/
  function all(sel, fn) { document.querySelectorAll(sel).forEach(fn); }

  // Release pointers written by scripts/build_release.py:
  //   latest.json {version, file, sha256}, latest-mac.json {dmg_sha256}, latest-windows.json {sha256, exe_sha256}
  function pointer(name, fn) {
    fetch(new URL(name, root), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) fn(j); })
      .catch(function () {});
  }
  function sha(platform, value) {
    if (!/^[0-9a-f]{64}$/i.test(value || '')) return;
    all('[data-dl-sha="' + platform + '"]', function (el) { el.textContent = value; });
    all('[data-dl-shabox="' + platform + '"]', function (el) { el.hidden = false; });
  }
  pointer('latest.json', function (j) {
    if (!j.version) return;
    all('[data-dl-version]', function (el) {
      el.textContent = String(j.version).split('-')[0];
      var box = el.closest('[data-dl-box]'); if (box) box.hidden = false;
    });
  });
  pointer('latest-mac.json', function (j) { sha('mac', j.dmg_sha256); });
  pointer('latest-windows.json', function (j) { sha('windows', j.exe_sha256); });
  // The IPA is only listed while a build is published.
  if (document.querySelector('[data-dl-ipa]')) {
    all('[data-dl-ipa]', function (el) { el.hidden = true; });
    fetch(new URL('downloads/BroBuddy.ipa', root), { method: 'HEAD' })
      .then(function (r) { if (r.ok) all('[data-dl-ipa]', function (el) { el.hidden = false; }); })
      .catch(function () {});
  }

  function paint() {
    if (!counts) return;
    var lang = (document.documentElement.lang || 'en').slice(0, 2) === 'vi' ? 'vi-VN' : 'en-US';
    var total = 0;
    for (var k in counts) total += counts[k];
    document.querySelectorAll('[data-dl-total]').forEach(function (el) {
      el.textContent = total.toLocaleString(lang);
      var box = el.closest('[data-dl-box]'); if (box) box.hidden = false;
    });
    document.querySelectorAll('[data-dl-count]').forEach(function (el) {
      var n = counts[el.getAttribute('data-dl-count')] || 0;
      el.textContent = n.toLocaleString(lang) + (lang === 'vi-VN' ? ' lượt tải' : n === 1 ? ' download' : ' downloads');
      el.hidden = false;
    });
  }

  fetch(URL_ + '/rest/v1/download_counts?select=platform,total', { headers: H })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (rows) {
      if (!Array.isArray(rows)) return;
      counts = {};
      rows.forEach(function (r) { counts[r.platform] = Number(r.total) || 0; });
      paint();
    })
    .catch(function () {});   // offline or blocked: the page just shows no counter
  document.addEventListener('brobuddy:lang', paint);

  // Bubble phase: the terms gate (capture phase) cancels the first click until the terms
  // are accepted, then starts the download with its own click, which lands here.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download]');
    if (!a || e.defaultPrevented) return;
    var platform = PLATFORM[(a.getAttribute('href') || '').split('/').pop()];
    if (!platform) return;
    fetch(URL_ + '/rest/v1/rpc/record_download', {
      method: 'POST', keepalive: true,
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_platform: platform })
    }).catch(function () {});
    if (counts) { counts[platform] = (counts[platform] || 0) + 1; paint(); }
  });
})();
