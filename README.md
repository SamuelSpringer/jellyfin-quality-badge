<h1 align="center">Jellyfin Quality Badge</h1>

<p align="center">
  <b>See exactly what quality is reaching your screen: 4K Dolby Vision, 4K HDR10, 1080p SDR and more, right in the Jellyfin player.</b>
</p>

<p align="center">
  <img alt="Jellyfin Version" src="https://img.shields.io/badge/Jellyfin-12.x%20tested-00a4dc?logo=jellyfin&logoColor=white">
  <img alt="Requires" src="https://img.shields.io/badge/requires-JavaScript%20Injector-7b5cff">
  <img alt="Type" src="https://img.shields.io/badge/type-web%20client%20script-555">
  <img alt="License" src="https://img.shields.io/github/license/SamuelSpringer/jellyfin-quality-badge">
  <img alt="Release" src="https://img.shields.io/github/v/release/SamuelSpringer/jellyfin-quality-badge?include_prereleases">
</p>

<p align="center">
  <img src="docs/preview.png" alt="Quality badge next to the title in the Jellyfin video player, with example labels" width="900">
</p>

---

## Overview

Jellyfin's player doesn't tell you, at a glance, whether you are watching the original 4K HDR file or a 1080p SDR transcode. The usual answer is digging through *Playback Info*.

**Quality Badge** adds a small label next to the title in the top-left of the video player. It appears whenever the player controls are showing or playback is paused, and hides with them. It reports what is **actually being delivered**, not just what the file is:

- If the server is transcoding, you see the transcoder's **output** (for example `1080p SDR`) along with what it was converted from (`Converted from 4K HDR10`).
- If your browser can't display Dolby Vision, you see the layer you are really getting (`4K HDR10+ · Direct · file is Dolby Vision`).

It is a single JavaScript file. Nothing is installed on the server and no server settings change.

## ✨ Features

- **Resolution and dynamic range in one label:** `4K`, `1440p`, `1080p`, `720p`, `SD` combined with `Dolby Vision`, `HDR10+`, `HDR10`, `HLG` or `SDR`.
- **Transcode-aware:** shows the output of the transcode, not the source file.
- **Dolby Vision fallback detection:** tells you when the client is showing the HDR10, HDR10+ or HLG base layer of a Dolby Vision file.
- **Detail line:** `Direct play`, `Direct video · audio converted`, `Converted from 4K HDR10`, … (can be turned off).
- **HDR highlight:** HDR and Dolby Vision labels get a warm gold-to-pink tint; SDR stays neutral.
- **Live:** re-checks every few seconds, so a mid-stream change (bitrate switch, new transcode) shows up.
- **Pause screen support:** also appears on the [Jellyfin Enhanced](https://github.com/n00bcodr/Jellyfin-Enhanced) pause screen, if you use it.
- **Theme friendly:** sits inside the player's own header, so it inherits your theme's font. Tested with the Jellyfish theme.

## 📋 Requirements

| Requirement | Notes |
| --- | --- |
| Jellyfin server | Tested on **12.4.0** (current web client with the React/MUI player header). The script also looks for the older header, but older releases are untested. |
| [JavaScript Injector](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector) plugin | Tested with **4.2.0.0**. Used to load the script into the web client. |
| A client that uses Jellyfin Web | Browsers and **Jellyfin Media Player** (desktop). Native apps (Android TV, Roku, Swiftfin, Fire TV, …) don't run web scripts, so they won't show the badge. |

## 📦 Installation

1. **Install JavaScript Injector**, if you don't have it yet. Follow the instructions in the [JavaScript Injector README](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector#installation). They list the plugin repository URL to add for your Jellyfin version.
2. Open **Dashboard → Plugins → JavaScript Injector**.
3. Click **Add Script** and name it `Quality Badge`.
4. Paste the contents of [`quality-badge.js`](quality-badge.js) into the script box.
5. Make sure the script is **Enabled** and **Requires authentication** is ticked (the badge needs a signed-in user).
6. **Save**, then reload Jellyfin in your browser (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> clears the cached page).

Start any video and move the mouse: the badge appears next to the title.

### Updating

Replace the script's contents with the latest [`quality-badge.js`](quality-badge.js) and save. See the [CHANGELOG](CHANGELOG.md) for what changed.

### Uninstalling

Delete (or disable) the script in JavaScript Injector and reload the page.

## ⚙️ Configuration

The defaults work for most setups. To change them, add a **second** script in JavaScript Injector, placed *above* Quality Badge in the list, containing:

```js
window.QualityBadgeConfig = {
  showDetail: true,                   // second, smaller line ("Direct play", "Converted from …")
  pauseScreen: true,                  // also show on Jellyfin Enhanced's pause screen
  refreshMs: 5000,                    // how often to re-check while the player is open (ms)
  pauseOffset: { top: 78, left: 76 }  // position on the pause screen, in px
};
```

Only include the settings you want to change. Anything left out keeps its default.

## 🔍 Reading the badge

| Badge | Detail line | Meaning |
| --- | --- | --- |
| `4K Dolby Vision` | Direct play | The original Dolby Vision file is played untouched. |
| `4K HDR10+` | Direct · file is Dolby Vision | The file is Dolby Vision, but this client shows its HDR10+ base layer. |
| `4K HDR10` | Direct video · audio converted | Video is untouched; only the audio is being converted (common with TrueHD/DTS on browsers). |
| `4K SDR` | Direct play | The file itself is 4K SDR. |
| `1080p SDR` | Converted from 4K HDR10 | The server is transcoding: 4K HDR10 in, 1080p SDR out (tone-mapped). |
| `720p SDR` | Converted from 1080p SDR | Transcoding to a lower resolution, usually because of a bitrate limit. |

Labels are **resolution-class** based: a 3840×1608 scope film is still `4K`, and a 1920×800 film is `1080p`.

## 🛠️ How it works

```
 ┌──────────── Jellyfin Web (your browser) ─────────────┐
 │                                                      │
 │  video player open? ──yes──► GET /Sessions?deviceId  │──► Jellyfin server
 │        │                         │                   │
 │        │              NowPlayingItem.MediaStreams    │  (source: size, VideoRangeType)
 │        │              TranscodingInfo                │  (output: size, codec, reasons)
 │        │                         ▼                   │
 │        │                 describe() → label + detail │
 │        ▼                         ▼                   │
 │  player header title ◄── badge inserted after title  │
 │  pause screen overlay ◄─ copy of badge (optional)    │
 └──────────────────────────────────────────────────────┘
```

1. **Detecting the player.** Once a second, the script checks whether the video OSD page (`#videoOsdPage`) is visible and a `<video>` element exists. When you leave the player, it removes everything it added.
2. **Finding your session.** Every `refreshMs` it calls `GET /Sessions?deviceId=<this browser's device id>`. Browser tabs in the same profile share one device id, so if several sessions are playing, it picks the one whose item name or series name matches the title shown in this player.
3. **Describing the stream** (`describe()`):
   - **Source:** the first video stream of `NowPlayingItem.MediaStreams`. `Width`/`Height` give the resolution class; `VideoRangeType` (`SDR`, `HDR10`, `HDR10Plus`, `HLG`, `DOVI`, `DOVIWithHDR10`, …) gives the range.
   - **Direct video** (`TranscodingInfo` missing, or `IsVideoDirect: true`): the label is the source. If `TranscodeReasons` contains `VideoRangeTypeNotSupported` and the file is Dolby Vision with a fallback layer, the label shows that layer (`DOVIWithHDR10Plus` → `HDR10+`) and the detail line says `file is Dolby Vision`.
   - **Transcoding** (`IsVideoDirect: false`): the resolution comes from `TranscodingInfo.Width`/`Height`. The output is treated as HDR only if the source is HDR, the range type is supported, and the output codec isn't H.264. Otherwise it is reported as `SDR` (tone-mapped).
   - **Fallback:** if the Sessions request fails, the resolution of the decoded `<video>` frame (`videoWidth`/`videoHeight`) is shown on its own.
4. **Rendering.** The badge is inserted right after the title element in the player header: the React/MUI toolbar title in current Jellyfin Web, or the legacy `.pageTitle`. Because it lives inside the header, it fades in and out with the player controls. If Jellyfin Enhanced's `#pause-screen-overlay` is present, a copy is placed on it, next to its back arrow.
5. **Styling** is injected once as a `<style id="jqbStyle">` block. All element ids are prefixed `jqb` so they won't clash with your theme or other scripts.

**Footprint:** one lightweight API request every 5 seconds, and only while the player is open. No external requests, no storage, no tracking.

## ⚠️ Known limitations

- **Web clients only.** Native apps don't load JavaScript Injector scripts.
- **The output range during transcoding is inferred.** Jellyfin doesn't report the transcoder's output range directly. The rule (HDR kept only for non-H.264 output when the range is supported) matches Jellyfin's default tone-mapping behaviour, but unusual hardware-acceleration setups could differ.
- **Sessions permissions.** Development and testing were done on an administrator account. If a user's Sessions request is refused, the badge falls back to resolution only (no range).
- **Same browser, two videos.** If two tabs play the same title at once, they can't be told apart and both show the first session's quality.
- **Header changes.** A future Jellyfin Web release that restructures the player header may need an update to `findTitle()`.

## ❓ Troubleshooting

<details>
<summary><b>The badge never appears</b></summary>

- Hard-reload the page (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>) after saving the script.
- Check that the script is **Enabled** in JavaScript Injector.
- Open the browser console (<kbd>F12</kbd>) and run `window.__jellyfinQualityBadgeLoaded`. If it is `undefined`, the script isn't being loaded.
- Move the mouse over the video: the badge only shows while the controls (or the pause screen) are visible.
</details>

<details>
<summary><b>It shows the wrong video's quality</b></summary>

This happens when two tabs of the same browser are playing at once (they share one device id). Close the other tab, or play from different browsers or profiles.
</details>

<details>
<summary><b>It says "1080p SDR · Converted from 4K HDR10", but I expected 4K</b></summary>

The badge is telling you the server is transcoding. Open **Playback Info** to see Jellyfin's reason (bitrate limit, unsupported codec, subtitles being burned in, …), then adjust the quality setting in the player or your client's codec support.
</details>

## 🤝 Contributing

Issues and pull requests are welcome. When reporting a wrong label, please include:

- Your Jellyfin version and client (browser or Jellyfin Media Player, and version).
- What the badge showed, and what **Playback Info** says (video codec, range, transcode reasons).

## 📄 License

[MIT](LICENSE) © 2026 SamuelSpringer

## 🙏 Acknowledgements

- [Jellyfin](https://jellyfin.org), the free software media system.
- [JavaScript Injector](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector) and [Jellyfin Enhanced](https://github.com/n00bcodr/Jellyfin-Enhanced) by n00bcodr.
- Preview artwork is an illustration. *Big Buck Bunny* is © Blender Foundation (CC BY 3.0) and is used as a sample title only.

<p align="center"><sub>Not affiliated with the Jellyfin project.</sub></p>
