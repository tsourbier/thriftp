# Phase 1 Data Model — Desktop prototype port

## Scope

**No Rust type changes.** This feature touches no crate, no Tauri command, and no persisted
schema. Everything below is a **frontend view model**: a presentation projection over data
that already arrives through the IPC client, plus the small amount of pure view state the
port introduces (focused pane, dock visibility, restore phase, overlay stack).

The distinction matters for review: if a model below ever needs a value the IPC layer does
not already send, the change belongs in the plan, not in the component.

All models live in TypeScript under `apps/desktop/src/lib/` or as `$state`/`$derived` inside
`App.svelte` and the pane/connect/dock components. Where a model has logic, the logic is a
pure function in `lib/` with a unit test.

---

## 1. `RightPaneState` — the pane's presentation state

A discriminated union with seven members, matching the spec's state machine exactly.

| Member | Payload | Source |
|---|---|---|
| `disconnected` | `{ lastError?: DesktopError; selectedTargetId?: string }` | no bound session |
| `connecting` | `{ profileId, displayName, protocol, startedAt }` | `ConnectionView.state === "connecting"` |
| `verifying` | `{ profileId, prompt: "credential" \| "host_key" \| "certificate" \| "plain_ftp" }` | `connecting` **plus** a pending overlay request |
| `connected` | `{ connectionId, profileId, protocol, transportWarning?, security }` | `ConnectionView.state === "connected"` |
| `offline` | `{ connectionId, profileId, reason: DesktopError, lastListingId }` | `ConnectionView.state === "error"` **with** `error.code === "host_lost"` |
| `disconnecting` | `{ connectionId }` | `ConnectionView.state === "disconnecting"` |
| `restoring` | `{}` | launch-time restore of saved tab state in flight |

Projection rules (the whole reason this model exists):

- `verifying` is **not** a core state. It is `connecting` with a pending credential, host-key,
  certificate, or plain-FTP confirmation. It exists so the pane can render the overlay and so
  the state machine can route rejection back to `disconnected`.
- `offline` is derived from **the `host_lost` error code only**. `network`, `timeout`,
  `host_unavailable`, `permission_denied`, and every other code keep the pane `connected`
  and surface an ordinary error. Error message text is never inspected (FR-015).
- `restoring` is presentation-only and terminals: it settles in `disconnected`, or in
  `offline` when a saved session is still tracked by the core but unusable. It never opens a
  connection (FR-011, FR-059).
- A tab switch **rebinds** the state from the selected tab's binding; it is not a transition
  (FR-018).

Pure function: `projectRightPaneState(input) → RightPaneState` in
`lib/workspace/pane-state.ts`, with tests covering all seven members, the `host_lost` guard,
and `verifying` precedence over `connected`.

## 2. `PaneModel` — one pane's view

```ts
type PaneSide = "local" | "remote";

type PaneModel = {
  side: PaneSide;
  focused: boolean;
  path: { kind: "local" | "remote"; value: string };  // local is always process-local
  listing: {
    listingId: string | null;
    entries: FileEntryView[];
    loading: "idle" | "partial" | "complete";
    error: DesktopError | null;
  };
  selection: { anchor: number; active: number; paths: string[] }; // index-based, pruned on refresh
  view: { sort: SortKey; direction: "asc" | "desc"; hidden: boolean; filter: string };
  history: { back: string[]; forward: string[] };
  freeSpace: { bytes: number | null; reported: boolean };
};
```

`local.view.*` is **view-level** and resets on launch; `remote.view.*` is per tab (FR-055).
The left pane never has a connection binding.

Pure functions: `lib/browser/view.ts` (`sortEntries`, `filterEntries`, `visibleEntries` —
unchanged) and `lib/browser/selection.ts` (extended with `selectAll` and `extendRange`).

## 3. `TabSessionModel` — the tab ↔ session binding

```ts
type TabSessionModel = {
  tabId: string;
  label: string;
  profileId: string | null;      // null = ad-hoc/unnamed tab
  connectionId: string | null;   // null = disconnected
  state: RightPaneState;         // as projected in §1
  remote: { path: string; view: PaneView; history: { back: string[]; forward: string[] }; selection: Selection };
  local: { path: string; selection: Selection };  // per tab, but not local sort/hidden/filter
  dirty: boolean;                // unsaved changes, e.g. a filter mid-typing
};
```

Invariants (asserted in `lib/tabs/restore.test.ts` extensions):

- At most one tab is active; exactly one exists at all times (closing the last tab creates a
  new disconnected tab, FR-019).
- `connectionId === null ⇒ state.kind === "disconnected"`.
- A single `connectionId` may be referenced by several tabs; disconnecting it moves every tab
  bound to it to `offline` and no other tab (FR-017).
- A session with zero tabs stays reattachable until explicitly disconnected (FR-020).
- Restoration produces tabs with `connectionId === null` (FR-059).

## 4. `ConnectSurfaceModel` — the right pane while disconnected

```ts
type ConnectEntry =
  | { kind: "session"; connectionId: string; profileId: string; protocol: Protocol; security: SecurityState }
  | { kind: "favorite"; favoriteId: string; groupLabel: string | null; pinned: boolean; profileId: string; protocol: Protocol; host: string; security: SecurityState }
  | { kind: "profile"; profileId: string; displayName: string; protocol: Protocol; host: string }
  | { kind: "directoryFavorite"; favoriteId: string; label: string; remotePath: string; profileId: string };

type ConnectSurfaceModel = {
  sections: { reattachable: ConnectEntry[]; servers: ConnectEntry[]; recents: ConnectEntry[] };
  composer: { text: string; matches: ComposerMatch };
  lastError: DesktopError | null;
  loading: boolean;
};
```

Section sources, all existing commands: `connections_list` + `favorites_list` (servers, in
their configured group and pinned order), `directory_favorites_list` (only entries whose
profile is reachable from the current local pane), `connection_history_list` (recents,
successful connections only), and the live `ConnectionView` set (reattachable sessions with
no open tab).

`SecurityState` is `{ protocol: "ftp" | "ftps" | "sftp"; plaintext: boolean; verified: boolean }`
derived from the profile. `plaintext: true` is what makes both the connect row and the pane
banner render the plain-FTP warning (FR-074).

## 5. `ComposerMatch` — target resolution

```ts
type ComposerMatch =
  | { kind: "none" }
  | { kind: "unique"; profileId: string }
  | { kind: "ambiguous"; profileIds: string[] }
  | { kind: "unknown"; parsed: ParsedTarget }
  | { kind: "invalid"; reason: string };

type ParsedTarget = { user: string | null; host: string; port: number | null; protocol: Protocol | null };
```

Pure function `resolveTarget(text, profiles) → ComposerMatch` in
`lib/connect/composer.ts`. Rules (FR-021, [contracts/connect-view.md](./contracts/connect-view.md)):

- Matching is against saved profiles only; it never creates a profile and never connects to a
  target that has no saved profile.
- `unique` connects immediately. `ambiguous` lists the candidates for an explicit choice.
  `unknown` opens the connection editor prefilled from `parsed`. `invalid` shows an inline
  message and changes nothing.

## 6. `DockModel` — the transfer dock

```ts
type DockModel = {
  collapsed: boolean;              // default true, never persisted
  tab: "queue" | "completed" | "failed";
  rows: TransferRow[];             // derived from transfers_list + queue_get + events
  aggregate: { totalBytes: number | null; transferredBytes: number; throughput: number | null };
  queue: { paused: boolean; concurrencyLimit: number; bandwidthLimitBytesPerSecond: number | null };
};

type TransferRow = {
  id: string;
  direction: TransferDirection;
  state: TransferState;
  name: string;                    // derived from the destination/source path basename
  progress: { transferred: number; total: number | null; ratio: number | null };
  speed: number | null;
  remainingSeconds: number | null;
  error: string | null;
  actions: ("pause" | "resume" | "cancel" | "restart" | "discard" | "dismiss")[];
};
```

`actions` contains only what an existing command can perform: `transfers_pause`,
`transfers_resume`, `transfers_cancel`, `transfers_restart`, `transfers_discard_partial`, and
`transfers_dismiss`. There is no reveal-in-file-manager command, so the dock does not offer one
and this feature adds none (FR-088, FR-090).

`collapsed` and `tab` are component state, not persisted (the spec persists no dock height and
the dock is not restored expanded). Height is CSS: `min(216px, 24vh)`, `display: none` when
collapsed, no resize handle (FR-054).

## 7. `ChromeModel` — header, toolbar, and status bar

```ts
type ChromeModel = {
  focusedPane: PaneSide;           // Tab / Shift+Tab moves it; never changes pane contents
  platform: "mac" | "other";       // glyph rendering only
  toolbar: { [action: string]: { enabled: boolean; reason: string | null; active: boolean } };
  status: {
    connection: { kind: "none" } | { kind: "active"; label: string; state: RightPaneState["kind"] };
    security: SecurityState | null;
    context: string | null;        // the pane's transient message
    transfers: string;             // "2 of 5 · 1.4 GB left"
    throughput: string | null;
  };
};
```

`toolbar[action].enabled` is computed by one pure function
`lib/workspace/toolbar-availability.ts` from the focused pane's state, so the toolbar cannot
drift from what the pane can actually do (FR-006). Actions the focused pane cannot perform are
rendered disabled with a `reason` string used as the tooltip.

## 8. `OverlayModel` — the modal stack

```ts
type Overlay =
  | { kind: "connection-editor"; profile: ConnectionProfile | null; prefill?: ParsedTarget }
  | { kind: "credential"; request: CredentialRequest }
  | { kind: "host-key"; request: HostKeyRequest }
  | { kind: "security"; request: SecurityRequest }
  | { kind: "delete"; target: DeleteTarget; danger: true }
  | { kind: "conflict"; conflict: ConflictRequest }
  | { kind: "inspector"; entry: FileEntryView }
  | { kind: "preview"; previewId: string; mode: "native" | "internal" | "metadata" }
  | { kind: "favorites"; editor: FavoriteEditState }
  | { kind: "preferences"; draft: Preferences }
  | { kind: "automation"; panel: AutomationPanelState }
  | { kind: "quit"; prompt: QuitPromptState }
  | { kind: "recovery"; panel: RecoveryState }
  | { kind: "text-prompt"; prompt: TextPromptState };
```

Invariants: at most one overlay visible; every overlay traps focus, closes on Escape, and
restores focus to the invoking element (FR-079); destructive overlays set `danger: true` and
put the confirm action last (FR-083); no overlay is opened for routine browsing (FR-084).

## 9. Persistence — what is written and what is retired

| Record | Fields used by the port | Retired |
|---|---|---|
| `WorkspaceLayout` | `split_ratio`, theme preference reference, tab list | `sidebar_visible`, `sidebar_sections`, `hub_tab` (read and ignored, never written back) |
| `Preferences` | `theme` (`system`/`light`/`dark`), start-clean-workspace | none |
| Tabs (`tabs_save`/`tabs_restore`) | tab order, active tab, per-tab remote path/selection/view, local path/selection | any sidebar selection |
| Favourites, directory favourites, history, queue, transfers | unchanged | none |

No migration is performed; a pre-port `workspace.json` loads and the retired fields are
dropped on the next save (see [research.md](./research.md) R6).

## 10. Verifiable invariants

These are the assertions the component and unit tests are written against:

1. `projectRightPaneState` never yields `offline` for a code other than `host_lost`.
2. `restoring` is always followed by `disconnected` or `offline`, never by `connecting`.
3. Exactly two panes exist in the DOM at every state, and the left one is always local.
4. The dock is `display: none` when `collapsed`, and its height is never larger than
   `min(216px, 24vh)` when expanded.
5. `resolveTarget` never returns `unique` for text that matches zero or several profiles.
6. `toolbar[action].enabled` is `false` whenever the focused pane cannot perform the action.
7. Every shortcut in `lib/keyboard/keymap.ts` resolves inside exactly one scope, and no combo
   is claimed twice in the same scope.
8. Every icon name used by a component exists in the 37-icon inventory.
