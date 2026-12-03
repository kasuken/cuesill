# Changelog

All notable CueSill changes are documented here. This project follows
[Semantic Versioning](https://semver.org/) and
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.6.0] - 2026-12-03

### Added

- **Section markers** — jump to Markdown headings from the progress bar.
  Nearby headings are grouped so each remains accessible.

---

## [0.5.3] - 2026-12-03

### Added

- **README screenshots** — see the reading window and appearance settings
  before installing CueSill.

---

## [0.5.2] - 2026-12-03

### Fixed

- **Slow scrolling** — playback now advances reliably below 1x and on
  high-refresh-rate displays instead of losing fractional movement.

---

## [0.5.1] - 2026-12-03

### Fixed

- **Invisible scripts** — keep the reader within the window so loaded content
  and playback controls remain visible instead of expanding off-screen.

---

## [0.5.0] - 2026-12-03

### Added

- **Personalized reading settings** — adjust theme, system font, size, weight,
  line height, letter spacing, alignment, colors, padding, auto-fit, and the
  reading guide from one compact panel.
- **Saved local preferences** — CueSill remembers appearance, playback speed,
  global shortcuts, recent scripts, focus mode, and always-on-top preference;
  playback starts paused after each launch.
- **Window recovery** — restore window size, position, and maximized state, and
  move an off-screen window back onto a connected display.
- **Reset to defaults** — restore the default preferences and clear recent
  script paths.

### Changed

- **Settings organization** — group appearance, playback, window, and global
  shortcut controls in the title-bar Settings panel.
- **Typography continuity** — preserve the reading location when appearance
  settings change.

### Fixed

- **Focus mode toolbar** — the reading toolbar now hides correctly when focus
  mode is enabled.

---

## [0.4.0] - 2026-12-03

### Added

- **Presentation keyboard controls** — use the documented shortcuts for
  playback, speed, jumps, typography, opening scripts, focus mode, and
  always-on-top.
- **Configurable system-wide shortcuts** — reassign play/pause, speed, and
  show/hide shortcuts, with conflict reporting and local-control fallback.
- **Focus mode and window control** — hide the surrounding interface while
  keeping the speed slider and a clear exit path available; toggle
  always-on-top from the title bar.

## [0.3.0] - 2026-12-03

### Added

- **Continuous reading playback** — start, pause, resume, restart, jump through
  the script, and seek with a progress slider.
- **Reading speed and time estimate** — adjust scrolling from 0.25x to 4x and
  see progress and estimated remaining time.
- **Adaptive reading layout** — use auto-fit or fixed base typography, toggle
  the reading guide, and preserve the current reading location through reflow.

### Changed

- **Responsive reading controls** — fit typography and playback controls to
  the desktop window while keeping the speed slider beside the reading area.

## [0.2.0] - 2026-12-03

### Added

- **Local script workflows** — open Markdown and plain-text files, drop a
  single script into the window, reload it, and revisit recent scripts during
  the current session.
- **Safe Markdown reading** — render common Markdown and GFM content without
  executing raw HTML or fetching remote images.
- **CueSill desktop foundation** — establish the Tauri v2 app, accessible
  dark reading shell, sample training script, automated checks, and
  cross-platform CI build configuration.

### Changed

- **CueSill visual identity** — apply the Midnight, Indigo, Mint, and Cloud
  palette and the supplied logo to the application window and native icons.

[0.6.0]: https://github.com/kasuken/cuesill/releases/tag/v0.6.0
[0.5.3]: https://github.com/kasuken/cuesill/releases/tag/v0.5.3
[0.5.2]: https://github.com/kasuken/cuesill/releases/tag/v0.5.2
[0.5.1]: https://github.com/kasuken/cuesill/releases/tag/v0.5.1
[0.5.0]: https://github.com/kasuken/cuesill/releases/tag/v0.5.0
[0.4.0]: https://github.com/kasuken/cuesill/releases/tag/v0.4.0
[0.3.0]: https://github.com/kasuken/cuesill/releases/tag/v0.3.0
[0.2.0]: https://github.com/kasuken/cuesill/releases/tag/v0.2.0
