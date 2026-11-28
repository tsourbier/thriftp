# Phase 0 Research — Desktop prototype port

Every open question from the Technical Context is resolved here. Each entry is a decision
with its rationale and the alternatives that were rejected. Line references are to the
repository as it stands on branch `007-desktop-prototype-port`.

---

## R1 — Token migration: vendor the layer, bridge five names, never alias a collision

**Decision**
1. Copy `design/tokens.css` verbatim to `apps/desktop/src/styles/tokens.css`. The copy is
   imported first by `app.css`. A test reads both files and fails if they are not byte
   identical, so the frozen reference stays the single source (FR-063) without the build
   depending on a path outside `apps/desktop`.
2. Add a **temporary** `apps/desktop/src/styles/compat.css` with exactly five aliases:
   `--surface: var(--surface-base)`, `--surface-muted: var(--surface-sunken)`,
   `--text: var(--text-primary)`, `--text-muted: var(--text-secondary)`,
   `--border: var(--border-default)`. This covers the 72 call sites that would otherwise
   have to be migrated before any other work could land.
3. Names that are **undeclared in the new layer but harmless** are migrated per component,
   not aliased: `--danger` (0 uses), `--warning`/`--success` (1 use each), `--shadow-sm`
   (2), `--shadow-md` (2), `--shadow-lg` (5). Leaving them undeclared only removes a shadow
   or a fill from a component that slice S1..S7 rewrites anyway.
4. Three old names **collide with new tokens of a different meaning** and MUST be migrated
   in one dedicated step before S1, never aliased:
   - `--accent-text`: old value was the ink *on* an accent fill; the new token is accent
     *coloured text* (`#1d44a6`). Keeping the name would paint accent-coloured text on an
     accent fill.
   - `--space-2`: old 8 px, new 2 px.
   - `--space-4`: old 16 px, new 4 px.
   These plus `--space-1` (4 px → `--space-4`) and `--space-3` (12 px → `--space-12`) are
   four call sites in total and are swept atomically in the S0 slice.
5. `--surface-raised`, `--accent`, `--accent-text` (after the sweep), `--danger-text`,
   `--warning-text`, `--success-text`, `--focus-ring`, `--radius-sm/md/lg`, and `--font-ui`
   keep their names. Radius and accent values change to the design's values by definition,
   which is the intent: the old `--radius-lg` was 12 px and the design caps radii at 10 px
   (FR-069).
6. A permanent guard test scans `src/**/*.{svelte,ts,css}` (excluding `styles/`) for the
   retired names and fails on any match. It is enabled in S9 together with the deletion of
   `compat.css`.

**Rationale**: the alias layer is the only way to keep ten slices independently shippable,
and it is deliberately narrow — every alias resolves to exactly one design token, so no
second palette appears (FR-063). Naming collisions cannot be aliased at all, because CSS
custom properties are a flat namespace: `--space-4: var(--space-16)` would silently redefine
the real 4 px token for every new component.

**Alternatives rejected**
- *`@import "../../../design/tokens.css"`* — removes duplication but couples the app build to
  the frozen-reference folder and needs `server.fs.allow` widening in `vite.config.ts` for
  the dev server. A byte-equality test gives the same no-drift guarantee with no coupling.
- *Big-bang rename sweep* — one change touching 48 components; unreviewable and impossible to
  verify slice by slice, which the user explicitly ruled out.
- *Keep the old palette and restyle on top* — contradicts FR-063/FR-069 and would leave two
  colour systems in the app.

---

## R2 — `App.svelte` stays the orchestrator; the markup and pure logic leave it

**Decision**: `App.svelte` keeps all state, all IPC wiring, and all modal orchestration. Its
markup is replaced by `chrome/AppShell.svelte` plus presentational children that take props
and callbacks; nothing moves into a store or controller. Pure helpers that currently live in
the file (path formatting, selection math, connection label derivation, danger checks) move
into `lib/` modules with tests. Target after the port: ≤800 lines with ≤150 lines of markup,
down from 2 069.

**Rationale**: the file has no test coverage, so any behavioural refactor of its state is
unverifiable inside a presentation port; the constitution's "small cohesive modules" clause
is satisfied by moving markup out and extracting pure functions, which is verifiable by
`wc -l` and by the new unit tests. Keeping one owner of state also preserves the existing
modal precedence rules (14 overlays with focus traps) that FR-079 and FR-083 depend on.

**Alternatives rejected**
- *Extract state into runes controllers first* — a large, untested refactor ahead of a large
  visual change; two risky changes at once.
- *Introduce a router or a global store library* — a new dependency and a new architectural
  pattern for one window.

---

## R3 — The connect view replaces `ConnectionHub`; one scrolling surface, no tab strip

**Decision**: `components/workspace/ConnectionHub.svelte` and
`components/workspace/HistoryList.svelte` are deleted and replaced by
`components/connect/ConnectView.svelte` + `ConnectRow.svelte` + `Composer.svelte`.
`ConnectView` renders one scrolling surface with, in order: reattachable sessions (only when
the core reports any), saved servers from `favorites_list`, profile-only connections from
`connections_list` that are not favourites, directory favourites from
`directory_favorites_list` when they match the current local pane, and recent connections
from `connection_history_list`. There is no Favorites/History tab control: the prototype's
chooser is a single list and the spec fixed the workspace's tab strip as the only tab
control.

**Rationale**: `ConnectionHub` already calls exactly the commands above and already handles
favourites and history; the change is a presentation rewrite over the same data, not new
behaviour. Deleting the tab control removes a piece of chrome the design does not have while
keeping every capability reachable in one scroll.

**Alternatives rejected**
- *Restyle `ConnectionHub` in place, keep its tabs* — keeps a tab control inside a pane,
  conflicts with the prototype and with FR-004's "single in-flow connect surface".
- *Port the prototype's inline connect form* — rejected in clarification: one modal editor
  for create and edit; the connect view adds no second form (FR-021, FR-023).

---

## R4 — Dock: a new `TransferDock` over the same commands; no resize handle

**Decision**: `components/queue/QueueManager.svelte` becomes
`components/dock/TransferDock.svelte` + `DockRow.svelte` + `DockMeter.svelte`, with the
design's head (Queue / Completed / Failed tabs with counts, aggregate meter, pause-all, clear
completed, collapse chevron) and an internally scrolling list. Height is
`min(216px, 24vh)` fixed (FR-054), the dock is `display:none` when collapsed, it is in flow
so it never covers a pane, and it exposes no drag handle and persists no height.

Every control maps onto an existing command, so no Tauri command is added:
pause-all → `queue_pause` (already a global queue operation), per-transfer
pause/resume/cancel → `transfers_pause` / `transfers_resume` / `transfers_cancel`,
queued-item priority → `queue_set_priority`, reorder → `queue_reorder`, clear completed →
`transfers_clear_history`, dismiss → `transfers_dismiss`. Queue and transfer state arrive on
the existing `queue:state`, `transfer:progress`, and `transfer:state` channels; the dock
performs no polling of its own beyond the initial `queue_get` / `transfers_list` it already
does.

**Rationale**: `QueueManager` at 328 lines is mostly list rendering and per-item controls;
the design changes the container, the height rule, and the tab set, not the operations. The
existing `queue.test.ts` (232 lines) and `lib/performance/acknowledgement.test.ts` are
retargeted to the new component so the behaviour stays pinned.

**Alternatives rejected**
- *Add `queue_pause_all` / `queue_clear_completed` commands* — a new capability, which a
  presentation port must not add (FR-086 covers parity, not additions); `queue_pause` is
  already global.
- *Use a resizable panel splitter for the dock* — rejected in clarification; the dock is
  capped and fixed.

---

## R5 — Platform modifier glyphs without a platform dependency

**Decision**: add `lib/platform/glyphs.ts` with a pure detector
`detectPlatform(nav: Pick<Navigator, "platform" | "userAgent">): "mac" | "other"` and
`glyphFor(combo: Shortcut, platform): string`, rendering `⇧⌘N` on macOS and `Ctrl+Shift+N`
elsewhere. `Kbd.svelte` renders the returned string. The detector reads
`navigator.platform`/`navigator.userAgent` (both present in the WebKit and Chromium
webviews, and injectable in tests) and defaults to `"other"` when it recognises nothing.
Key handling keeps accepting both modifiers so the wrong detection can never break a
shortcut — only the label changes. `data-os` is set on `<html>` only for glyph rendering and
for nothing else: window controls stay native.

**Rationale**: a platform read is presentation-only and must not cost a dependency or an IPC
round trip. `@tauri-apps/plugin-os` would be a new dependency for one string (FR-090), and a
Tauri command would add an adapter surface for a value the webview already exposes.

**Alternatives rejected**: `plugin-os` (new dependency); a Tauri `platform` command (new
adapter surface, FR-091); hard-coding ⌘ (wrong on Windows and Linux, FR-076).

---

## R6 — Retired layout fields are read and ignored; no core change

**Decision**: `WorkspaceLayout` in `thriftp-core` keeps `sidebar_visible`,
`sidebar_sections`, and `hub_tab`, and its Rust code is not touched. `lib/workspace/layout.ts`
loses `SIDEBAR_WIDTH`, `SIDEBAR_SECTION_KEYS`, and `effectiveSidebarVisible`, and
`normalizeLayout` continues to leave unknown or retired fields out of what the UI writes
back, so a pre-port `workspace.json` loads cleanly and a post-port save simply stops
emitting them. `workspace_get` / `workspace_set` are unchanged.

**Rationale**: FR-087 requires existing persisted data to load without migration loss;
removing fields from the Rust struct would either need a migration or would drop data on
save. Ignoring them in the UI achieves both goals with zero core risk.

**Alternatives rejected**: removing the fields from core (needs a migration and a
versioned-store change, which this feature must not perform); deleting the fields from disk
on first load (data loss).

---

## R7 — One automated contrast guard instead of a manual audit

**Decision**: add `apps/desktop/src/styles/tokens.test.ts`, which parses
`src/styles/tokens.css` for both themes, resolves `var()` references, and asserts the
documented WCAG AA pairs from `design/design-system.html`: body text on base and sunken
surfaces (≥4.5:1), secondary and tertiary text on base (≥4.5:1), icon/UI marks and borders
that carry state (≥3:1), status text on its own `-bg` (≥4.5:1), and accent text on
`--surface-base` and `--accent-soft` (≥4.5:1). A second assertion checks the token file copy
is byte identical to `design/tokens.css`.

**Rationale**: FR-066 is otherwise only verifiable by eye, and the token layer is the one
place where a wrong value propagates to every component. The test is ~80 lines, needs no
dependency (a small sRGB luminance helper), and runs in the existing Vitest suite.

**Alternatives rejected**: an axe-core/a11y dependency (new dependency, FR-090); manual
review only (unverifiable, and FR-066 is a MUST).

---

## R8 — One normative keymap table, scope-aware resolution, compatibility aliases

**Decision**: `lib/keyboard/keymap.ts` exports a single declarative table of
`{ combo, scope, intent }` where `scope` is `pane`, `app`, or `overlay` and `combo` names
modifiers semantically (`mod`, `shift`, `alt`), not literally. Resolution order: overlay
scope (Escape closes, focus is restored by the dialog), then app scope (`mod+K` palette,
`mod+J` dock, `mod+U`/`mod+D` transfer the focused pane's selection, `shift+mod+H` hidden
files, `shift+mod+L` link panes, `F5` refresh, `shift+mod+N` new folder, `mod+F` filter), then
the focused pane (arrows, Shift+arrows, `Home`/`End`, `PageUp`/`PageDown`, `mod+A`, `Enter`,
`mod+Up`/`Backspace`, `Space`, `Tab`/`Shift+Tab`, `F2`, `mod+Delete`). `lib/keyboard/browser.ts`
is rewritten to consume the table while keeping its existing per-pane callback contract, and
`Ctrl/Cmd+H`, `Ctrl/Cmd+I`, and `Alt+Left/Right` remain accepted as compatibility aliases
(FR-078).

**Rationale**: FR-076 makes the design's map normative and FR-078 requires the old bindings
to keep working; a table is the only way to guarantee no two intents claim the same combo,
and it is directly testable (a test asserts no duplicate combo within a scope and that every
FR-076 binding resolves).

**Alternatives rejected**: scattered `if` chains per component (current state — unverifiable,
already duplicated between `App.svelte` and `browser.ts`); a keyboard library (new
dependency).

---

## R9 — Icons: an inline sprite, no dependency

**Decision**: `components/common/Icon.svelte` inlines the 37 icons from
`design/design-system.html` as `<symbol>` definitions (1.5 px stroke, `currentColor`,
`--col-icon` 18 px box) and renders `<use href="#i-name">` with an optional accessible label.
Only icons the design system defines may be used.

**Rationale**: FR-067 forbids adding an icon dependency and the design's stroke conventions
and 18 px box are its own; a sprite is a few kB of markup, tree-shakeable by usage, and keeps
the icon inventory auditable against the design system.

**Alternatives rejected**: `lucide-svelte` or similar (new dependency, and its stroke set
differs from the frozen design); per-component inline SVG (duplication and drift).

---

## R10 — Theme, motion, and rendering come from the existing theme module

**Decision**: `lib/theme/apply.ts` is reused for resolution and gains one addition: a
`watchSystemTheme()` helper that subscribes to
`matchMedia("(prefers-color-scheme: dark)")` and re-applies `data-theme` while the preference
is System, returning an unsubscribe function. `main.ts` installs it next to the existing
`applyTheme("system")` call. Resolution itself is unchanged: `applyTheme` still maps
`system|light|dark` to a concrete theme and sets `data-theme` and `color-scheme` on `<html>`,
which is exactly what `styles/tokens.css` expects (`:root,
:root[data-theme="light"]` is the default, so the app is correct even before the preference
loads). `data-theme` is the only theme hook; no component may read a media query for colour.
Motion uses `--dur-1/2/3` and `--ease-out`/`--ease-in-out` and the existing
`prefers-reduced-motion` block moves into `app.css` unchanged (FR-070). Scrollbars, selection
colours, and focus rings come from `--scrollbar-thumb*`, `--surface-selected`/
`--text-on-selection`, and `--focus-ring` at 2 px with 2 px offset (FR-071, FR-075).

**Rationale**: the existing module satisfies FR-064 and all of FR-065 except the live OS
change — `applyTheme` reads `matchMedia` only when it is called, and nothing in `src/`
subscribes to the media query today, so a system appearance change while the app is open
would not repaint the UI. One listener in the theme module closes that gap without touching
any component; re-deriving theme resolution in components would duplicate a working module.

**Alternatives rejected**: a FOUC-avoiding inline script in `index.html` (unnecessary —
`:root` already carries the light default and the preference is applied on first paint in
`main.ts`); per-component theme CSS (violates FR-063).

---

## R11 — The IPC surface is consumed, not extended

**Decision**: the port uses the **same 76 commands** the client already wraps (77 call sites)
and the same 5 event channels (`directory:batch`, `directory:error`, `transfer:progress`,
`transfer:state`, `queue:state`). It adds, renames, and removes no Tauri command; the 94
registered handlers in `apps/desktop/src-tauri/src/lib.rs` stay as they are. Everything the
prototype adds that looks like behaviour — the toolbar acting on the focused pane, the dock
toggle, the glyphs, the composer's profile resolution, the "Offline" presentation state —
is view state derived from data the core already sends.

**Rationale**: FR-088, FR-089, and FR-091 all point the same way: a presentation port that
needs a new command has almost certainly moved behaviour into the wrong layer. The one
temptation — bulk queue operations — turned out to already exist (R4). Composer resolution
uses `connections_list` locally and opens the editor when no profile matches, so it needs no
lookup command either.

**Alternatives rejected**: adding a `platform` command (R5), a `dock_state` command (dock
state is view state, and the spec persists no dock height), or a `resolve_target` command
(profile matching is a pure function over an already-loaded list).
