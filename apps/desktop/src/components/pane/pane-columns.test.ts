import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaneColumns from "./PaneColumns.svelte";

afterEach(cleanup);

describe("PaneColumns", () => {
  it("exposes the active sort direction on the sorted header", () => {
    render(PaneColumns, {
      props: { source: "local", sortKey: "size", sortDirection: "desc", onsort: vi.fn() }
    });

    expect(
      screen.getByRole("columnheader", { name: /Name/ }).getAttribute("aria-sort")
    ).toBe("none");
    expect(
      screen.getByRole("columnheader", { name: /Size/ }).getAttribute("aria-sort")
    ).toBe("descending");
  });

  it("reports the key of a clicked header", async () => {
    const onsort = vi.fn();
    render(PaneColumns, {
      props: { source: "local", sortKey: "name", sortDirection: "asc", onsort }
    });

    await fireEvent.click(screen.getByRole("button", { name: /Modified/ }));
    expect(onsort).toHaveBeenCalledWith("date");
  });

  it("shows the kind for local panes and read-only permissions for remote panes", () => {
    const { unmount } = render(PaneColumns, {
      props: { source: "local", sortKey: "name", sortDirection: "asc", onsort: vi.fn() }
    });
    expect(screen.getByRole("columnheader", { name: /Kind/ })).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: /Permissions/ })).toBeNull();
    unmount();

    render(PaneColumns, {
      props: { source: "remote", sortKey: "name", sortDirection: "asc", onsort: vi.fn() }
    });
    expect(screen.getByRole("columnheader", { name: /Permissions/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Permissions/ })).toBeNull();
  });
});
