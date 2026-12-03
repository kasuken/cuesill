# CueSill architecture

## Product and scope

CueSill is an offline-first, single-window desktop teleprompter for people who
present from Markdown. The PRD (`docs/PRD.md`) is the source of truth. This
document describes the current and intended MVP architecture; it does not claim
that every P0 requirement or platform validation is complete. Current progress
is tracked in `docs/IMPLEMENTATION-PLAN.md`.

The MVP must not add a backend, database, account system, cloud service,
telemetry, external API, or AI feature. Imported documents are read-only and
must never be sent off-device or executed.

## System shape

```text
┌──────────────────── Tauri v2 desktop application ────────────────────┐
│                                                                       │
│  React + TypeScript + Vite                                            │
│  ├─ Components: window chrome, reading area, controls, settings       │
│  ├─ Zustand: validated UI and playback preferences                    │
│  ├─ Services: document loading and Tauri plugin adapters               │
│  └─ Pure utilities: scrolling, progress, typography, position math     │
│                  │                                                    │
│                  │ official Tauri v2 APIs and plugins                  │
│                  ▼                                                    │
│  Rust host: window, OS integration, capabilities, plugin registration │
│  Plugins: dialog, fs, store, window-state, global-shortcut             │
└───────────────────────────────────────────────────────────────────────┘
```

There is no application server or custom Rust command in the initial design.
The webview owns rendering and playback; the Rust host exposes only native
capabilities through official Tauri APIs and plugins. Keep native access behind
small frontend service adapters so components do not depend directly on plugin
details.

## Repository boundaries

```text
.github/
  copilot-instructions.md
  workflows/
docs/
  PRD.md
  ARCHITECTURE.md
  IMPLEMENTATION-PLAN.md
examples/
  demo-script.md
src/
  components/{controls,settings,teleprompter,window}/
  hooks/
  services/
  stores/
  types/
  utils/
  App.tsx
  main.tsx
src-tauri/
  capabilities/
  src/
  Cargo.toml
  tauri.conf.json
tests/
```

Keep UI components focused on presentation and user interaction. Put platform
calls in services, reusable lifecycle logic in hooks, serializable application
state in Zustand, and deterministic calculations in pure utilities. Add a
module only when an MVP feature needs it.

## Data flow and state

- **Documents:** the native dialog selects a local `.md`, `.markdown`, or `.txt`
  file; the filesystem plugin reads the selected file as text. Keep the current
  path and contents in memory. Treat the source as read-only and do not log its
  contents.
- **Markdown:** React Markdown with `remark-gfm` renders the supported syntax.
  Do not enable raw HTML. Suppress remote image rendering and do not embed
  external content; links are readable text, not an external-content loader.
- **Playback:** a single `requestAnimationFrame` loop advances a floating-point
  scroll position from elapsed time and the configured pixels-per-second
  velocity. Keep frame updates out of React state. Stop and clean up the loop
  on pause, unmount, end-of-document, minimize, and lifecycle interruptions.
- **Reflow:** preserve the current reading location by stable rendered block ID
  and relative offset. Progress percentage is for display and seeking, not the
  sole source of position restoration.
- **Section navigation:** user-requested heading markers are measured from the
  rendered Markdown and aligned with the reading guide. Recalculate them on
  reflow and group nearby markers to keep each section selectable. Previous and
  next section commands remain deferred P1 work.
- **Preferences:** Zustand holds current UI state; the Tauri Store plugin
  persists versioned, validated local preferences in `settings.json`. Version
  1 stores appearance, playback speed, shortcuts, focus/window preferences,
  and up to ten recent paths—not document contents. Missing, unsupported, or
  malformed values fall back to safe defaults. Start every launch paused.
- **Window geometry:** the Window State plugin owns native size, position, and
  maximized-state persistence; do not duplicate geometry in frontend
  preferences. Restore these fields explicitly after the webview is ready so
  CueSill can check connected monitors and correct stale coordinates. If the
  saved position has no reachable area, move it onto the primary monitor. Do
  not persist visibility, so the app cannot reopen hidden.
- **Appearance:** the compact Settings panel applies theme, system font,
  typography, alignment, colors, padding, auto-fit, and reading-guide
  preferences immediately. Reader colors remain independently configurable
  from the application chrome theme.
- **Native events:** the Global Shortcut plugin handles configured system-wide
  shortcuts. Local keyboard handling must ignore editable controls and native
  dialogs. Always-on-top and other window operations use Tauri's window APIs.

## Security and privacy

- Keep Tauri capabilities least-privilege. Grant document read access only
  through the user-selected-file flow, and configuration access only to the
  application store.
- Use a restrictive Content Security Policy. Do not use remote scripts,
  remote fonts, network calls, raw HTML, or document-content telemetry.
- Markdown code blocks are content, never executable code. Do not load remote
  images or embedded web content automatically.
- Report file errors to users without including document contents in logs.
- Never request administrator privileges.

Review the filesystem plugin's selected-file access behavior against its
supported scope model during document-import implementation. Do not broaden
filesystem permissions to make a picker integration work; use the official
plugin API and document any unavoidable platform differences.

## Initial design system

The initial shell uses CueSill's brand palette and favors a compact,
left-aligned desktop workspace over a dashboard or marketing page.

| Palette / token | Value     | Use                            |
| --------------- | --------- | ------------------------------ |
| Midnight        | `#0F172A` | Window and reading background  |
| Indigo          | `#6366F1` | Application accents and focus  |
| Mint            | `#2DD4BF` | Primary action and reading cue |
| Cloud           | `#F8FAFC` | Primary text                   |
| Reader heading  | `#A5B4FC` | Default reading headings       |
| `surface`       | `#18243B` | Main working surface           |
| `raised`        | `#24314B` | Interactive / elevated surface |
| `muted`         | `#A8B5C8` | Secondary text                 |

Use the system sans-serif stack (no network font dependency), sentence-case
labels, restrained radii, visible keyboard focus, and comfortable reading
spacing. Respect reduced-motion preferences. Keep shared tokens in CSS custom
properties and reuse them rather than introducing component-specific colors.

The initial screen keeps one clear open action and an uncluttered reading area.
Playback and settings controls are added with their functioning MVP behavior,
not shown as inert placeholders.

```text
┌ CueSill · current script ─────────────────────────── Open another ┐
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                                                              │  │
│  │              A clear line of sight starts here.              │  │
│  │       Open a Markdown or text script to start reading.        │  │
│  │                       [ Open a script ]                      │  │
│  │                                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                  Your scripts stay on this device.                 │
└────────────────────────────────────────────────────────────────────┘
```

## Platform notes and decisions

- Tauri v2 is the cross-platform host; Windows 11 x64 is the first validation
  platform, followed by macOS and Linux as native runners and testing become
  available.
- Window placement, always-on-top, global shortcuts, focus behavior, DPI, and
  screen capture are OS/window-manager dependent. Use official APIs, handle
  failures visibly, and document tested platform behavior rather than claiming
  universal guarantees.
- Screen-sharing exclusion is P1 and best-effort only. Do not promise
  invisibility to Teams, Zoom, OBS, or whole-screen capture.
- Linux X11 and Wayland behavior may differ. Verify both where practical before
  claiming support.
- Production signing and macOS notarization require platform credentials and
  are not implied by a successful CI build.
- Performance and installer-size figures in the PRD are targets to benchmark,
  not guarantees made by this foundation.

No product requirement has been intentionally removed. P1 functionality is
tracked outside the initial foundation and must not be presented as complete.
