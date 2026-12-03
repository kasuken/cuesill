# Implementation plan

The PRD is authoritative. Deliver the MVP in six epics, validating each epic
before starting the next. P1 items are not MVP commitments unless explicitly
promoted by a product decision.

## Epic 1 — Desktop foundation and secure shell

**Status:** Complete.

**Outcome:** a reproducible Tauri v2, React, TypeScript, and Vite application
with a restrained, accessible initial window.

- Establish the repository layout, strict TypeScript settings, shared design
  tokens, and least-privilege Tauri capabilities.
- Configure local lint, format, type-check, tests, Rust checks, and CI.
- Document architecture, development rules, platform assumptions, and the
  implementation sequence.
- Include an original Markdown training example.

**Exit checks:** frontend lint/type-check/tests pass; Rust format/check/Clippy
pass; Windows desktop build succeeds.

## Epic 2 — Local documents and safe Markdown

**Status:** Complete.

**Outcome:** presenters can open, drop, reload, and revisit supported local
documents, with clear handling for invalid, empty, or inaccessible files.

- Implement native file selection and drag/drop for `.md`, `.markdown`, `.txt`.
- Read documents without modifying them; display the filename and support
  reload and up to ten recent paths.
- Render the PRD's Markdown subset with GFM tables/task lists, wrapped code and
  text, no raw HTML, and no automatically loaded remote media.

**Exit checks:** focused file-flow and renderer tests cover supported formats,
failure cases, empty input, unsafe HTML, and remote images.

## Epic 3 — Reading layout and playback engine

**Status:** Complete.

**Outcome:** an adaptive reading area with smooth, predictable scrolling and
position continuity.

- Implement fixed and auto-fit typography, reading guide, colors, and
  window-responsive layout.
- Build a single elapsed-time `requestAnimationFrame` loop with the PRD's
  35 CSS px/s base velocity and bounded frame deltas.
- Support play, pause, resume, restart, manual scroll, jumps, end-stop, progress,
  remaining-time estimate, and reflow/minimize/restore handling.
- Preserve position with a stable block identifier and relative offset.

**Exit checks:** unit tests cover velocity, state transitions, progress,
remaining time, font sizing, and position restoration; component tests cover
reading and playback behavior.

## Epic 4 — Controls, shortcuts, and focus mode

**Status:** Complete.

**Outcome:** all core presentation controls remain usable during a talk.

- Add the right-side speed slider (0.25x–4x), immediate changes, multiplier,
  and reset.
- Add bottom progress and playback controls, keyboard shortcuts, and editable
  control exclusions.
- Integrate configurable global shortcuts with conflict reporting and graceful
  fallback when unsupported.
- Add focus mode without forcing fullscreen; retain speed access and a visible
  exit path.

**Exit checks:** tests cover control actions, local shortcut routing, global
shortcut registration failures, progress seeking, and focus-mode accessibility.

## Epic 5 — Settings and local persistence

**Status:** Complete.

**Outcome:** preferences are immediately applied, validated, and safely restored
after restart.

- Add compact Appearance, Playback, Window, and Keyboard Shortcuts settings.
- Persist versioned appearance, speed, shortcuts, recent paths, and supported
  presentation preferences through the Tauri Store plugin.
- Persist native geometry with the Window State plugin; recover off-screen
  geometry and handle disconnected monitors.
- Default to paused on each launch and provide reset-to-defaults.

**Exit checks:** tests cover settings migration/validation/defaults and
persistence; manually verify restart and display-change recovery.

## Epic 6 — Cross-platform hardening and release

**Status:** Pending.

**Outcome:** tested, documented MVP packages with honest platform limitations.

- Validate window movement, DPI, always-on-top, unfocused playback, global
  shortcuts, monitor disconnect, malformed Markdown, and a two-hour session.
- Exercise Windows 11, macOS, and Linux; include X11 and Wayland where practical.
- Benchmark startup, document loading, scrolling, memory, and installer size;
  document results and gaps against PRD targets.
- Build MSI/NSIS, DMG, AppImage, and DEB artifacts on native CI runners and
  publish versioned GitHub Releases. Add signing/notarization only when
  credentials and platform configuration are available.
- Investigate P1 screen-capture protection only as best-effort, with explicit
  warnings. User-requested heading markers are implemented; other P1 and
  section 15 out-of-scope features remain deferred.

**Exit checks:** all automated checks pass, manual integration results and
known limitations are documented, and claimed release artifacts are available.
