import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaneViewSyncHarness from "./pane-view-sync.harness.svelte";

vi.mock("../../lib/ipc/client", () => ({
  ipc: {
    openLocal: vi.fn().mockResolvedValue({ listingId: "local-1" }),
    openRemote: vi.fn().mockResolvedValue({ listingId: "remote-1" }),
    cancelListing: vi.fn().mockResolvedValue({ cancelled: true }),
    stat: vi.fn(),
    probeDirectory: vi.fn().mockResolvedValue(true)
  }
}));

afterEach(cleanup);

describe("pane view sync", () => {
  it("reports the remote view to the shell", async () => {
    const onnotify = vi.fn();
    render(PaneViewSyncHarness, { props: { filter: "log", onnotify } });

    await waitFor(() => expect(onnotify).toHaveBeenCalled());
    expect(onnotify.mock.calls[0][0]).toMatchObject({ filter: "log" });
  });

  it("settles when the shell echoes the reported view back as defaults", async () => {
    const onnotify = vi.fn();
    render(PaneViewSyncHarness, { props: { filter: "log", onnotify } });

    await waitFor(() =>
      expect(screen.getAllByLabelText("Directory contents")).toHaveLength(2)
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(onnotify.mock.calls.length).toBeLessThanOrEqual(2);
  });
});
