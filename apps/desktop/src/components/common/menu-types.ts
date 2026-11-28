import type { IconName } from "./icon-paths";
import type { GlyphShortcut } from "../../lib/platform/glyphs";

/** A single selectable row in a {@link Menu} or {@link ContextMenu}. */
export type MenuItem = {
  id: string;
  label: string;
  icon?: IconName;
  shortcut?: GlyphShortcut;
  /** Trailing detail, such as a directory favorite's path or a file's size. */
  detail?: string;
  /** Keeps the row visible but inapplicable; pair it with a `note` entry. */
  disabled?: boolean;
  /** Renders the row as a checkable item in its current state. */
  checked?: boolean;
  /** Marks the row as the pane's current location. */
  current?: boolean;
  danger?: boolean;
  onselect?: () => void;
};

/** Groups, notes and separators interleave with items in a menu body. */
export type MenuEntry =
  | { kind: "item"; item: MenuItem }
  | { kind: "group"; label: string }
  | { kind: "separator" }
  | { kind: "note"; text: string };
