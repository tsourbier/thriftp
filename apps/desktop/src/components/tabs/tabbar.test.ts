import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import TabBar from "./TabBar.svelte";
import type { BrowsingSession } from "../../lib/ipc/types";

afterEach(cleanup);

function tab(
  id: string,
  path: string,
  profileId: string | null = "profile-1",
  restored = false
): BrowsingSession {
  return {
    id,
    connectionProfileId: profileId,
    currentPath: path,
    history: [path],
    historyIndex: 0,
    viewSettings: {
      sortKey: "name",
      sortDirection: "asc",
      showHidden: false,
      filter: null
    },
    selectedItems: [],
    createdAt: new Date().toISOString(),
    restored
  };
}

function props(overrides: Record<string, unknown> = {}) {
  return {
    tabs: [tab("a", "/one"), tab("b", "/two")],
    activeId: "a",
    labelFor: (session: BrowsingSession) => session.currentPath,
    onselect: vi.fn(),
    onclose: vi.fn(),
    onadd: vi.fn(),
    ...overrides
  };
}

describe("TabBar", () => {
  it("selects, closes, and adds tabs", async () => {
    const onselect = vi.fn();
    const onclose = vi.fn();
    const onadd = vi.fn();
    render(TabBar, { props: props({ onselect, onclose, onadd }) });

    await fireEvent.click(screen.getByRole("tab", { name: "/two" }));
    expect(onselect).toHaveBeenCalledOnce();

    await fireEvent.click(screen.getByRole("button", { name: "Close /one" }));
    expect(onclose).toHaveBeenCalledOnce();

    await fireEvent.click(screen.getByRole("button", { name: "New tab" }));
    expect(onadd).toHaveBeenCalledOnce();
  });

  it("marks only the active tab as selected", () => {
    render(TabBar, { props: props() });

    expect(screen.getByRole("tab", { name: "/one" }).getAttribute("aria-selected")).toBe(
      "true"
    );
    expect(screen.getByRole("tab", { name: "/two" }).getAttribute("aria-selected")).toBe(
      "false"
    );
  });

  it("shows the connection identity beside the label", () => {
    render(TabBar, {
      props: props({
        tabs: [tab("a", "/one"), tab("b", "/two", null)],
        identityFor: (session: BrowsingSession) =>
          session.connectionProfileId ? "SFTP" : null
      })
    });

    expect(screen.getByRole("tab", { name: /\/one/ }).textContent).toContain("SFTP");
    expect(screen.getByRole("tab", { name: /\/two/ }).textContent).not.toContain("SFTP");
  });

  it("marks restored tabs as disconnected and offers a retry", async () => {
    const onretry = vi.fn();
    render(TabBar, {
      props: props({
        tabs: [{ ...tab("a", "/one", null, true) }],
        activeId: "a",
        onretry
      })
    });

    expect(screen.getByText("disconnected")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Retry /one" }));
    expect(onretry).toHaveBeenCalledOnce();
  });

  it("leaves a tab with a live session unmarked", () => {
    render(TabBar, {
      props: props({
        tabs: [{ ...tab("a", "/one", "profile-1", true) }],
        connectedProfileIds: ["profile-1"],
        onretry: vi.fn()
      })
    });

    expect(screen.queryByText("disconnected")).toBeNull();
    expect(screen.queryByRole("button", { name: "Retry /one" })).toBeNull();
  });

  it("lists every tab in the overflow menu and selects from it", async () => {
    const onselect = vi.fn();
    render(TabBar, { props: props({ onselect }) });

    await fireEvent.click(screen.getByRole("button", { name: "All tabs" }));
    const menu = screen.getByRole("menu", { name: "All tabs" });
    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((item) => item.textContent?.trim())).toEqual(["/one", "/two"]);
    expect(items[0].getAttribute("aria-current")).toBe("true");

    await fireEvent.click(items[1]);
    expect(onselect).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu", { name: "All tabs" })).toBeNull();
  });

  it("hides the overflow menu when a single tab makes it redundant", () => {
    render(TabBar, { props: props({ tabs: [tab("a", "/one")] }) });

    expect(screen.queryByRole("button", { name: "All tabs" })).toBeNull();
  });

  it("offers reopening a closed tab only when one is available", async () => {
    const onreopen = vi.fn();
    render(TabBar, { props: props({ onreopen, canReopen: true }) });
    await fireEvent.click(screen.getByRole("button", { name: "Reopen" }));
    expect(onreopen).toHaveBeenCalledOnce();

    cleanup();
    render(TabBar, { props: props({ onreopen, canReopen: false }) });
    expect(screen.queryByRole("button", { name: "Reopen" })).toBeNull();
  });
});
