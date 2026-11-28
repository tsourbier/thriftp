import type { BrowsingSession, ConnectionView, ViewSettings } from "../ipc/types";
import { newTab } from "./restore";

type TabDefaults = Pick<ViewSettings, "sortKey" | "sortDirection">;

export type TabSet = {
  tabs: BrowsingSession[];
  activeTabId: string | null;
};

/**
 * Removes a tab and picks the next active tab. The neighbour to the right wins,
 * falling back to the one on the left, and an empty set is replaced by a fresh
 * disconnected tab so the workspace always shows exactly two panes.
 */
export function closeTab(
  set: TabSet,
  tabId: string,
  defaults: TabDefaults
): TabSet & { closed: BrowsingSession | null } {
  const index = set.tabs.findIndex((tab) => tab.id === tabId);
  if (index === -1) {
    return { ...set, closed: null };
  }
  const closed = set.tabs[index];
  const tabs = set.tabs.filter((tab) => tab.id !== tabId);
  if (tabs.length === 0) {
    const replacement = newTab(null, ".", defaults);
    return { tabs: [replacement], activeTabId: replacement.id, closed };
  }
  if (set.activeTabId !== tabId) {
    return { tabs, activeTabId: set.activeTabId, closed };
  }
  const neighbour = tabs[Math.min(index, tabs.length - 1)];
  return { tabs, activeTabId: neighbour.id, closed };
}

/**
 * Connections that still have a live session but no open tab. These stay
 * reattachable from the connect view until they are explicitly disconnected.
 */
export function reattachable(
  connections: ConnectionView[],
  tabs: BrowsingSession[]
): ConnectionView[] {
  const bound = new Set(
    tabs
      .map((tab) => tab.connectionProfileId)
      .filter((profileId): profileId is string => profileId !== null)
  );
  return connections.filter(
    (connection) => connection.state === "connected" && !bound.has(connection.profileId)
  );
}
