# Implementation Plan: Desktop prototype port

**Branch**: `007-desktop-prototype-port` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-desktop-prototype-port/spec.md`

## Summary

Port the frozen `design/` prototype onto the real Tauri 2 + Svelte 5 application as a pure
presentation and interaction change.

The delivered window is: an in-app header below the native title bar (identity, connection
status, overflow menu, tab strip, one toolbar bound to the focused pane), exactly two panes
with a splitter (left always local, right a state machine that shows the connect view until a
session exists and reverts to it on disconnect), a collapsed-by-default transfer dock capped
at `min(216px, 24vh)` that is in flow and scrolls internally, and a 26 px status bar. Light
and dark come from the frozen token layer and follow the OS by default.

The port deletes the workspace sidebar and every sidebar-derived concept, rewires the
existing 76 IPC commands and 5 event channels unchanged, and adds no Rust, protocol, core,
CLI, MCP, or dependency change. All browsing, connection, transfer, and persistence
behaviour continues to be served by `thriftp-core` through the existing Tauri commands; the
Svelte layer stays a view over them.

## Technical Context

**Language/Version**: Rust 1.99.1 (edition 2024) — unchanged by this feature; TypeScript
6.0.3 with Svelte 5.57.3 (runes) on Vite 8.3.6.

**Primary Dependencies**: `@tauri-apps/api` 2.12.4, `@tauri-apps/plugin-dialog` 2.8.4,
`svelte` 5.57.3. **No new runtime or development dependency is added.** The design's icon set
is inlined as one Svelte sprite component instead of an icon package (FR-067, FR-090).

**Storage**: unchanged. Profiles, favourites, tabs, workspace layout, preferences, queue, and
transfer history keep flowing through `MetadataStore`/`TransferStore`
(`thriftp-storage-json`). This feature adds no persisted field and performs no migration; the
retired `sidebar_visible`, `sidebar_sections`, and `hub_tab` fields in
`WorkspaceLayout` are read-and-ignored as they are today (see [research.md](./research.md)
R6). The token layer is static CSS and stores nothing.

**Testing**: `cargo test --workspace --locked`, the separate Tauri crate suite
(`cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml`), and Vitest 5.1.0
with `@testing-library/svelte` 5.4.2 in jsdom 31 for the UI. Rust suites are expected to pass
unchanged because no Rust file is touched.

**Target Platform**: macOS, Windows, and Linux desktop through Tauri 2 with **native window
decorations**; minimum window 900×600 (`tauri.conf.json`), which is the size FR-009 and US1
scenario 5 are written against.

**Project Type**: desktop application (Rust core + Tauri shell + Svelte frontend) with
sibling CLI and MCP adapters that this feature must not affect.

**Performance Goals**: ≤100 ms visible acknowledgement for row selection, pane switch, sort
toggle, dock toggle, and disconnect (FR-062, SC-014); connect view rendered in ≤500 ms for a
typical profile set (SC-004); virtualised listings (current implementation renders a slice of
rows at a fixed height and must keep doing so, now at the 30 px design row); streaming
listings keep arriving in batches through `directory:batch` so a large directory never blocks
input.

**Constraints**: no business logic in Svelte or Tauri commands (FR-091); no protocol or
`RemoteFs` change (FR-088); CLI and MCP untouched (FR-089); no dependency addition (FR-090);
frozen `design/` files read-only (FR-093); security invariants preserved — verified TLS/SSH
by default, plain FTP warned in the pane and in the status bar, remote deletes confirmed, no
secret ever rendered or logged (FR-074, FR-083, invariant III).

**Scale/Scope**: one window, ~48 existing Svelte components (8 334 lines) reorganised into
~46 components with `App.svelte` reduced from 2 069 lines to ≤800 with ≤150 lines of markup;
76 IPC commands / 5 event channels reused as-is; 94 commands remain registered in the Tauri
shell with none added or renamed; the 37-icon inventory from `design/design-system.html`;
one 217-line token layer; 11 recorded clarifications and 94 functional requirements.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design — still passing.*

| Principle | Gate | Verdict |
|---|---|---|
| I. Product Vision | Desktop client for FTP/FTPS/SFTP; the port keeps every protocol path and adds none | PASS — no protocol surface changes, only presentation |
| II. Architecture | Core independent of Tauri; protocols behind `RemoteFs`; thin adapters; small cohesive modules; O(1) streaming | PASS — zero changes under `crates/` and `src-tauri/`; `App.svelte` is decomposed into presentational children and pure helpers move to `lib/` (Complexity Tracking entry CT-1 covers the temporary alias layer) |
| III. Security | Verified TLS/SSH by default; plain FTP warned; no secrets in logs/args/JSON; hidden files and destructive actions guarded | PASS — the connect view, composer, and panes render only state the core already exposes; plain-FTP warning becomes a pane banner + status chip; delete confirmations keep their existing dialogs; no new IPC, so no new argument surface |
| IV. User Experience | Dual pane, native drag/drop, Quick Look, queue controls, tabs, native conventions, native decorations, light/dark following the system | PASS — this feature *is* the UX principle; two panes are enforced structurally (FR-001..FR-004), an explicit Light/Dark preference persists while System gains a `matchMedia` change listener so a live OS appearance change re-applies the theme (FR-065), and the design's fake window controls are not ported |
| V. Quality | Automated tests for core behaviour; clippy/rustfmt/doc gates; no panic on recoverable errors | PASS — rewritten components ship with component tests and the pure helpers are unit tested; the full gate set in [quickstart.md](./quickstart.md) runs before any slice is called done |
| VI. Open-Source | Justified, maintained, licence/security-reviewed dependencies | PASS — no dependency added; the icon set is inlined from the frozen design |
| VII. AI-Assisted Development | Work from a written specification; docs, specs, and code stay synchronised; YAGNI | PASS — spec → plan → tasks → slices; `docs/` and `specs/` updated in the same change as the behaviour-surface descriptions |
| VIII. Automation & Integration | MCP disabled by default, local-only, authorised, audited | PASS — untouched; `thriftp-mcp` and `thriftp-cli` are not modified |

No gate fails. The single tracked deviation is the transitional token alias layer, recorded
as CT-1 with a mandatory removal gate.

## Project Structure

### Documentation (this feature)

```text
specs/007-desktop-prototype-port/
├── spec.md              # Requirements (94 FRs, 11 clarifications)
├── plan.md              # This file
├── research.md          # Phase 0 — resolved decisions (R1..R11)
├── data-model.md        # Phase 1 — UI view models and state machines
├── quickstart.md        # Phase 1 — runnable validation per slice
├── contracts/
│   ├── ipc-surface.md       # the commands and events the UI consumes
│   ├── pane-state-machine.md # right-pane states and transitions
│   └── connect-view.md      # connect view + composer contract
├── checklists/
│   └── requirements.md  # 16/16 satisfied
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

Only the desktop frontend changes. `crates/**`, `apps/desktop/src-tauri/**`, `tests/**`,
`design/**` (read-only reference), and `scripts/**` are untouched.

```text
apps/desktop/src/
├── App.svelte                     # REWRITTEN shell — keeps state + IPC, markup → children
├── main.ts                        # EXTENDED: also installs watchSystemTheme()
├── app.css                        # REWRITTEN: reset + primitives only, no palette
├── styles/
│   ├── tokens.css                 # NEW: verbatim copy of design/tokens.css (guarded)
│   └── compat.css                 # NEW TEMPORARY: 5 retired-name aliases, deleted in S9
├── lib/
│   ├── ipc/{client.ts,types.ts}   # unchanged (76 commands, 5 event channels)
│   ├── theme/apply.ts            # EXTENDED: adds watchSystemTheme() change listener (FR-065)
│   ├── platform/glyphs.ts         # NEW: platform detection + ⌘/Ctrl glyph rendering
│   ├── keyboard/keymap.ts         # NEW: normative keymap → intent, per platform
│   ├── keyboard/browser.ts        # REWRITTEN around keymap.ts
│   ├── browser/selection.ts       # extended: select-all, range extend
│   ├── browser/view.ts            # unchanged
│   ├── browser/breadcrumbs.ts     # unchanged
│   ├── commands/registry.ts       # extended: dock, connect view, pane focus actions
│   ├── workspace/layout.ts        # PRUNED: sidebar helpers removed
│   ├── workspace/sidebar.ts       # DELETED
│   └── tabs/restore.ts            # unchanged
└── components/
    ├── chrome/                    # NEW
    │   ├── AppShell.svelte        # 6-row CSS grid: header, tabs, toolbar, panes, dock, status
    │   ├── Titlebar.svelte        # identity, connection status, overflow menu
    │   ├── Toolbar.svelte         # one global toolbar, bound to the focused pane
    │   ├── StatusBar.svelte       # connection, security, context, summary, throughput
    │   └── OverflowMenu.svelte    # replaces the sidebar's settings/automation entry points
    ├── pane/                      # NEW
    │   ├── Pane.svelte            # ident + path + body + footer + focus ring
    │   ├── PaneIdentity.svelte    # Local vs Remote, count, protocol pill, security chip
    │   ├── PanePath.svelte        # up, breadcrumbs, refresh
    │   ├── PaneBanner.svelte      # plain FTP, offline, permission errors
    │   ├── PaneColumns.svelte     # shared column grid header
    │   ├── PaneFooter.svelte      # selection summary, free space
    │   └── Splitter.svelte        # separator role, arrow keys, Home/End reset
    ├── connect/                   # NEW — replaces components/workspace/ConnectionHub.svelte
    │   ├── ConnectView.svelte     # one scrolling surface: servers, favourites, recents
    │   ├── ConnectRow.svelte      # server card with protocol pill and security state
    │   └── Composer.svelte        # saved-profile resolver; unknown target → editor
    ├── dock/                      # NEW — replaces components/queue/QueueManager.svelte
    │   ├── TransferDock.svelte    # head (tabs, aggregate meter, controls) + scroller
    │   ├── DockRow.svelte         # per-transfer row and controls
    │   └── DockMeter.svelte       # aggregate progress and throughput
    ├── common/                    # NEW shared primitives
    │   ├── Icon.svelte            # 37-icon inline sprite, no dependency
    │   ├── Button.svelte / IconButton.svelte
    │   ├── Kbd.svelte             # platform-aware shortcut glyphs
    │   ├── Menu.svelte            # keyboard-operable context and overflow menus
    │   ├── Dialog.svelte          # shared overlay shell: depth, focus trap, footer, danger
    │   ├── ProtoPill.svelte / SecurityChip.svelte / ProgressMeter.svelte
    │   └── EmptyState.svelte
    ├── browser/
    │   ├── DirectoryList.svelte   # REWRITTEN: 30 px rows on the column grid, virtualised
    │   ├── BreadcrumbBar.svelte   # RESTYLED
    │   ├── BrowserToolbar.svelte  # DELETED  → chrome/Toolbar.svelte
    │   ├── PaneLinkToggle.svelte  # DELETED  → toolbar link toggle
    │   └── DualPane.svelte        # DELETED  → chrome/AppShell + pane/*
    ├── workspace/
    │   ├── ConnectionHub.svelte   # DELETED  → connect/ConnectView.svelte
    │   ├── HistoryList.svelte     # DELETED  → folded into ConnectView recents
    │   ├── WorkspaceSidebar.svelte# DELETED
    │   └── CommandPalette.svelte  # RESTYLED in place
    ├── tabs/TabBar.svelte         # RESTYLED, keeps its props
    ├── connections/*              # RESTYLED onto common/Dialog.svelte
    ├── server-favorites/*         # RESTYLED, list behaviour preserved
    ├── transfers/*                # RESTYLED; TransferList folded into dock rows
    ├── inspector/Inspector.svelte # RESTYLED
    ├── previews/InternalPreview.svelte # RESTYLED
    ├── automation/*               # RESTYLED, reached from OverflowMenu
    ├── common/TextPrompt.svelte   # RESTYLED
    └── favorites/SaveDirectoryFavoriteDialog.svelte # RESTYLED
```

**Structure Decision**: the existing `apps/desktop` frontend is the only tree that changes.
Components stay in the directory they live in today unless one of the four new areas
(`chrome/`, `pane/`, `connect/`, `dock/`) genuinely owns the concept, so each delivery slice
produces a diff that a reviewer can read without a global move. `App.svelte` remains the
single state and IPC orchestrator (decision `app=orchestrator`): its markup is replaced by
`AppShell` plus presentational children, and every pure helper it still performs moves to
`lib/`, so the constitution's "small cohesive modules" clause is met by extraction rather
than by a state-management rewrite. `thriftp-core`, `thriftp-protocols`,
`apps/desktop/src-tauri`, `crates/thriftp-tests`, and `tests/integration` are not modified.

## Delivery slices

Ten slices, each independently verifiable and each a separate reviewable change. Each slice
must leave the app runnable, the full gate set in [quickstart.md](./quickstart.md) green, and
the parity checklist unchanged or improved.

| Slice | Scope | Verifies |
|---|---|---|
| S0 | Token layer: vendor `styles/tokens.css`, add the temporary `styles/compat.css`, rewrite `app.css` to reset + primitives, add the token-drift and retired-name guard tests | tokens match the frozen layer byte for byte; no component broke |
| S1 | Shell skeleton: `chrome/AppShell.svelte`, `Titlebar`, `StatusBar`, splitter moved out of `DualPane`; sidebar removed | two panes, header, status bar; nothing overlaps at 900×600 |
| S2 | Panes: `pane/*`, rewritten `DirectoryList` (30 px virtualised rows), restyled `BreadcrumbBar`, toolbar replaced by `chrome/Toolbar` bound to the focused pane | browsing parity; selection, sort, hidden, filter, history |
| S3 | Connect view: `connect/*`, `ConnectionHub`/`HistoryList` deleted, composer resolver | connect/disconnect state machine, favourites, recents, ad-hoc target |
| S4 | Dock: `dock/*`, `QueueManager` deleted, capped height, tabs, controls | queue parity, transfer parity, conflict and recovery entry points |
| S5 | Tabs and keyboard: restyled `TabBar`, `lib/platform/glyphs.ts`, `lib/keyboard/keymap.ts`, `Kbd` glyphs, select-all, dock toggle, pane switch | the FR-076 keymap and its compatibility aliases |
| S6 | Overlays: `common/Dialog.svelte` + `common/Menu.svelte`, every dialog restyled, palette menu treatment, context menus | overlay depth, focus restore, danger treatment, keyboard menus |
| S7 | Inspector, preview, automation, recovery restyled and reachable from the new chrome | unchanged capability from the new entry points |
| S8 | Palette contents, empty states, motion, reduced motion, contrast and focus audit, accessibility pass | FR-066, FR-070, FR-071, FR-079, FR-081 |
| S9 | Token cleanup: migrate remaining retired names, delete `compat.css`, enable the retired-name guard, delete dead code and its tests | no retired token name anywhere in `src` |

## Complexity Tracking

| ID | Deviation | Why needed | Removal gate |
|---|---|---|---|
| CT-1 | `styles/compat.css` keeps five retired token names (`--surface`, `--surface-muted`, `--text`, `--text-muted`, `--border`) alive as aliases into the new layer | 72 call sites across 48 components; without the bridge every slice would have to rewrite the whole token surface at once, which contradicts "work in slices, never rewrite the whole UI in one change" | Deleted in S9; a permanent test fails if any retired name reappears in `src/**`. The alias layer introduces no new palette: each alias resolves to exactly one design token |
| CT-2 | `App.svelte` stays a ~800-line orchestrator instead of being split into stores and controllers | The file has no test coverage today; a state refactor inside a presentation port would put every existing behaviour at risk for no user-visible gain (constitution VII, YAGNI) | Revisit only if a later feature needs the state elsewhere; the slice plan keeps the file shrinking by extraction, not growing |

## Risks

- **Token migration silently changes meaning.** Three old names collide with new tokens of a
  different meaning (`--accent-text`, `--space-2`, `--space-4`) and cannot be aliased safely.
  They are migrated in one dedicated step before S1 (see [research.md](./research.md) R1).
- **`App.svelte` regressions without coverage.** Mitigated by extracting one behaviour per
  slice and by keeping the existing component tests alive until their replacement lands.
- **Dock height and virtualisation interplay at 900×600.** The dock is capped at
  `min(216px, 24vh)` and both panes stay scrollable; verified in US1 scenario 5.
- **Platform glyphs without a platform dependency.** Resolved with a pure detector in
  `lib/platform/glyphs.ts` and a WebKit/Chromium-safe fallback (R5).

## Post-Design Constitution Check

Re-evaluated after Phase 1 ([data-model.md](./data-model.md),
[contracts/](./contracts/), [quickstart.md](./quickstart.md)). No principle changed verdict:

- **II Architecture** — the view-model catalogue in `data-model.md` is entirely frontend. No
  model requires a field the IPC layer does not already send, so no Rust type, command, or
  protocol change is proposed. `contracts/ipc-surface.md` enumerates all 76 commands and 5
  events with "nothing added, renamed, or removed".
- **III Security** — `contracts/ipc-surface.md` §Rules keeps the destructive-confirmation
  guard, the plaintext warning, the no-secret-in-view rule, and the OS-trash local delete;
  `contracts/connect-view.md` states the composer never creates a profile and never writes to
  the credential store.
- **IV User Experience** — `contracts/pane-state-machine.md` fixes the seven states, the
  `host_lost` guard for `offline`, and the prohibition on `restoring → connecting`, matching
  FR-011..FR-022 exactly.
- **V Quality** — every model in §1–§8 that carries logic has a named pure function and a
  named test file; `data-model.md` §10 lists eight verifiable invariants.
- **VI/VII/VIII** — unchanged; no dependency, no new automation surface, and no secret moves
  through the AI-assisted tooling.

**Result**: PASS. Complexity deviations remain CT-1 and CT-2 with their removal gates.
