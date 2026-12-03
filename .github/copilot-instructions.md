# CueSill development instructions

## Source of truth

- Read `docs/PRD.md` before making product or implementation decisions. It is
  authoritative when other notes differ.
- Use `docs/ARCHITECTURE.md` for boundaries and
  `docs/IMPLEMENTATION-PLAN.md` for the six delivery epics.
- Implement only requirements in the MVP. P1 and out-of-scope work needs an
  explicit product decision.

## Project constraints

- Keep CueSill local-first, offline, single-window, and lightweight.
- Do not add a backend, database, authentication, cloud service, external API,
  analytics, telemetry, or AI capability.
- Prefer official Tauri v2 APIs and plugins. Add custom Rust commands only when
  the official API/plugin surface cannot satisfy a documented requirement.
- Imported Markdown is read-only content: never execute it, render raw HTML, or
  automatically fetch remote images or embedded content. Never log document
  contents or transmit them.
- Grant only the Tauri capabilities required by the feature. Do not broaden
  filesystem access to avoid designing a proper user-selected-file flow.

## Code and UI

- Use strict TypeScript and preserve type safety. Keep Tauri calls behind
  service adapters; keep components focused and calculations in pure utilities.
- Follow existing project naming, formatting, and component patterns. Reuse
  shared design tokens; avoid duplicate state and unnecessary abstractions.
- Make controls keyboard accessible with visible focus and meaningful names.
  Respect reduced motion and do not rely on color alone to convey state.
- Keep error messages actionable and never silently replace an error with
  success-shaped behavior.
- Do not add dependencies unless a PRD requirement needs them. Do not add
  features merely because a plugin or framework makes them convenient.

## Validation

- For each epic, run its focused frontend tests, lint, and type-check; run Rust
  formatting, checks, and Clippy when native code/configuration changes.
- Before completion, run the checks defined in `package.json` and the Tauri
  build available on the current platform. Report platform checks not run.
- Add focused tests for new behavior and regressions; avoid tests that only
  restate constants or trivial accessors.
- Update architecture or limitation notes when a technical decision or
  platform behavior deviates from the PRD.
