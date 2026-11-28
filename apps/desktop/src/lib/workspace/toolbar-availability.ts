import type { BrowserSource } from "../ipc/types";

/*
 * The toolbar is global but bound to the focused pane, so which controls are
 * live is a pure function of the focused pane's state plus the connection.
 * Keeping it here lets the component stay declarative and makes every rule
 * testable without mounting Svelte.
 */

export type ToolbarAction =
  "upload" | "download" | "newFolder" | "rename" | "delete" | "link" | "hidden" | "dock";

export interface ToolbarAvailability {
  enabled: boolean;
  /** Only set for the toggles; `undefined` means the control is not a toggle. */
  pressed?: boolean;
}

export interface ToolbarInputs {
  /** The pane the toolbar currently acts on. */
  active: BrowserSource;
  connected: boolean;
  localSelection: number;
  remoteSelection: number;
  /** The focused pane reports that the current directory is writable. */
  activeWritable: boolean;
  /** A listing or transfer in the focused pane is in flight. */
  activeBusy: boolean;
  linked: boolean;
  showHidden: boolean;
  /** The dock toggle is workspace-wide, never gated by the focused pane. */
  dockOpen: boolean;
}

export interface ToolbarState {
  active: BrowserSource;
  actions: Record<ToolbarAction, ToolbarAvailability>;
}

export function toolbarAvailability(inputs: ToolbarInputs): ToolbarState {
  const remote = inputs.connected;
  const canMutate = remote && inputs.activeWritable && !inputs.activeBusy;
  return {
    active: inputs.active,
    actions: {
      upload: { enabled: remote && inputs.localSelection > 0 },
      download: { enabled: remote && inputs.remoteSelection > 0 },
      newFolder: { enabled: canMutate },
      rename: { enabled: canMutate },
      delete: { enabled: canMutate },
      link: { enabled: remote, pressed: remote ? inputs.linked : false },
      hidden: { enabled: true, pressed: inputs.showHidden },
      dock: { enabled: true, pressed: inputs.dockOpen }
    }
  };
}

/** Accessible names carry the count so a screen reader hears the scope. */
export function toolbarLabel(action: ToolbarAction, count = 0): string {
  const many = count > 1 ? ` (${count})` : "";
  switch (action) {
    case "upload":
      return `Upload selected${many}`;
    case "download":
      return `Download selected${many}`;
    case "newFolder":
      return "New folder";
    case "rename":
      return "Rename";
    case "delete":
      return "Delete";
    case "link":
      return "Link panes";
    case "hidden":
      return "Show hidden files";
    case "dock":
      return "Transfer queue";
  }
}

/** Placeholder that names the pane the filter applies to. */
export function toolbarFilterPlaceholder(active: BrowserSource): string {
  return active === "local" ? "Filter local files" : "Filter remote files";
}
