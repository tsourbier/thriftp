import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import TransferDock from "./TransferDock.svelte";
import { transferView } from "../../lib/test-utils/fixtures";
import type { QueueView } from "../../lib/ipc/types";

afterEach(cleanup);

const queue: QueueView = {
  paused: false,
  concurrencyLimit: 4,
  bandwidthLimitBytesPerSecond: null,
  orderedTransferIds: ["a"],
  activeTransferIds: ["a"]
};

function props(overrides: Record<string, unknown> = {}) {
  return {
    transfers: [
      transferView({ id: "a", order: 0 }),
      transferView({
        id: "b",
        order: 1,
        state: "pending",
        destinationPath: "/srv/b.bin"
      }),
      transferView({ id: "c", state: "completed", completedAt: "2026-11-05T01:00:00Z" }),
      transferView({ id: "d", state: "failed", error: "Disk full" })
    ],
    queue,
    stats: [],
    onpausequeue: vi.fn(),
    onresumequeue: vi.fn(),
    onclearhistory: vi.fn(),
    oncancelall: vi.fn(),
    onsetconcurrency: vi.fn(),
    onsetbandwidth: vi.fn(),
    onreorder: vi.fn(),
    oncollapse: vi.fn(),
    ...overrides
  };
}

describe("TransferDock", () => {
  it("counts each group on its tab", () => {
    render(TransferDock, { props: props() });

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent?.replace(/\s+/g, " ").trim())).toEqual([
      "Queue 2",
      "Completed 1",
      "Failed 1"
    ]);
    expect(screen.getByRole("tab", { name: /Queue/ }).getAttribute("aria-selected")).toBe(
      "true"
    );
  });

  it("switches groups and explains an empty one", async () => {
    render(TransferDock, { props: props() });

    await fireEvent.click(screen.getByRole("tab", { name: /Completed/ }));
    expect(screen.getByText("/srv/www/report.txt")).toBeTruthy();

    await fireEvent.click(screen.getByRole("tab", { name: /Failed/ }));
    expect(screen.getByText("Disk full")).toBeTruthy();
  });

  it("keeps the queue in order and shows the empty copy", async () => {
    render(TransferDock, { props: props({ transfers: [] }) });

    expect(screen.getByText("Nothing queued.")).toBeTruthy();
    await fireEvent.click(screen.getByRole("tab", { name: /Completed/ }));
    expect(screen.getByText("Nothing completed yet.")).toBeTruthy();
  });

  it("reorders the queue by dragging a row onto another", async () => {
    const onreorder = vi.fn();
    render(TransferDock, {
      props: props({
        onreorder,
        transfers: [
          transferView({ id: "a", order: 0, destinationPath: "/srv/a.bin" }),
          transferView({ id: "b", order: 1, destinationPath: "/srv/b.bin" }),
          transferView({ id: "c", order: 2, destinationPath: "/srv/c.bin" })
        ]
      })
    });

    const rows = screen
      .getByRole("list", { name: "Queued transfers" })
      .querySelectorAll("li");
    await fireEvent.dragStart(rows[0]);
    await fireEvent.dragOver(rows[2]);
    await fireEvent.drop(rows[2]);

    expect(onreorder).toHaveBeenCalledWith(["b", "c", "a"]);
  });

  it("pauses and resumes the whole queue", async () => {
    const onpausequeue = vi.fn();
    const onresumequeue = vi.fn();
    render(TransferDock, { props: props({ onpausequeue, onresumequeue }) });

    await fireEvent.click(screen.getByRole("button", { name: "Pause all transfers" }));
    expect(onpausequeue).toHaveBeenCalledTimes(1);

    cleanup();
    render(TransferDock, {
      props: props({ onpausequeue, onresumequeue, queue: { ...queue, paused: true } })
    });
    await fireEvent.click(screen.getByRole("button", { name: "Resume all transfers" }));
    expect(onresumequeue).toHaveBeenCalledTimes(1);
  });

  it("clears completed transfers only when there are some", async () => {
    const onclearhistory = vi.fn();
    render(TransferDock, { props: props({ onclearhistory }) });

    await fireEvent.click(screen.getByRole("button", { name: "Clear completed" }));
    expect(onclearhistory).toHaveBeenCalledTimes(1);

    cleanup();
    render(TransferDock, {
      props: props({ onclearhistory, transfers: [transferView()] })
    });
    const clear = screen.getByRole("button", {
      name: "Clear completed"
    }) as HTMLButtonElement;
    expect(clear.disabled).toBe(true);
  });

  it("keeps concurrency, bandwidth, and cancel-all in the queue settings", async () => {
    const onsetconcurrency = vi.fn();
    const onsetbandwidth = vi.fn();
    const oncancelall = vi.fn();
    render(TransferDock, {
      props: props({ onsetconcurrency, onsetbandwidth, oncancelall })
    });

    await fireEvent.click(screen.getByRole("button", { name: "Queue settings" }));

    const concurrent = screen.getByLabelText("Concurrent transfers") as HTMLInputElement;
    await fireEvent.input(concurrent, { target: { value: "6" } });
    await fireEvent.change(concurrent);
    expect(onsetconcurrency).toHaveBeenCalledWith(6);

    const bandwidth = screen.getByLabelText("Limit KB/s") as HTMLInputElement;
    await fireEvent.input(bandwidth, { target: { value: "512" } });
    await fireEvent.change(bandwidth);
    expect(onsetbandwidth).toHaveBeenCalledWith(512 * 1024);

    await fireEvent.click(screen.getByRole("button", { name: "Cancel all transfers" }));
    expect(oncancelall).toHaveBeenCalledTimes(1);
  });

  it("reports collapse instead of resizing itself", async () => {
    const oncollapse = vi.fn();
    const { container } = render(TransferDock, { props: props({ oncollapse }) });

    expect(container.querySelector(".dock")).toBeTruthy();
    expect(container.querySelector('[role="separator"]')).toBeNull();
    await fireEvent.click(
      screen.getByRole("button", { name: "Collapse transfer queue" })
    );
    expect(oncollapse).toHaveBeenCalledTimes(1);
  });

  it("stays in the layout flow with a fixed cap and its own scroller", () => {
    const { container } = render(TransferDock, { props: props() });

    const dock = container.querySelector<HTMLElement>(".dock")!;
    expect(dock.parentElement).toBe(container);
    expect(getComputedStyle(dock).position).not.toBe("fixed");
    expect(getComputedStyle(dock).position).not.toBe("absolute");

    const source = readFileSync(
      resolve(process.cwd(), "src/components/dock/TransferDock.svelte"),
      "utf8"
    );
    expect(source).toContain("max-height: min(216px, 24vh)");
    expect(source).toContain("overflow-y: auto");
    expect(source).not.toContain("resize:");
  });

  it("renders nothing at all while collapsed", () => {
    render(TransferDock, { props: props({ collapsed: true }) });

    expect(screen.queryByLabelText("Transfer queue")).toBeNull();
  });
});
