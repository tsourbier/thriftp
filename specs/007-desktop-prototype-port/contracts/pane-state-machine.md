# Contract — pane state machine

The right pane is the only part of the workspace with a state machine. The left pane is
always Local and has no states beyond loading/complete/error inside its listing.

## States and guards

| State | Entered when | Rendered as |
|---|---|---|
| `restoring` | launch with saved tab state to load | connect view skeleton, disabled controls |
| `disconnected` | no bound session, restore settled, failed connect, cancel, disconnect finished | connect view |
| `connecting` | user chose a server, submitted the composer, or reconnected | target, progress, Cancel |
| `verifying` | `connecting` **and** a credential, host-key, certificate, or plain-FTP confirmation is pending | `connecting` plus the overlay |
| `connected` | `ConnectionView.state === "connected"` and the first listing arrived | remote browser |
| `offline` | a remote operation failed with `code === "host_lost"` | last listing read-only, reason, Reconnect, Choose another |
| `disconnecting` | user pressed Disconnect | remote content disabled |

## Transitions

```text
restoring      → disconnected | offline        (never connecting)
disconnected   → connecting
connecting     → verifying | connected | disconnected
verifying      → connecting (approved) | disconnected (rejected, cancelled)
connected      → offline (host_lost only) | disconnecting
offline        → connecting | disconnecting | disconnected
disconnecting  → disconnected
```

Tab switches rebind the pane to the selected tab's state; they are not transitions.

## Prohibited transitions

1. `restoring → connecting`: launch never opens a connection (FR-011, FR-059).
2. Any state `→ offline` for an error code other than `host_lost` — `network`, `timeout`,
   `host_unavailable`, `permission_denied`, `auth_failed`, and everything else stay in
   `connected` with an ordinary error surface (FR-015).
3. `connected → disconnected` without passing through `disconnecting` (FR-016).
4. `disconnecting → connected` or `disconnecting → offline`.
5. `offline → connected` without a fresh `connecting` cycle.

## Side effects that must accompany a transition

| Transition | Required side effects |
|---|---|
| `disconnected → connecting` | the active disconnected tab binds to the requested profile; an already-open tab for the same profile is activated instead (FR-012) |
| `→ connected` | the tab records `connectionId`; the status bar, security chip, and plaintext warning update; the toolbar's remote actions become enabled |
| `→ offline` (host loss) | every tab bound to that `connectionId` becomes `offline`, other tabs untouched (FR-017); the last listing stays visible and read-only |
| `→ disconnecting` | remote listing input is disabled immediately; in-flight transfer rows keep running (a session with transfers stays reattachable, FR-020) |
| `→ disconnected` | tab `connectionId` cleared; the pane renders the connect view within 100 ms (FR-016, SC-004); the connect view keeps the last selected target and error (FR-022) |

## Invariants

- Exactly one state per pane at all times; no state renders two different bodies.
- The right pane body never shows remote content in `disconnected`, `restoring`, or
  `disconnecting`.
- `verifying` never outlives its pending request: approving returns to `connecting`.
- The connect view is visible in `disconnected` and `restoring` only, and is the same
  component in both.
