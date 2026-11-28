import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import RecoveryNotice from "./RecoveryNotice.svelte";
import type { TransferView } from "../../lib/ipc/types";

afterEach(cleanup);

function transfer(state: TransferView["state"], id = `transfer-${state}`): TransferView {
  return {
    id,
    direction: "download",
    connectionProfileId: "profile-1",
    sourcePath: "/remote/file.bin",
    destinationPath: "/local/file.bin",
    totalBytes: 100,
    transferredBytes: 50,
    state,
    priority: "normal",
    order: 0,
    speedBytesPerSecond: null,
    estimatedRemainingSeconds: null,
    resumable: true,
    partialDataId: null,
    error: state === "failed" ? "network reset" : null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    startedAt: null,
    completedAt: null
  };
}

function noticeText(element: HTMLElement): string {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim();
}

describe("RecoveryNotice", () => {
  it("announces restored interrupted transfers without covering the panes", () => {
    render(RecoveryNotice, {
      props: {
        transfers: [transfer("interrupted", "a"), transfer("interrupted", "b")],
        onreview: vi.fn()
      }
    });
    expect(noticeText(screen.getByRole("status"))).toContain(
      "2 transfers were interrupted and can be resumed."
    );
  });

  it("offers a single review action that leads to the dock", async () => {
    const onreview = vi.fn();
    render(RecoveryNotice, {
      props: { transfers: [transfer("interrupted")], onreview }
    });
    await fireEvent.click(
      screen.getByRole("button", { name: "Review in transfer dock" })
    );
    expect(onreview).toHaveBeenCalledOnce();
  });

  it("renders nothing when no transfer was interrupted", () => {
    const { container } = render(RecoveryNotice, {
      props: { transfers: [transfer("failed"), transfer("completed")], onreview: vi.fn() }
    });
    expect(container.textContent?.trim()).toBe("");
  });

  it("stays dismissed for the same set and returns for a new interruption", async () => {
    const { rerender } = render(RecoveryNotice, {
      props: { transfers: [transfer("interrupted", "a")], onreview: vi.fn() }
    });
    await fireEvent.click(
      screen.getByRole("button", { name: "Dismiss recovery notice" })
    );
    expect(screen.queryByRole("status")).toBeNull();

    await rerender({ transfers: [transfer("interrupted", "a")], onreview: vi.fn() });
    expect(screen.queryByRole("status")).toBeNull();

    await rerender({
      transfers: [transfer("interrupted", "a"), transfer("interrupted", "b")],
      onreview: vi.fn()
    });
    expect(noticeText(screen.getByRole("status"))).toContain(
      "2 transfers were interrupted"
    );
  });
});
