# Quickstart — validating the desktop prototype port

Nothing here changes the repository's gates; it is the runnable subset per slice plus the
manual scenarios that no automated test covers.

## Prerequisites

```bash
# Rust toolchain comes from rust-toolchain.toml — do not use Homebrew rust.
rustc --version && cargo --version

cd apps/desktop
npm ci
```

Docker is not needed: no protocol code changes and no integration test is added.

## Gates (run before reporting any slice complete)

```bash
# from the repository root — Rust workspace (excludes apps/desktop/src-tauri)
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace --locked
RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps --locked

# Tauri shell
cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml

# Desktop frontend
cd apps/desktop
npm run lint
npm run format
npm test
npm run build
```

The Rust gates must pass **unchanged** — this feature adds no Rust code. If a Rust gate fails
during a UI slice, the slice has reached into a crate and must be reverted.

## Per-slice validation

| Slice | Targeted check | Manual scenario |
|---|---|---|
| S0 | `npm test -- tokens` — vendored file is byte-identical to `design/tokens.css`; no retired name outside `compat.css` | `npx tauri dev`: window renders, nothing unstyled |
| S1 | `npm test -- shell` | resize to 900×600: two panes, header, status bar, no overlap, no sidebar, no horizontal scroll |
| S2 | `npm test -- pane directory-list selection` | local pane lists the home directory; Enter/Backspace/Alt+Left/Alt+Right; sort, hidden, filter; rows are 30 px and align to the column grid at 900 px |
| S3 | `npm test -- connect composer pane-state` | connect to a fixture SFTP server; wrong password shows the credential overlay; disconnect returns the connect view in under 100 ms; relaunch with a saved tab does not connect |
| S4 | `npm test -- dock queue transfer` | start two uploads, open the dock: height ≤ 216 px and ≤ 24 vh, scrolls internally, no resize handle; pause all, resume, cancel one, clear completed |
| S5 | `npm test -- keymap glyphs` | every row of the prototype keymap does what the prototype says; on macOS ⌘ glyphs, elsewhere `Ctrl+`; Tab and Shift+Tab move focus between panes |
| S6 | `npm test -- dialog menu` | delete a remote file: confirmation first, confirm last, danger styling, Escape closes and focus returns; menus open with the keyboard and close on Escape; the plain-FTP warning, host-key prompt, certificate-error alert, and the favorite/credential dialogs all use the same overlay shell; the certificate error is blocking and offers no bypass |
| S7 | `npm test -- inspector preview automation recovery` | space previews a local file; inspector shows metadata; automation and recovery panels open from the new chrome |
| S8 | `npm test -- contrast focus theme` | light and dark themes, including flipping the OS appearance while the app is open under the System preference; keyboard pass with reduce-motion and dark set; every focus stop draws a visible ring; the plain-FTP warning has a non-colour marker |
| S9 | `npm test` full suite + `npm run lint` | `grep -r "\-\-surface\b\|--text-muted\|--space-4" apps/desktop/src` returns nothing; `compat.css` is gone |

## Manual scenarios that need a real server

Run against the existing fixtures (plain FTP, FTPS with a self-signed certificate, SFTP):

1. **Plain FTP warning** — connect to the plain FTP fixture: the row, the pane banner, and the
   status bar all warn before and during use; no password appears in the event log.
2. **Certificate** — connect to the FTPS fixture: an unverifiable certificate surfaces as a
   blocking, clearly worded error carrying the `certificate_invalid` code, and the connect view
   stays reachable. There is no override to exercise: the port adds none (FR-030).
3. **Host key** — first SFTP connect prompts; a changed host key blocks the connection.
4. **Transport loss** — kill the SFTP fixture mid-session: the pane becomes `offline` with the
   last listing read-only and a Reconnect action; other tabs stay untouched.
5. **Remote delete** — always confirms; the confirm button is the danger action.
6. **Download** — a large file transfers with the dock showing monotonic progress and the
   app staying responsive (no O(1)-memory regression: watch the memory column while it runs).

## Troubleshooting

- `npm test` cannot resolve `../..`: `vitest.config.ts` sets `server.fs.allow: ["../.."]`;
  keep new tests under `src/` so the include glob picks them up.
- Glyphs look wrong: `data-os` is set from the frontend detector in `lib/platform/glyphs.ts`,
  not from an OS plugin.
- Theme does not follow the OS: `lib/theme/apply.ts` sets `data-theme` on `<html>` and
  `main.ts` installs its `watchSystemTheme()` listener, which re-applies only while the
  preference is System. A missing `data-theme` means the provider was bypassed; a System
  preference that ignores a live appearance change means the listener is not installed.
- A component still looks like the old UI: it is still reading `compat.css` aliases; migrate
  it instead of adding a new alias.
