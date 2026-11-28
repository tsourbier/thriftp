# Feature Specification: Desktop Prototype UI Port

**Feature Branch**: `007-desktop-prototype-port`
**Created**: 2026-11-28
**Status**: Draft
**Input**: Port the frozen UI prototype in `design/` into the real desktop app. Replace the current desktop presentation with the prototype's design, wired to the real core, as a presentation and interaction port with no behaviour change. Exactly two panes; local always left; right pane is a connect view until connected and reverts on disconnect; transfer dock starts collapsed and never covers the panes; light and dark themes follow the OS by default. Every capability the app has today must still work. CLI and MCP surfaces are untouched.

**Design references (frozen, read-only)**
- `design/design-system.html` — authoritative design intent: colour, type, spacing, icons, keymap, motion, depth.
- `design/tokens.css` — reusable token layer and porting entry point.
- `design/prototype/index.html`, `prototype.css`, `prototype.js` — visual and interaction reference only. The prototype's file listings and connection data are fake and MUST NOT appear in the product.

## Clarifications

### Session 2026-11-28

- **Q: Window chrome — native OS decorations or the prototype's custom titlebar?**
  A: Keep native OS window decorations. The prototype's titlebar content becomes an in-app header directly below the native title bar; the fake traffic-light controls and caption buttons are not ported.
- **Q: Tabs and multiple connections — the prototype has none, but the product, the constitution, and the existing specs require them. Drop them or keep them?**
  A: Keep tabs and multiple simultaneous connections. Tabs become a compact, design-adapted strip in the in-app header. Each tab keeps independent navigation state, and transfers continue across tab switches.
- **Q: Where do pane actions live — one global toolbar or a toolbar in each pane?**
  A: One global toolbar in the header acting on the focused pane, as in the prototype. Each pane keeps its own identity header, path row, breadcrumbs, and More menu, and no second action row is added.
- **Q: What happens when a target is submitted through the connect view's inline `user@host:port` composer?**
  A: The composer is a resolver, not a quick-connect. It filters the saved servers, and submitting an unknown target opens the existing connection editor prefilled with the parsed target. Connecting always uses a saved profile, so nothing is persisted without a deliberate save and no unsaved-session capability is added.
- **Q: Where do the capabilities currently in the far-left sidebar live once the sidebar is removed?**
  A: Distribute them: saved servers, active sessions, and recent connection history live in the right-pane connect view; directory favorites live in the pane More menus (including the local pane) and the command palette; automation lives in a header overflow menu. No Places/Servers/Favorites sidebar is reintroduced in any form.
- **Q: Is the local pane's state per tab and persisted, or shared across tabs?**
  A: Keep today's split. The local path and local selection are per tab and persisted with the tab. The local pane's sort order, hidden-file toggle, and filter stay view-level: they are shared across tabs and reset on launch. No persisted-session field is added for them.
- **Q: How does the right pane learn that a connected session was lost?**
  A: The pane derives Offline in the presentation layer from a remote-operation failure whose error code identifies a transport loss, and keeps the last listing read-only. No new event, command, or core state is added, and error text is never used for classification.
- **Q: How tall is the expanded transfer dock, and can the user resize it?**
  A: Fixed at the design system's metric, `min(216px, 24vh)`, scrolling internally and never user-resizable. Today's `40vh` cap is replaced, and no new persisted height or drag handle is added.
- **Q: On launch, do restored tabs reconnect automatically or come back disconnected?**
  A: They come back disconnected. Tabs, paths, and selections are restored, but no connection is opened without an explicit user action, so Restoring never ends in a silent auto-connect. The first connect after launch is always user-initiated.
- **Q: Is the connection editor a modal overlay or an inline surface of the right pane?**
  A: One modal overlay for both creating and editing, as today. The connect view offers saved servers, recent connections, the target composer, and a New connection action that opens that same overlay; no second editing form is built inside the pane.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — A true two-pane workspace (Priority: P1)

A person opens Thriftp and immediately sees a local file browser on the left and the right pane in its connect state. There is no sidebar, no places rail, and no third panel. They can resize the two panes with the splitter and give either pane focus.

**Why this priority**: The two-pane structure is the foundation of the port. Nothing else can be judged until the shell, pane focus, splitter, and fixed local-left rule exist.

**Independent Test**: Launch the app with no saved session. Confirm exactly two panes are present, the left pane shows real local content, the right pane shows the connect view, the sidebar is absent at every window size, and the splitter persists a new ratio across restart.

**Acceptance Scenarios**:

1. **Given** the app is launched, **When** the main window appears, **Then** exactly two file panes are visible and no sidebar, places rail, or third browser panel exists.
2. **Given** either pane has focus, **When** the user presses Tab, **Then** focus moves to the other pane and the previously active pane loses its active treatment.
3. **Given** the splitter is dragged, **When** the user restarts the app, **Then** the saved split ratio is restored within the supported bounds.
4. **Given** the window is at its supported minimum size, **When** both panes and the collapsed dock are shown, **Then** neither pane is hidden or overlapped and each pane keeps a usable listing area.
5. **Given** the dock is expanded with many transfers, **When** the window is at its supported minimum size, **Then** the dock stays within its capped height, scrolls internally, offers no resize handle, and does not overlay either pane.

---

### User Story 2 — The right pane's connect state machine (Priority: P1)

A person connects to a saved server from the right-pane connect view. While connecting they see an honest in-progress state. If verification or credentials are required, the relevant prompt appears. Once connected, the connect view is replaced by the remote browser. Disconnecting returns the pane to the connect view, never to a stale remote listing.

**Why this priority**: The right pane's state machine is the defining interaction of the new shell and the point where a presentation port can accidentally change behaviour.

**Independent Test**: With one saved server, connect, cancel a credential prompt, reconnect and succeed, then disconnect. Observe every state and confirm the right pane never shows a stale or partially connected remote listing.

**Acceptance Scenarios**:

1. **Given** the right pane is disconnected, **When** the user selects a saved server, **Then** the pane enters Connecting and shows progress plus a cancel action.
2. **Given** a connection needs a host-key decision, **When** the connection reaches verification, **Then** a verification overlay appears above the still-visible Connecting state, and declining returns the pane to the connect view with an actionable message.
3. **Given** the connection succeeds, **When** the first real listing batch arrives, **Then** the remote browser replaces the connect view and the pane header shows the session, protocol, and security state.
4. **Given** a connected remote pane, **When** the user activates Disconnect, **Then** the pane enters Disconnecting briefly and settles in the connect view with saved servers and recent history.
5. **Given** a connected remote pane, **When** the network drops unexpectedly, **Then** the pane enters Offline with the last listing shown read-only, the reason stated, and Reconnect and Choose another connection actions.
6. **Given** the pane is Offline, **When** the user chooses another connection, **Then** the previous session is not presented as connected and the new session follows the normal Connecting path.

---

### User Story 3 — Real browsing and transfer parity (Priority: P1)

A person browses local and remote directories with the prototype's density and controls, selects multiple rows, sorts columns, creates folders, renames, deletes, previews, inspects, and moves files between panes. Listings, sizes, dates, permissions, connection state, and transfer progress are real and come from the existing application services.

**Why this priority**: The port is only successful if the new presentation drives every existing capability. Visual fidelity without operational parity would be a regression.

**Independent Test**: Using a real test server, perform every operation in the parity checklist and confirm each result matches the current application's behaviour and the existing acceptance tests.

**Acceptance Scenarios**:

1. **Given** a connected remote pane, **When** the listing streams in, **Then** the first entries appear before enumeration completes, a loading indicator remains until it finishes, and scrolling and selection stay responsive.
2. **Given** rows in either pane, **When** the user Shift-clicks, Cmd/Ctrl-clicks, or activates a column header, **Then** selection and per-pane sorting behave exactly as specified in the existing browser workflow requirements.
3. **Given** a remote selection, **When** the user activates Delete, **Then** a danger-styled confirmation states that remote deletion is permanent, and cancelling makes no change.
4. **Given** a local selection, **When** the user activates Delete, **Then** a confirmation offers Move to Trash and the item is moved to the operating system trash when available.
5. **Given** selected files in one pane, **When** the user activates Upload or Download, uses the context menu, or drags rows to the other pane, **Then** the existing transfer flow starts with the same conflict, progress, and error behaviour.
6. **Given** a transfer is running, **When** the user navigates, switches tabs, or opens the inspector, **Then** the transfer continues and the collapsed dock's badge and the status bar keep reflecting it.

---

### User Story 4 — Sessions, saved places, and history without a sidebar (Priority: P2)

A person keeps several tabs open on different servers, returns to saved servers and recent connections from the connect view, and opens directory favorites from the remote pane. Nothing that used to live in the sidebar is lost; it is reachable where the related work happens.

**Why this priority**: Removing the sidebar is a structural rule, but the capabilities it held are mandated by the product's existing specifications. This story makes the redistribution explicit.

**Independent Test**: Open two tabs on different profiles, navigate each independently, close and reopen a tab, use a saved server from the connect view, open a directory favorite from either pane's More menu and the palette, and confirm all state survives a restart.

**Acceptance Scenarios**:

1. **Given** two tabs on different servers, **When** the user switches tabs, **Then** each tab shows its own connection, path, selection, sort, and history, and the other tab's transfers continue.
2. **Given** the active tab is closed, **When** another tab exists, **Then** the adjacent tab becomes active; when no tab remains, a new disconnected tab is created so both panes remain present.
3. **Given** the right pane is disconnected, **When** it renders, **Then** it lists saved servers with their group and pinned ordering, recent successful connections, and a New connection action.
4. **Given** a connected remote pane, **When** the user opens either pane's More menu, **Then** directory favorites for the active connection are available alongside the standard pane actions, and the local pane entry is disabled with an explanation while no remote session is active.
5. **Given** a saved directory favorite, **When** it is chosen from the palette or a pane More menu, **Then** the remote pane navigates to it using the existing favorite resolution rules.
6. **Given** the connect view's target composer, **When** the user types part of a saved server, **Then** matching saved servers are offered; submitting a known target connects to it, and submitting an unknown target opens the connection editor prefilled without creating anything.
7. **Given** a workspace that was saved with connected tabs, **When** the app is relaunched, **Then** the tabs and their paths are restored and every tab is disconnected until the user connects, with no connection attempt of any kind.
8. **Given** the connect view, **When** the user chooses New connection, **Then** the same modal connection editor opens as when editing a saved profile, over the unchanged two-pane workspace, and cancelling returns to the connect view with the panes untouched.

---

### User Story 5 — Keyboard-first operation and overlays (Priority: P2)

A person drives the app from the keyboard using the design system's keymap, opens the command palette, uses the context menu, and resolves prompts and dialogs without losing their place.

**Why this priority**: The design system defines the keymap as part of the product, and the current app already supports keyboard browsing. The port must add the missing bindings rather than regress them.

**Independent Test**: With no pointer, perform navigation, selection, upload, download, rename, delete, filtering, palette, link, queue, and hidden-file actions using only the documented keys on both macOS and Windows/Linux layouts, and complete a credential prompt and a delete confirmation.

**Acceptance Scenarios**:

1. **Given** focus is in a pane, **When** the user presses Space, **Then** Quick Look opens for the focused item without moving selection.
2. **Given** a pane with multiple rows, **When** the user presses Cmd/Ctrl+A, **Then** all visible rows in that pane are selected.
3. **Given** focus is in the local pane with a remote connection active, **When** the user presses Cmd/Ctrl+U, **Then** the selected local items are queued for upload.
4. **Given** a connected remote pane, **When** the user presses Cmd/Ctrl+J, **Then** the transfer dock toggles between collapsed and expanded without covering either pane.
5. **Given** any overlay is open, **When** the user presses Escape, **Then** the overlay closes without performing its primary action and focus returns to the invoking control.
6. **Given** the command palette is open, **When** the user types a server, favorite, tab, or safe action name, **Then** matching entries are ranked and can be run from the keyboard.

---

### User Story 6 — Design fidelity in both themes (Priority: P2)

A person uses Thriftp in light or dark appearance, following the operating system by default, and sees the prototype's density, typography, iconography, focus treatment, and motion rather than the old ad-hoc styling.

**Why this priority**: The visual system is the reason for the port. A two-pane layout that keeps the old styling would not satisfy the request.

**Independent Test**: With a saved connection and a populated queue, capture both themes at the supported minimum and default window sizes and compare against the design-system specimens for surfaces, type, rows, pills, focus, and overlays.

**Acceptance Scenarios**:

1. **Given** the operating system is in dark appearance and the preference is System, **When** the app starts, **Then** the dark palette is used; changing the OS appearance while running updates the app without restart.
2. **Given** the preference is Light or Dark, **When** the app restarts, **Then** that explicit appearance is used regardless of the OS setting.
3. **Given** both themes, **When** text, status pills, disabled rows, and focus rings are measured, **Then** they meet the design system's AA contrast targets and no meaning is carried by colour alone.
4. **Given** reduced motion is enabled, **When** menus, the dock, or overlays open, **Then** motion is removed or reduced to an opacity change.

---

### User Story 7 — Secondary tools stay reachable (Priority: P3)

A person reaches preferences, the file inspector, preview, recovery, quit handling, and MCP automation from the new shell without a sidebar.

**Why this priority**: These are required capabilities but not part of the core browsing loop. They need a clear home so nothing disappears with the sidebar.

**Independent Test**: From a fresh launch, open preferences, the inspector for both pane types, an internal preview, the recovered-transfer notice, the quit confirmation with an active transfer, and the automation panel, and confirm each behaves as before.

**Acceptance Scenarios**:

1. **Given** the header, **When** the user opens the overflow menu, **Then** Preferences, Automation, and the other application-level actions are available with accessible names.
2. **Given** a selection in either pane, **When** the user opens the inspector, **Then** metadata, permissions, and path copying behave as before, and local permission editing remains unavailable.
3. **Given** interrupted transfers were restored at launch, **When** the app is usable, **Then** a non-covering recovery notice appears above the panes and leads to the dock's recovery actions.
4. **Given** active transfers, **When** the user attempts to quit, **Then** the existing wait-or-cancel choice is presented and the app does not quit silently.

### Edge Cases

- **No saved servers**: the connect view shows a clear empty state with New connection as the primary action, not a blank pane.
- **Connect failure**: the failure is reported inside the connect view with the target and a retry action; the pane remains usable and no stale remote listing is shown.
- **Unknown target in the composer**: the connection editor opens prefilled and the composer keeps the typed target so cancelling loses nothing; no profile is created until the editor is saved.
- **Composer target matches several saved servers**: the matching saved servers are listed for an explicit choice; the app does not guess.
- **Host-key change**: the changed key is surfaced with the existing warning severity and cannot be accepted without an explicit, session-scoped action.
- **No pane focused**: toolbar actions that require a pane are disabled rather than applied to a stale pane, and the pane focus state is restored when focus returns.
- **Plain FTP**: the warning is shown before connecting and remains visible for the whole session as a pane banner, protocol pill, and status-bar item. It cannot be dismissed while connected.
- **Disconnect during transfers**: transfers that no longer need a browsing session keep their state; the pane shows the connect view and the dock and status bar continue to reflect queue activity.
- **Close the last tab**: a new disconnected tab is created so the two panes never disappear.
- **Close a tab on a shared connection**: other tabs on the same connection keep their state; if the connection is lost, all its tabs become Offline together.
- **Transport failure that is not a loss**: the failed operation reports its error and the pane stays Connected, because only an error code identifying a transport loss moves the pane to Offline.
- **Local view state after restart**: the local pane reopens at the restored local path with default sort, hidden-file, and filter settings, because that view state is not persisted. The remote pane keeps the state stored with its tab.
- **Long paths and deep trees**: breadcrumbs truncate from the middle, the editable path remains reachable, and the pane never scrolls horizontally as a whole.
- **Very large listing**: first entries render immediately, the loading indicator persists, and selection, scrolling, and keyboard navigation stay responsive.
- **Permission denied or protocol limitation**: the action reports an actionable error and the pane remains usable; unsupported controls are disabled with an explanation.
- **Empty directory**: the pane shows the design system's empty state with a drop target, not a blank list.
- **Dock expanded at minimum window size**: the panes shrink to their minimum usable height and the dock scrolls internally at its capped height; it never overlays the panes and offers no resize handle.
- **Many transfers**: the dock's Queue, Completed, and Failed tabs and its counts remain accurate, and the collapsed badge reflects the queue.
- **System theme changes while an overlay is open**: the overlay updates in place and keeps focus.
- **Palette during Connecting**: connection-dependent actions are disabled or omitted; disconnecting can still be reached.
- **Screen reader**: pane identity, selection count, connection state, security state, and transfer completion are announced without moving focus.
- **Restored workspace with a missing profile**: the tab becomes disconnected or offline with an explanation; the app does not crash or silently drop the tab.

## Requirements *(mandatory)*

### Structure and layout

- **FR-001**: The main window MUST contain exactly two file panes and no sidebar, places rail, servers panel, or favorites panel in any form, at every supported window size.
- **FR-002**: The left pane MUST always be the local filesystem browser. It MUST never be replaced by a remote view, a connect view, or a placeholder.
- **FR-003**: The right pane MUST be bound to the active tab's session and MUST show either the connect view, a connecting/verifying state, the remote browser, an offline state, or the disconnecting state.
- **FR-004**: The two panes MUST be separated by a visible splitter that supports pointer dragging and keyboard adjustment, with a persisted ratio inside supported bounds.
- **FR-005**: Each pane MUST have a focusable active state, and Tab MUST move focus between the panes without changing their contents.
- **FR-006**: The in-app header MUST sit below the native OS title bar and MUST contain the product identity, global connection status, application-level actions, the tab strip, and a single browsing toolbar. The toolbar MUST act on the focused pane, MUST reflect that pane's hidden-file, filter, and link state, and MUST disable any action the focused pane cannot currently perform.
- **FR-007**: The tab strip MUST be compact and horizontally scrollable, and MUST not introduce a third content column or reduce the two-pane rule.
- **FR-008**: The status bar MUST remain visible and MUST show connection state, security state, a context message, transfer summary, and throughput when available.
- **FR-009**: At the supported minimum window size, both panes MUST retain a usable listing area, the header MUST not overlap content, and no horizontal page scrolling MUST occur.
- **FR-010**: All layout regions MUST be keyboard reachable in a logical order, with panes, toolbar, tab strip, and dock in a predictable sequence.

### Right-pane state machine

The right pane has the following user-visible states. The left pane is always Local and is not part of this machine.

| State | What the right pane shows | Allowed exits |
|-------|---------------------------|---------------|
| Disconnected | Connect view: saved servers, recent connections, New connection, and any last error | Connecting |
| Connecting | Connection target, progress, and Cancel | Verifying, Connected, Disconnected (with error) |
| Verifying | The Connecting state with a credential, host-key, certificate, or plain-FTP confirmation overlay | Connecting, Disconnected (on cancel or reject) |
| Connected | Real remote browser with listing, path controls, protocol and security state, and Disconnect | Offline, Disconnecting |
| Offline | Last listing read-only, reason, Reconnect, Choose another connection | Connecting, Disconnecting, Disconnected |
| Disconnecting | Remote content disabled with a disconnecting indication | Disconnected |
| Restoring | Launch-time restoration of the active tab's saved state, with the connect view disabled until it settles | Offline, Disconnected |

```mermaid
stateDiagram-v2
    [*] --> Restoring: launch with a restorable tab
    [*] --> Disconnected: launch with no saved tab
    Restoring --> Offline: saved session still tracked but not usable
    Restoring --> Disconnected: tab state restored, no automatic connection
    Disconnected --> Connecting: choose server or submit connection
    Connecting --> Verifying: credentials, host key, certificate, or plain-FTP confirmation
    Verifying --> Connecting: approved
    Verifying --> Disconnected: rejected or cancelled
    Connecting --> Connected: established and first listing
    Connecting --> Disconnected: failed
    Connected --> Offline: unexpected loss
    Offline --> Connecting: reconnect
    Offline --> Disconnected: choose another
    Connected --> Disconnecting: user disconnects
    Offline --> Disconnecting: user disconnects
    Disconnecting --> Disconnected: closed
```

Tab switches are not transitions of the active session: they rebind the right pane to the selected tab's current state. A tab that is already connected becomes Connected without reconnecting.

- **FR-011**: The right pane MUST start in Disconnected when no saved tab is restored and in Restoring while the active tab's saved state loads. Restoring MUST settle in Disconnected, or in Offline when a saved session is still tracked but unusable, and MUST never open a connection on its own; the first connection after launch MUST be user-initiated.
- **FR-012**: Selecting a saved server or submitting the connect view's composer MUST move the pane to Connecting; the pane MUST NOT display remote content until the first real listing is available. The active disconnected tab MUST become bound to the new session, and if a tab for the same profile is already open, that tab MUST be activated instead.
- **FR-013**: Cancel during Connecting or Verifying MUST return the pane to Disconnected without leaving a partial session or a stale listing.
- **FR-014**: A failed connection MUST return the pane to Disconnected with an actionable error that names the target; the app MUST remain usable.
- **FR-015**: Unexpected connection loss MUST move the pane to Offline, retain the last listing read-only, state the reason, and offer Reconnect and Choose another connection. Loss MUST be detected from a remote-operation failure whose error code identifies a transport loss; error messages MUST NOT be pattern-matched, and a failure that is not a transport loss MUST NOT move the pane to Offline.
- **FR-016**: Explicit Disconnect MUST pass through Disconnecting and MUST end in Disconnected. A remote listing MUST NOT remain interactive after the disconnect completes.
- **FR-017**: Disconnecting the active session MUST also mark every other tab bound to that session as Offline; it MUST NOT mark tabs on other sessions.
- **FR-018**: Switching tabs MUST rebind the right pane to the selected tab's current state; it MUST NOT force a connect, disconnect, or navigation change.
- **FR-019**: Closing the active tab MUST activate an adjacent tab if one exists, and MUST create a new Disconnected tab if none remains, so exactly two panes are always visible.
- **FR-020**: Closing a tab MUST NOT cancel transfers or silently disconnect a session that other tabs or transfers still use. A session with no open tab MUST remain reattachable until explicitly disconnected.
- **FR-021**: The connect view MUST list saved servers in their configured group and pinned order, list recent successful connections, list active sessions that have no open tab for reattachment, and offer New connection. The New connection action MUST open the same connection editor used to edit an existing profile, presented as a modal overlay over the workspace; the connect view MUST NOT embed a second connection form. Its target composer MUST filter the saved servers as the user types; submitting a target that matches a saved server MUST connect to that server, and submitting an unknown target MUST open the existing connection editor prefilled from the parsed target. The composer MUST NOT create a profile implicitly and MUST NOT connect to a target that has no saved profile. If a target matches several saved servers, the matching servers MUST be listed for an explicit choice.
- **FR-022**: The connect view MUST remain usable while a connection attempt is failing and MUST preserve the selected server and last error.

### Connection and security

- **FR-023**: Connection profiles MUST support create, edit, duplicate, delete, save, group, pin, and persistence between sessions with the same rules as today, all through that one modal editor. The editor MUST keep today's focus trapping, Escape-to-cancel, and unsaved-change handling.
- **FR-024**: Connection setup MUST support FTP, FTPS, and SFTP with the existing protocol-specific fields, authentication methods, port, timeout, and test-connection behaviour.
- **FR-025**: Multiple simultaneous connections MUST remain possible, one per tab session, with tabs as the primary session switcher and reattachment from the connect view available for a session that has no open tab.
- **FR-026**: TLS certificates MUST be validated by default, SSH host keys MUST be verified, and unexpected host-key changes MUST warn.
- **FR-027**: Any certificate or host-key override MUST require an explicit user action, MUST be scoped to the session, and MUST remain visibly indicated for that session.
- **FR-028**: Plain FTP MUST warn before connecting and MUST keep a persistent warning in the remote pane and status bar while connected. The warning MUST NOT be a dismissible toast.
- **FR-029**: Passwords, passphrases, private keys, and tokens MUST never be displayed in the connect view after entry, in listings, in the status bar, in logs, or in error messages. Secret entry MUST occur only in the existing dedicated credential prompts. The connect view's target composer MUST accept only user, host, port, and protocol syntax and MUST reject secret material.
- **FR-030**: Every credential prompt, SSH host-key prompt, plain-FTP confirmation, and any certificate decision the app presents MUST remain available and MUST use the design system's overlay treatment. The app presents no certificate override today, so an unverifiable certificate MUST remain a blocking, clearly worded error and the port MUST NOT introduce a bypass control (FR-026).
- **FR-031**: Reconnect MUST use the existing remembered-session behaviour and MUST NOT bypass security prompts or silently reuse a rejected trust decision.
- **FR-032**: The connect view MUST NOT imply that a password is stored in the window. It MUST describe the keychain or agent as the credential source and prompt only when the existing flow requires it.

### Browsing and file operations

- **FR-033**: The local pane MUST browse the real local filesystem with navigation, metadata, sorting, filtering, hidden-file control, and path display.
- **FR-034**: The remote pane MUST browse the real remote filesystem with navigation, metadata where provided, sorting, filtering, hidden-file control, breadcrumbs, and an editable path.
- **FR-035**: Both panes MUST use the design system's row grid and show name, size, modified date, and a metadata column: type/mode for local, permissions for remote where available.
- **FR-036**: Listings MUST render the first available entries before enumeration completes and MUST show a non-blocking loading indicator while more entries arrive.
- **FR-037**: Users MUST be able to select a single row, a Shift range, and a Cmd/Ctrl toggle set, and selections MUST survive refresh and re-sort by item identity where the item still exists.
- **FR-038**: Each pane MUST sort independently by name, size, modified date, and type; re-activating the active column MUST toggle direction and the active column and direction MUST be visible. The remote pane's sort, hidden-file, and filter state MUST persist with the tab; the local pane's MUST be view-level, shared across tabs, and reset on launch.
- **FR-039**: Navigation MUST include up one level, back and forward through visited locations, refresh, breadcrumb jumps, editable path entry, and opening a directory with Enter or a double click.
- **FR-040**: Users MUST be able to create folders, rename, delete, and refresh in both panes, subject to existing protocol and permission capabilities.
- **FR-041**: Remote deletes MUST require confirmation that states the deletion is permanent and MUST use the danger treatment. Local deletes MUST require confirmation and MUST use the operating system trash where available.
- **FR-042**: Unsupported operations MUST be disabled with an explanation or fail with an actionable message; they MUST NOT appear to succeed.
- **FR-043**: The existing inspector, native preview, internal preview fallback, and path-copy behaviour MUST remain available for both panes, with local permissions read-only and remote permission editing and recursive apply retained.
- **FR-044**: Directory favorites MUST remain associated with their connection profiles, persist across sessions, and be reachable from both pane More menus and the command palette. The local pane entry MUST be disabled with an explanation when no remote session is active.
- **FR-045**: The pane More menu and row context menu MUST contain the actions relevant to that pane and selection, including open, upload or download, new folder, rename, delete, preview or inspect, copy path, and favorite current directory. Pane headers MUST carry pane identity, the connection or path context, and the More menu; they MUST NOT add a second copy of the global toolbar's action group.

### Transfers and the queue dock

- **FR-046**: Upload, download, recursive directory transfer, multi-selection transfer, and drag and drop between panes MUST use the existing transfer pipeline and MUST NOT block the interface.
- **FR-047**: Transfer progress, speed, estimated remaining time, state, and errors MUST remain accurate and consistent across the panes, status bar, notifications, and dock.
- **FR-048**: The transfer dock MUST start collapsed on every launch. While collapsed it MUST NOT occupy pane space and MUST expose its state through the toolbar badge and the status bar summary.
- **FR-049**: The dock MUST toggle with the toolbar control and Cmd/Ctrl+J. When expanded it MUST occupy its own in-flow region below the panes and MUST shrink the panes rather than overlay them.
- **FR-050**: The dock MUST provide Queue, Completed, and Failed views with counts, aggregate progress, pause/resume all, clear completed, per-transfer pause, resume, cancel, restart, discard, and dismiss behaviour.
- **FR-051**: The dock MUST preserve queue concurrency, bandwidth limit, priority, reordering, cancel-all, persistence, and per-connection statistics.
- **FR-052**: Transfer conflicts MUST use the existing overwrite, skip, rename, and apply-to-all choices and MUST NOT block unrelated browsing or queue activity.
- **FR-053**: Interrupted transfers restored at launch MUST be surfaced in a non-covering recovery notice above the panes and MUST remain actionable from the dock.
- **FR-054**: The dock MUST never cover either pane at any supported size, including while expanded with many transfers; its own content MUST scroll. Its expanded height MUST be capped at the design system's metric (`min(216px, 24vh)`) and MUST NOT be user-resizable.

### Tabs and sessions

- **FR-055**: The app MUST support multiple browsing tabs, each with its own connection binding, remote path, remote sort, remote hidden-file and filter state, history, and selection. The tab MUST also carry the local path and local selection. The local pane's sort, hidden-file toggle, and filter MUST remain view-level rather than per tab.
- **FR-056**: The tab strip MUST show a readable tab label, the connection or profile identity, a close control, a new-tab control, and an overflow area for many tabs.
- **FR-057**: Opening a saved server or a new connection MUST create or activate its tab using the existing session-sharing rules.
- **FR-058**: Closing and reopening tabs MUST work, with recently closed tabs reopenable from the tab overflow menu and the command palette.
- **FR-059**: Open tabs and locations MUST be restored on launch by default, and the existing preference for starting with a clean workspace MUST be honoured. Restoration MUST NOT open a connection; every restored tab that is not already bound to a live session MUST come back Disconnected.
- **FR-060**: Transfers MUST continue while the user switches tabs, closes a tab, or navigates in another tab.
- **FR-061**: Tab state MUST persist without loss when the connection is offline, when the app quits normally, and when the workspace is restored.
- **FR-062**: The active tab's state MUST drive the right pane, and switching tabs MUST be acknowledged within 100 ms without a blank pane.

### Appearance and interaction system

- **FR-063**: The port MUST adopt the design system's token layer as the single source for colour, typography, spacing, radii, elevation, motion, and layout metrics. Components MUST NOT introduce independent palettes.
- **FR-064**: The app MUST support light and dark appearance as equal themes, follow the operating system by default, and allow an explicit Light or Dark preference that persists.
- **FR-065**: Changing the OS appearance while the app runs MUST update the app when the preference is System, without restart or loss of state.
- **FR-066**: Text, controls, status pills, disabled states, and focus indicators MUST meet the design system's AA contrast targets in both themes, and colour MUST NOT be the sole carrier of state.
- **FR-067**: The port MUST use the design system's icon set and stroke conventions and MUST NOT add an icon dependency. Icon-only controls MUST have accessible names and tooltips.
- **FR-068**: Rows MUST use the design system's density, 30 px row height, shared column grid, hover, selected, and cursor states, and pane-local scrolling.
- **FR-069**: The port MUST avoid gradients, glass, glows, radii above the design limit, and shadows on ordinary surfaces. Shadows are reserved for overlays as specified.
- **FR-070**: Motion MUST use the design system's durations and easing, and MUST respect the operating system's reduced-motion setting.
- **FR-071**: Focus MUST be visible with the design system's 2 px ring and offset on every interactive element, including rows, buttons, tabs, the splitter, and the dock.
- **FR-072**: The pane identity MUST clearly distinguish Local from Remote through label, icon, and content, not only through colour.
- **FR-073**: The remote pane header MUST show the session identity, protocol pill, security chip, and Disconnect for an active connection. Disconnect MUST NOT appear while disconnected.
- **FR-074**: Protocol pills and security indicators MUST use the design system's treatment, with plain FTP presented as a warning rather than a neutral state.
- **FR-075**: Scrollbars, selection, focus, and text rendering MUST follow the token layer in both themes.

### Keyboard, palette, and overlays

- **FR-076**: The keyboard map in `design/design-system.html` is normative for this feature. The app MUST support, in the appropriate pane or application context:
  - Move cursor: Arrow Up/Down; extend selection: Shift+Arrow Up/Down; first/last: Home/End; page: Page Up/Page Down, with Shift extending.
  - Select all: Cmd+A on macOS, Ctrl+A on Windows/Linux.
  - Open: Enter or double click.
  - Go up: Cmd+Up or Backspace on macOS, Ctrl+Up or Backspace on Windows/Linux.
  - Quick Look: Space.
  - Switch pane: Tab and Shift+Tab.
  - Upload: Cmd+U / Ctrl+U. Download: Cmd+D / Ctrl+D.
  - Rename: F2.
  - Delete: Cmd+Delete or Delete on macOS; Ctrl+Delete or Delete on Windows/Linux.
  - New folder: Shift+Cmd+N / Ctrl+Shift+N.
  - Filter current pane: Cmd+F / Ctrl+F.
  - Command palette: Cmd+K / Ctrl+K.
  - Link or unlink panes: Shift+Cmd+L / Ctrl+Shift+L.
  - Queue dock: Cmd+J / Ctrl+J.
  - Hidden files: Shift+Cmd+H / Ctrl+Shift+H.
  - Refresh: F5.
  - Close overlay: Escape.
- **FR-077**: The former sidebar toggle shortcut MUST NOT be implemented because no sidebar exists. It MUST NOT be repurposed silently.
- **FR-078**: The existing Backspace-to-parent, Alt+Left/Right history, Ctrl/Cmd+H hidden-file, and Cmd/Ctrl+I inspector bindings MUST remain accepted as compatibility aliases where they do not conflict with the operating system, but the design-system bindings MUST be the documented ones.
- **FR-079**: Keyboard focus MUST be restored to the invoking item after any overlay closes, and focus MUST never be lost to the document body.
- **FR-080**: The command palette MUST open with Cmd/Ctrl+K and MUST search saved servers, directory favorites, tabs, recently closed tabs, and safe application actions. Destructive actions MUST remain excluded.
- **FR-081**: The palette MUST be fully keyboard operable, show a clear empty state, and close on Escape or after running an entry.
- **FR-082**: Row and pane context menus MUST be available from the keyboard, MUST show only applicable actions, and MUST follow the design system's menu treatment.
- **FR-083**: All overlays — credential, host key, plain-FTP confirmation, delete confirmations, conflict, inspector, preview, favorite editors, preferences, automation, quit, and recovery — MUST use the design system's overlay depth, focus handling, and danger treatment for destructive actions.
- **FR-084**: Dialogs MUST NOT appear for routine browsing. They are reserved for decisions, configuration, inspection, preview, and destructive confirmation.
- **FR-085**: Status messages and transfer completion MUST be announced to assistive technology without moving focus.

### Parity and non-regression

- **FR-086**: Every capability in the Parity Checklist MUST remain available after the port, with its existing behaviour and persistence.
- **FR-087**: Existing persisted data — connection profiles, credentials references, server favorites, directory favorites, tabs, workspace layout, preferences, queue, and transfer history — MUST load without migration loss.
- **FR-088**: The port MUST NOT change protocol behaviour, the remote filesystem abstraction, transfer semantics, or core business rules for presentation reasons.
- **FR-089**: The CLI and MCP surfaces MUST remain unchanged in behaviour and contract.
- **FR-090**: The port MUST NOT add a runtime dependency without a written justification and a licence and security note in the plan.
- **FR-091**: No business logic may live in the presentation layer. Existing services and commands MUST remain the source of truth for listings, operations, connections, transfers, and persistence.
- **FR-092**: The prototype's fake listings, fake servers, fake transfer data, and prototype-only review controls MUST NOT be ported.
- **FR-093**: The frozen design references MUST NOT be edited, moved, or deleted.
- **FR-094**: The app MUST remain usable during network failures, permission errors, and long listings, and MUST NOT lose browsing state on a recoverable error.

## Key Entities

- **Pane**: One of exactly two browsing surfaces. Left is always Local; right is the active session's state machine.
- **Session**: A connection bound to one or more tabs. It has a state, protocol, security state, and statistics, and exists until explicitly disconnected or lost.
- **Tab**: A browsing workspace bound to at most one session, with independent path, selection, sort, history, and view state; it survives being offline.
- **Connect view**: The right pane's Disconnected presentation, containing saved servers, recent connections, reattachable sessions, and the target composer. New and edited connections open the modal connection editor, never an embedded form.
- **Queue dock**: The collapsible, in-flow transfer region with Queue, Completed, and Failed views, aggregate progress, and per-transfer controls.
- **Overlay**: A menu, palette, prompt, dialog, or preview that sits above the panes with focus management; never the dock.
- **Design token**: A named value from the frozen token layer used by every component; the only source of colour, type, spacing, depth, and motion.

## Parity Checklist Against Today's UI

Each row is a required outcome, not an optional nice-to-have. Every requirement id in the
"Today" column is written `<spec>-FR-nnn`, where `001` is
`specs/001-desktop-file-transfer`, `002` is `specs/002-cli-mcp-support`, `003` is
`specs/003-server-favorites`, and `006` is `specs/006-browser-workflow-polish`. Requirements
this feature introduces are written `007-FR-nnn`. No id in this table is unprefixed, so no
reference is ambiguous. A row whose `Today` cell cites a requirement from another spec is
satisfied here by keeping that behaviour; the `Required outcome` cell is what this feature
must prove.

| Capability | Today | New home | Required outcome |
|------------|-------|----------|------------------|
| Connection profile CRUD, duplicate, groups, pin | 001-FR-001, 001-FR-005, 001-FR-006 | Connect view, header overflow, server favorite dialogs | Unchanged behaviour and persistence |
| FTP, FTPS, SFTP configuration and test connection | 001-FR-002, 001-FR-009, 001-FR-011 | Connect view and connection editor | Same fields, validation, and test result |
| Password and SSH key authentication | 001-FR-003, 001-FR-004 | Credential prompt, SSH key field | Same prompts; no secret rendered in the shell |
| Multiple simultaneous connections | 001-FR-007 | Tabs | Concurrent sessions preserved; tabs are the switcher |
| Reconnect and connection errors | 001-FR-008, 001-FR-010 | Offline state, connect view | Actionable errors; no stale listing |
| Saved server favorites and recent history | 001-FR-005, 003-FR-001..015 | Connect view | Grouped/pinned saved servers and recent successful connections |
| Host-key verification and trust prompt | 001-FR-102..104 | Verifying overlay | Same decisions and session-scoped override |
| Certificate verification and override | 001-FR-101, 001-FR-104 | Verifying overlay | Same decisions and visible session indicator |
| Plain FTP warning | 001-FR-105 | Connect view, pane banner, pill, status bar | Persistent before and during connection |
| Local browsing and metadata | 001-FR-020 | Left pane | Real filesystem, same navigation and metadata |
| Remote browsing and streaming listings | 001-FR-012..014, 001-FR-023 | Right pane | Same streaming, metadata, and loading indicator |
| Sort by name, size, date, type | 001-FR-015, 006-FR-006..009 | Column headers, per pane | Independent per pane and per tab |
| Multi-select, Shift range, Cmd/Ctrl toggle | 006-FR-001..005 | Rows | Same selection semantics and identity preservation |
| Hidden files | 001-FR-017 | Toolbar and ⇧⌘H / Ctrl+Shift+H | Same per-pane state; the remote toggle persists with the tab and the local toggle is view-level |
| New folder, rename, delete | 001-FR-016, 001-FR-021 | Toolbar, context menu, F2 | Remote delete permanent confirmation; local delete to trash |
| Back, forward, up, refresh, editable path | 001-FR-013, 001-FR-018, 001-FR-082 | Pane path row and breadcrumbs | Same navigation and history |
| Filtering | 001-FR-020, 006-FR-048 | Toolbar and Cmd/Ctrl+F | Same filtering in both panes |
| Upload, download, recursive directories | 001-FR-032..035 | Toolbar, context menu, drag and drop | Same transfer pipeline |
| Conflict resolution | 001-FR-044 | Conflict overlay | Overwrite, skip, rename, apply to all |
| Transfer progress, speed, ETA, errors | 001-FR-037..039, 001-FR-045 | Dock, status bar, notifications | Same states and accuracy |
| Transfer queue controls | 001-FR-046..051, 001-FR-063..068 | Dock | Pause, resume, concurrency, bandwidth, priority, reorder, cancel all |
| Per-connection queue statistics | 006-FR-025..032 | Dock | Same attribution, reset, and empty state |
| Interrupted transfer recovery | 001-FR-053, 001-FR-056..059 | Recovery notice and dock | Resume, restart, discard, verify source |
| Quit with active transfers | 001-FR-055, 001-FR-117 | Quit overlay | Wait or cancel; no silent quit |
| Tabs: open, close, reopen, restore, clean workspace | 001-FR-084..088 | Compact tab strip, palette | Same state and persistence |
| Directory favorites CRUD and reorder | 001-FR-079..083 | Both pane More menus, palette, favorite dialog | Same profile association and persistence |
| Local path browsing in favorite editor | 006-FR-012..017 | Favorite dialog | Text entry plus native folder chooser |
| Linked panes | 006-FR-018..024 | Remote pane session line, ⇧⌘L / Ctrl+Shift+L | Same relative mirroring and non-blocking failures |
| Inspector and permissions | 001-FR-069..075, 006-FR-033..044 | Inspector overlay | Same read-only local, editable remote, recursive apply, path copy |
| Native and internal preview | 001-FR-076..078 | Space, context menu | Same behaviour and fallbacks |
| Workspace split and sidebar state | 001-FR-025..031 | Splitter; sidebar state removed | Split persists; obsolete sidebar state is ignored safely |
| Command palette | 001-FR-091 | Header and Cmd/Ctrl+K | Same safe actions; adds servers, favorites, tabs |
| Preferences | 001-FR-087, 001-FR-095 | Header overflow | Same settings, including appearance and clean workspace |
| SSH key discovery and validation | 001-FR-004 | Connection editor | Same results and error handling |
| MCP automation panel, approvals, audit, clients | 002-FR-035..040, constitution VIII | Header overflow | Same capability and default-disabled state |
| Credential reuse, impact, and deletion flows | 003-FR-043, 003-FR-046..049 | Overlays reachable from connect view and preferences | Same decisions, warnings, and shared-credential impact lists |
| Light and dark appearance | 001-FR-095 | Whole app | Both complete; system default; explicit override |
| Accessibility and keyboard operation | 001-FR-089..094 | Whole app | AA contrast, focus, labels, reduced motion, announcements |
| Minimum window usability | 001-FR-031 | Whole app | Two usable panes, no overlap, no page scrolling |
| CLI and MCP contracts | 002-FR-001..003, constitution VIII | Unchanged | No behavioural or contract change |

## Out of Scope

- Any change to protocol implementations, the remote filesystem abstraction, transfer engine, queue semantics, credential storage, or other core behaviour for presentation reasons.
- Any change to the `thriftp` CLI or the `thriftp-mcp` server, their contracts, or their tests.
- New protocols, cloud storage, sync, mount points, directory comparison or diffing, or file editing.
- Reintroducing a sidebar, places rail, servers panel, favorites panel, or any third content column.
- Custom OS window chrome, fake traffic lights, or replacing native window controls.
- New credential or secret storage behaviour; passwords remain out of the connect view and in the existing dedicated prompts.
- New transfer capabilities, bandwidth scheduling, or queue policy changes.
- New dependencies of any kind for icons, styling, animation, or components.
- Telemetry, accounts, cloud services, or mandatory diagnostics.
- Changes to the design reference files under `design/`.
- Using the prototype's fake data, fake servers, or review-only controls.
- Localization or new language support.
- Mobile or web targets.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The parity checklist is 100% complete; no capability in it regresses in manual acceptance or in the existing automated suites.
- **SC-002**: Exactly two panes are present in every supported window size and state, and no sidebar or third panel is reachable by any control or shortcut.
- **SC-003**: Every right-pane state and transition in the state machine is reachable and observable, with no stale remote content after disconnect and no blank pane during a tab switch.
- **SC-004**: Disconnect is acknowledged on screen within 100 ms, and the connect view is fully rendered within 500 ms for a typical local profile set.
- **SC-005**: The dock starts collapsed on 100% of launches and, when expanded, never overlaps pane pixels at the supported minimum or default window size.
- **SC-006**: Both themes meet the design system's AA contrast targets for primary and secondary text, status pills, disabled rows, and focus rings, verified against the published contrast table.
- **SC-007**: Every binding in the normative keymap performs its action on macOS and on Windows/Linux, and every interactive element shows a visible focus indicator.
- **SC-008**: A keyboard-only pass completes: launch, connect, browse, select all, upload, download, rename, delete with confirmation, filter, palette, link, queue toggle, hidden toggle, inspect, preview, and quit with an active transfer.
- **SC-009**: Zero changes to CLI and MCP behaviour, contracts, or tests; zero changes to protocol or remote filesystem interfaces.
- **SC-010**: Zero new runtime dependencies, and no new business logic in the presentation or command layers.
- **SC-011**: Every required quality gate for the affected surfaces passes, including formatting, linting, tests, documentation, and the production build.
- **SC-012**: A secret scan of logs, errors, fixtures, and rendered UI finds no passwords, passphrases, private keys, or tokens.
- **SC-013**: Existing profiles, favorites, tabs, preferences, queue, and transfer history load after the port with no data loss and no manual migration.
- **SC-014**: User-initiated actions receive a visible acknowledgement within 100 ms on a typical professional workstation, including row selection, pane switch, sort, and dock toggle.
- **SC-015**: At least one complete pass through the prototype's visual specimens in both themes shows no gradients, glass, glows, or shadows on ordinary surfaces, and uses only the design token palette.

## Dependencies

- The frozen design references under `design/` are the visual and interaction source and must remain available and unchanged.
- Existing application services, connection and transfer flows, credential prompts, and persistence remain the source of truth; the port adds no parallel implementation.
- Native operating-system capabilities are used for window decorations, theme detection, trash, preview, the credential store, and file dialogs.
- The existing workspace, desktop-shell, and frontend test suites and the containerized protocol fixtures are the regression baseline.
- No new runtime dependency is introduced by this feature.

## Assumptions

- Actions are presented once, in the header toolbar, and are bound to the focused pane. Pane headers carry identity, connection or path context, and the More menu instead of a second action row.
- Native OS window decorations are used; the design's titlebar metrics are adapted to an in-app header, and platform-appropriate window controls remain native.
- Tabs are retained and adapted into a compact header strip; the existing multiple-connection, restore, and clean-workspace behaviours remain authoritative.
- The sidebar's capabilities are distributed as clarified. The local pane's Places menu offers standard local locations, and directory favorites are available from both pane More menus with the local entry disabled while no remote session is active.
- At least one tab always exists. Closing the final tab creates a new disconnected tab rather than collapsing the layout.
- Closing a tab does not cancel transfers or force a disconnect. A session with no tab remains reattachable through the connect view's active sessions until explicitly disconnected.
- The connect view contains saved servers, recent successful connections, active sessions, and the new-connection form; connection history is presented there rather than in a separate panel.
- The connect view's target composer resolves an existing saved server or opens the prefilled connection editor. Sessions therefore always have a saved profile, and the composition path adds no unsaved-session concept.
- Connecting from a disconnected tab binds that tab to the new session. This adapts the existing single-tab-per-profile rule to the per-tab connect view without changing which connection is opened.
- Automation moves to the header overflow menu with unchanged default-disabled, local-only, and approval behaviour.
- The design system's keymap is the documented standard. Existing compatible shortcuts remain as aliases, except the sidebar toggle, which is intentionally retired.
- Light and dark are complete peer themes; System follows the OS and updates live. An explicit preference overrides the OS until changed.
- All listings, metadata, connection state, transfer state, and errors come from existing application services. No prototype data is used.
- The local pane's path and selection are already stored per tab by the persisted session, so the port reads and writes them through the existing service and adds no persisted field. The local pane's sort, hidden-file toggle, and filter are view state and are deliberately not persisted.
- Offline is a presentation state derived from a transport-loss error code. The core connection model is unchanged, and a reconnect reuses the existing reconnect path rather than introducing a second one.
- The supported minimum window size remains the product's existing minimum; the two-pane layout must be usable there.
- The design references are frozen and are read-only inputs to this feature.
