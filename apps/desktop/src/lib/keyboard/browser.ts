import type { Platform } from "../platform/glyphs";
import { matchKeymap } from "./keymap";
import type { FileEntryView } from "../ipc/types";

/** Rows moved by Page Up and Page Down, as specified by the design system. */
export const PAGE_SIZE = 10;

/** Modifier state reported by keyboard selection. */
export type KeyboardSelectionModifiers = {
  shift: boolean;
  toggle: boolean;
};

export type BrowserKeyActions = {
  entries: FileEntryView[];
  selectedPath: string | null;
  platform?: Platform;
  onselect: (entry: FileEntryView, modifiers?: KeyboardSelectionModifiers) => void;
  onselectall?: () => void;
  onopen: (entry: FileEntryView) => void;
  onup: () => void;
  onback?: () => void;
  onforward?: () => void;
  ondelete: (entry: FileEntryView) => void;
  onrename?: (entry: FileEntryView) => void;
  onnewfolder?: () => void;
  oninspect?: (entry: FileEntryView) => void;
  onquicklook?: (entry: FileEntryView) => void;
  onupload?: () => void;
  ondownload?: () => void;
  onfilter?: () => void;
};

/**
 * Runs a key event through the `pane` scope of the keymap. Returns `false` when
 * the event is unbound or has no target, so the caller leaves it to the browser.
 */
export function handleBrowserKey(
  event: KeyboardEvent,
  actions: BrowserKeyActions
): boolean {
  const intent = matchKeymap(event, "pane", actions.platform);
  if (!intent) {
    return false;
  }

  const { entries } = actions;
  const index = entries.findIndex((entry) => entry.path === actions.selectedPath);
  const selected = index >= 0 ? entries[index] : null;

  const move = (target: number, shift: boolean): boolean => {
    if (entries.length === 0) {
      return false;
    }
    const clamped = Math.max(0, Math.min(entries.length - 1, target));
    actions.onselect(entries[clamped], { shift, toggle: false });
    return true;
  };

  switch (intent) {
    case "cursor-down":
      return move(index + 1, false);
    case "cursor-up":
      return move(index < 0 ? 0 : index - 1, false);
    case "extend-down":
      return index < 0 ? false : move(index + 1, true);
    case "extend-up":
      return index < 0 ? false : move(index - 1, true);
    case "cursor-first":
      return move(0, false);
    case "cursor-last":
      return move(entries.length - 1, false);
    case "extend-first":
      return index < 0 ? false : move(0, true);
    case "extend-last":
      return index < 0 ? false : move(entries.length - 1, true);
    case "page-up":
      return move((index < 0 ? 0 : index) - PAGE_SIZE, false);
    case "page-down":
      return move((index < 0 ? 0 : index) + PAGE_SIZE, false);
    case "extend-page-up":
      return index < 0 ? false : move(index - PAGE_SIZE, true);
    case "extend-page-down":
      return index < 0 ? false : move(index + PAGE_SIZE, true);
    case "select-all":
      if (entries.length === 0) {
        return false;
      }
      actions.onselectall?.();
      return true;
    case "open":
      if (!selected) {
        return false;
      }
      actions.onopen(selected);
      return true;
    case "parent":
      actions.onup();
      return true;
    case "quick-look":
      if (!selected) {
        return false;
      }
      (actions.onquicklook ?? actions.oninspect)?.(selected);
      return true;
    case "upload":
      actions.onupload?.();
      return Boolean(actions.onupload);
    case "download":
      actions.ondownload?.();
      return Boolean(actions.ondownload);
    case "rename":
      if (!selected || !actions.onrename) {
        return false;
      }
      actions.onrename(selected);
      return true;
    case "delete":
      if (!selected) {
        return false;
      }
      actions.ondelete(selected);
      return true;
    case "new-folder":
      actions.onnewfolder?.();
      return Boolean(actions.onnewfolder);
    case "filter":
      actions.onfilter?.();
      return Boolean(actions.onfilter);
    case "inspect":
      if (!selected || !actions.oninspect) {
        return false;
      }
      actions.oninspect(selected);
      return true;
    case "back":
      if (actions.onback) {
        actions.onback();
        return true;
      }
      actions.onup();
      return true;
    case "forward":
      if (!actions.onforward) {
        return false;
      }
      actions.onforward();
      return true;
    default:
      return false;
  }
}
