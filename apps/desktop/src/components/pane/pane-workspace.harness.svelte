<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import PaneWorkspace from "./PaneWorkspace.svelte";
  import type { PaneEngine } from "../../lib/browser/pane-engine.svelte";
  import { createPaneEngine } from "../../lib/browser/pane-engine.svelte";
  import type {
    BrowserSource,
    FileEntryView,
    Protocol,
    SortDirection,
    SortKey
  } from "../../lib/ipc/types";

  let {
    connectionId = null,
    connectionLabel = "",
    protocol = null,
    transportWarning = null,
    offline = null,
    profileId = null,
    remotePath = ".",
    remoteHistory,
    remoteHistoryIndex,
    localPath = ".",
    tabId = null,
    linked = false,
    localSelectedItems = [],
    remoteSelectedItems = [],
    defaultShowHidden = false,
    defaultSortKey = "name",
    defaultSortDirection = "asc",
    defaultFilter = "",
    refreshSignal = 0,
    splitRatio = 0.5,
    dockOpen = false,
    dockCount = 0,
    fallback,
    onengine,
    onlink,
    ondisconnect,
    ondock,
    onpreview,
    oninspect,
    ontransferstarted,
    onremotepathchange,
    onlocalpathchange,
    onselectionchange,
    onviewchange,
    onsplitcommit
  }: {
    connectionId?: string | null;
    connectionLabel?: string;
    protocol?: Protocol | null;
    transportWarning?: string | null;
    offline?: {
      reason: string;
      onreconnect?: () => void;
      onchoose?: () => void;
    } | null;
    profileId?: string | null;
    remotePath?: string | null;
    remoteHistory?: string[];
    remoteHistoryIndex?: number;
    localPath?: string;
    tabId?: string | null;
    linked?: boolean;
    localSelectedItems?: string[];
    remoteSelectedItems?: string[];
    defaultShowHidden?: boolean;
    defaultSortKey?: SortKey;
    defaultSortDirection?: SortDirection;
    defaultFilter?: string;
    refreshSignal?: number;
    splitRatio?: number;
    dockOpen?: boolean;
    dockCount?: number;
    fallback?: Snippet;
    onengine?: (engine: PaneEngine) => void;
    onlink?: () => void;
    ondisconnect?: () => void;
    ondock?: () => void;
    onpreview?: (entry: FileEntryView, source: BrowserSource) => void;
    oninspect?: (entry: FileEntryView, source: BrowserSource) => void;
    ontransferstarted?: () => void;
    onremotepathchange?: (path: string) => void;
    onlocalpathchange?: (path: string) => void;
    onselectionchange?: (source: BrowserSource, paths: string[]) => void;
    onviewchange?: (settings: {
      sortKey: SortKey;
      sortDirection: SortDirection;
      showHidden: boolean;
      filter: string;
    }) => void;
    onsplitcommit?: (ratio: number) => void;
  } = $props();

  const engine = createPaneEngine(() => ({
    connectionId,
    profileId,
    remotePath,
    remoteHistory,
    remoteHistoryIndex,
    localPath,
    tabId,
    linked,
    localSelectedItems,
    remoteSelectedItems,
    defaultShowHidden,
    defaultSortKey,
    defaultSortDirection,
    defaultFilter,
    refreshSignal,
    splitRatio,
    onpreview,
    oninspect,
    ontransferstarted,
    onremotepathchange,
    onlocalpathchange,
    onselectionchange,
    onviewchange,
    onsplitcommit
  }));

  untrack(() => onengine?.(engine));
</script>

<PaneWorkspace
  {engine}
  {connectionId}
  {connectionLabel}
  {protocol}
  {transportWarning}
  {offline}
  {linked}
  {onlink}
  {ondisconnect}
  {fallback}
  {dockOpen}
  {dockCount}
  {ondock}
/>
