# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-13

### Added
- Quality badge next to the title in the video player header, shown while the controls are visible or playback is paused.
- Resolution classes (4K, 1440p, 1080p, 720p, SD) combined with dynamic range (Dolby Vision, HDR10+, HDR10, HLG, SDR).
- Transcode-aware labels that report the transcoder's output, with a "Converted from …" detail line.
- Dolby Vision fallback detection (shows the HDR10, HDR10+ or HLG base layer when the client can't display Dolby Vision).
- Copy of the badge on Jellyfin Enhanced's pause screen.
- `window.QualityBadgeConfig` options: `showDetail`, `pauseScreen`, `refreshMs`, `pauseOffset`.
- Session matching by title when several tabs in one browser share a device id.

[1.0.0]: https://github.com/SamuelSpringer/jellyfin-quality-badge/releases/tag/v1.0.0
