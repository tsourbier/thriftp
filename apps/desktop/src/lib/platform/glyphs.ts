/**
 * Platform-aware shortcut glyphs (FR-076). Pure data: the platform is derived
 * from the user agent so no native plugin or Tauri command is needed, and the
 * caller can pass an explicit platform for tests.
 */

/** Shortcut platforms the design system distinguishes. */
export type Platform = "mac" | "other";

/** The parts of a shortcut a glyph label needs. */
export type GlyphShortcut = {
  key: string;
  /** Primary modifier: Command on macOS, Control elsewhere. */
  mod?: boolean;
  shift?: boolean;
  alt?: boolean;
  /** Literal Control, used only where it is not the primary modifier. */
  ctrl?: boolean;
};

/** A modifier that carries a glyph or a name. */
export type ModifierKey = "ctrl" | "alt" | "shift" | "mod";

const MAC_KEY_GLYPHS: Record<string, string> = {
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Backspace: "⌫",
  Delete: "⌫",
  Enter: "↵",
  Escape: "Esc",
  Tab: "⇥",
  Home: "↖",
  End: "↘",
  PageUp: "⇞",
  PageDown: "⇟",
  " ": "Space"
};

const OTHER_KEY_GLYPHS: Record<string, string> = {
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  Backspace: "Backspace",
  Delete: "Delete",
  Enter: "Enter",
  Escape: "Esc",
  Tab: "Tab",
  " ": "Space"
};

/** Reads the platform from a navigator-shaped object. */
export function detectPlatform(
  nav: { userAgent?: string; platform?: string } | undefined = typeof navigator ===
  "undefined"
    ? undefined
    : navigator
): Platform {
  if (!nav) {
    return "other";
  }
  const haystack = `${nav.platform ?? ""} ${nav.userAgent ?? ""}`.toLowerCase();
  return haystack.includes("mac") ? "mac" : "other";
}

/** The glyph for a single, non-modifier key. */
export function keyGlyph(key: string, platform: Platform): string {
  const glyphs = platform === "mac" ? MAC_KEY_GLYPHS : OTHER_KEY_GLYPHS;
  const mapped = glyphs[key];
  if (mapped) {
    return mapped;
  }
  if (key.length === 1) {
    return key.toUpperCase();
  }
  return key;
}

/** Glyphs for the modifiers that are set, in the platform's conventional order. */
export function modifierGlyphs(shortcut: GlyphShortcut, platform: Platform): string[] {
  const glyphs =
    platform === "mac"
      ? { ctrl: "⌃", alt: "⌥", shift: "⇧", mod: "⌘" }
      : { ctrl: "Ctrl", alt: "Alt", shift: "Shift", mod: "Ctrl" };
  return modifierKeys(shortcut, platform).map((name) => glyphs[name]);
}

/** The modifiers that are set, in the platform's conventional reading order. */
export function modifierKeys(shortcut: GlyphShortcut, platform: Platform): ModifierKey[] {
  const order: ModifierKey[] =
    platform === "mac"
      ? ["ctrl", "alt", "shift", "mod"]
      : ["mod", "ctrl", "alt", "shift"];
  return order.filter((name) => shortcut[name]);
}

/** Visual keycaps for a shortcut, e.g. `["⇧", "⌘", "H"]`. */
export function shortcutGlyphs(shortcut: GlyphShortcut, platform: Platform): string[] {
  return [...modifierGlyphs(shortcut, platform), keyGlyph(shortcut.key, platform)];
}

/** Screen-reader text for a shortcut, e.g. `"Shift Command H"`. */
export function shortcutText(shortcut: GlyphShortcut, platform: Platform): string {
  const names =
    platform === "mac"
      ? { mod: "Command", ctrl: "Control", shift: "Shift", alt: "Option" }
      : { mod: "Control", ctrl: "Control", shift: "Shift", alt: "Alt" };
  return [
    ...modifierKeys(shortcut, platform).map((name) => names[name]),
    keyGlyph(shortcut.key, platform)
  ].join(" ");
}
