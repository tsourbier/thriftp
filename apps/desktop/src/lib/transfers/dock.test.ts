import { describe, expect, it } from "vitest";
import { transferView } from "../test-utils/fixtures";
import {
  dockAggregate,
  dockBuckets,
  dockCounts,
  dockRow,
  dockSummary,
  dockTabOf,
  etaLabel,
  stateWord,
  transferActions,
  transferPercent
} from "./dock";

describe("dockTabOf", () => {
  it("puts every live state in the queue and finished states in history", () => {
    expect(dockTabOf("pending")).toBe("queue");
    expect(dockTabOf("active")).toBe("queue");
    expect(dockTabOf("paused")).toBe("queue");
    expect(dockTabOf("completed")).toBe("completed");
    expect(dockTabOf("failed")).toBe("failed");
    expect(dockTabOf("cancelled")).toBe("failed");
    expect(dockTabOf("interrupted")).toBe("failed");
  });
});

describe("dockBuckets", () => {
  it("orders the queue by queue position and history most-recent first", () => {
    const buckets = dockBuckets([
      transferView({ id: "third", order: 3 }),
      transferView({ id: "first", order: 1 }),
      transferView({
        id: "old",
        state: "completed",
        completedAt: "2026-11-01T10:00:00Z"
      }),
      transferView({
        id: "new",
        state: "completed",
        completedAt: "2026-11-02T10:00:00Z"
      })
    ]);

    expect(buckets.queue.map((transfer) => transfer.id)).toEqual(["first", "third"]);
    expect(buckets.completed.map((transfer) => transfer.id)).toEqual(["new", "old"]);
  });

  it("counts each tab independently", () => {
    const counts = dockCounts([
      transferView({ id: "a" }),
      transferView({ id: "b", state: "pending" }),
      transferView({ id: "c", state: "failed" }),
      transferView({ id: "d", state: "completed" }),
      transferView({ id: "e", state: "cancelled" })
    ]);

    expect(counts).toEqual({ queue: 2, completed: 1, failed: 2 });
  });
});

describe("dockAggregate", () => {
  it("sums only sized queue items and clamps them to their totals", () => {
    const aggregate = dockAggregate([
      transferView({
        id: "a",
        totalBytes: 1000,
        transferredBytes: 500,
        speedBytesPerSecond: null
      }),
      transferView({
        id: "b",
        totalBytes: 1000,
        transferredBytes: 2000,
        speedBytesPerSecond: 300
      }),
      transferView({
        id: "c",
        totalBytes: null,
        transferredBytes: 50,
        speedBytesPerSecond: null
      }),
      transferView({ id: "done", state: "completed", totalBytes: 999 })
    ]);

    expect(aggregate.totalBytes).toBe(2000);
    expect(aggregate.transferredBytes).toBe(1550);
    expect(aggregate.fraction).toBeCloseTo(0.775);
    expect(aggregate.bytesPerSecond).toBe(300);
    expect(aggregate.activeCount).toBe(3);
  });

  it("reports no fraction when nothing in the queue is sized", () => {
    const aggregate = dockAggregate([
      transferView({ totalBytes: null, transferredBytes: 12 })
    ]);

    expect(aggregate.fraction).toBeNull();
  });

  it("marks a queue that is entirely paused", () => {
    expect(
      dockAggregate([
        transferView({ id: "a", state: "paused" }),
        transferView({ id: "b", state: "paused" })
      ]).allPaused
    ).toBe(true);
    expect(
      dockAggregate([
        transferView({ id: "a", state: "paused" }),
        transferView({ id: "b", state: "active" })
      ]).allPaused
    ).toBe(false);
    expect(dockAggregate([]).allPaused).toBe(false);
  });
});

describe("transferActions", () => {
  it("offers the actions each state actually supports", () => {
    expect(transferActions(transferView({ state: "pending" }))).toEqual(["cancel"]);
    expect(transferActions(transferView({ state: "active" }))).toEqual([
      "pause",
      "cancel"
    ]);
    expect(transferActions(transferView({ state: "paused" }))).toEqual([
      "resume",
      "cancel"
    ]);
    expect(transferActions(transferView({ state: "completed" }))).toEqual(["dismiss"]);
  });

  it("adds discard only when there is partial data to remove", () => {
    expect(
      transferActions(transferView({ state: "failed", partialDataId: null }))
    ).toEqual(["restart", "dismiss"]);
    expect(
      transferActions(transferView({ state: "interrupted", partialDataId: "partial-1" }))
    ).toEqual(["restart", "discard", "dismiss"]);
  });
});

describe("transferPercent", () => {
  it("finishes at 100 even without a known size", () => {
    expect(transferPercent(transferView({ state: "completed", totalBytes: null }))).toBe(
      100
    );
  });

  it("is zero for an unsized live transfer", () => {
    expect(
      transferPercent(transferView({ totalBytes: null, transferredBytes: 10 }))
    ).toBe(0);
  });

  it("rounds and clamps to the byte figures", () => {
    expect(transferPercent(transferView({ totalBytes: 3, transferredBytes: 1 }))).toBe(
      33
    );
    expect(transferPercent(transferView({ totalBytes: 3, transferredBytes: 9 }))).toBe(
      100
    );
  });
});

describe("dockRow", () => {
  const now = new Date("2026-11-28T12:00:00Z");

  it("shows the file name, its path, and live rate and ETA", () => {
    const row = dockRow(
      transferView({
        destinationPath: "/srv/www/uploads/report.txt",
        speedBytesPerSecond: 2048,
        estimatedRemainingSeconds: 90
      }),
      now
    );

    expect(row.name).toBe("report.txt");
    expect(row.destination).toBe("/srv/www/uploads/report.txt");
    expect(row.percent).toBe(50);
    expect(row.meterState).toBe("active");
    expect(row.primaryMeta).toBe("2.0 KB/s");
    expect(row.secondaryMeta).toBe("1m 30s");
    expect(row.actions).toEqual(["pause", "cancel"]);
  });

  it("replaces the rate with a dash and the ETA with a word when paused", () => {
    const row = dockRow(transferView({ state: "paused" }), now);

    expect(row.meterState).toBe("paused");
    expect(row.primaryMeta).toBe("—");
    expect(row.secondaryMeta).toBe("Paused");
  });

  it("dates a completed row and keeps the failure message on a failed one", () => {
    const completed = dockRow(
      transferView({
        state: "completed",
        completedAt: "2026-11-27T09:00:00Z"
      }),
      now
    );
    expect(completed.meterState).toBe("done");
    expect(completed.primaryMeta).toBe("Yesterday");
    expect(completed.secondaryMeta).toBe("Done");
    expect(completed.percent).toBe(100);

    const failed = dockRow(
      transferView({ state: "failed", error: "Disk full", partialDataId: "p-1" }),
      now
    );
    expect(failed.meterState).toBe("error");
    expect(failed.primaryMeta).toBe("Disk full");
    expect(failed.error).toBe("Disk full");
    expect(failed.secondaryMeta).toBe("");
    expect(failed.actions).toEqual(["restart", "discard", "dismiss"]);
  });

  it("falls back to the source name and the state word when details are missing", () => {
    const row = dockRow(
      transferView({
        destinationPath: "/",
        sourcePath: "/local/notes.txt",
        state: "cancelled",
        error: null
      }),
      now
    );

    expect(row.name).toBe("notes.txt");
    expect(row.primaryMeta).toBe("Cancelled");
  });
});

describe("etaLabel", () => {
  it("speaks in seconds, minutes, then hours", () => {
    expect(etaLabel(null)).toBe("—");
    expect(etaLabel(-4)).toBe("—");
    expect(etaLabel(0.2)).toBe("<1s");
    expect(etaLabel(45)).toBe("45s");
    expect(etaLabel(90)).toBe("1m 30s");
    expect(etaLabel(3700)).toBe("1h 01m");
  });
});

describe("stateWord", () => {
  it("names every transfer state", () => {
    expect(stateWord("pending")).toBe("Waiting");
    expect(stateWord("active")).toBe("Active");
    expect(stateWord("paused")).toBe("Paused");
    expect(stateWord("completed")).toBe("Done");
    expect(stateWord("failed")).toBe("Failed");
    expect(stateWord("cancelled")).toBe("Cancelled");
    expect(stateWord("interrupted")).toBe("Interrupted");
  });
});

describe("dockSummary", () => {
  it("summarises the queue with the combined rate", () => {
    expect(
      dockSummary(
        dockAggregate([
          transferView({ id: "a", speedBytesPerSecond: 1024 }),
          transferView({ id: "b", state: "pending" })
        ])
      )
    ).toBe("1 active · 1 waiting · 1.0 KB/s");
  });

  it("says idle when nothing is live", () => {
    expect(dockSummary(dockAggregate([transferView({ state: "completed" })]))).toBe(
      "Idle"
    );
  });
});
