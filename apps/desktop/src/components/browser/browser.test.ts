import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import DirectoryList from "./DirectoryList.svelte";
import InternalPreview from "../previews/InternalPreview.svelte";
import { filterEntries, sortEntries, visibleEntries } from "../../lib/browser/view";
import { handleBrowserKey } from "../../lib/keyboard/browser";
import type { FileEntryView } from "../../lib/ipc/types";

vi.mock("../../lib/ipc/client", () => ({
  ipc: {
    previewOpen: vi.fn(),
    previewRead: vi.fn()
  }
}));

import { ipc } from "../../lib/ipc/client";

afterEach(cleanup);

function entry(
  name: string,
  size: number | null,
  entryType: FileEntryView["entryType"] = "file",
  hidden = name.startsWith("."),
  modifiedAt: string | null = null
): FileEntryView {
  return {
    name,
    path: `/tmp/${name}`,
    entryType,
    size,
    modifiedAt,
    permissions: null,
    ownership: null,
    hidden,
    symlinkTarget: null,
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
  };
}

describe("browser view helpers", () => {
  const entries = [
    entry("beta.txt", 20, "file", false, "2026-01-02T00:00:00Z"),
    entry("Alpha", 5, "directory", false, "2026-01-03T00:00:00Z"),
    entry(".hidden", 1, "file", true, "2026-01-01T00:00:00Z")
  ];

  it("hides hidden files unless requested", () => {
    expect(
      filterEntries(entries, { showHidden: false, filter: "" }).map((e) => e.name)
    ).toEqual(["beta.txt", "Alpha"]);
    expect(filterEntries(entries, { showHidden: true, filter: "" })).toHaveLength(3);
  });

  it("filters case-insensitively", () => {
    expect(
      filterEntries(entries, { showHidden: true, filter: "ALP" }).map((e) => e.name)
    ).toEqual(["Alpha"]);
  });

  it("sorts by name, size, date, and type", () => {
    expect(sortEntries(entries, "name").map((e) => e.name)[0]).toBe(".hidden");
    expect(sortEntries(entries, "size").map((e) => e.name)).toEqual([
      ".hidden",
      "Alpha",
      "beta.txt"
    ]);
    expect(sortEntries(entries, "date").map((e) => e.name)).toEqual([
      ".hidden",
      "beta.txt",
      "Alpha"
    ]);
    expect(sortEntries(entries, "type")[0].entryType).toBe("directory");
  });

  it("combines filtering and sorting", () => {
    expect(
      visibleEntries(entries, {
        sortKey: "name",
        sortDirection: "asc",
        showHidden: false,
        filter: ""
      }).map((e) => e.name)
    ).toEqual(["Alpha", "beta.txt"]);
  });
});

describe("DirectoryList", () => {
  const rows = [entry("Alpha", 5, "directory"), entry("beta.txt", 20)];

  it("renders entries and the selected row", () => {
    render(DirectoryList, {
      props: {
        entries: rows,
        selectedPath: "/tmp/beta.txt",
        onselect: () => undefined,
        onopen: () => undefined
      }
    });
    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByText("beta.txt")).toBeTruthy();
    expect(screen.getAllByRole("option")[1].getAttribute("aria-selected")).toBe("true");
  });

  it("shows a loading state before the first batch", () => {
    render(DirectoryList, {
      props: {
        entries: [],
        loading: true,
        listingState: "pending",
        onselect: () => undefined,
        onopen: () => undefined
      }
    });
    expect(screen.getByRole("status").textContent).toContain("Loading");
  });

  it("shows an empty state only after completion", () => {
    render(DirectoryList, {
      props: {
        entries: [],
        loading: false,
        listingState: "complete",
        onselect: () => undefined,
        onopen: () => undefined
      }
    });
    expect(screen.getByRole("status").textContent).toContain("empty");
  });
});

describe("browser keyboard navigation", () => {
  const entries = [entry("a.txt", 1), entry("b.txt", 2)];

  function actions(overrides: Record<string, unknown> = {}) {
    return {
      entries,
      selectedPath: "/tmp/a.txt",
      platform: "other" as const,
      onselect: vi.fn(),
      onopen: vi.fn(),
      onup: vi.fn(),
      onback: vi.fn(),
      onforward: vi.fn(),
      ondelete: vi.fn(),
      onrename: vi.fn(),
      onselectall: vi.fn(),
      onquicklook: vi.fn(),
      onupload: vi.fn(),
      ondownload: vi.fn(),
      onfilter: vi.fn(),
      ...overrides
    };
  }

  const key = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);

  it("moves the cursor and opens the selection", () => {
    const a = actions();
    expect(handleBrowserKey(key({ key: "ArrowDown" }), a)).toBe(true);
    expect(a.onselect).toHaveBeenCalledWith(entries[1], {
      shift: false,
      toggle: false
    });

    expect(handleBrowserKey(key({ key: "Enter" }), a)).toBe(true);
    expect(a.onopen).toHaveBeenCalledWith(entries[0]);
  });

  it("extends the selection with Shift and ignores stale Ctrl selection", () => {
    const a = actions();
    handleBrowserKey(key({ key: "ArrowDown", shiftKey: true }), a);
    expect(a.onselect).toHaveBeenLastCalledWith(entries[1], {
      shift: true,
      toggle: false
    });

    const b = actions();
    expect(handleBrowserKey(key({ key: "ArrowDown", ctrlKey: true }), b)).toBe(false);
    expect(b.onselect).not.toHaveBeenCalled();
  });

  it("jumps with Home and End", () => {
    const first = actions({ selectedPath: "/tmp/b.txt" });
    handleBrowserKey(key({ key: "Home" }), first);
    expect(first.onselect).toHaveBeenLastCalledWith(entries[0], {
      shift: false,
      toggle: false
    });

    const last = actions();
    handleBrowserKey(key({ key: "End" }), last);
    expect(last.onselect).toHaveBeenLastCalledWith(entries[1], {
      shift: false,
      toggle: false
    });
  });

  it("pages by ten rows", () => {
    const rows = Array.from({ length: 25 }, (_, index) => entry(`f${index}.txt`, index));
    const a = actions({ entries: rows, selectedPath: "/tmp/f0.txt" });
    handleBrowserKey(key({ key: "PageDown" }), a);
    expect(a.onselect).toHaveBeenLastCalledWith(rows[10], {
      shift: false,
      toggle: false
    });
    handleBrowserKey(key({ key: "PageUp", shiftKey: true }), a);
    expect(a.onselect).toHaveBeenLastCalledWith(rows[0], {
      shift: true,
      toggle: false
    });
  });

  it("selects all, quick looks, renames, and deletes", () => {
    const a = actions();
    expect(handleBrowserKey(key({ key: "a", ctrlKey: true }), a)).toBe(true);
    expect(a.onselectall).toHaveBeenCalled();

    expect(handleBrowserKey(key({ key: " " }), a)).toBe(true);
    expect(a.onquicklook).toHaveBeenCalledWith(entries[0]);

    expect(handleBrowserKey(key({ key: "F2" }), a)).toBe(true);
    expect(a.onrename).toHaveBeenCalledWith(entries[0]);

    expect(handleBrowserKey(key({ key: "Delete" }), a)).toBe(true);
    expect(a.ondelete).toHaveBeenCalledWith(entries[0]);
  });

  it("transfers, filters, and walks history", () => {
    const a = actions();
    expect(handleBrowserKey(key({ key: "u", ctrlKey: true }), a)).toBe(true);
    expect(a.onupload).toHaveBeenCalled();

    expect(handleBrowserKey(key({ key: "d", ctrlKey: true }), a)).toBe(true);
    expect(a.ondownload).toHaveBeenCalled();

    expect(handleBrowserKey(key({ key: "f", ctrlKey: true }), a)).toBe(true);
    expect(a.onfilter).toHaveBeenCalled();

    expect(handleBrowserKey(key({ key: "ArrowLeft", altKey: true }), a)).toBe(true);
    expect(a.onback).toHaveBeenCalled();

    expect(handleBrowserKey(key({ key: "ArrowRight", altKey: true }), a)).toBe(true);
    expect(a.onforward).toHaveBeenCalled();
  });

  it("goes up with Cmd/Ctrl+Up and with Backspace", () => {
    const a = actions();
    expect(handleBrowserKey(key({ key: "ArrowUp", ctrlKey: true }), a)).toBe(true);
    expect(a.onup).toHaveBeenCalledTimes(1);

    expect(handleBrowserKey(key({ key: "Backspace" }), a)).toBe(true);
    expect(a.onup).toHaveBeenCalledTimes(2);
  });

  it("leaves app-scope shortcuts to the shell", () => {
    const a = actions();
    expect(handleBrowserKey(key({ key: "F5" }), a)).toBe(false);
    expect(handleBrowserKey(key({ key: "h", ctrlKey: true }), a)).toBe(false);
    expect(handleBrowserKey(key({ key: "k", ctrlKey: true }), a)).toBe(false);
  });
});

describe("preview fallback", () => {
  it("renders text previews for local files", async () => {
    vi.mocked(ipc.previewOpen).mockResolvedValue({
      previewId: "preview-1",
      mode: "internal"
    });
    vi.mocked(ipc.previewRead).mockResolvedValue({
      kind: "text",
      content: "hello preview",
      truncated: false
    });

    render(InternalPreview, {
      props: {
        source: "local",
        path: "/tmp/notes.txt",
        name: "notes.txt",
        onclose: () => undefined
      }
    });

    expect(await screen.findByText("hello preview")).toBeTruthy();
  });

  it("shows metadata when content cannot be rendered", async () => {
    vi.mocked(ipc.previewOpen).mockResolvedValue({
      previewId: "preview-2",
      mode: "metadata",
      reason: "the file is too large to preview inside the application"
    });

    render(InternalPreview, {
      props: {
        source: "local",
        path: "/tmp/archive.bin",
        name: "archive.bin",
        onclose: () => undefined
      }
    });

    expect(await screen.findByText(/too large/i)).toBeTruthy();
  });
});
