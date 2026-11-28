import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PaneEngine } from "../../lib/browser/pane-engine.svelte";
import { fileEntry } from "../../lib/test-utils/fixtures";

const localEntries = () => [fileEntry({ name: "report.txt", path: "/local/report.txt" })];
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
      deletePath: vi.fn().mockResolvedValue({ deleted: true })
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

import { ipc } from "../../lib/ipc/client";
import PaneWorkspaceHarness from "./pane-workspace.harness.svelte";

beforeEach(() => {
  vi.mocked(ipc.openLocal).mockResolvedValue({ listingId: "local-1" } as never);
  vi.mocked(ipc.openRemote).mockResolvedValue({ listingId: "remote-1" } as never);
});

afterEach(cleanup);

async function mount() {
  let engine!: PaneEngine;
  render(PaneWorkspaceHarness, {
    props: {
      connectionId: "connection-1",
      connectionLabel: "Example",
      profileId: "profile-1",
      localPath: "/local",
      remotePath: "/remote",
      onengine: (value: PaneEngine) => (engine = value)
    }
  });
  await screen.findAllByRole("option");
  return () => engine;
}

function toolbar() {
  return within(screen.getByRole("toolbar", { name: "Pane actions" }));
}

describe("Pane delete confirmations", () => {
  it("offers Move to Trash for a local delete and deletes once confirmed", async () => {
    const engine = await mount();
    engine().local.selectedPath = "/local/report.txt";
    engine().local.selectedPaths = ["/local/report.txt"];

    await fireEvent.click(toolbar().getByRole("button", { name: "Delete" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).queryByRole("button", { name: "Move to Trash" })?.className
    ).not.toContain("btn--danger");
    expect(dialog.textContent).toContain("Move to the Trash?");
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeTruthy();

    await fireEvent.click(within(dialog).getByRole("button", { name: "Move to Trash" }));

    await vi.waitFor(() =>
      expect(ipc.deletePath).toHaveBeenCalledWith(
        "local",
        "/local/report.txt",
        true,
        undefined
      )
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("states that a remote delete is permanent and warns with danger styling", async () => {
    const engine = await mount();
    engine().activate("remote");
    engine().remote.selectedPath = "/remote/remote.txt";
    engine().remote.selectedPaths = ["/remote/remote.txt"];

    await fireEvent.click(toolbar().getByRole("button", { name: "Delete" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByRole("button", { name: "Delete permanently" }).className
    ).toContain("btn--danger");
    expect(dialog.textContent).toContain("Delete on the server?");
    expect(dialog.textContent).toContain("cannot be undone");

    await fireEvent.click(
      within(dialog).getByRole("button", { name: "Delete permanently" })
    );

    await vi.waitFor(() =>
      expect(ipc.deletePath).toHaveBeenCalledWith(
        "remote",
        "/remote/remote.txt",
        true,
        "connection-1"
      )
    );
  });

  it("cancels the deletion without calling the command", async () => {
    const engine = await mount();
    engine().activate("remote");
    engine().remote.selectedPath = "/remote/remote.txt";
    engine().remote.selectedPaths = ["/remote/remote.txt"];

    await fireEvent.click(toolbar().getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(ipc.deletePath).not.toHaveBeenCalled();
  });
});
