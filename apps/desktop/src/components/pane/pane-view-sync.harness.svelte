<script lang="ts">
  import { untrack } from "svelte";
  import PaneWorkspaceHarness from "./pane-workspace.harness.svelte";
  import type { SortKey } from "../../lib/ipc/types";

  type ViewSettings = {
    sortKey: SortKey;
    sortDirection: "asc" | "desc";
    showHidden: boolean;
    filter: string;
  };

  let {
    connectionId = "connection-1",
    filter = "",
    onnotify
  }: {
    connectionId?: string | null;
    filter?: string;
    onnotify?: (settings: ViewSettings) => void;
  } = $props();

  // Mirrors how App.svelte stores the view per tab and feeds the stored values
  // back to the pane as defaults (FR-024).
  let tabs = $state([
    {
      id: "tab-1",
      viewSettings: {
        sortKey: "name",
        sortDirection: "asc",
        showHidden: false,
        filter: untrack(() => filter)
      } as ViewSettings
    }
  ]);
  const activeTab = $derived(tabs[0]);

  function updateView(settings: ViewSettings) {
    onnotify?.(settings);
    tabs = tabs.map((tab) => ({ ...tab, viewSettings: settings }));
  }
</script>

<PaneWorkspaceHarness
  {connectionId}
  tabId={activeTab.id}
  remotePath="."
  localPath="."
  defaultSortKey={activeTab.viewSettings.sortKey}
  defaultSortDirection={activeTab.viewSettings.sortDirection}
  defaultShowHidden={activeTab.viewSettings.showHidden}
  defaultFilter={activeTab.viewSettings.filter}
  onviewchange={updateView}
/>
