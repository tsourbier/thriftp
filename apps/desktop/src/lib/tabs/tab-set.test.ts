import { describe, expect, it } from "vitest";
import { newTab } from "./restore";
import { closeTab, reattachable } from "./tab-set";
import type { BrowsingSession, ConnectionView } from "../ipc/types";

const defaults = { sortKey: "name", sortDirection: "asc" } as const;

function tab(id: string, profileId: string | null = null): BrowsingSession {
  return { ...newTab(profileId, `/srv/${id}`, defaults), id };
}

function connection(connectionId: string, profileId: string): ConnectionView {
  return {
    connectionId,
    profileId,
    protocol: "sftp",
    state: "connected",
    startedAt: "2026-01-01T00:00:00Z"
  };
}

describe("closing a tab", () => {
  it("activates the neighbour on the right", () => {
    const set = { tabs: [tab("a"), tab("b"), tab("c")], activeTabId: "b" };

    const result = closeTab(set, "b", defaults);

    expect(result.tabs.map((entry) => entry.id)).toEqual(["a", "c"]);
    expect(result.activeTabId).toBe("c");
    expect(result.closed?.id).toBe("b");
  });

  it("falls back to the left when the active tab is last", () => {
    const set = { tabs: [tab("a"), tab("b")], activeTabId: "b" };

    expect(closeTab(set, "b", defaults).activeTabId).toBe("a");
  });

  it("leaves the active tab alone when a different tab is closed", () => {
    const set = { tabs: [tab("a"), tab("b")], activeTabId: "a" };

    const result = closeTab(set, "b", defaults);

    expect(result.activeTabId).toBe("a");
    expect(result.tabs.map((entry) => entry.id)).toEqual(["a"]);
  });

  it("creates a disconnected tab when the last one closes", () => {
    const result = closeTab(
      { tabs: [tab("a", "profile-1")], activeTabId: "a" },
      "a",
      defaults
    );

    expect(result.tabs).toHaveLength(1);
    expect(result.tabs[0].connectionProfileId).toBeNull();
    expect(result.tabs[0].currentPath).toBe(".");
    expect(result.activeTabId).toBe(result.tabs[0].id);
  });

  it("keeps replacing the last tab so both panes always have a home", () => {
    const first = closeTab({ tabs: [tab("a")], activeTabId: "a" }, "a", defaults);
    const second = closeTab(
      { tabs: first.tabs, activeTabId: first.activeTabId },
      first.activeTabId,
      defaults
    );

    expect(second.tabs).toHaveLength(1);
    expect(second.tabs[0].connectionProfileId).toBeNull();
    expect(second.closed?.connectionProfileId).toBeNull();
    expect(second.activeTabId).toBe(second.tabs[0].id);
  });

  it("does not disturb the surviving tabs' own state", () => {
    const survivor = tab("a", "profile-1");
    survivor.history = ["/srv", "/srv/a"];
    survivor.historyIndex = 1;

    const result = closeTab(
      { tabs: [survivor, tab("b")], activeTabId: "b" },
      "b",
      defaults
    );

    expect(result.tabs[0].connectionProfileId).toBe("profile-1");
    expect(result.tabs[0].history).toEqual(["/srv", "/srv/a"]);
    expect(result.tabs[0].historyIndex).toBe(1);
  });

  it("ignores an unknown tab id", () => {
    const set = { tabs: [tab("a")], activeTabId: "a" };

    expect(closeTab(set, "missing", defaults)).toEqual({ ...set, closed: null });
  });
});

describe("reattachable sessions", () => {
  it("lists connected sessions that no tab is bound to", () => {
    const connections = [
      connection("connection-1", "profile-1"),
      connection("connection-2", "profile-2")
    ];

    const result = reattachable(connections, [tab("a", "profile-1")]);

    expect(result.map((entry) => entry.connectionId)).toEqual(["connection-2"]);
  });

  it("drops a session once a tab is bound to it", () => {
    const connections = [connection("connection-1", "profile-1")];

    expect(reattachable(connections, [])).toHaveLength(1);
    expect(reattachable(connections, [tab("a", "profile-1")])).toHaveLength(0);
  });

  it("ignores sessions that are not connected", () => {
    const connections: ConnectionView[] = [
      { ...connection("connection-1", "profile-1"), state: "error" }
    ];

    expect(reattachable(connections, [])).toEqual([]);
  });
});
