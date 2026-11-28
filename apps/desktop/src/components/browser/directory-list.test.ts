import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import DirectoryList from "./DirectoryList.svelte";
import type { FileEntryView } from "../../lib/ipc/types";

const clientHeight = Object.getOwnPropertyDescriptor(Element.prototype, "clientHeight");

afterEach(() => {
  cleanup();
  if (clientHeight) {
    Object.defineProperty(Element.prototype, "clientHeight", clientHeight);
  }
});

function entries(count: number): FileEntryView[] {
  return Array.from({ length: count }, (_, index) => ({
    name: `file-${index}.bin`,
    path: `/local/file-${index}.bin`,
    entryType: "file",
    size: index,
    modifiedAt: null,
    permissions: null,
    ownership: null,
    hidden: false,
    capabilities: {
      resume: true,
      permissions: false,
      ownership: false,
      hiddenFiles: true,
      symbolicLinks: true,
      serverSideRename: true,
      serverSideDelete: true,
      maxPathLength: null
    }
  }));
}

describe("DirectoryList", () => {
  it("reports Shift and Cmd/Ctrl modifiers to the pane", async () => {
    const onselect = vi.fn();
    render(DirectoryList, {
      props: {
        entries: entries(2),
        listingState: "complete",
        onselect,
        onopen: vi.fn()
      }
    });

    await fireEvent.click(screen.getByText(/file-0\.bin/), { shiftKey: true });
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/local/file-0.bin" }),
      { shift: true, toggle: false }
    );
  });

  it("stacks rows on the shared 30px row rhythm", () => {
    render(DirectoryList, {
      props: {
        entries: entries(3),
        listingState: "complete",
        onselect: vi.fn(),
        onopen: vi.fn()
      }
    });

    const rows = screen.getAllByRole("option");
    expect(rows[0].getAttribute("style")).toContain("translateY(0px)");
    expect(rows[2].getAttribute("style")).toContain("translateY(60px)");
  });

  it("shows the local kind and hides the size of folders", () => {
    render(DirectoryList, {
      props: {
        entries: [
          { ...entries(1)[0], name: "docs", path: "/local/docs", entryType: "directory" },
          { ...entries(1)[0], name: "note.txt", path: "/local/note.txt", size: 2048 }
        ],
        listingState: "complete",
        source: "local",
        onselect: vi.fn(),
        onopen: vi.fn()
      }
    });

    const [folder, file] = screen.getAllByRole("option");
    expect(folder.textContent).toContain("Folder");
    expect(folder.querySelector(".row__size")?.textContent).toBe("");
    expect(file.querySelector(".row__size")?.textContent).toBe("2.0 KB");
    expect(file.querySelector(".row__meta")?.textContent).toBe("Text");
  });

  it("shows permissions instead of the kind for remote entries", () => {
    render(DirectoryList, {
      props: {
        entries: [{ ...entries(1)[0], permissions: "rw-r--r--" }],
        listingState: "complete",
        source: "remote",
        onselect: vi.fn(),
        onopen: vi.fn()
      }
    });

    expect(screen.getByRole("option").querySelector(".row__meta")?.textContent).toBe(
      "rw-r--r--"
    );
  });

  it("marks every selected entry regardless of how the selection was built", () => {
    const list = entries(3);
    render(DirectoryList, {
      props: {
        entries: list,
        listingState: "complete",
        selectedPath: list[0].path,
        selectedPaths: [list[2].path],
        onselect: vi.fn(),
        onopen: vi.fn()
      }
    });

    const rows = screen.getAllByRole("option");
    expect(rows[0].getAttribute("aria-selected")).toBe("true");
    expect(rows[1].getAttribute("aria-selected")).toBe("false");
    expect(rows[2].getAttribute("aria-selected")).toBe("true");
  });

  it("renders as many rows as the measured viewport can show", () => {
    Object.defineProperty(Element.prototype, "clientHeight", {
      configurable: true,
      get: () => 800
    });

    render(DirectoryList, {
      props: {
        entries: entries(100),
        listingState: "complete",
        onselect: vi.fn(),
        onopen: vi.fn()
      }
    });

    expect(screen.getAllByRole("option").length).toBeGreaterThan(21);
  });
});
