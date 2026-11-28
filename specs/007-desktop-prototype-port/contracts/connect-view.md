# Contract — connect view and composer

The connect view is the right pane's body while the pane is `disconnected` or `restoring`.
It is the only place a connection is started other than reopening a tab.

## Sections, in render order

| Section | Source command | Rule |
|---|---|---|
| Reattachable sessions | live `ConnectionView`s with no open tab | hidden when empty; selecting one rebinds it to the active tab (FR-020) |
| Saved servers | `favorites_list`, ordered by the user's group and pin configuration | always rendered; empty state points at "New connection" |
| Directory favourites | `directory_favorites_list` filtered to profiles reachable from the current local pane | hidden when empty; navigates the remote pane to the saved path after connecting |
| Recent connections | `connection_history_list`, successful entries only | hidden when empty; the overflow menu can clear it |
| Composer + New connection | local state | always rendered, pinned below the list |

The connect view keeps the last selected server and the last error across a failed attempt
(FR-022). It does not render a second connection form: **New connection** and every edit open
the single modal `ConnectionEditor` over the unchanged two-pane workspace (FR-021, FR-023).

## Composer contract

Input: free text (host, host:port, user@host, protocol://host, or a saved server's name).
Output: one of `ComposerMatch` from [data-model.md](../data-model.md) §5.

| Result | Behaviour |
|---|---|
| `invalid` | inline message, change nothing |
| `none` | inline hint, change nothing (no implicit profile creation) |
| `unique` | start `connecting` for that profile |
| `ambiguous` | list the matching servers in the composer for an explicit choice |
| `unknown` | open the connection editor prefilled from the parsed target |

Hard rules:

1. The composer **never** creates a profile and never connects to a target with no saved
   profile (FR-021).
2. The composer **never** writes to the credential store; the editor and the credential
   overlay do that.
3. Typing filters the saved-server list as the user types, with no debounce longer than a
   frame (SC-014: 100 ms acknowledgement).
4. Submitting is Enter; Escape clears the input, then Escape again leaves the view.

## Connect row contract

Each row shows host, protocol pill, and security state. A plaintext protocol renders the
warning treatment and an explicit "unencrypted" marker — it must be distinguishable without
colour (FR-066, FR-074). Row activation is the row's own button, so Enter and Space work from
the keyboard, and the row is reachable by Tab in list order.

## Disabled state

`restoring` renders the same view with its controls disabled and a non-blocking progress
indicator; it settles into `disconnected` or `offline` and never opens a connection (FR-011).
