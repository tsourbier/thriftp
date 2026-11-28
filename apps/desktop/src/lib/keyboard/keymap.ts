import { detectPlatform, type Platform } from "../platform/glyphs";

/**
 * The single source of truth for the keymap (FR-076, FR-077, FR-078).
 *
 * Three scopes keep dispatch honest: `pane` bindings act on the focused listing,
 * `app` bindings act on the window, and `overlay` bindings only apply while a
 * dialog, menu or palette owns focus. Every binding names one intent so the
 * handlers never inspect raw key events themselves.
 *
 * FR-077: the design-system table lists `Sidebar ⌘B / Ctrl+B`, but the two-pane
 * shell has no sidebar. The combo is deliberately absent here and must not be
 * repurposed for another action.
 *
 * FR-078: aliases carried over from the pre-port UI are marked `alias` so the
 * tests can prove they still resolve.
 */

export type KeymapScope = "pane" | "app" | "overlay";

export type KeyboardIntent =
  | "cursor-down"
  | "cursor-up"
  | "extend-down"
  | "extend-up"
  | "cursor-first"
  | "cursor-last"
  | "extend-first"
  | "extend-last"
  | "page-up"
  | "page-down"
  | "extend-page-up"
  | "extend-page-down"
  | "select-all"
  | "open"
  | "parent"
  | "quick-look"
  | "upload"
  | "download"
  | "rename"
  | "delete"
  | "new-folder"
  | "filter"
  | "inspect"
  | "back"
  | "forward"
  | "palette"
  | "toggle-dock"
  | "link-panes"
  | "toggle-hidden"
  | "refresh-panes"
  | "close-overlay";

export type Shortcut = {
  /** `event.key`, compared case-insensitively. */
  key: string;
  /** Primary modifier: Command on macOS, Control elsewhere. */
  mod?: boolean;
  shift?: boolean;
  alt?: boolean;
  /** Restricts the binding to one platform where a combo is taken. */
  platform?: Platform;
};

export type KeyBinding = {
  intent: KeyboardIntent;
  scope: KeymapScope;
  shortcut: Shortcut;
  /** Kept for compatibility with the pre-port UI (FR-078). */
  alias?: boolean;
  /** Human label used by menus, tooltips and the palette. */
  label: string;
};

export const KEYMAP: readonly KeyBinding[] = [
  // Pane: moving within the listing.
  {
    intent: "cursor-down",
    scope: "pane",
    shortcut: { key: "ArrowDown" },
    label: "Next item"
  },
  {
    intent: "cursor-up",
    scope: "pane",
    shortcut: { key: "ArrowUp" },
    label: "Previous item"
  },
  {
    intent: "extend-down",
    scope: "pane",
    shortcut: { key: "ArrowDown", shift: true },
    label: "Extend selection down"
  },
  {
    intent: "extend-up",
    scope: "pane",
    shortcut: { key: "ArrowUp", shift: true },
    label: "Extend selection up"
  },
  {
    intent: "cursor-first",
    scope: "pane",
    shortcut: { key: "Home" },
    label: "First item"
  },
  { intent: "cursor-last", scope: "pane", shortcut: { key: "End" }, label: "Last item" },
  {
    intent: "extend-first",
    scope: "pane",
    shortcut: { key: "Home", shift: true },
    label: "Select to first item"
  },
  {
    intent: "extend-last",
    scope: "pane",
    shortcut: { key: "End", shift: true },
    label: "Select to last item"
  },
  { intent: "page-up", scope: "pane", shortcut: { key: "PageUp" }, label: "Page up" },
  {
    intent: "page-down",
    scope: "pane",
    shortcut: { key: "PageDown" },
    label: "Page down"
  },
  {
    intent: "extend-page-up",
    scope: "pane",
    shortcut: { key: "PageUp", shift: true },
    label: "Extend selection a page up"
  },
  {
    intent: "extend-page-down",
    scope: "pane",
    shortcut: { key: "PageDown", shift: true },
    label: "Extend selection a page down"
  },
  {
    intent: "select-all",
    scope: "pane",
    shortcut: { key: "a", mod: true },
    label: "Select all"
  },
  { intent: "open", scope: "pane", shortcut: { key: "Enter" }, label: "Open" },
  {
    intent: "parent",
    scope: "pane",
    shortcut: { key: "ArrowUp", mod: true },
    label: "Enclosing folder"
  },
  {
    intent: "parent",
    scope: "pane",
    shortcut: { key: "Backspace" },
    alias: true,
    label: "Enclosing folder"
  },
  { intent: "quick-look", scope: "pane", shortcut: { key: " " }, label: "Quick look" },

  // Pane: acting on the selection.
  {
    intent: "upload",
    scope: "pane",
    shortcut: { key: "u", mod: true },
    label: "Upload selection"
  },
  {
    intent: "download",
    scope: "pane",
    shortcut: { key: "d", mod: true },
    label: "Download selection"
  },
  { intent: "rename", scope: "pane", shortcut: { key: "F2" }, label: "Rename" },
  { intent: "delete", scope: "pane", shortcut: { key: "Delete" }, label: "Delete" },
  {
    intent: "delete",
    scope: "pane",
    shortcut: { key: "Delete", mod: true },
    label: "Delete"
  },
  {
    // The design table writes Delete as `⌘⌫` on macOS, where the delete key
    // that plain Backspace occupies already means "enclosing folder".
    intent: "delete",
    scope: "pane",
    shortcut: { key: "Backspace", mod: true, platform: "mac" },
    label: "Delete"
  },
  {
    intent: "new-folder",
    scope: "pane",
    shortcut: { key: "n", mod: true, shift: true },
    alias: true,
    label: "New folder"
  },
  { intent: "filter", scope: "pane", shortcut: { key: "f", mod: true }, label: "Filter" },

  // Pane: compatibility aliases from the pre-port UI (FR-078).
  {
    intent: "inspect",
    scope: "pane",
    shortcut: { key: "i", mod: true },
    alias: true,
    label: "Inspector"
  },
  {
    intent: "back",
    scope: "pane",
    shortcut: { key: "ArrowLeft", alt: true },
    alias: true,
    label: "Back"
  },
  {
    intent: "forward",
    scope: "pane",
    shortcut: { key: "ArrowRight", alt: true },
    alias: true,
    label: "Forward"
  },

  // App: window-level actions.
  {
    intent: "palette",
    scope: "app",
    shortcut: { key: "k", mod: true },
    label: "Command palette"
  },
  {
    intent: "toggle-dock",
    scope: "app",
    shortcut: { key: "j", mod: true },
    label: "Transfer queue"
  },
  {
    intent: "link-panes",
    scope: "app",
    shortcut: { key: "l", mod: true, shift: true },
    label: "Link panes"
  },
  {
    intent: "toggle-hidden",
    scope: "app",
    shortcut: { key: "h", mod: true, shift: true },
    label: "Hidden files"
  },
  {
    // FR-078 alias. Cmd+H is the macOS Hide command, so the alias is limited to
    // the platforms where Ctrl+H is free.
    intent: "toggle-hidden",
    scope: "app",
    shortcut: { key: "h", mod: true, platform: "other" },
    alias: true,
    label: "Hidden files"
  },
  {
    intent: "refresh-panes",
    scope: "app",
    shortcut: { key: "F5" },
    label: "Refresh"
  },

  // Overlay: dismissing whatever currently owns focus.
  {
    intent: "close-overlay",
    scope: "overlay",
    shortcut: { key: "Escape" },
    label: "Close"
  }
];

/** True when the event's modifiers and key are exactly the shortcut's. */
export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: Shortcut,
  platform: Platform = detectPlatform()
): boolean {
  if (shortcut.platform && shortcut.platform !== platform) {
    return false;
  }
  if (event.key.toLowerCase() !== shortcut.key.toLowerCase()) {
    return false;
  }
  const primary = platform === "mac" ? event.metaKey : event.ctrlKey;
  const secondary = platform === "mac" ? event.ctrlKey : event.metaKey;
  if (Boolean(shortcut.mod) !== primary || secondary) {
    return false;
  }
  return (
    Boolean(shortcut.shift) === event.shiftKey && Boolean(shortcut.alt) === event.altKey
  );
}

/** Resolves a key event to an intent, or `null` when the scope does not bind it. */
export function matchKeymap(
  event: KeyboardEvent,
  scope: KeymapScope,
  platform: Platform = detectPlatform()
): KeyboardIntent | null {
  for (const binding of KEYMAP) {
    if (binding.scope === scope && matchesShortcut(event, binding.shortcut, platform)) {
      return binding.intent;
    }
  }
  return null;
}

/** The bindings for one intent, primary first. */
export function bindingsFor(intent: KeyboardIntent): KeyBinding[] {
  return KEYMAP.filter((binding) => binding.intent === intent);
}

/** The shortcut to advertise for an intent, or `null` when it has none. */
export function shortcutFor(intent: KeyboardIntent): Shortcut | null {
  return bindingsFor(intent)[0]?.shortcut ?? null;
}

/** The label to advertise for an intent, or `null` when it has no binding. */
export function labelFor(intent: KeyboardIntent): string | null {
  return bindingsFor(intent)[0]?.label ?? null;
}
