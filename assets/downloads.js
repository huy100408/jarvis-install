// Download counter. Totals live in Supabase (public.download_counts); a download is
// recorded only when it really starts, i.e. after the terms gate let the click through.
// The publishable key is public by design: it can only read the totals and call record_download.
(function () {
  'use strict';
  var URL_ = 'https://okltmpxuhjkdfudnoiis.supabase.co', KEY = 'sb_publishable_092FdlsfnmdUpdKMlalydQ_kfIjr4U8';
  var H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  var PLATFORM = { 'Jarvis.dmg': 'mac', 'Jarvis-Setup.exe': 'windows', 'Install-Jarvis.cmd': 'windows_cmd', 'Jarvis.ipa': 'ios' };
  var lang = (document.documentElement.lang || 'en').slice(0, 2) === 'vi' ? 'vi-VN' : 'en-US';
  var counts = null;

  function paint() {
    if (!counts) return;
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
