import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PaneEngine } from "../../lib/browser/pane-engine.svelte";
import { fileEntry } from "../../lib/test-utils/fixtures";

const localEntries = () => [
  fileEntry({ name: "report.txt", path: "/local/report.txt" }),
  fileEntry({ name: "notes.txt", path: "/local/notes.txt" })
];
const remoteEntries = () => [
  fileEntry({ name: "remote.txt", path: "/remote/remote.txt" })
];

vi.mock("../../lib/ipc/client", async () => {
  const actual =
    await vi.importActual<typeof import("../../lib/ipc/client")>("../../lib/ipc/client");
  return {
    ...actual,
    ipc: {
      openLocal: vi.fn(),
      openRemote: vi.fn(),
      cancelListing: vi.fn().mockResolvedValue({ cancelled: true }),
      stat: vi.fn(),
      probeDirectory: vi.fn().mockResolvedValue(true),
      transfersStart: vi.fn()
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
          entries: [...localEntries(), ...remoteEntries()],
          state: "complete"
        });
        return { listingId: "listing-1" };
      }
    )
  };
});

import { IpcError, ipc } from "../../lib/ipc/client";
import PaneWorkspaceHarness from "./pane-workspace.harness.svelte";

beforeEach(() => {
  vi.mocked(ipc.openLocal).mockResolvedValue({ listingId: "local-1" } as never);
  vi.mocked(ipc.openRemote).mockResolvedValue({ listingId: "remote-1" } as never);
  vi.mocked(ipc.transfersStart).mockResolvedValue({ transferIds: ["transfer-1"] });
});

afterEach(cleanup);

function toolbar() {
  return within(screen.getByRole("toolbar", { name: "Pane actions" }));
}

async function mount(
  onengine: (engine: PaneEngine) => void,
  props: { ontransferstarted?: () => void } = {}
) {
  render(PaneWorkspaceHarness, {
    props: {
      connectionId: "connection-1",
      connectionLabel: "Example",
      profileId: "profile-1",
      localPath: "/local",
      remotePath: "/remote",
      onengine,
      ...props
    }
  });
  await screen.findAllByRole("option");
}

describe("Pane transfer entry points", () => {
  it("uploads the local selection to the remote directory", async () => {
    const ontransferstarted = vi.fn();
    let engine!: PaneEngine;
    await mount((value) => (engine = value), { ontransferstarted });

    engine.local.selectedPaths = ["/local/report.txt", "/local/notes.txt"];
    await fireEvent.click(toolbar().getByRole("button", { name: /^Upload selected/ }));

    expect(ipc.transfersStart).toHaveBeenCalledWith({
      direction: "upload",
      profileId: "profile-1",
      sources: ["/local/report.txt", "/local/notes.txt"],
      destination: "/remote",
      conflictPolicy: undefined
    });
    await vi.waitFor(() => expect(ontransferstarted).toHaveBeenCalledOnce());
  });

  it("downloads the remote selection to the local directory", async () => {
    let engine!: PaneEngine;
    await mount((value) => (engine = value));

    engine.remote.selectedPaths = ["/remote/remote.txt"];
    await fireEvent.click(toolbar().getByRole("button", { name: /^Download selected/ }));

    expect(ipc.transfersStart).toHaveBeenCalledWith({
      direction: "download",
      profileId: "profile-1",
      sources: ["/remote/remote.txt"],
      destination: "/local",
      conflictPolicy: undefined
    });
  });

  it("starts a transfer from a cross-pane drop", async () => {
    let engine!: PaneEngine;
    await mount((value) => (engine = value));

    const dataTransfer = {
      getData: () => JSON.stringify({ source: "local", path: "/local/report.txt" })
    };
    await engine.dropOn(
      {
        preventDefault: () => undefined,
        dataTransfer
      } as unknown as DragEvent,
      engine.remote
    );

    expect(ipc.transfersStart).toHaveBeenCalledWith({
      direction: "upload",
      profileId: "profile-1",
      sources: ["/local/report.txt"],
      destination: "/remote",
      conflictPolicy: undefined
    });
  });

  it("ignores a drop that comes from the same pane", async () => {
    let engine!: PaneEngine;
    await mount((value) => (engine = value));

    const dataTransfer = {
      getData: () => JSON.stringify({ source: "local", path: "/local/report.txt" })
    };
    await engine.dropOn(
      {
        preventDefault: () => undefined,
        dataTransfer
      } as unknown as DragEvent,
      engine.local
    );

    expect(ipc.transfersStart).not.toHaveBeenCalled();
  });

  it("asks for a conflict policy and retries with the chosen one", async () => {
    vi.mocked(ipc.transfersStart).mockRejectedValueOnce(
      new IpcError({ code: "conflict", message: "report.txt already exists" } as never)
    );
    let engine!: PaneEngine;
    await mount((value) => (engine = value));

    engine.local.selectedPaths = ["/local/report.txt"];
    await fireEvent.click(toolbar().getByRole("button", { name: /^Upload selected/ }));

    await vi.waitFor(() => expect(engine.conflict).not.toBeNull());
    engine.resolveConflict("overwrite", false, null);
    await vi.waitFor(() =>
      expect(ipc.transfersStart).toHaveBeenLastCalledWith(
        expect.objectContaining({ conflictPolicy: "overwrite" })
      )
    );
  });
});
