# CueSill - Product Requirements Document

| Property         | Value                  |
| ---------------- | ---------------------- |
| Version          | 0.1.0                  |
| Status           | Draft                  |
| Date             | 2026-12-03             |
| Product          | CueSill                |
| Target release   | MVP                    |
| Application type | Cross-platform desktop |
| License          | MIT (proposed)         |

## 1. Product vision

CueSill is a lightweight, Markdown-first desktop teleprompter designed for
people who deliver remote training, presentations, technical demonstrations,
webinars and recorded content.

The application allows users to load a Markdown document, display it in a
customizable floating window and automatically scroll through the content at a
configurable speed.

CueSill prioritizes simplicity, privacy, readability and ease of use.

## 2. Problem statement

Presenters frequently need to read notes while simultaneously interacting with
applications such as Microsoft Teams, Zoom, PowerPoint, Visual Studio Code or a
web browser.

Traditional teleprompter applications often focus on video production, require
additional configuration or introduce unnecessary features.

Technical presenters also commonly maintain their training materials in
Markdown files.

CueSill provides a dedicated reading experience without requiring users to
change their existing workflow.

## 3. Target users

- Technical trainers
- Software developers delivering demonstrations
- Conference speakers
- Remote educators
- Webinar hosts
- Content creators
- Online course instructors
- Professionals attending virtual meetings

## 4. Product principles

1. Open a document and start presenting immediately.
2. Markdown is the primary document format.
3. Reading controls must remain accessible during presentations.
4. All functionality must work offline.
5. No account, subscription or cloud service is required.
6. The application must remain lightweight.
7. Avoid unnecessary features and dependencies.
8. Do not modify original Markdown documents.

## 5. Functional requirements

### FR-001: Document import

Priority: P0

The application must support:

- Opening local `.md` and `.markdown` files.
- Opening plain text `.txt` files.
- Native operating system file picker.
- Dragging and dropping files into the application.
- Reloading the current document.
- Displaying the current document filename.
- Remembering up to 10 recently opened documents.

Documents must be opened in read-only mode.

Invalid, empty or inaccessible files must produce a user-friendly message.

### FR-002: Markdown rendering

Priority: P0

The application must render Markdown as formatted content rather than displaying
raw Markdown syntax.

Supported elements:

- Headings
- Paragraphs
- Bold and italic text
- Ordered and unordered lists
- Task lists
- Blockquotes
- Inline code
- Fenced code blocks
- Tables
- Horizontal separators
- Links as readable text

Long text and code lines must wrap within the available reading area.

Raw HTML must not execute. Remote images and embedded external content must not
load automatically.

Complex Markdown extensions, Mermaid diagrams and LaTeX are outside the MVP
scope.

### FR-003: Automatic scrolling

Priority: P0

The application must provide continuous, smooth vertical scrolling.

Required controls:

- Play
- Pause
- Resume
- Restart
- Jump backward
- Jump forward
- Manual scrolling

Scrolling must continue while another application has focus, subject to
operating system limitations.

The application must automatically stop at the end of the document.

Opening another document must reset the playback state.

### FR-004: Speed control

Priority: P0

A vertical speed slider must be permanently accessible on the right side of the
reading window in standard mode.

Requirements:

- Moving the slider upward increases speed.
- Moving it downward decreases speed.
- Changes take effect immediately.
- Display the current speed multiplier.
- Support a speed range from 0.25x to 4.0x.
- Default speed: 1.0x.
- Default base velocity: 35 CSS pixels per second.
- Provide a reset-to-default action.
- Persist the preferred speed between sessions.

Speed must be independent of display refresh rate.

### FR-005: Floating window

Priority: P0

The teleprompter must be implemented as a native, movable and resizable desktop
window.

Required capabilities:

- Move the window between connected monitors.
- Resize horizontally and vertically.
- Enable or disable always-on-top mode.
- Maximize and restore the window.
- Remember the previous size and position.
- Support different monitor resolutions and DPI scaling.
- Restore the window to a visible area if a monitor is disconnected.

Suggested minimum window size: 320 x 180 logical pixels.

Suggested initial window size: 600 x 500 logical pixels.

Always-on-top mode should be enabled by default.

Platform-specific limitations must be handled gracefully.

### FR-006: Adaptive typography

Priority: P0

The reading area must adapt to the current window dimensions.

Two typography modes must be available:

**Fixed font size**

The selected font size remains unchanged when resizing the window. Text wraps
automatically.

**Auto-fit font size**

The effective font size adjusts based on the available reading width.

Suggested calculation:

```text
effectiveSize = clamp(baseFontSize * readingWidth / 600, minFontSize, maxFontSize)
```

Suggested defaults:

- Base font size: 32 px
- Minimum auto-fit font size: 16 px
- Maximum auto-fit font size: 96 px
- Auto-fit enabled by default

The complete document must not be scaled to fit vertically. Vertical overflow
is handled through scrolling.

Resizing the window or changing typography must preserve the current reading
location as closely as possible.

### FR-007: Appearance settings

Priority: P0

Users must be able to configure:

| Setting             | Default           |
| ------------------- | ----------------- |
| Theme               | Dark              |
| Font family         | System sans-serif |
| Font size           | 32 px             |
| Font weight         | Medium            |
| Line height         | 1.6               |
| Letter spacing      | Normal            |
| Text alignment      | Left              |
| Text color          | `#F8FAFC`         |
| Background color    | `#0F172A`         |
| Heading color       | `#A5B4FC`         |
| Accent color        | `#2DD4BF`         |
| Horizontal padding  | 24 px             |
| Auto-fit typography | Enabled           |
| Always on top       | Enabled           |
| Reading guide       | Enabled           |
| Speed               | 1.0x              |

Provide bundled or system fonts without requiring external network requests.

All appearance changes must apply immediately.

Provide a reset-to-defaults option.

### FR-008: Reading guide

Priority: P0

The application must provide an optional visual reading guide.

The guide should:

- Indicate the recommended reading position.
- Remain stationary while text scrolls.
- Sit approximately one-third from the top of the reading area.
- Use a subtle horizontal highlight or side markers.
- Avoid obscuring the underlying text.
- Be configurable or disabled.

Provide sufficient top and bottom padding to allow the first and last
paragraphs to pass through the guide.

### FR-009: Keyboard shortcuts

Priority: P0

Support the following shortcuts when the application has focus:

| Shortcut         | Action                   |
| ---------------- | ------------------------ |
| Space            | Play or pause            |
| Up arrow         | Increase speed           |
| Down arrow       | Decrease speed           |
| Left arrow       | Jump backward            |
| Right arrow      | Jump forward             |
| Home             | Restart document         |
| Ctrl/Cmd + O     | Open document            |
| Ctrl/Cmd + Plus  | Increase font size       |
| Ctrl/Cmd + Minus | Decrease font size       |
| Ctrl/Cmd + T     | Toggle always on top     |
| Ctrl/Cmd + F     | Toggle focus mode        |
| Escape           | Pause or exit focus mode |

Shortcut handling must not interfere with settings inputs or native dialogs.

### FR-010: Global keyboard shortcuts

Priority: P0

Provide configurable system-wide shortcuts for:

- Play or pause
- Increase speed
- Decrease speed
- Show or hide CueSill

Use the official Tauri global shortcut plugin.

Shortcuts must work while another application has focus on supported platforms.

Shortcut conflicts must produce a clear error and allow reassignment.

If the operating system or desktop environment does not support global
shortcuts, local keyboard and mouse controls must remain available.

### FR-011: Focus mode

Priority: P0

Focus mode must reduce visual distractions.

When enabled:

- Hide the filename and secondary toolbar.
- Hide unnecessary controls.
- Keep the reading area prominent.
- Keep the speed slider accessible.
- Reveal playback controls when the pointer enters the window.
- Preserve window resizing and movement.

Users must be able to exit focus mode using Escape or a visible control.

Focus mode must not require entering full-screen mode.

### FR-012: Document progress

Priority: P0

Display:

- Current progress percentage.
- A clickable progress bar.
- Estimated remaining reading time.
- Current playback state.

The remaining time must be calculated using remaining scroll distance and
current scroll velocity.

Clicking the progress bar must reposition the document.

### FR-013: Settings persistence

Priority: P0

Persist locally:

- Appearance preferences
- Scroll speed
- Keyboard shortcuts
- Recent document paths
- Window dimensions
- Window position
- Always-on-top preference
- Focus mode preference

Use versioned application configuration.

Missing or invalid settings must fall back to safe defaults.

The application must always start with playback paused.

### FR-014: Screen-sharing protection

Priority: P1

Investigate the native operating system capabilities for excluding the
teleprompter window from screen capture.

Provide an optional content protection setting where supported.

This feature must be described as best effort rather than guaranteed
protection.

The application must clearly warn users that the teleprompter may be visible
when sharing an entire screen.

Recommend sharing individual application windows when possible.

Do not advertise universal invisibility across Microsoft Teams, Zoom, OBS or
other recording applications.

### FR-015: Markdown section navigation

Priority: P1

Automatically generate a document outline from Markdown headings.

Allow users to:

- Jump to a heading.
- Move to the previous section.
- Move to the next section.

This feature is particularly useful for live training sessions where sections
may be skipped or repeated.

### FR-016: Additional presentation controls

Priority: P1

Potential additions after the MVP:

- Configurable countdown before playback.
- Horizontal and vertical text mirroring.
- Window opacity controls.
- Automatic reload when the source file changes.
- Restore the previous reading position.
- Multiple appearance profiles.
- Word count and estimated speaking duration.

## 6. User experience

### Primary workflow

1. Launch CueSill.
2. Open or drop a Markdown file.
3. Position the window near the webcam or on a secondary monitor.
4. Resize the window to the preferred dimensions.
5. Adjust the reading speed.
6. Start playback.
7. Pause or adjust speed during the presentation.
8. Finish the document.

The user must not be required to configure settings before starting.

### Main window

The main window contains:

**Title bar**

- Application name
- Always-on-top toggle
- Standard window controls

**Document toolbar**

- Open document
- Current filename
- Settings button
- Recent documents

**Reading area**

- Rendered Markdown
- Adaptive typography
- Reading guide
- Smooth vertical scrolling

**Right control panel**

- Vertical speed slider
- Current speed indicator

**Bottom control panel**

- Document progress
- Estimated remaining time
- Restart
- Previous position
- Play or pause
- Next position
- Focus mode

### Settings interface

Settings should use a compact overlay or panel within the main window.

Settings categories:

- Appearance
- Playback
- Window
- Keyboard shortcuts

Do not introduce a separate multi-page dashboard.

## 7. Technical architecture

### Technology stack

- Tauri v2
- Rust
- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- Lucide React
- React Markdown
- `remark-gfm`
- Zustand
- Vitest
- React Testing Library
- GitHub Actions

Use current stable and mutually compatible dependency versions.

### Tauri plugins

- Dialog: native file selection.
- File System: scoped local document access.
- Store: persistent application settings.
- Window State: window size and position persistence.
- Global Shortcut: system-wide keyboard controls.

Use built-in Tauri window APIs for window management.

### Architecture principles

- Single-window desktop architecture.
- Local-first application.
- No backend service.
- No database.
- No authentication.
- No external APIs.
- No telemetry by default.
- No Node.js backend.
- No unnecessary custom Rust commands where official Tauri APIs are sufficient.

### Frontend responsibilities

The React frontend manages:

- Markdown rendering
- Application state
- Playback controls
- Scrolling engine
- Typography
- Appearance settings
- Document progress
- User interactions

### Native responsibilities

Tauri and Rust manage:

- Native window operations
- Operating system integration
- Scoped file access
- Global shortcuts
- Local settings
- Application packaging

## 8. Scrolling engine

Implement scrolling using `requestAnimationFrame` and elapsed time.

Maintain a floating-point scroll position to prevent rounding errors.

Core calculation:

```text
scrollPosition += baseVelocity * speedMultiplier * deltaTimeSeconds
```

Requirements:

- Start only one animation loop at a time.
- Cancel the loop when paused or unmounted.
- Avoid triggering React state updates every animation frame.
- Handle delayed frames without jumping large distances.
- Stop automatically at the end of the document.
- Synchronize playback state with manual scrolling.
- Preserve reading position during content reflow.
- Handle minimize, restore and system sleep events.
- Test unfocused-window behavior on every supported platform.

Use a stable document block identifier and a relative offset within that block
to restore the reading position after layout changes.

Do not rely exclusively on the document progress percentage for position
preservation.

## 9. Suggested repository structure

```text
cuesill/
├── .github/
│   ├── workflows/
│   └── copilot-instructions.md
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
├── public/
│   └── branding/
├── src/
│   ├── components/
│   │   ├── teleprompter/
│   │   ├── controls/
│   │   ├── settings/
│   │   └── window/
│   ├── hooks/
│   ├── services/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/
│   ├── capabilities/
│   ├── icons/
│   ├── src/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── tests/
├── examples/
│   └── demo-script.md
├── README.md
├── CHANGELOG.md
├── LICENSE
└── package.json
```

## 10. Security and privacy

- All documents must remain on the local device.
- Never transmit document contents externally.
- Never execute imported Markdown as code.
- Disable raw HTML rendering.
- Block automatically loaded remote resources.
- Apply a restrictive Content Security Policy.
- Configure least-privilege Tauri capabilities.
- Restrict filesystem access to user-selected files and application
  configuration.
- Do not request administrator privileges.
- Do not add analytics or tracking by default.
- Do not expose document content in application logs.

## 11. Non-functional requirements

| Requirement         | Target                                             |
| ------------------- | -------------------------------------------------- |
| Application startup | Under 2 seconds on reference hardware              |
| File loading        | Under 1 second for a 100 KB document               |
| Scrolling           | Smooth playback, targeting 60 FPS                  |
| Offline operation   | Fully functional                                   |
| Accessibility       | Keyboard-accessible controls                       |
| Display support     | Multiple monitors and mixed DPI                    |
| Stability           | No crashes during a 2-hour presentation            |
| Memory              | Target under 150 MB incremental process-tree RSS   |
| Installer           | Target under 25 MB, excluding system prerequisites |

Performance targets must be benchmarked on each supported operating system and
documented. They are targets, not guaranteed limits.

## 12. Platform support

Primary targets:

- Windows 11, x64
- macOS, Apple Silicon and Intel
- Linux, x64

Windows is the initial development and validation platform.

Linux validation must cover both X11 and Wayland where practical.

Platform-specific differences in window placement, always-on-top behavior,
global shortcuts and screen capture must be documented.

## 13. Testing strategy

### Unit tests

- Scroll velocity calculation
- Playback state transitions
- Progress calculation
- Remaining time calculation
- Adaptive font sizing
- Settings validation
- Reading position preservation
- Markdown resource filtering

### Component tests

- Document import interface
- Play and pause controls
- Speed slider
- Settings panel
- Progress bar
- Keyboard shortcut handling
- Empty document state

### Manual desktop integration tests

- Move between multiple monitors.
- Resize during playback.
- Test mixed-DPI monitors.
- Switch to another application during playback.
- Use global shortcuts from another application.
- Disconnect a secondary monitor.
- Restart the application.
- Test an uninterrupted two-hour presentation.
- Import malformed and potentially unsafe Markdown.
- Verify capture protection behavior before advertising it.

## 14. CI/CD

Use GitHub Actions to:

- Run frontend linting.
- Run TypeScript type checking.
- Run unit and component tests.
- Run Rust formatting and Clippy checks.
- Build desktop packages on native runners.
- Publish versioned release artifacts to GitHub Releases.

Target distribution formats:

- Windows: MSI or NSIS
- macOS: DMG
- Linux: AppImage and DEB

Production signing and macOS notarization must be configured before claiming a
frictionless public installation experience.

## 15. Out of scope

The MVP must not include:

- AI-generated scripts
- Voice recognition
- AI-based scrolling
- Cloud synchronization
- User accounts
- Mobile applications
- Browser extensions
- Video recording
- Video conferencing integrations
- Collaborative editing
- Rich text editing
- Subscription management

## 16. Success criteria

The MVP is successful when:

- Users can open a Markdown file and start playback without prior configuration.
- The window can be positioned near a webcam.
- Users can adjust playback speed without stopping playback.
- Typography adapts correctly to window resizing.
- Presenters can pause playback while interacting with other applications on
  supported platforms.
- Preferences are preserved after restarting the application.
- The application runs without internet access.
- A complete two-hour remote training session can be delivered without
  application failure.

## 17. Definition of done

The MVP is complete when:

- All P0 requirements are implemented.
- Automated tests pass.
- Desktop integration tests pass on all claimed platforms.
- Installation packages are available.
- A sample Markdown presentation is included.
- README documents installation, usage and platform limitations.
- Known issues are documented.
- No placeholder implementations remain.
