import { describe, expect, it, vi } from "vitest";

import { cancelTransfersAndQuit, hasBusyTransfers } from "./quit";
import type { TransferState, TransferView } from "../ipc/types";

function transfer(state: TransferState): TransferView {
  return { state } as TransferView;
}

describe("hasBusyTransfers", () => {
  it.each<TransferState>(["pending", "active", "paused"])(
    "counts %s as work to protect",
    (state) => {
      expect(hasBusyTransfers([transfer(state)])).toBe(true);
    }
  );

  it.each<TransferState>(["completed", "failed", "cancelled", "interrupted"])(
    "treats %s as finished",
    (state) => {
      expect(hasBusyTransfers([transfer(state)])).toBe(false);
    }
  );

  it("is false for an empty queue", () => {
    expect(hasBusyTransfers([])).toBe(false);
  });
});

describe("cancelTransfersAndQuit", () => {
  it("cancels every transfer before closing", async () => {
    const order: string[] = [];
    const cancelAll = vi.fn(async () => {
      order.push("cancel");
    });
    const quit = vi.fn(async () => {
      order.push("quit");
    });
    await cancelTransfersAndQuit(cancelAll, quit);
    expect(order).toEqual(["cancel", "quit"]);
  });

  it("still closes when cancelling fails, so the window is never stuck", async () => {
    const quit = vi.fn(async () => {});
    await expect(
      cancelTransfersAndQuit(async () => {
        throw new Error("queue unavailable");
      }, quit)
    ).rejects.toThrow("queue unavailable");
    expect(quit).toHaveBeenCalledOnce();
  });
});
