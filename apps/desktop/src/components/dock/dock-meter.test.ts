import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import DockMeter from "./DockMeter.svelte";
import { transferView } from "../../lib/test-utils/fixtures";
import type { ConnectionTransferStats } from "../../lib/transfers/stats";

afterEach(cleanup);

const stat: ConnectionTransferStats = {
  connectionId: "connection-1",
  connectionProfileId: "profile-1",
  displayName: "Staging",
  completedFiles: 3,
  completedBytes: 4096,
  averageBytesPerSecond: 2048
};

describe("DockMeter", () => {
  it("reports the combined rate and the aggregate percentage", () => {
    render(DockMeter, {
      props: {
        transfers: [
          transferView({ id: "a", totalBytes: 1000, transferredBytes: 500 }),
          transferView({
            id: "b",
            totalBytes: 1000,
            transferredBytes: 500,
            speedBytesPerSecond: 1024
          })
        ],
        stats: []
      }
    });

    expect(screen.getByText("2.0 KB/s")).toBeTruthy();
    expect(screen.getByText("50%")).toBeTruthy();
    const meter = screen.getByRole("progressbar", {
      name: "Aggregate transfer progress"
    });
    expect(meter.getAttribute("aria-valuenow")).toBe("50");
  });

  it("keeps the per-connection attribution visible", () => {
    render(DockMeter, { props: { transfers: [transferView()], stats: [stat] } });

    const stats = screen.getByRole("list", { name: "Connection transfer statistics" });
    expect(stats.textContent).toContain("Staging");
    expect(stats.textContent).toContain("3 files");
    expect(stats.textContent).toContain("4.0 KB");
    expect(stats.textContent).toContain("2.0 KB/s");
  });

  it("explains the empty statistics instead of dropping the block", () => {
    render(DockMeter, { props: { transfers: [], stats: [] } });

    expect(screen.getByText("No transfers completed this session")).toBeTruthy();
    expect(screen.getAllByText("—").length).toBe(2);
  });
});
