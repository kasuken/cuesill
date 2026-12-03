<div align="center">
  <img src="public/branding/cuesill-logo.png" alt="CueSill logo" width="148" />

# CueSill

**Keep your eyes on the room, not your notes.**

A lightweight, Markdown-first desktop teleprompter for talks, training, and live demos.

[![CI](https://github.com/kasuken/cuesill/actions/workflows/ci.yml/badge.svg)](https://github.com/kasuken/cuesill/actions/workflows/ci.yml)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
</div>

---

> **Early preview:** CueSill includes local script reading, adjustable
> continuous playback, adaptive typography, keyboard controls, configurable
> global shortcuts, configurable appearance, local preference persistence, and
> focus mode. Broad platform validation is still in progress; do not rely on it
> for a production presentation yet.

## Why CueSill?

Your notes should help you stay present—not pull you away from the people
watching. CueSill is being built as a small, native desktop reading window for
presenters who already write in Markdown. It runs locally, opens quickly, and
keeps the script readable beside the application you are presenting.

## See CueSill

The reading window keeps the script, playback controls, and speed slider together.

![CueSill reading the sample Markdown script, with playback and speed controls](docs/images/reader.png)

The Settings panel keeps appearance controls close at hand.

![CueSill's Settings panel showing font and color options](docs/images/settings.png)

Screenshots show the application interface in a browser preview; native window
decorations vary by platform.

## What works today

- **Open local scripts** in `.md`, `.markdown`, or `.txt` format with the native
  file picker, or drop one script onto the window.
- **Read formatted Markdown** with headings, paragraphs, emphasis, lists, task
  lists, quotes, code, tables, and horizontal rules.
- **Control continuous scrolling** with play, pause, restart, viewport-sized
  jumps, a 0.25x–4x speed slider, and a seekable progress bar with a remaining
  time estimate.
- **Jump to a section** using Markdown heading markers along the progress bar.
  Nearby headings are grouped so each remains selectable.
- **Tune the reading area** with auto-fit or fixed base typography and an
  optional stationary reading guide, system font choices, text alignment,
  colors, line height, letter spacing, and adjustable padding. Resizing and
  appearance changes preserve the current reading location where possible.
- **Personalize CueSill** from the compact Settings panel. Preferences are
  versioned and stored locally; scripts remain paused when the app starts.
- **Restore your workspace** with saved window size and position, automatic
  recovery when a display is disconnected, always-on-top preference, and up
  to ten recent script paths across sessions.
- **Present with less chrome** using focus mode, with the speed slider
  remaining available and playback controls revealed when the pointer enters.
- **Use keyboard controls** for playback, speed, jumps, font size, opening
  scripts, focus mode, and always-on-top. System-wide play, speed, and
  show/hide shortcuts can be reassigned from Settings.
- **Reload or revisit a script** from the recent list, including after
  restarting CueSill.
- **Keep content on-device.** Files are read without modifying them; raw HTML
  does not execute, links remain readable text, and remote images are not
  loaded.
- **Use it offline.** The app has no service, account, analytics, or external
  content dependency.

The MVP is still being completed. See the
[six-epic implementation plan](docs/IMPLEMENTATION-PLAN.md) for current status
and remaining work.

## Get CueSill

Download the Windows MSI or NSIS installer from
[GitHub Releases](https://github.com/kasuken/cuesill/releases). Releases are
early previews while the MVP is being completed.

Windows 11 x64 is the first development target. macOS and Linux support is in
progress; their desktop behavior has not yet been manually validated. Window
placement, always-on-top, shortcuts, monitor scaling, and capture behavior can
differ by operating system and desktop environment.

## Run from source

### Requirements

- Node.js 22 and npm
- Rust stable
- The native build prerequisites for
  [Tauri v2](https://v2.tauri.app/start/prerequisites/)

### Start the desktop app

```sh
npm ci
npm run tauri -- dev
```

### Build installers

```sh
npm run tauri -- build
```

Tauri writes native bundles beneath `src-tauri/target/release/bundle/`. Build
packages on their target operating system; Windows signing and macOS
notarization are not configured.

## Use the reading window

Open or drop a Markdown or text script, then press **Start scrolling**. Adjust
the speed from the vertical slider, pause when needed, or jump through the
script with the transport buttons. The progress slider seeks to any point, and
the remaining-time estimate follows the current speed. Select a heading marker
above the progress bar to jump to that section; grouped markers open a list.
Use the reading
toolbar for quick typography and reading-guide controls; open **Settings** for
the full appearance, playback, window, and keyboard-shortcut preferences.
Press **Ctrl/Cmd+F** to enter focus mode; **Escape** exits it.

CueSill saves preferences on the device, including appearance, speed,
shortcuts, recent script paths, and focus/window preferences. The native
window-state plugin restores size and position; if a saved position is no
longer reachable on a connected display, CueSill moves the window back into
view. Playback always starts paused.

## Development checks

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --all-features -- -D warnings
```

GitHub Actions runs frontend checks and native desktop builds on Windows,
macOS, and Linux runners. A successful build is not a substitute for the
multi-monitor, mixed-DPI, unfocused-playback, and long-session integration
tests listed in the [PRD](docs/PRD.md).

## Product principles

- Markdown is the primary document format.
- Original scripts stay read-only.
- All functionality is local and designed to work offline.
- Native features use Tauri APIs and plugins rather than a separate backend.
- No account, cloud sync, database, telemetry, or AI features.

## Project map

| File                                                         | Purpose                                           |
| ------------------------------------------------------------ | ------------------------------------------------- |
| [`docs/PRD.md`](docs/PRD.md)                                 | Product requirements and acceptance criteria      |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)               | System boundaries, security, and design decisions |
| [`docs/IMPLEMENTATION-PLAN.md`](docs/IMPLEMENTATION-PLAN.md) | Six epics and their exit checks                   |
| [`examples/demo-script.md`](examples/demo-script.md)         | Sample presenter script                           |

## Contributing

CueSill is being built to stay intentionally small. Before adding a dependency
or feature, check the PRD and implementation plan. Focus contributions on an
MVP requirement, include a focused test, and document platform-specific
behavior instead of assuming it is universal.

## License

The PRD proposes MIT, but the project has not adopted a license yet. Until a
license is added, all rights remain reserved.
