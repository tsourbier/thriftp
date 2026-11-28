import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

import type { TransferState, TransferView } from "../ipc/types";

export type QuitPreparation = {
  activeTransfers: number;
  cancelledTransfers: number;
};

/** States that mean the queue still has work to lose if the app closes now. */
const BUSY_STATES: readonly TransferState[] = ["pending", "active", "paused"];

/**
 * True while any transfer is queued, running, or paused. A paused transfer
 * still holds a partial file, so it counts as work to protect.
 */
export function hasBusyTransfers(transfers: readonly TransferView[]): boolean {
  return transfers.some((transfer) => BUSY_STATES.includes(transfer.state));
}

/**
 * Cancel every transfer, then close the window. `cancelAll` and `quit` are
 * injected so the flow is testable without a Tauri runtime; the defaults are
 * the real commands.
 */
export async function cancelTransfersAndQuit(
  cancelAll: () => Promise<unknown>,
  quit: () => Promise<unknown> = prepareAndQuit
): Promise<void> {
  try {
    await cancelAll();
  } finally {
    await quit();
  }
}

export async function prepareAndQuit() {
  let preparation: QuitPreparation | undefined;
  try {
    preparation = await invoke<QuitPreparation>("lifecycle_prepare_quit");
  } finally {
    await getCurrentWindow().close();
  }
  return preparation;
}
