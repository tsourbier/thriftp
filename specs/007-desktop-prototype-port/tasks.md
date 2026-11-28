---

description: "Task list for the desktop prototype port"
---

# Tasks: Desktop prototype port

**Input**: Design documents from `specs/007-desktop-prototype-port/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Required. The constitution (V) and the repository rules demand tests with every
behaviour change, and SC-001/SC-011 depend on the existing suites staying green. Test tasks
are interleaved inside each story phase rather than collected in a separate subsection, and
each test task writes or retargets a test **before** the implementation task it covers.

**Organization**: grouped by user story so each story is independently implementable and
testable. All paths are relative to `apps/desktop/src/` unless they start with `specs/`.

## Slice mapping (plan.md S0–S9 → phases)

The plan's slices and the spec's user stories cut the work differently: a slice is a
reviewable change, a story is a testable outcome. Every slice appears below at least once, and
three slices span more than one phase because their files serve more than one story.

| Plan slice | Phase(s) | Note |
|---|---|---|
| S0 | Phase 2 (Foundational) | token layer and shared primitives; blocks every story |
| S1 | Phase 3 (US1) | shell, splitter, sidebar removal |
| S3 | Phase 4 (US2) | connect view and the right-pane state machine |
| S2 | Phase 5 (US3) | panes, listings, toolbar |
| S4 | Phase 5 (US3) | dock: queue, transfer, conflict and recovery entry points |
| S5 | Phases 6–7 (US4, US5) | tab strip, tab binding and restore in US4; glyphs, keymap and dock toggle in US5 |
| S6 | Phase 7 (US5) | overlay shell, menus, every dialog restyled |
| S8 | Phases 4, 6, 8 (US2, US4, US6) | empty states in US2/US4; motion, contrast, focus audit in US6 |
| S7 | Phase 9 (US7) | inspector, preview, automation, recovery from the new chrome |
| S9 | Phase 10 (Polish) | token cleanup, dead code, docs, gates |

The only departure from the plan's numeric order is that US2 (S3) lands before US3 (S2 + S4),
because the spec lists US2 before US3 and both are P1. They touch disjoint files (`connect/*`
versus `pane/*` and `dock/*`), so either order is valid.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: settle the working branch and record the pre-change baseline so any regression is
attributable.

- [X] T001 Create and switch to branch `007-desktop-prototype-port` from `master`, and confirm `git status --porcelain design/` is empty so the frozen references are provably untouched
- [X] T002 Run the full gate set from [quickstart.md](./quickstart.md) on the unmodified tree and record the baseline result in the pull-request description
- [X] T003 Create the new source directories `styles/`, `components/chrome/`, `components/pane/`, `components/connect/`, `components/dock/`, `lib/platform/`, `lib/connect/` and confirm `lib/theme/apply.ts` already resolves `system|light|dark`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the token layer and the shared primitives every later phase renders with. No user
story can be judged against the design until this phase is complete.

**⚠️ CRITICAL**: no story work begins until T004–T015 are green.

- [X] T004 Copy `design/tokens.css` to `styles/tokens.css` byte-for-byte with no edits (R1); the only change is the file location
- [X] T005 Write `styles/tokens.test.ts` asserting the vendored file is byte-identical to `design/tokens.css` and that the required token groups are all declared (surfaces, text, borders, accent, status families, elevation, scrollbars, type scale, spacing, radii, motion, layout metrics, z-index)
- [X] T006 Rewrite `app.css` as reset plus primitives only and import `styles/tokens.css` before it, removing the old 112-line palette; the token layer becomes the single source for colour, typography, spacing, radii, elevation, motion, and layout metrics, and no component may introduce an independent palette (FR-063). Keep `lib/theme/apply.ts`'s resolution behaviour intact
- [X] T007 Add the temporary `styles/compat.css` declaring exactly five aliases — `--surface`→`--surface-base`, `--surface-muted`→`--surface-sunken`, `--text`→`--text-primary`, `--text-muted`→`--text-secondary`, `--border`→`--border-default` — each with a comment naming its removal gate (S9)
- [X] T008 Migrate the three colliding names atomically in one commit — `--accent-text` (2 uses), `--space-2` (old 8 px), `--space-4` (old 16 px) — to their intended new tokens, and do **not** add them to `compat.css`; verify no visual change at this point
- [X] T009 Write `styles/retired-tokens.test.ts`: fails if a retired name (`--surface`, `--surface-muted`, `--text`, `--text-muted`, `--border`, `--shadow-sm|md|lg`, `--danger`, `--warning`, `--success`, `--font-ui`, `--radius-sm|md|lg`, `--space-1..4`) is declared or used outside `styles/compat.css`
- [X] T010 [P] Create `components/common/Icon.svelte` as one inline SVG sprite with the design system's 37 icons and a `name` prop, adding no dependency (FR-067, FR-090)
- [X] T011 [P] Write `components/common/icon.test.ts` asserting the sprite declares exactly the 37 documented names and that every `name="…"` passed anywhere under `components/` and `App.svelte` resolves to a declared icon
- [X] T012 [P] Create `components/common/Button.svelte` and `components/common/IconButton.svelte` on the token layer, with `variant`/`size` props, a visible 2 px focus ring, and an accessible name required for icon-only use
- [X] T013 [P] Create `components/common/ProtoPill.svelte`, `components/common/SecurityChip.svelte`, and `components/common/ProgressMeter.svelte` from the design specimens, with plain FTP rendered as a warning state rather than a neutral one (FR-074)
- [X] T014 [P] Create `components/common/EmptyState.svelte` for the connect view, palette, dock tabs, and panes
- [X] T015 Run `npm run lint && npm run format && npm test && npm run build` and `npx tauri dev` to confirm the app still renders with the new token layer and no retired name regressed visually; confirm no prototype-only artifact was carried over — no fake listing, server, transfer row, or review control (FR-092)

**Checkpoint**: token layer is the single palette source and the primitives exist.

---

## Phase 3: User Story 1 — A true two-pane workspace (Priority: P1) 🎯 MVP

**Goal**: exactly two panes under an in-app header and status bar, left always local, right
hosting the connect surface, resizable splitter, no sidebar anywhere.

**Independent Test**: launch with no saved session; confirm exactly two panes, real local
content on the left, the connect surface on the right, no sidebar at any size, and a new split
ratio surviving restart.

### Implementation for User Story 1

- [X] T016 [P] [US1] Create `components/chrome/AppShell.svelte` as the six-row CSS grid (header, tab strip slot, toolbar slot, panes, dock slot, status bar) with slots so later phases fill rows without restructuring, holding exactly two pane slots and no sidebar region at any width (FR-001, FR-009)
- [X] T017 [P] [US1] Create `components/chrome/Titlebar.svelte` with product identity, global connection status, and a slot for application-level actions (filled in US7)
- [X] T018 [P] [US1] Create `components/chrome/StatusBar.svelte` with connection state, security state, context message, transfer summary, and throughput slots, hidden gracefully when a value is absent (FR-008)
- [X] T019 [P] [US1] Create `components/pane/Pane.svelte`, `components/pane/PaneIdentity.svelte`, and `components/pane/PaneFooter.svelte` as layout skeletons that distinguish Local from Remote by label and icon, not colour alone (FR-002); the left pane is fixed to the local filesystem and the right identity carries the session identity, protocol pill, security chip, and a Disconnect control that is absent while disconnected (FR-003, FR-072, FR-073)
- [X] T020 [US1] Extract `components/pane/Splitter.svelte` from `DualPane.svelte` with `role="separator"`, pointer drag, Arrow Left/Right adjustment, Home/End reset, and persistence through the existing `workspace_set` command inside `MIN_SPLIT_RATIO`/`MAX_SPLIT_RATIO` (FR-004)
- [X] T021 [US1] Rewire the markup in `App.svelte` to `AppShell` plus `Pane` instances: the left pane hosts the existing `DirectoryList`/`BreadcrumbBar`, the right pane hosts the existing `ConnectionHub` temporarily until US2 replaces it; keep every existing state variable and IPC call in place, so no listing, operation, connection, transfer, or persistence logic moves out of the services that own it (FR-091)
- [X] T022 [US1] Remove the sidebar: delete `components/workspace/WorkspaceSidebar.svelte`, `lib/workspace/sidebar.ts`, `lib/workspace/sidebar.test.ts`, and `components/workspace/workspace-sidebar.test.ts`, and prune `effectiveSidebarVisible`/`SIDEBAR_WIDTH` from `lib/workspace/layout.ts`. Rewrite `lib/workspace/layout.test.ts` so it still covers `clampSplit`, `applySplitKey`, and `normalizeLayout`, and add the assertion that `normalizeLayout` accepts a legacy payload carrying `sidebarVisible`, `sidebarSections`, and `hubTab` without loss so an upgraded install loads (FR-087, R6)
- [X] T023 [US1] Rewrite `lib/accessibility/workspace-a11y.test.ts` against the two-pane shell: two panes exist, the left pane is local, no sidebar landmark is rendered, and Tab order is header → tabs → toolbar → panes → dock → status bar (FR-010)
- [X] T024 [US1] Implement the pane focus model: Tab/Shift+Tab move between panes only, the focused pane carries the active treatment, and `activePanel` in `lib/ipc/stores.ts` drives which pane later toolbar actions target (FR-005)
- [X] T025 [US1] Add `components/chrome/app-shell.test.ts` covering SC-002 (two panes in every state), the splitter keyboard behaviour, and the 900×600 layout; then verify scenario 1–5 of US1 by hand in `npx tauri dev`

**Checkpoint**: the two-pane shell is real, the sidebar is gone, and the app browses local files.

---

## Phase 4: User Story 2 — The right pane's connect state machine (Priority: P1)

**Goal**: the right pane moves through Restoring, Disconnected, Connecting, Verifying,
Connected, Offline, and Disconnecting without ever showing stale remote content.

**Independent Test**: with one saved server, connect, cancel a credential prompt, reconnect and
succeed, then disconnect, observing every state.

### Implementation for User Story 2

- [X] T026 [P] [US2] Create `lib/workspace/pane-state.ts` exporting `projectRightPaneState(input) → RightPaneState` per [data-model.md](./data-model.md) §1, and `lib/workspace/pane-state.test.ts` proving `offline` is produced only for `code === "host_lost"` (never from message text), `restoring` settles only in `disconnected`/`offline`, and `verifying` takes precedence over `connected` (FR-011, FR-015)
- [X] T027 [P] [US2] Create `lib/connect/composer.ts` with `parseTarget` and `resolveTarget` returning `none | unique | ambiguous | unknown | invalid`, plus `lib/connect/composer.test.ts` covering host, host:port, user@host, protocol://host, zero matches, several matches, and secret-looking input being rejected (FR-021, FR-029)
- [X] T028 [US2] Create `components/connect/ConnectRow.svelte`: one row/button per server with host, protocol pill, security state, group and pinned affordances, keyboard activation, and a non-colour "unencrypted" marker for plain FTP (FR-021, FR-074)
- [X] T029 [US2] Create `components/connect/ConnectView.svelte` as one scrolling surface with saved servers (group and pin order), directory favourites, recent successful connections, the composer, and New connection; preserve the last selected server and last error across a failed attempt; describe the OS keychain or SSH agent as the credential source and never render or imply a stored password (FR-021, FR-022, FR-032)
- [X] T030 [US2] Create `components/connect/Composer.svelte` wired to `resolveTarget`: filters saved servers as the user types, connects on `unique`, lists candidates on `ambiguous`, and opens the editor on `unknown`, never creating a profile implicitly (FR-021, FR-029)
- [X] T031 [US2] Add an optional `prefill` prop to `components/connections/ConnectionEditor.svelte` that seeds host/port/protocol/user from a `ParsedTarget` without changing its saved fields, validation, test-connection behaviour, save path, focus trap, or unsaved-change handling (FR-023, FR-024)
- [X] T032 [US2] Replace the temporary `ConnectionHub` render with `ConnectView` in `App.svelte`, delete `components/workspace/ConnectionHub.svelte` and `components/workspace/HistoryList.svelte`, and retarget `components/workspace/connection-hub.test.ts` to `components/connect/connect-view.test.ts`
- [X] T033 [US2] Implement the connect/disconnect transitions: Selecting → `connecting`, cancel → `disconnected` with no partial session, failure → `disconnected` naming the target, explicit Disconnect → `disconnecting` → `disconnected` within 100 ms with the last remote listing no longer interactive; disconnecting the active session also marks every other tab bound to that same session Offline and leaves tabs on other sessions untouched (FR-012–FR-014, FR-016, FR-017, SC-004)
- [X] T034 [US2] Implement `offline`: derive it from a `directory:error`/operation failure whose code is `host_lost`, keep the last listing read-only, state the reason, and offer Reconnect and Choose another; a non-transport error stays `connected` with an ordinary message; Reconnect reuses the remembered session, re-runs verification, and never reuses a rejected trust decision (FR-015, FR-031)
- [X] T035 [US2] Render the plaintext warning persistently in the connect row, the remote pane banner, and the status bar for as long as a plain-FTP session lives, with no dismiss control (FR-028)
- [X] T036 [US2] Bind the active disconnected tab to the new session on connect, using the existing session-sharing rules, and activate the existing tab for the same profile instead of opening a second one (FR-012, FR-057)
- [X] T037 [US2] Add `components/connect/pane-state-machine.test.ts` and extend `connect-view.test.ts` with the seven states, the transitions in [contracts/pane-state-machine.md](./contracts/pane-state-machine.md), the prohibited transitions, "no stale remote content after disconnect", and "no blank pane during a tab switch" (SC-003)

**Checkpoint**: the right pane's state machine is observable and matches the contract.

---

## Phase 5: User Story 3 — Real browsing and transfer parity (Priority: P1)

**Goal**: both panes browse real data at the design's density, one toolbar acts on the focused
pane, and the in-flow transfer dock drives the existing queue and transfer pipeline.

**Independent Test**: against a real test server, perform every capability in the parity
checklist and confirm the behaviour matches today.

### Implementation for User Story 3

- [X] T038 [P] [US3] Create `components/pane/PanePath.svelte` (up, refresh, editable path) and restyle `components/browser/BreadcrumbBar.svelte` onto the token layer, keeping `lib/browser/breadcrumbs.ts` unchanged (FR-039, FR-034)
- [X] T039 [P] [US3] Create `components/pane/PaneColumns.svelte` with the shared column grid (name, size, modified, metadata) and the `--col-*` metrics, marking the active sort column and direction (FR-035, FR-038)
- [X] T040 [P] [US3] Create `components/pane/PaneBanner.svelte` for plaintext, offline, and permission errors, with a non-colour marker and no toast behaviour, and keep the last listing and selection visible while an error is shown (FR-028, FR-042, FR-094)
- [X] T041 [US3] Rewrite `components/browser/DirectoryList.svelte` to the design's 30 px rows on the shared grid for both panes, keeping the existing virtualisation (`startIndex`/`visibleCount`), the streaming partial state, hover/selected/cursor treatments, and identity-preserving selection (FR-033, FR-034, FR-036, FR-037, FR-068)
- [X] T042 [US3] Update `components/browser/directory-list.test.ts` for the 30 px row height, the column grid, partial-batch rendering, and selection surviving refresh, re-sort, and a recoverable error (FR-094)
- [X] T043 [US3] Create `lib/workspace/toolbar-availability.ts` with `lib/workspace/toolbar-availability.test.ts`: one pure function that reports `enabled`/`reason`/`active` per action from the focused pane's state, so unavailable actions are disabled with an explanation, and creating a folder, renaming, deleting, and refreshing all work in both panes subject to the existing protocol and permission capabilities (FR-006, FR-040, FR-042)
- [X] T044 [US3] Create `components/chrome/Toolbar.svelte` from `toolbar-availability.ts`, covering upload, download, new folder, rename, delete, hidden files, filter, link toggle, and the dock toggle with its live count badge (refresh lives in the pane path row per the prototype); delete `components/browser/BrowserToolbar.svelte` and `components/browser/PaneLinkToggle.svelte` and retarget `browser-toolbar.test.ts`
- [X] T045 [P] [US3] Create `components/dock/DockMeter.svelte` with the aggregate progress and throughput, and carry today's per-connection statistics block (completed files, bytes, average speed from `lib/transfers/stats.ts` `connectionStatistics`) into the dock head with its empty state, so attribution is not lost when the queue panel is replaced (FR-050, FR-051)
- [X] T046 [P] [US3] Create `components/dock/DockRow.svelte` with name, progress, speed, ETA, state, error, and the per-transfer actions the existing commands support — pause, resume, cancel, restart, discard partial, dismiss — wired to the same IPC methods the queue panel and recovery panel already call (FR-050)
- [X] T047 [US3] Create `components/dock/TransferDock.svelte`: Queue/Completed/Failed tabs with counts, aggregate meter, the per-connection statistics block, pause/resume all and clear completed, an internal scroller, `display: none` when collapsed, height capped at `min(216px, 24vh)`, in flow below the panes, no resize handle, collapsed by default on every launch (FR-048–FR-051, FR-054, SC-005). FR-051 still requires concurrency, bandwidth, cancel-all, priority and reordering, which the prototype's dock head has no room for: they live in a `more` icon button that opens a queue-settings popover (concurrency, bandwidth limit, cancel all), in drag-to-reorder queue rows, and in a per-row priority popover — the user-approved placement for FR-051
- [X] T048 [US3] Wire the dock controls to the existing commands exactly as mapped in [contracts/ipc-surface.md](./contracts/ipc-surface.md), delete `components/queue/QueueManager.svelte`, and retarget `components/queue/queue.test.ts` plus `lib/performance/acknowledgement.test.ts` to `components/dock/transfer-dock.test.ts`
- [X] T049 [US3] Delete `components/browser/DualPane.svelte` and retarget `components/browser/dual-pane.test.ts` to the `AppShell`/`Pane` behaviour it covered (splitter bounds, per-pane state, remote fallback slot). Done by extracting three pieces: `lib/browser/pane-engine.svelte.ts` (a headless rune engine that owns both pane states, mirroring, selection, keydown, transfers, overlays, split ratio and the `notifiedView` guard), `components/pane/PaneView.svelte` (one pane's markup) and `components/pane/PaneWorkspace.svelte` (global toolbar, split grid, both panes, splitter, conflict/prompt overlays). `dual-pane.test.ts` became `components/pane/pane-workspace.test.ts` rendering `components/pane/pane-workspace.harness.svelte`, which builds a real engine and forwards `onengine` so tests can assert pane state; `pane-view-sync.harness.svelte` and `lib/accessibility/workspace-a11y.test.ts` moved to the same harness with their assertions unchanged
- [X] T050 [US3] Wire the transfer entry points — toolbar, context menu, and drag-and-drop between panes — to the existing transfer pipeline, and keep the status bar summary and toolbar badge live while a transfer runs (FR-046, FR-047, SC-014). Toolbar upload/download and cross-pane drag-and-drop already live in `pane-engine.svelte.ts` (`uploadSelected`/`downloadSelected`/`dropOn`) and are pinned by `components/pane/pane-transfers.test.ts` (5 tests: toolbar upload, toolbar download, cross-pane drop, same-pane drop ignored, conflict → policy → retry). Liveness is unchanged: `ontransferstarted` refreshes `App.svelte`'s transfers and the existing `transfer:progress`/`transfer:state`/`queue:state` subscriptions keep `activeTransfers`, `pendingTransfers`, `totalSpeed`, `statusSummary` and the toolbar `dockCount` badge current — no timer polling was added. The per-pane ident action cluster that duplicated the toolbar was removed, matching the prototype where those actions exist only in the global toolbar. **Context menu deferred by design to T067** (`common/Menu.svelte`, Phase 7): there is no `contextmenu` handler anywhere in `apps/desktop/src` yet, and the pane row/More menus are delivered with the keymap and overlay work
- [X] T051 [US3] Implement the two delete confirmations: remote states the deletion is permanent with danger styling, local offers Move to Trash and uses the OS trash where available (FR-041). Added `components/common/ConfirmDialog.svelte` (`role="alertdialog"`, `aria-modal`, Escape cancels, danger tone with a `--danger-mark` dot) and an in-engine `confirmation` state with `requestConfirmation`/`resolveConfirmation`, replacing the OS `confirmAction` dialog. Copy: remote = "Delete on the server?" + "This deletion is permanent and cannot be undone." + "Delete permanently" on a danger button; local = "Move to the Trash?" + "You can restore it from the Trash." + "Move to Trash" (the Rust core already routes local deletes through `trash::delete`). A pending confirmation is resolved `false` before a new one opens so a stale dialog can never become an approval. Pinned by `components/pane/pane-delete.test.ts` (3 tests: local copy + `deletePath("local", …, true, undefined)`, remote danger copy + `deletePath("remote", …, true, connectionId)`, cancel issues no delete)
- [X] T052 [US3] Add `components/dock/transfer-dock.test.ts` cap/collapse/in-flow assertions and verify scenarios 1–6 of US3 plus the 900×600 dock cap by hand. `transfer-dock.test.ts` now has 10 tests including "stays in the layout flow with a fixed cap and its own scroller" (the dock renders in place rather than fixed/absolute, the cap is `max-height: min(216px, 24vh)` with no `resize`, and `.dock__list` owns `overflow-y: auto`) alongside the collapse-callback and collapsed-renders-nothing cases; the dock keeps `flex: none` so it never covers a pane, and at 900×600 `24vh` (144px) wins over the 216px cap

**Checkpoint**: browsing, file operations, and transfers all work through the new chrome and dock.

---

## Phase 6: User Story 4 — Sessions, saved places, and history without a sidebar (Priority: P2)

**Goal**: nothing the sidebar held is lost; tabs, reattachable sessions, saved servers,
recent history, directory favourites, and restore all reach the user from where the related
work happens.

**Independent Test**: two tabs on different profiles navigate independently, survive close and
reopen, favourites open from both More menus and the palette, and all state survives restart.

### Implementation for User Story 4

- [X] T053 [P] [US4] Restyle `components/tabs/TabBar.svelte` into a compact, horizontally scrollable strip with label, connection identity, close control, new-tab control, and overflow area, keeping its existing props (FR-007, FR-056)
  - **Done.** `TabBar.svelte` rewritten on tokens. The strip is `var(--h-row)` tall with a horizontally scrollable `.tabstrip__scroll` (`overflow-x: auto`, `scrollbar-width: thin`) so many tabs never widen the panes. Each tab is a button carrying the label, an optional uppercase identity line (`identityFor`, `--text-2xs`, `--tracking-wide`), an offline state in `--warning-text`, a Retry button when the last failure is retryable, and a close `IconButton icon="x" size="sm"`. An overflow `Popover` (`icon="more"`, `role="menu"`, `aria-current` on the active entry) lists every tab so a scrolled-away tab is always reachable, followed by a Reopen `Button` when `canReopen`, and a `folder-plus` "New tab" `IconButton`. The original prop names (`activeId`, `labelFor`, `connectedProfileIds`, `onselect`, `onclose`, `onadd`, `onretry`, `onreopen`, `canReopen`) are unchanged; `identityFor` is new and optional, passed from `App.svelte`'s `tabIdentity(tab)` as `PROTOCOL_LABEL[profile.protocol]`. The old `TabBar` tests and the now-unused `tab()` fixture and `BrowsingSession` import moved out of `components/favorites/favorites.test.ts` into a new `components/tabs/tabbar.test.ts` (8 tests: select/close/add, `aria-selected`, identity line, disconnected + Retry, live session unmarked, overflow contents + select + close, overflow hidden with one tab, Reopen only when `canReopen`).
- [X] T054 [US4] Implement per-tab state binding in `App.svelte`: remote path, selection, sort, hidden, filter, and history are per tab; the local pane's path and selection are per tab while its sort, hidden, and filter stay view-level; the right pane repaints from the active tab within 100 ms with no blank pane, and tab state survives a session going offline (FR-055, FR-061, FR-062)
  - **Done.** The pane engine gained `remoteHistory`, `remoteHistoryIndex`, `remoteSelectedItems`, and `localSelectedItems` options plus a single tab-restore `$effect` keyed on `tabId`. On a tab switch it applies the tab's view settings, restores the remote path with its own history and `historyIndex`, restores both panes' selections, and restores the local path with its history reset — reloading a pane only when that pane's path actually moved, so the switch issues exactly one listing per moved pane and never blanks. The effect runs *before* the connection and remote-path effects so their `appliedConnectionId`/path comparisons see the restored values and do not re-navigate or re-connect; going offline leaves the pane's path and history intact with an empty listing (`pending`), never a reset. A restore is not a navigation, so the restored local path is reported to the shell through `onlocalpathchange` directly rather than as a mirror transition, which keeps a linked tab change to exactly one mirror. Local sort, hidden, and filter stay view-level (asserted). `App.svelte` feeds `remoteHistory`/`remoteHistoryIndex` and the harness forwards the new props. New `components/pane/pane-tab-state.test.ts` (6 tests): remote path rebind + one `openRemote`, history restore then `back()`, remote selection restore, per-tab local path + selection, view-level local sort survives a switch, and a tab going offline settles without losing its path.
- [X] T055 [US4] Implement the tab close rules: the adjacent tab becomes active, closing the last tab creates a new disconnected tab, switching tabs rebinds the right pane to the selected tab's state without forcing a connect, disconnect, or navigation change, transfers keep running, and a session with no tab stays reattachable until explicitly disconnected (FR-018, FR-019, FR-020, FR-060)
  - **Done.** The rules moved out of `App.svelte` into a pure `lib/tabs/tab-set.ts` so they are testable and the shell stays an orchestrator. `closeTab(set, tabId, defaults)` returns the surviving tabs, the new active id, and the closed tab (for Reopen): a non-active close keeps the current tab active, an active close picks the neighbour on the right and falls back to the left, and closing the last tab yields a fresh disconnected tab at `.` so exactly two panes stay visible. An unknown id returns the set untouched with `closed: null`, so a double close cannot drop a second tab. `App.svelte`'s `closeTab` now delegates, pushes the closed tab onto `closedTabs`, and re-points `selectedConnectionId` at whatever connection the new active tab is bound to. Transfers are untouched by a close (the dock is driven by `transfers`, not by tabs) and nothing disconnects a session implicitly — the only `disconnect` call sites are the explicit command and choosing another server — so a session with no tab stays reattachable. `lib/tabs/tab-set.test.ts` (6 close tests): neighbour-right, fall-back-left, non-active close, last-tab replacement, survivor state untouched, unknown id.
- [X] T056 [US4] Add the reattachable-sessions section to `components/connect/ConnectView.svelte`, sourced from live connections with no open tab, activating the tab binding rather than reconnecting (FR-025)
  - **Done.** `ConnectView` renders an "Open sessions" section first in contract order, and only when a session is reattachable. The list is now produced by `reattachable(active, tabs)` in `lib/tabs/tab-set.ts` (3 tests: unbound sessions listed, a bound session dropped, non-`connected` states ignored) instead of an inline filter, and `App.svelte`'s `reattachSession` binds the existing connection to a tab via `ensureTab` — it never calls `connect`. Two new `connect-view.test.ts` cases prove selecting a session calls `onsession` with that `connectionId` and never `onconnect`, and that the section disappears when nothing is reattachable (15 tests in the file).
- [X] T057 [US4] Add the local Places list and the connection's directory favourites to both panes' More menus, with the local-pane entry disabled and explained while no remote session is active (FR-044) — `lib/browser/places.ts` builds Home/Desktop/Downloads/Documents from a resolved home directory (`browser_resolve_path` never expands `~`, but `resolve_local` falls back to home for an unreadable path), `components/pane/PaneMenu.svelte` renders the Places group (current path marked `aria-current`) and the Directory favorites group (disabled entry with an explanation when no session, an empty note otherwise) through the shared `Popover`, `PaneView`/`PaneWorkspace` forward the props, and `App.svelte` resolves home once in `onMount`, feeds `localPlaces(...)` and the active connection's favourites, and navigates the local pane through `openPlace`. `pane-menu.test.ts` covers placement, navigation, the disabled explanation, favourite opening and the empty note.
- [X] T058 [US4] Extend `lib/commands/registry.ts` with saved servers, directory favourites, tabs, recently closed tabs (FR-058), the interactive dock toggle, the connect view's connect and new-session actions, and the pane-focus commands, keeping destructive actions excluded, and extend `lib/commands/registry.test.ts` (FR-080, FR-084) — `PaletteAction` gained `resume-session`, `reopen-tab`, `new-tab`, `toggle-dock` and `focus-pane`; `RegistryInput` gained optional `reopenableSessions` (the connect view's open sessions) and `closedTabs`; `App.svelte` feeds both and dispatches every new action, with remote focus disabled and explained until a session exists. Registry tests cover the session entries, the reopenable closed tabs, the dock/pane commands and a word-level assertion that no destructive or disconnecting command is offered.
- [X] T059 [US4] Wire restoration through the unchanged `lib/tabs/restore.ts` so restored tabs come back disconnected and the clean-workspace preference is honoured, and extend `lib/tabs/restore.test.ts` to assert no connection attempt of any kind (FR-059, FR-087, SC-013) — the call site in `App.svelte` documents that no session is passed as open, so restoration never reattaches. `restore.test.ts` grew to 8 tests: every restored tab is `disconnected` and `restored`, the clean-workspace preference returns `[]` without touching the network, an explicit `tabsRestore`-only assertion proves no `connect`/`reconnect`/`disconnect` of any kind (SC-013), and a tab is only attached when its session is already open.
- [X] T060 [US4] Add tab and restore tests covering scenarios 1–8, including the composer's unknown-target path ending in the prefilled modal editor with nothing created — `pane-tab-state.test.ts` grew to 8 (per-tab connection/path/selection/sort/history, round-tripping A→B→A without leaking either way, and one engine kept across switches so in-flight pane work is never torn down), `tab-set.test.ts` to 10 (the last tab is replaced again on a second close, so both panes always have a home), `connection-editor.test.ts` (4) covers the unknown-target prefill with nothing created and the shared create/edit modal, and scenarios 2–8 stay covered by `tab-set`, `connect-view`, `pane-menu`, `registry` and `restore` tests.

**Checkpoint**: the sidebar's capabilities are redistributed and provably persisted.

---

## Phase 7: User Story 5 — Keyboard-first operation and overlays (Priority: P2)

**Goal**: the design system's keymap is the documented standard and every overlay is a
keyboard-operable, focus-restoring dialog.

**Independent Test**: perform navigation, selection, transfer, rename, delete, filter, palette,
link, dock, hidden-file, inspect, and preview actions with no pointer on both platform
layouts, and complete a credential prompt and a delete confirmation.

### Implementation for User Story 5

- [X] T061 [P] [US5] Create `lib/platform/glyphs.ts` (pure platform detection plus ⌘/Ctrl glyph mapping, no OS plugin) with `lib/platform/glyphs.test.ts`, and set `data-os` on `<html>` from `main.ts` for glyph rendering only
- [X] T062 [P] [US5] Create `components/common/Kbd.svelte` rendering a shortcut with the platform's modifier glyph and an accessible label
- [X] T063 [US5] Create `lib/keyboard/keymap.ts` as one declarative table with `pane`, `app`, and `overlay` scopes, the modifiers of FR-076, and the compatibility aliases of FR-078; test that no combo is claimed twice in one scope, that the sidebar toggle is absent (FR-077), and that every binding names an intent
- [X] T064 [US5] Rewrite `lib/keyboard/browser.ts` around `keymap.ts`, adding select-all, Quick Look, F2 rename, delete, upload/download, filter, link, dock toggle, hidden toggle, refresh, and Escape routing; extend `lib/browser/selection.ts` with `selectAll` and range extension plus tests in `lib/browser/selection.test.ts` (FR-037, FR-076)
- [X] T065 [US5] Replace the ad-hoc `handleGlobalKeydown` in `App.svelte` with dispatch from `keymap.ts`, keeping Escape-for-overlay and Cmd/Ctrl+K, and removing the sidebar shortcut without repurposing it
- [X] T066 [P] [US5] Create `components/common/Dialog.svelte` as the shared overlay shell: scrim, elevation, focus trap via `lib/accessibility/focus.ts`, Escape to cancel, footer ordering with the danger action last, and focus restoration to the invoker (FR-079, FR-083)
- [X] T067 [P] [US5] Create `components/common/Menu.svelte` as a keyboard-operable menu (arrow keys, Home/End, Escape, typeahead) for context, overflow, and group menus (FR-082)
- [X] T068 [US5] Restyle `components/connections/CredentialPrompt.svelte`, `HostKeyPrompt.svelte`, and `SecurityPrompt.svelte` onto `Dialog.svelte` with no change to their decisions, prompts, or secret handling: certificates stay validated and host keys verified by default, a host-key change keeps warning, and any override keeps requiring an explicit action while staying scoped to and indicated for the session (FR-026, FR-027). `SecurityPrompt` keeps its plain-FTP warning, and a certificate error keeps rendering as a blocking, non-dismissable alert carrying the `certificate_invalid` code and its remediation text — no override control is added because none exists today (FR-030). Keep `credential-prompt.test.ts` and `host-key-prompt.test.ts` green, and add `components/connections/security-prompt.test.ts` covering the plain-FTP warning text and the blocking certificate alert
- [X] T069 [US5] Restyle onto `Dialog`/`Menu`, with no change to their logic or copy: `components/common/TextPrompt.svelte`, `components/transfers/ConflictDialog.svelte`, the delete confirmations, `components/workspace/CommandPalette.svelte` (keeping destructive entries out of the palette, FR-081, FR-084), and the server-favorite and directory-favorite dialogs — `SaveFavoriteDialog`, `EditFavoriteDialog`, `DeleteFavoriteDialog`, `ReuseCredentialDialog`, `CredentialImpactDialog`, `DeleteCredentialDialog`, and `components/favorites/SaveDirectoryFavoriteDialog.svelte`; keep their existing suites green (FR-079, FR-083)
- [X] T070 [US5] Make pane row and pane More menus keyboard-operable and applicability-filtered, from `Menu.svelte` (FR-082, FR-045)
- [X] T071 [US5] Add keymap coverage tests that assert every FR-076 binding resolves to the documented intent in the right scope, plus focus-restoration tests for dialog and menu close, and a test that status and transfer-completion announcements use a polite live region without moving focus (FR-085)

**Checkpoint**: the documented keymap works and no overlay loses focus.

---

## Phase 8: User Story 6 — Design fidelity in both themes (Priority: P2)

**Goal**: the token layer is the only palette and both themes meet the design system's
contrast, type, motion, and focus rules.

**Independent Test**: with a saved connection and a populated queue, compare both themes at
900×600 and the default size against the design-system specimens.

### Implementation for User Story 6

- [ ] T072 [P] [US6] Extend `styles/tokens.test.ts` with a WCAG AA contrast assertion over the documented text/background, status-pill, disabled, and focus-ring pairs in both themes (FR-066, SC-006)
- [ ] T073 [US6] Add `prefers-reduced-motion` handling in `app.css` so menus, the dock, and overlays lose motion or reduce to opacity, and route all component transitions through the motion tokens (FR-070)
- [ ] T074 [US6] Audit and fix the 2 px focus ring with offset on rows, buttons, tabs, the splitter, dock controls, and menu items in both themes, along with scrollbar, selection, and text rendering, all sourced from the token layer rather than hard-coded values (FR-071, FR-075, SC-007)
- [ ] T075 [US6] Add `watchSystemTheme()` to `lib/theme/apply.ts` — a `matchMedia("(prefers-color-scheme: dark)")` change subscription that re-applies `data-theme` only while the preference is System — wire it from `main.ts`, and extend `lib/theme/theme.test.ts` to cover a live OS appearance change under the System preference, an explicit Light/Dark preference ignoring the OS, and that preference persisting across restart (FR-064, FR-065)
- [ ] T076 [US6] Sweep the ported components for type scale, weight, tracking, radius, and elevation correctness, and remove any gradient, glow, glass, or shadow on an ordinary surface (FR-069, SC-015)
- [ ] T077 [US6] Walk the design-system specimens at 900×600 and the default size in both themes, list every deviation, and fix them before closing the story; then complete the keyboard-only pass of SC-008 end to end and record it
- [ ] T078 [US6] Confirm no flash of the wrong theme: `tokens.css` supplies a light default before the preference loads and `applyTheme` sets `data-theme` before first paint

**Checkpoint**: both themes are complete peers and measurable against the published contrast table.

---

## Phase 9: User Story 7 — Secondary tools stay reachable (Priority: P3)

**Goal**: preferences, inspector, preview, recovery, quit, and automation are reachable from the
new chrome and look like the rest of the app.

**Independent Test**: from a fresh launch, open each secondary surface and confirm unchanged
behaviour.

### Implementation for User Story 7

- [X] T079 [P] [US7] Create `components/chrome/OverflowMenu.svelte` with Preferences, Automation, connection profile management, and the other application-level actions, each with an accessible name (FR-006)
- [X] T080 [US7] Move the preferences and automation entry points out of the deleted sidebar into the overflow menu and confirm no capability is left unreachable
- [X] T081 [P] [US7] Restyle `components/inspector/Inspector.svelte` onto `Dialog.svelte`, keeping read-only local permissions, editable remote permissions, recursive apply, and path copy (FR-043)
- [X] T082 [P] [US7] Restyle `components/previews/InternalPreview.svelte` and keep the native-preview fallback behaviour unchanged
- [X] T083 [P] [US7] Restyle `components/automation/AutomationPanel.svelte`, `ClientList.svelte`, `AuditView.svelte`, and `PendingApprovalDialog.svelte` onto the shared primitives with default-disabled, local-only behaviour unchanged
- [X] T084 [US7] Add the non-covering recovery notice above the panes when interrupted transfers were restored, leading to the dock's recovery actions (FR-053)
- [X] T085 [US7] Create `components/chrome/QuitConfirm.svelte` on `Dialog.svelte` and move the inline `quitPrompt`/`waitToQuit`/`quitAfterCancelling`/`waitForTransfers` logic out of `App.svelte` into named functions in `lib/lifecycle/quit.ts` beside the existing `prepareAndQuit()`, so an active transfer offers wait or cancel and never quits silently; behaviour must stay identical and the window-close listener in `App.svelte` keeps working (FR-052)
- [X] T086 [US7] Update `components/inspector/inspector.test.ts`, `components/transfers/recovery.test.ts`, and `components/automation/automation.test.ts` for the new hosts, and verify the US7 independent test by hand

**Checkpoint**: nothing that lived in the sidebar is unreachable.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: remove the temporary bridge, prove the invariants, and update the documentation.

- [ ] T087 Migrate every remaining retired token name under `src/` to its design token, component by component, keeping the visual result identical
- [ ] T088 Delete `styles/compat.css` and flip `styles/retired-tokens.test.ts` to strict mode so any retired name fails the suite (CT-1 removal gate)
- [ ] T089 Delete only the components the port actually replaced, after a final reference audit: `components/transfers/TransferList.svelte` and `components/transfers/TransferProgress.svelte` with their tests, once T048 has removed `QueueManager`; keep `components/server-favorites/FavoritesList.svelte` and `GroupMenu.svelte` because they are still reachable from the overflow menu — retarget the six suites that render them (`components.test.ts`, `connect.test.ts`, `credentials.test.ts`, `favorites-list.test.ts`, `performance.test.ts`, `server-favorites.test.ts`) rather than deleting the components
- [ ] T090 Update `docs/desktop.md` (two-pane layout, connect view, dock, no sidebar) and `docs/testing.md` (frontend suite coverage) to match the shipped UI
- [ ] T091 Run the complete gate set from [quickstart.md](./quickstart.md): `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace --locked`, `RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps --locked`, `cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml`, then `npm run lint && npm run format && npm test && npm run build`
- [ ] T092 Walk all 40 rows of the parity checklist in `spec.md` in the running app and record the result per row (SC-001, FR-086)
- [ ] T093 Run the secret check (SC-012): search logs, error strings, fixtures, and rendered DOM text for passwords, passphrases, private keys, and tokens, and confirm the composer rejects secret material
- [ ] T094 Confirm the final diff touches only `apps/desktop/src/**`, `docs/**`, and `specs/007-desktop-prototype-port/**`; `design/`, `crates/**`, `apps/desktop/src-tauri/**`, `Cargo.lock`, and `package-lock.json` are unchanged, no dependency was added, and the Rust workspace, Tauri shell, and frontend gate commands all pass on the final tree (FR-088–FR-090, FR-093, SC-009, SC-010)

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup; blocks every story.
- **US1 (Phase 3)**: depends on Foundational. Establishes the shell every later story renders inside.
- **US2 (Phase 4)**: depends on US1 (needs the right pane and the status bar).
- **US3 (Phase 5)**: depends on US1 and US2 (the toolbar binds to the focused pane and the dock sits below the panes; the connect view is the right pane's disconnected body).
- **US4 (Phase 6)**: depends on US2 and US3 (tabs drive the right pane and the pane state it rebinds).
- **US5 (Phase 7)**: depends on US1–US3 (the keymap dispatches to pane, toolbar, and dock actions).
- **US6 (Phase 8)**: depends on the surfaces it audits; run it after US3 and can finish in parallel with US4/US5.
- **US7 (Phase 9)**: depends on US1 (the overflow lives in the titlebar) and US5 (`Dialog`).
- **Polish (Phase 10)**: depends on every story being complete.

### Story dependency graph

```text
Setup → Foundational → US1 ─┬→ US2 ──┬→ US3 ──┬→ US4
                            │        │        ├→ US5 ─→ US7
                            │        │        └→ US6
                            └──────────────────→ US7
```

### Within each story

Tests come before the implementation task they cover; layout primitives before the components
that compose them; wiring after the components exist; manual verification last.

### Parallel opportunities

- Phase 2: T010–T014 are five independent new files.
- US1: T016–T019 are four independent new components.
- US2: T026 and T027 are two independent pure modules with their own tests.
- US3: T038–T040 (pane parts) and T045–T046 (dock parts) are independent.
- US4–US7: every task marked `[P]` creates a distinct file.
- Cross-story: once US3 is complete, US6 can run alongside US4 and US5.

---

## Parallel Example: User Story 3

```bash
# Independent pane parts:
Task: "Create components/pane/PanePath.svelte and restyle BreadcrumbBar"
Task: "Create components/pane/PaneColumns.svelte"
Task: "Create components/pane/PaneBanner.svelte"

# Independent dock parts:
Task: "Create components/dock/DockMeter.svelte"
Task: "Create components/dock/DockRow.svelte"
```

---

## Implementation Strategy

### MVP first

1. Phase 1 (Setup) and Phase 2 (Foundational).
2. Phase 3 (US1) — a real two-pane workspace with the real local pane.
3. **STOP and validate**: the two-pane shell at 900×600, no sidebar, splitter persists.
4. Demo.

### Incremental delivery

1. US1 → two-pane workspace.
2. US2 → the connect state machine.
3. US3 → browsing and transfer parity (first operationally complete build).
4. US4 → tabs, saved places, history, restore.
5. US5 → keymap and overlays.
6. US6 → theme and fidelity audit.
7. US7 → secondary tools.
8. Polish → token cleanup, docs, full gates.

Each step is a separate reviewable change; no step rewrites the whole UI.

### Notes

- `[P]` means a different file with no incomplete dependency.
- Commit after each task or tight group; keep `git status --porcelain design/` empty.
- If a Rust gate fails during a UI task, the task reached into a crate — revert it rather than
  adjusting the crate ([quickstart.md](./quickstart.md)).

---

## Phase 11: Convergence

**Purpose**: close the four gaps that this convergence pass found outside the already-open
T061–T094 scope. Everything else that remains is already scheduled above; these tasks are
additive and do not supersede any existing task.

- [ ] T095 [HIGH] Restore the connection-profile duplicate action per FR-023 (missing) — `duplicateProfile()` existed at `App.svelte:659` before the sidebar was deleted and no equivalent exists now: `ConnectView.svelte` only exposes `oncreate`, and `lib/commands/registry.ts` keeps a stray `"duplicate"` keyword with nothing behind it. Re-add duplication as a thin adapter action (`{ ...profile, id: crypto.randomUUID(), displayName: "<name> (copy)", createdAt/updatedAt = now, lastUsedAt = null }` handed to the existing `ipc.createProfile`) reachable from the connect view's saved-server row overflow and the palette, reusing the existing credential reference exactly as before and never copying, re-deriving, or logging secret material. Keep the naming, exclusion, and persistence rules of the pre-port behaviour, and if the copy ever needs more than field cloning, plan it into `thriftp-core` first (Constitution II). Extend `components/connect/connect-view.test.ts` with duplicate-is-offered-and-creates-a-copy and duplicate-never-touches-the-secret cases

- [ ] T096 [HIGH] Remove the second chrome row and the shadow session state in the toolbar area per FR-003, FR-062, plan: one global toolbar (contradicts) — `App.svelte:1658` fills `AppShell`'s `toolbar` grid row with a raw `<select>` bound to `selectedConnectionId` plus a native "Save as favorite" `<button>`, while the designed `components/chrome/Toolbar.svelte` renders inside `PaneWorkspace.svelte` and therefore in the `panes` row. That picker is not in the spec, the plan, or the tasks, it appears and disappears with `active.length` and shifts the layout, it is the only chrome row still on native controls, and it is a second source of truth: `selectedConnectionId` is re-derived from the active tab in `selectTab`, `closeTab`, and `ensureTab` (`App.svelte:994`, `1009`, `942`, `647`), so picking another session there desynchronises the right pane from the active tab. Delete the snippet, derive the remote pane's `connectionId` from the active tab's `connectionProfileId` alone, and route "save current server as a favorite" through the connect view or the overflow menu instead

- [ ] T097 [MEDIUM] Reconcile the unreachable server-favorites panel components per FR-001, T089 (unrequested) — T089 tells the implementer to keep `components/server-favorites/FavoritesList.svelte` and `GroupMenu.svelte` "because they are still reachable from the overflow menu", but nothing outside the test files renders either component: saved servers, pinning, and group display now live in `components/connect/ConnectView.svelte`, and group assignment lives in `SaveFavoriteDialog.svelte`, so server-favorites parity is already met without them. Delete both components together with `favorites-list.test.ts` and the parts of `components.test.ts`, `connect.test.ts`, `credentials.test.ts`, `performance.test.ts`, and `server-favorites.test.ts` that only mount them, keeping `save-favorite.test.ts`, `edit.test.ts`, and the remaining dialog suites green; if a group *management* surface is genuinely wanted, the spec must be extended first rather than a second favorites panel reintroduced (FR-001)

- [ ] T098 [MEDIUM] Extract `App.svelte`'s remaining inline chrome to reach the plan's orchestrator target per plan: App.svelte stays an orchestrator, CT-2 (partial) — the file is 2261 lines (script to 1613, markup 1615–2144, styles 2145–2261) against the plan's ≤800-line and ≤150-markup-line target. Move the inline Preferences modal, the inline quit prompt (landing with T085), and the residual banner/notice styling into components and token-layer styles, keep `App.svelte` owning state, effects, and IPC wiring, and leave the ordering, focus trapping, and Escape behaviour of every extracted overlay unchanged. Note the resulting line counts in the task so T094's final audit can see the target was met

**Checkpoint**: profile duplication works again, the toolbar is the single chrome row above the panes, no unreachable components remain, and `App.svelte` is back to orchestration only.
