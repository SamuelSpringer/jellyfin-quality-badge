/*!
 * Jellyfin Quality Badge v1.0.0
 * Shows the quality that is actually reaching your screen (e.g. "4K HDR10",
 * "4K Dolby Vision", "1080p SDR") in the top-left of the Jellyfin video player,
 * whenever the player controls are visible or playback is paused.
 *
 * Install with the JavaScript Injector plugin. No server changes are required.
 * License: MIT
 */
(function () {
  'use strict';

  if (window.__jellyfinQualityBadgeLoaded) return;
  window.__jellyfinQualityBadgeLoaded = true;

  /* --------------------------------------------------------------------------
   * Settings. Override any of these before this script runs, e.g. in another
   * JavaScript Injector entry:  window.QualityBadgeConfig = { showDetail: false };
   * ------------------------------------------------------------------------ */
  var CONFIG = Object.assign({
    showDetail: true,      // second, smaller line: "Direct play", "Converted from 4K HDR10", ...
    pauseScreen: true,     // also show on Jellyfin Enhanced's pause screen, if present
    refreshMs: 5000,       // how often to re-check the stream while the player is open
    pauseOffset: { top: 78, left: 76 } // px, position on the pause screen (beside its back arrow)
  }, window.QualityBadgeConfig || {});

  var BADGE_ID = 'jqbBadge';
  var PAUSE_ID = 'jqbBadgePause';
  var STYLE_ID = 'jqbStyle';
  var state = { label: null, detail: null, fetching: false, last: 0 };

  function api() { return window.ApiClient; }

  /* ---------- labels ---------- */

  function resLabel(w, h) {
    w = w || 0; h = h || 0;
    if (w >= 3200 || h >= 2000) return '4K';
    if (w >= 2400 || h >= 1400) return '1440p';
    if (w >= 1800 || h >= 1000) return '1080p';
    if (w >= 1200 || h >= 700) return '720p';
    if (w > 0 || h > 0) return 'SD';
    return '';
  }

  function rangeLabel(t) {
    switch (t) {
      case 'SDR': return 'SDR';
      case 'HDR10': return 'HDR10';
      case 'HDR10Plus': return 'HDR10+';
      case 'HLG': return 'HLG';
      case 'DOVI':
      case 'DOVIWithHDR10':
      case 'DOVIWithHDR10Plus':
      case 'DOVIWithHLG':
      case 'DOVIWithSDR':
        return 'Dolby Vision';
      default: return t ? 'HDR' : '';
    }
  }

  // The layer a client shows when it cannot display Dolby Vision itself.
  function fallbackRange(t) {
    switch (t) {
      case 'DOVIWithHDR10': return 'HDR10';
      case 'DOVIWithHDR10Plus': return 'HDR10Plus';
      case 'DOVIWithHLG': return 'HLG';
      case 'DOVIWithSDR': return 'SDR';
      default: return null;
    }
  }

  // Turns a Jellyfin session into { label, detail }.
  function describe(session) {
    var item = session.NowPlayingItem || {};
    var v = (item.MediaStreams || []).filter(function (m) { return m.Type === 'Video'; })[0] || {};
    var srcRes = resLabel(v.Width, v.Height);
    var srcType = v.VideoRangeType || (v.VideoRange === 'HDR' ? 'HDR10' : 'SDR');
    var srcRange = rangeLabel(srcType);
    var ti = session.TranscodingInfo;
    var reasons = (ti && ti.TranscodeReasons) || [];
    var rangeUnsupported = reasons.indexOf('VideoRangeTypeNotSupported') >= 0;

    // Video stream is sent untouched (direct play, or direct stream with only audio/container changed).
    if (!ti || ti.IsVideoDirect) {
      var shown = srcRange;
      if (rangeUnsupported && fallbackRange(srcType)) shown = rangeLabel(fallbackRange(srcType));
      var d = 'Direct play';
      if (shown !== srcRange) d = 'Direct · file is ' + srcRange;
      else if (ti && !ti.IsAudioDirect) d = 'Direct video · audio converted';
      return { label: (srcRes + ' ' + shown).trim(), detail: d };
    }

    // Video is being transcoded: report what comes out of the transcoder.
    var outRes = resLabel(ti.Width, ti.Height) || srcRes;
    var srcIsHdr = srcType !== 'SDR';
    var outHdr = srcIsHdr && !rangeUnsupported && (ti.VideoCodec || '').toLowerCase() !== 'h264';
    var outRange = outHdr ? (fallbackRange(srcType) ? rangeLabel(fallbackRange(srcType)) : srcRange) : 'SDR';
    return {
      label: (outRes + ' ' + outRange).trim(),
      detail: 'Converted from ' + (srcRes + ' ' + srcRange).trim()
    };
  }

  // Last resort when the Sessions API is unavailable: the decoded frame size.
  function fromVideoElement() {
    var vid = document.querySelector('.videoPlayerContainer video, video.htmlvideoplayer, video');
    if (!vid || !vid.videoWidth) return null;
    return { label: resLabel(vid.videoWidth, vid.videoHeight), detail: '' };
  }

  /* ---------- data ---------- */

  function refresh() {
    var a = api();
    if (!a || state.fetching) return;
    state.fetching = true;
    a.getJSON(a.getUrl('Sessions', { deviceId: a.deviceId() })).then(function (list) {
      var playing = (list || []).filter(function (x) { return x.NowPlayingItem; });
      // Tabs in the same browser share a device id: prefer the session whose
      // item matches the title shown in this player.
      var t = ((findTitle() || {}).textContent || document.title || '').toLowerCase();
      var s = playing.filter(function (x) {
        var n = x.NowPlayingItem;
        return [n.Name, n.SeriesName].some(function (v) { return v && t.indexOf(String(v).toLowerCase()) >= 0; });
      })[0] || playing[0];
      var d = s ? describe(s) : fromVideoElement();
      if (d) { state.label = d.label; state.detail = d.detail; }
    }).catch(function () {
      var d = fromVideoElement();
      if (d) { state.label = d.label; state.detail = d.detail; }
    }).then(function () {
      state.fetching = false;
      state.last = Date.now();
      render();
    });
  }

  /* ---------- rendering ---------- */

  // Title in the player's top bar: the React (MUI) header used by current
  // Jellyfin Web, with the legacy header as a fallback.
  function findTitle() {
    var cands = [
      document.querySelector('#reactRoot .skinHeader .MuiToolbar-root > p.MuiTypography-root'),
      document.querySelector('#reactRoot .skinHeader .MuiToolbar-root p.MuiTypography-root'),
      document.querySelector('.skinHeader .pageTitle')
    ];
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c && c.id !== BADGE_ID && c.getBoundingClientRect().width > 0) return c;
    }
    return cands[0] || cands[2] || null;
  }

  function onPlayer() {
    return !!document.querySelector('#videoOsdPage:not(.hide)') && !!document.querySelector('video');
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var chip = '{font-weight:700;font-size:.8em;letter-spacing:.04em;padding:.18em .55em;border-radius:.35em;' +
      'background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.35)}';
    var hdr = '{background:linear-gradient(90deg,rgba(255,196,0,.28),rgba(255,64,129,.28));border-color:rgba(255,210,120,.7)}';
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      '#' + BADGE_ID + '{display:inline-flex;align-items:center;gap:.5em;margin-left:.9em;vertical-align:middle;white-space:nowrap}' +
      '#' + BADGE_ID + ' .jqb-main' + chip +
      '#' + BADGE_ID + '.jqb-hdr .jqb-main' + hdr +
      '#' + BADGE_ID + ' .jqb-detail{font-size:.68em;opacity:.75}' +
      '#' + PAUSE_ID + '{position:absolute;top:' + CONFIG.pauseOffset.top + 'px;left:' + CONFIG.pauseOffset.left + 'px;' +
      'transform:translateY(-50%);z-index:50;font-size:1.25em;color:#fff;margin:0;pointer-events:none;' +
      'text-shadow:0 1px 3px rgba(0,0,0,.6);display:inline-flex;align-items:center;gap:.5em;white-space:nowrap}' +
      '#' + PAUSE_ID + ' .jqb-main' + chip +
      '#' + PAUSE_ID + '.jqb-hdr .jqb-main' + hdr +
      '#' + PAUSE_ID + ' .jqb-detail{font-size:.68em;opacity:.8}';
    document.head.appendChild(st);
  }

  function makeBadge(tag, id) {
    var el = document.createElement(tag);
    el.id = id;
    el.setAttribute('aria-label', 'Playback quality');
    el.innerHTML = '<span class="jqb-main"></span><span class="jqb-detail"></span>';
    return el;
  }

  function fill(el) {
    el.querySelector('.jqb-main').textContent = state.label;
    var det = el.querySelector('.jqb-detail');
    det.textContent = CONFIG.showDetail ? (state.detail || '') : '';
    det.style.display = CONFIG.showDetail && state.detail ? '' : 'none';
    el.classList.toggle('jqb-hdr', !/SDR$/.test(state.label));
  }

  function render() {
    var existing = document.getElementById(BADGE_ID);
    if (!onPlayer() || !state.label) { if (existing && !onPlayer()) existing.remove(); return; }
    ensureStyle();
    var title = findTitle();
    if (title) {
      var b = existing;
      if (!b || b.previousElementSibling !== title) {
        if (b) b.remove();
        b = makeBadge('span', BADGE_ID);
        title.insertAdjacentElement('afterend', b);
      }
      fill(b);
    }
    renderPause();
  }

  // Jellyfin Enhanced's pause screen covers the player; show a copy on it.
  function renderPause() {
    var ov = CONFIG.pauseScreen && document.getElementById('pause-screen-overlay');
    var p = document.getElementById(PAUSE_ID);
    if (!ov || !state.label) { if (p) p.remove(); return; }
    if (!p || p.parentElement !== ov) {
      if (p) p.remove();
      p = makeBadge('div', PAUSE_ID);
      ov.appendChild(p);
    }
    fill(p);
  }

  function clear() {
    state.label = null;
    state.detail = null;
    var b = document.getElementById(BADGE_ID); if (b) b.remove();
    var p = document.getElementById(PAUSE_ID); if (p) p.remove();
  }

  setInterval(function () {
    if (!onPlayer()) { if (state.label) clear(); return; }
    // Quality can change mid-stream (seek, bitrate change, new transcode).
    if (Date.now() - state.last > CONFIG.refreshMs) refresh(); else render();
  }, 1000);
})();
