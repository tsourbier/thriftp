# Contract — IPC surface consumed by the port

**Status**: unchanged. This document is the inventory the port relies on and the evidence for
FR-088/FR-089/FR-091. It adds nothing.

- **Commands added**: none.
- **Commands changed (name, arguments, or result shape)**: none.
- **Commands removed**: none.
- **Events added, changed, or removed**: none.
- **Rust files touched by this feature**: none outside `apps/desktop/src`.

The client at `apps/desktop/src/lib/ipc/client.ts` wraps **76 commands in 77 call sites**
(`directory_list` is called for both local and remote listings from one helper). The Tauri
shell registers 94 handlers in `apps/desktop/src-tauri/src/lib.rs`; the port uses the same 76
it uses today, and the remaining 18 stay registered and unused, exactly as before.

## Commands by area

| Group (n) | Commands | Port surface that uses them |
|---|---|---|
| `browser_*` (12) | `cancel_listing`, `chmod`, `chmod_recursive`, `delete`, `mkdir`, `open_local`, `open_remote`, `probe_directory`, `refresh`, `rename`, `resolve_path`, `stat` | both panes' listings, up/enter/refresh, rename, new folder, delete, properties, path resolution |
| `connections_*` (10) | `connect`, `create`, `delete`, `disconnect`, `get_profile`, `list`, `reconnect`, `test`, `trust_host_key`, `update` | right-pane state machine, connection editor, reconnect, security prompts, connect-view reattachable sessions |
| `connection_history_*` (2) | `list`, `clear` | connect view "Recent", overflow menu "Clear history" |
| `credentials_*` (4) | `delete`, `get_impact`, `list_reusable`, `remove` | credential impact/delete/reuse dialogs |
| `directory_favorites_*` (5) | `create`, `delete`, `list`, `reorder`, `update` | connect view directory favourites, save-directory-favorite dialog |
| `favorites_*` (12) | `connect`, `create`, `delete`, `get`, `get_preferences`, `list`, `rename_group`, `set_group`, `set_pinned`, `set_preferences`, `test_connection`, `update` | connect view server list, groups and pinning, favourite editor |
| `inspector_get` (1) | `inspector_get` | inspector overlay |
| `preferences_*` (2) | `get`, `set` | preferences overlay, theme and start-clean-workspace |
| `preview_*` (3) | `open`, `read`, `close` | Quick Look (Space) and the internal preview overlay |
| `queue_*` (8) | `cancel_all`, `get`, `pause`, `reorder`, `resume`, `set_bandwidth`, `set_concurrency`, `set_priority` | dock head controls and per-row priority/reorder |
| `ssh_keys_*` (2) | `list`, `validate` | SFTP key field in the connection editor |
| `tabs_*` (3) | `list`, `restore`, `save` | tab strip, restoration on launch, overflow menu recent tabs |
| `transfers_*` (10) | `cancel`, `clear_history`, `discard_partial`, `dismiss`, `get`, `list`, `pause`, `restart`, `resume`, `start` | dock rows, upload/download, conflict and recovery prompts |
| `workspace_*` (2) | `get`, `set` | split ratio and layout persistence |

## Dock control mapping

Every dock control is an existing command. This is the reason no command was added:

| Control | Command | Note |
|---|---|---|
| Pause all | `queue_pause` | already a whole-queue operation, takes no identifier |
| Resume all | `queue_resume` | same |
| Clear completed | `transfers_clear_history` | returns the number cleared |
| Per-transfer pause / resume / cancel / restart / dismiss | `transfers_pause` / `transfers_resume` / `transfers_cancel` / `transfers_restart` / `transfers_dismiss` | each takes a `transferId` |
| Priority | `queue_set_priority` | `low` / `normal` / `high` |
| Reorder | `queue_reorder` | ordered id list |
| Cancel all | `queue_cancel_all` | requires `confirmed: true` — the confirmation overlay stays |
| Discard partial data | `transfers_discard_partial` | recovery flow |

## Events

| Event | Payload | Consumed by |
|---|---|---|
| `directory:batch` | `DirectoryBatchPayload` (`partial` / `complete`) | both panes' listings, streamed and virtualised |
| `directory:error` | `DirectoryErrorPayload` | pane banner, `offline` guard when `code === "host_lost"` |
| `transfer:progress` | `TransferProgressEvent` | dock rows and aggregate meter |
| `transfer:state` | `TransferStateEvent` | dock rows, status bar summary, completion announcements |
| `queue:state` | `QueueView` | dock head controls and aggregate state |

## Rules the UI must keep

1. **No secret ever reaches the view.** The client never returns a password, passphrase, or
   private key; credential entry goes straight to the command and the prompt is cleared.
   No overlay may echo a secret, put it in a `title`, a `data-*` attribute, or a log line.
2. **Destructive commands keep their guard.** `browser_delete` requires a confirmation
   overlay; `queue_cancel_all` requires `confirmed: true`; local deletes keep using the OS
   trash.
3. **Plain FTP stays warned.** A profile whose protocol is `ftp` renders the plaintext
   warning in the connect row, the pane banner, and the status bar for as long as the session
   lives.
4. **No polling loops.** The port subscribes to the five events and issues the same initial
   reads it issues today; it must not add timer-based refresh to keep the dock or panes fresh.
5. **All commands stay in `lib/ipc/client.ts`.** Components receive data and callbacks; they
   never call `invoke` directly.
