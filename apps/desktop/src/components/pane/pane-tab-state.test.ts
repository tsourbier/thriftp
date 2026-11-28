import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PaneEngine } from "../../lib/browser/pane-engine.svelte";
import { fileEntry } from "../../lib/test-utils/fixtures";

vi.mock("../../lib/ipc/client", async () => {
  const actual =
    await vi.importActual<typeof import("../../lib/ipc/client")>("../../lib/ipc/client");
  return {
    ...actual,
    ipc: {
      openLocal: vi.fn(),
      openRemote: vi.fn(),
      cancelListing: vi.fn().mockResolvedValue({ cancelled: true }),
      probeDirectory: vi.fn().mockResolvedValue(true)
    }
  };
});

vi.mock("../../lib/browser/listings", async () => {
  const actual = await vi.importActual<typeof import("../../lib/browser/listings")>(
    "../../lib/browser/listings"
  );
  return {
    ...actual,
    releaseListing: vi.fn(),
    openListing: vi.fn(
      async (
        start: () => Promise<{ listingId: string }>,
        handlers: { onBatch: (batch: unknown) => void }
      ) => {
        await start();
        handlers.onBatch({
          listingId: "listing-1",
          entries: [
            fileEntry({ name: "report.txt", path: "/local/report.txt" }),
            fileEntry({ name: "remote.txt", path: "/remote/remote.txt" })
          ],
          state: "complete"
        });
        return { listingId: "listing-1" };
      }
    )
  };
});

import { ipc } from "../../lib/ipc/client";
import PaneWorkspaceHarness from "./pane-workspace.harness.svelte";

beforeEach(() => {
  vi.mocked(ipc.openLocal).mockResolvedValue({ listingId: "local-1" } as never);
  vi.mocked(ipc.openRemote).mockResolvedValue({ listingId: "remote-1" } as never);
});

afterEach(cleanup);

function baseProps(overrides: Record<string, unknown> = {}) {
  return {
    connectionId: "connection-1",
    connectionLabel: "Example",
    profileId: "profile-1",
    tabId: "tab-a",
    localPath: "/local",
    remotePath: "/remote",
    ...overrides
  };
}

async function mount(overrides: Record<string, unknown> = {}) {
  let engine!: PaneEngine;
  const result = render(PaneWorkspaceHarness, {
    props: {
      ...baseProps(overrides),
      onengine: (value: PaneEngine) => (engine = value)
    }
  });
  await screen.findAllByRole("option");
  return { engine: () => engine, rerender: result.rerender };
}

describe("Pane tab state", () => {
  it("rebinds the remote pane to the incoming tab's path", async () => {
    const { engine, rerender } = await mount();
    await rerender(baseProps({ tabId: "tab-b", remotePath: "/srv/beta" }));

    await vi.waitFor(() => expect(engine().remote.path).toBe("/srv/beta"));
    expect(vi.mocked(ipc.openRemote)).toHaveBeenLastCalledWith(
      "connection-1",
      "/srv/beta"
    );
  });

  it("restores the tab's own back and forward history", async () => {
    const { engine, rerender } = await mount();
    await rerender(
      baseProps({
        tabId: "tab-b",
        remotePath: "/srv/beta",
        remoteHistory: ["/srv", "/srv/beta"],
        remoteHistoryIndex: 1
      })
    );

    await vi.waitFor(() =>
      expect(engine().remote.history).toEqual(["/srv", "/srv/beta"])
    );
    engine().back(engine().remote);
    await vi.waitFor(() => expect(engine().remote.path).toBe("/srv"));
    expect(ipc.openRemote).toHaveBeenLastCalledWith("connection-1", "/srv");
  });

  it("restores the selected entries of both panes from the tab", async () => {
    const { engine, rerender } = await mount();
    await rerender(
      baseProps({
        tabId: "tab-b",
        remotePath: "/remote",
        remoteSelectedItems: ["/remote/remote.txt"]
      })
    );

    await vi.waitFor(() =>
      expect(engine().remote.selectedPaths).toEqual(["/remote/remote.txt"])
    );
    expect(engine().remote.selectedPath).toBe("/remote/remote.txt");
  });

  it("keeps one engine across tab switches so in-flight work is never torn down", async () => {
    const onengine = vi.fn();
    const result = render(PaneWorkspaceHarness, {
      props: { ...baseProps(), onengine }
    });
    await screen.findAllByRole("option");
    const first = onengine.mock.calls[0][0] as PaneEngine;

    await result.rerender({ ...baseProps({ tabId: "tab-b", remotePath: "/srv/beta" }) });

    await vi.waitFor(() => expect(first.remote.path).toBe("/srv/beta"));
    expect(onengine).toHaveBeenCalledOnce();
  });

  it("round-trips between two tabs without leaking state either way", async () => {
    const { engine, rerender } = await mount();

    await rerender(
      baseProps({ tabId: "tab-b", localPath: "/local/b", remotePath: "/srv/beta" })
    );
    await vi.waitFor(() => expect(engine().remote.path).toBe("/srv/beta"));

    await rerender(baseProps({ tabId: "tab-a" }));

    await vi.waitFor(() => expect(engine().remote.path).toBe("/remote"));
    expect(engine().local.path).toBe("/local");
    expect(engine().remote.history).toEqual(["/remote"]);
  });

  it("carries the local path and selection per tab", async () => {
    const { engine, rerender } = await mount();
    await rerender(
      baseProps({
        tabId: "tab-b",
        localPath: "/elsewhere",
        localSelectedItems: ["/local/report.txt"]
      })
    );

    await vi.waitFor(() => expect(engine().local.path).toBe("/elsewhere"));
    expect(ipc.openLocal).toHaveBeenLastCalledWith("/elsewhere");
    await vi.waitFor(() =>
      expect(engine().local.selectedPaths).toEqual(["/local/report.txt"])
    );
  });

  it("keeps the local pane's sort, hidden files, and filter view-level", async () => {
    const { engine, rerender } = await mount();
    engine().changeSort(engine().local, "size");
    await vi.waitFor(() => expect(engine().local.sortKey).toBe("size"));

    await rerender(
      baseProps({
        tabId: "tab-b",
        remotePath: "/srv/beta",
        defaultSortKey: "name",
        defaultShowHidden: false
      })
    );

    await vi.waitFor(() => expect(engine().remote.path).toBe("/srv/beta"));
    expect(engine().local.sortKey).toBe("size");
  });

  it("settles a live session's state when the tab goes offline", async () => {
    const { engine, rerender } = await mount();
    await rerender(baseProps({ tabId: "tab-b", connectionId: null }));

    await vi.waitFor(() => expect(engine().remote.entries).toEqual([]));
    expect(engine().remote.path).toBe("/remote");
  });
});
