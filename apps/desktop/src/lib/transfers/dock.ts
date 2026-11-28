import { modifiedLabel } from "../browser/format";
import { formatSpeed } from "./stats";
import type { TransferState, TransferView } from "../ipc/types";

/*
 * The dock is the only place transfers are managed now, so the decisions that
 * used to be scattered between the queue panel and the recovery panel live
 * here: which tab a transfer belongs to, what its row says, and which actions
 * it offers. Keeping them pure keeps the components declarative and testable.
 */

export type DockTab = "queue" | "completed" | "failed";

/**
 * A cancelled transfer lands under Failed rather than disappearing: the user
 * still needs to see it and dismiss it, and it did not complete.
 */
export function dockTabOf(state: TransferState): DockTab {
  switch (state) {
    case "pending":
    case "active":
    case "paused":
      return "queue";
    case "completed":
      return "completed";
    case "failed":
    case "cancelled":
    case "interrupted":
      return "failed";
  }
}

export function dockBuckets(transfers: TransferView[]): Record<DockTab, TransferView[]> {
  const buckets: Record<DockTab, TransferView[]> = {
    queue: [],
    completed: [],
    failed: []
  };
  for (const transfer of transfers) {
    buckets[dockTabOf(transfer.state)].push(transfer);
  }
  buckets.queue.sort((a, b) => a.order - b.order);
  // A queue shows what is next; history shows what just happened.
  buckets.completed.sort(byMostRecent);
  buckets.failed.sort(byMostRecent);
  return buckets;
}

export function dockCounts(transfers: TransferView[]): Record<DockTab, number> {
  const buckets = dockBuckets(transfers);
  return {
    queue: buckets.queue.length,
    completed: buckets.completed.length,
    failed: buckets.failed.length
  };
}

export type DockAggregate = {
  activeCount: number;
  pausedCount: number;
  waitingCount: number;
  totalBytes: number;
  transferredBytes: number;
  /** Aggregate completion as a 0..1 fraction, or `null` when nothing is sized. */
  fraction: number | null;
  bytesPerSecond: number | null;
  /** True when nothing in the queue is running because every item is paused. */
  allPaused: boolean;
};

export function dockAggregate(transfers: TransferView[]): DockAggregate {
  const queue = transfers.filter((transfer) => dockTabOf(transfer.state) === "queue");
  const activeCount = queue.filter((transfer) => transfer.state === "active").length;
  const pausedCount = queue.filter((transfer) => transfer.state === "paused").length;
  const waitingCount = queue.filter((transfer) => transfer.state === "pending").length;

  let totalBytes = 0;
  let transferredBytes = 0;
  let sized = false;
  let bytesPerSecond: number | null = null;

  for (const transfer of queue) {
    if (transfer.totalBytes !== null) {
      sized = true;
      totalBytes += transfer.totalBytes;
      transferredBytes += Math.min(transfer.transferredBytes, transfer.totalBytes);
    } else {
      transferredBytes += transfer.transferredBytes;
    }
    if (transfer.state === "active" && transfer.speedBytesPerSecond !== null) {
      bytesPerSecond = (bytesPerSecond ?? 0) + transfer.speedBytesPerSecond;
    }
  }

  return {
    activeCount,
    pausedCount,
    waitingCount,
    totalBytes,
    transferredBytes,
    fraction: sized && totalBytes > 0 ? Math.min(1, transferredBytes / totalBytes) : null,
    bytesPerSecond,
    allPaused: queue.length > 0 && activeCount === 0 && pausedCount > 0
  };
}

export type TransferAction =
  "pause" | "resume" | "cancel" | "restart" | "dismiss" | "discard";

/** Only actions the existing commands implement; no reveal or open-folder. */
export function transferActions(transfer: TransferView): TransferAction[] {
  switch (transfer.state) {
    case "pending":
      return ["cancel"];
    case "active":
      return ["pause", "cancel"];
    case "paused":
      return ["resume", "cancel"];
    case "completed":
      return ["dismiss"];
    case "failed":
    case "cancelled":
    case "interrupted": {
      const actions: TransferAction[] = ["restart"];
      if (transfer.partialDataId !== null) {
        actions.push("discard");
      }
      actions.push("dismiss");
      return actions;
    }
  }
}

export type DockRowView = {
  id: string;
  name: string;
  destination: string;
  percent: number;
  meterState: "active" | "paused" | "done" | "error";
  /** Speed, completion time, or the failure message. */
  primaryMeta: string;
  /** ETA, state word, or empty for failures where the error spans the row. */
  secondaryMeta: string;
  /** Set only for failed/interrupted/cancelled rows. */
  error: string | null;
  actions: TransferAction[];
};

export function dockRow(transfer: TransferView, now: Date = new Date()): DockRowView {
  const failed = dockTabOf(transfer.state) === "failed";
  const done = transfer.state === "completed";
  const paused = transfer.state === "paused";
  const percent = transferPercent(transfer);

  let primaryMeta: string;
  let secondaryMeta = "";
  if (failed) {
    primaryMeta = transfer.error ?? stateWord(transfer.state);
  } else if (done) {
    primaryMeta = transfer.completedAt
      ? modifiedLabel(transfer.completedAt, now)
      : stateWord(transfer.state);
    secondaryMeta = "Done";
  } else {
    primaryMeta = paused ? "—" : formatSpeed(transfer.speedBytesPerSecond);
    secondaryMeta = paused ? "Paused" : etaLabel(transfer.estimatedRemainingSeconds);
  }

  return {
    id: transfer.id,
    name: basename(transfer.destinationPath) || basename(transfer.sourcePath),
    destination: transfer.destinationPath,
    percent,
    meterState: failed ? "error" : done ? "done" : paused ? "paused" : "active",
    primaryMeta,
    secondaryMeta,
    error: failed ? (transfer.error ?? stateWord(transfer.state)) : null,
    actions: transferActions(transfer)
  };
}

export function transferPercent(transfer: TransferView): number {
  if (transfer.state === "completed") {
    return 100;
  }
  if (transfer.totalBytes === null || transfer.totalBytes <= 0) {
    return 0;
  }
  return Math.min(
    100,
    Math.max(0, Math.round((transfer.transferredBytes / transfer.totalBytes) * 100))
  );
}

export function etaLabel(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }
  if (seconds < 1) {
    return "<1s";
  }
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  if (minutes < 60) {
    return `${minutes}m ${String(rest).padStart(2, "0")}s`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function stateWord(state: TransferState): string {
  switch (state) {
    case "pending":
      return "Waiting";
    case "active":
      return "Active";
    case "paused":
      return "Paused";
    case "completed":
      return "Done";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    case "interrupted":
      return "Interrupted";
  }
}

/** Human summary of the whole queue for the dock head and status bar. */
export function dockSummary(aggregate: DockAggregate): string {
  const parts: string[] = [];
  if (aggregate.activeCount > 0) {
    parts.push(`${aggregate.activeCount} active`);
  }
  if (aggregate.pausedCount > 0) {
    parts.push(`${aggregate.pausedCount} paused`);
  }
  if (aggregate.waitingCount > 0) {
    parts.push(`${aggregate.waitingCount} waiting`);
  }
  if (parts.length === 0) {
    return "Idle";
  }
  return [
    parts.join(" · "),
    aggregate.bytesPerSecond === null ? null : formatSpeed(aggregate.bytesPerSecond)
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");
}

function byMostRecent(a: TransferView, b: TransferView): number {
  return timestampOf(b) - timestampOf(a);
}

function timestampOf(transfer: TransferView): number {
  const value = transfer.completedAt ?? transfer.updatedAt;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function basename(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, "");
  const index = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  return index < 0 ? trimmed : trimmed.slice(index + 1);
}
