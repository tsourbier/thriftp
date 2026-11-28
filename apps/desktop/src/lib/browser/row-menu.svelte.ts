import type { FileEntryView } from "../ipc/types";

/** Where a row context menu was opened; `entry === null` means empty folder space. */
export type RowMenuTarget = {
  entry: FileEntryView | null;
  x: number;
  y: number;
};

/**
 * Row context-menu state for one pane (FR-082).
 *
 * Lives outside the component so the rune is not shadowed by the pane's derived
 * `state`.
 */
export function createRowMenu() {
  let target = $state<RowMenuTarget | null>(null);

  return {
    get target(): RowMenuTarget | null {
      return target;
    },
    open(entry: FileEntryView | null, position: { x: number; y: number }): void {
      target = { entry, ...position };
    },
    close(): void {
      target = null;
    }
  };
}

export type RowMenu = ReturnType<typeof createRowMenu>;
