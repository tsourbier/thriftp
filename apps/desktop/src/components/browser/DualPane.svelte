<script lang="ts">
  import { untrack } from "svelte";
  import type { Snippet } from "svelte";
  import DirectoryList from "./DirectoryList.svelte";
  import PaneColumns from "../pane/PaneColumns.svelte";
  import PaneBanner from "../pane/PaneBanner.svelte";
  import PanePath from "../pane/PanePath.svelte";
  import Toolbar from "../chrome/Toolbar.svelte";
  import ConflictDialog from "../transfers/ConflictDialog.svelte";
  import TextPrompt from "../common/TextPrompt.svelte";
  import { confirmAction } from "../../lib/dialogs/confirm";
  import { IpcError, ipc } from "../../lib/ipc/client";
  import { openListing, releaseListing } from "../../lib/browser/listings";
  import {
    applyRelativeNavigation,
    relativeNavigation
  } from "../../lib/browser/linked-navigation";
  import { applySelection, pruneSelection } from "../../lib/browser/selection";
  import { handleBrowserKey } from "../../lib/keyboard/browser";
  import { visibleEntries } from "../../lib/browser/view";
  import Pane from "../pane/Pane.svelte";
  import PaneIdentity from "../pane/PaneIdentity.svelte";
  import PaneFooter from "../pane/PaneFooter.svelte";
  import Splitter from "../pane/Splitter.svelte";
  import ProtoPill from "../common/ProtoPill.svelte";
  import SecurityChip from "../common/SecurityChip.svelte";
  import IconButton from "../common/IconButton.svelte";
  import { activePanel } from "../../lib/ipc/stores";
  import type {
    BrowserSource,
    ConflictPolicy,
    DirectoryBatchPayload,
    FileEntryView,
    Protocol,
    SortDirection,
    SortKey
  } from "../../lib/ipc/types";

  type PaneState = {
    source: BrowserSource;
    path: string;
    entries: FileEntryView[];
    listingId: string | null;
    state: "pending" | "partial" | "complete" | "cancelled" | "error";
    loading: boolean;
    error: string | null;
    selectedPath: string | null;
    selectedPaths: string[];
    selectionAnchor: string | null;
    sortKey: SortKey;
    sortDirection: SortDirection;
    showHidden: boolean;
    filter: string;
    history: string[];
    historyIndex: number;
  };

  let {
    connectionId = null,
    offline = null,
    connectionLabel = "",
    protocol = null,
    transportWarning = null,
    profileId = null,
    remotePath = null,
    localPath = ".",
    linked = false,
    onlink,
    tabId = null,
    localSelectedItems = [],
    remoteSelectedItems = [],
    defaultShowHidden = false,
    defaultSortKey = "name",
    defaultSortDirection = "asc",
    defaultFilter = "",
    splitRatio = $bindable(0.5),
    onsplitcommit,
    ondisconnect,
    remoteFallback,
    refreshSignal = 0,
    onpreview,
    oninspect,
    ontransferstarted,
    onremotepathchange,
    onlocalpathchange,
    onviewchange,
    dockOpen = false,
    dockCount = 0,
    ondock
  }: {
    connectionId?: string | null;
    /** A session that lost its transport: last listing stays read-only. */
    offline?: {
      reason: string;
      onreconnect?: () => void;
      onchoose?: () => void;
    } | null;
    connectionLabel?: string;
    protocol?: Protocol | null;
    transportWarning?: string | null;
    profileId?: string | null;
    remotePath?: string | null;
    localPath?: string;
    linked?: boolean;
    onlink?: () => void;
    tabId?: string | null;
    localSelectedItems?: string[];
    remoteSelectedItems?: string[];
    defaultShowHidden?: boolean;
    defaultSortKey?: SortKey;
    defaultSortDirection?: SortDirection;
    defaultFilter?: string;
    splitRatio?: number;
    onsplitcommit?: (ratio: number) => void;
    ondisconnect?: () => void;
    remoteFallback?: Snippet;
    refreshSignal?: number;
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
    dockOpen?: boolean;
    dockCount?: number;
    ondock?: () => void;
  } = $props();

  function pane(source: BrowserSource, path: string): PaneState {
    return {
      source,
      path,
      entries: [],
      listingId: null,
      state: "pending",
      loading: false,
      error: null,
      selectedPath: null,
      selectedPaths: [],
      selectionAnchor: null,
      sortKey: defaultSortKey,
      sortDirection: defaultSortDirection,
      showHidden: defaultShowHidden,
      filter: defaultFilter,
      history: [path],
      historyIndex: 0
    };
  }

  let local = $state<PaneState>(
    untrack(() => ({
      ...pane("local", localPath),
      selectedPaths: localSelectedItems,
      selectedPath: localSelectedItems[0] ?? null,
      selectionAnchor: localSelectedItems[0] ?? null
    }))
  );
  let remote = $state<PaneState>(
    untrack(() => ({
      ...pane("remote", "."),
      selectedPaths: remoteSelectedItems,
      selectedPath: remoteSelectedItems[0] ?? null,
      selectionAnchor: remoteSelectedItems[0] ?? null
    }))
  );
  let activePane = $state<BrowserSource>("local");
  /** The toolbar always acts on the focused pane. */
  const activeState = $derived(activePane === "local" ? local : remote);
  let appliedTabId: string | null = untrack(() => tabId);
  let conflict = $state<{
    direction: "upload" | "download";
    sourcePaths: string[];
    destination: string;
    message: string;
  } | null>(null);
  let textPrompt = $state<{
    title: string;
    label: string;
    initial: string;
    submit: (value: string) => void;
  } | null>(null);

  const localEntries = $derived(visibleEntries(local.entries, local));
  const remoteEntries = $derived(visibleEntries(remote.entries, remote));

  function applyBatch(state: PaneState, batch: DirectoryBatchPayload) {
    state.entries = [...state.entries, ...batch.entries];
    state.state = batch.state;
    if (batch.state === "complete") {
      state.loading = false;
      const pruned = pruneSelection(state.entries, {
        selectedPaths: state.selectedPaths,
        anchorPath: state.selectionAnchor,
        activePath: state.selectedPath
      });
      state.selectedPaths = pruned.selectedPaths;
      state.selectionAnchor = pruned.anchorPath;
      state.selectedPath = pruned.activePath;
      onselectionchange?.(state.source, state.selectedPaths);
    }
  }

  async function load(state: PaneState, preserveSelection = true) {
    const previous = state.listingId;
    state.entries = [];
    state.loading = true;
    state.error = null;
    state.state = "pending";
    if (!preserveSelection) {
      state.selectedPath = null;
      state.selectedPaths = [];
      state.selectionAnchor = null;
    }
    if (previous) {
      releaseListing(previous);
      void ipc.cancelListing(previous).catch(() => undefined);
    }
    try {
      const handle = await openListing(
        () =>
          state.source === "local"
            ? ipc.openLocal(state.path)
            : ipc.openRemote(connectionId ?? "", state.path),
        {
          onBatch: (batch) => applyBatch(state, batch),
          onError: (payload) => {
            state.error = payload.error.message;
            state.loading = false;
            state.state = "error";
          }
        }
      );
      state.listingId = handle.listingId;
    } catch (error) {
      state.error = messageOf(error);
      state.loading = false;
      state.state = "error";
    }
  }

  function otherPane(state: PaneState) {
    return state.source === "local" ? remote : local;
  }

  async function locationIsDirectory(state: PaneState, path: string) {
    if (state.source === "remote" && !connectionId) {
      return false;
    }
    try {
      const entry = await ipc.stat(
        state.source,
        path,
        state.source === "remote" ? (connectionId ?? undefined) : undefined
      );
      if (entry.entryType !== "directory") {
        return false;
      }
      return await ipc.probeDirectory(
        state.source,
        path,
        state.source === "remote" ? (connectionId ?? undefined) : undefined
      );
    } catch {
      return false;
    }
  }

  async function mirrorTransition(
    source: PaneState,
    transition: { up: number; down: string[] }
  ) {
    if (!linked) {
      return;
    }
    const target = otherPane(source);
    const destination = applyRelativeNavigation(target.path, transition);
    if (!destination || !(await locationIsDirectory(target, destination))) {
      return;
    }
    navigate(target, destination, true, false);
  }

  function mirrorNavigation(source: PaneState, destination: string) {
    if (!linked) {
      return;
    }
    const transition = relativeNavigation(source.path, destination);
    if (transition) {
      void mirrorTransition(source, transition);
    }
  }

  function mirrorHistory(source: PaneState, direction: "back" | "forward") {
    if (!linked) {
      return;
    }
    const target = otherPane(source);
    if (direction === "back") {
      back(target, false);
    } else {
      forward(target, false);
    }
  }

  function navigate(state: PaneState, path: string, record = true, mirror = true) {
    if (record && path !== state.path) {
      state.history = state.history.slice(0, state.historyIndex + 1);
      state.history.push(path);
      state.historyIndex = state.history.length - 1;
    }
    if (mirror && linked && path !== state.path) {
      mirrorNavigation(state, path);
    }
    state.path = path;
    if (state.source === "remote") {
      onremotepathchange?.(path);
    } else {
      onlocalpathchange?.(path);
    }
    void load(state, false);
  }

  function back(state: PaneState, mirror = true) {
    if (state.historyIndex <= 0) {
      return;
    }
    state.historyIndex -= 1;
    navigate(state, state.history[state.historyIndex], false, false);
    if (mirror) {
      mirrorHistory(state, "back");
    }
  }

  function forward(state: PaneState, mirror = true) {
    if (state.historyIndex + 1 >= state.history.length) {
      return;
    }
    state.historyIndex += 1;
    navigate(state, state.history[state.historyIndex], false, false);
    if (mirror) {
      mirrorHistory(state, "forward");
    }
  }

  function up(state: PaneState) {
    const parent = applyRelativeNavigation(state.path, { up: 1, down: [] });
    if (parent && parent !== state.path) {
      navigate(state, parent);
    }
  }

  function openEntry(state: PaneState, entry: FileEntryView) {
    if (entry.entryType === "directory") {
      navigate(state, entry.path);
    } else if (entry.entryType === "file" && onpreview) {
      onpreview(entry, state.source);
    }
  }

  function join(base: string, name: string) {
    if (base.endsWith("/")) {
      return `${base}${name}`;
    }
    return `${base}/${name}`;
  }

  async function startTransfer(
    direction: "upload" | "download",
    sourcePaths: string[],
    destination: string,
    conflictPolicy?: ConflictPolicy
  ) {
    if (!profileId || sourcePaths.length === 0) {
      return;
    }
    try {
      const result = await ipc.transfersStart({
        direction,
        profileId,
        sources: sourcePaths,
        destination,
        conflictPolicy
      });
      if (result.skippedLinks?.length) {
        notice = `Skipped symbolic links: ${result.skippedLinks.join(", ")}`;
      }
      ontransferstarted?.();
    } catch (error) {
      if (error instanceof IpcError && error.details.code === "conflict") {
        conflict = {
          direction,
          sourcePaths,
          destination,
          message: error.details.message
        };
        return;
      }
      notice = messageOf(error);
    }
  }

  async function resolveConflict(
    policy: ConflictPolicy,
    _applyToAll: boolean,
    _renamed?: string
  ) {
    const pending = conflict;
    conflict = null;
    if (pending) {
      await startTransfer(
        pending.direction,
        pending.sourcePaths,
        pending.destination,
        policy
      );
    }
  }

  function inspectSelected(state: PaneState) {
    const entry = state.entries.find(
      (candidate) => candidate.path === state.selectedPath
    );
    if (entry) {
      oninspect?.(entry, state.source);
    }
  }

  function selectedEntries(state: PaneState) {
    const paths =
      state.selectedPaths.length > 0
        ? state.selectedPaths
        : state.selectedPath
          ? [state.selectedPath]
          : [];
    return state.entries.filter((entry) => paths.includes(entry.path));
  }

  async function uploadSelected() {
    const entries = selectedEntries(local);
    if (entries.length === 0 || !connectionId) {
      return;
    }
    await startTransfer(
      "upload",
      entries.map((entry) => entry.path),
      remote.path
    );
    await load(remote);
  }

  async function downloadSelected() {
    const entries = selectedEntries(remote);
    if (entries.length === 0 || !connectionId) {
      return;
    }
    await startTransfer(
      "download",
      entries.map((entry) => entry.path),
      local.path
    );
    await load(local);
  }

  async function dropOn(event: DragEvent, state: PaneState) {
    event.preventDefault();
    const payload = event.dataTransfer?.getData("application/thriftp-entry");
    if (!payload) {
      return;
    }
    const data = JSON.parse(payload) as { source: BrowserSource; path: string };
    if (data.source === state.source) {
      return;
    }
    const direction = state.source === "remote" ? "upload" : "download";
    await startTransfer(direction, [data.path], state.path);
    await load(state);
  }

  let notice = $state<string | null>(null);

  function newFolder(state: PaneState) {
    textPrompt = {
      title: "New folder",
      label: "Folder name",
      initial: "",
      submit: (name) => {
        void (async () => {
          try {
            await ipc.mkdir(
              state.source,
              join(state.path, name),
              state.source === "remote" ? (connectionId ?? undefined) : undefined
            );
            await load(state);
          } catch (error) {
            state.error = messageOf(error);
          }
        })();
      }
    };
  }

  function renameSelected(state: PaneState) {
    const entry = state.entries.find(
      (candidate) => candidate.path === state.selectedPath
    );
    if (!entry) {
      return;
    }
    textPrompt = {
      title: "Rename",
      label: "New name",
      initial: entry.name,
      submit: (name) => {
        if (name === entry.name) {
          return;
        }
        void (async () => {
          try {
            await ipc.rename(
              state.source,
              entry.path,
              join(parentOf(entry.path), name),
              state.source === "remote" ? (connectionId ?? undefined) : undefined
            );
            await load(state);
          } catch (error) {
            state.error = messageOf(error);
          }
        })();
      }
    };
  }

  async function deleteSelected(state: PaneState) {
    const entry = state.entries.find(
      (candidate) => candidate.path === state.selectedPath
    );
    if (!entry) {
      return;
    }
    const message =
      state.source === "remote"
        ? `Permanently delete "${entry.name}" on the server? This cannot be undone.`
        : `Move "${entry.name}" to the trash?`;
    if (!(await confirmAction(message, "Delete"))) {
      return;
    }
    try {
      await ipc.deletePath(
        state.source,
        entry.path,
        true,
        state.source === "remote" ? (connectionId ?? undefined) : undefined
      );
      await load(state);
    } catch (error) {
      state.error = messageOf(error);
    }
  }

  function parentOf(path: string) {
    const index = path.replace(/\/+$/, "").lastIndexOf("/");
    return index <= 0 ? "/" : path.slice(0, index);
  }

  function messageOf(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }

  function changeSort(state: PaneState, key: SortKey) {
    if (state.sortKey === key) {
      state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
    } else {
      state.sortKey = key;
      state.sortDirection = "asc";
    }
  }

  function selectEntry(
    state: PaneState,
    entry: FileEntryView,
    modifiers: { shift: boolean; toggle: boolean } = {
      shift: false,
      toggle: false
    }
  ) {
    const selection = applySelection(
      visibleEntries(state.entries, state),
      {
        selectedPaths: state.selectedPaths,
        anchorPath: state.selectionAnchor,
        activePath: state.selectedPath
      },
      entry,
      modifiers
    );
    state.selectedPaths = selection.selectedPaths;
    state.selectionAnchor = selection.anchorPath;
    state.selectedPath = selection.activePath;
    onselectionchange?.(state.source, state.selectedPaths);
  }

  function keydown(event: KeyboardEvent, state: PaneState, entries: FileEntryView[]) {
    activePane = state.source;
    const handled = handleBrowserKey(event, {
      entries,
      selectedPath: state.selectedPath,
      onselect: (entry, modifiers) => selectEntry(state, entry, modifiers),
      onopen: (entry) => openEntry(state, entry),
      onup: () => up(state),
      onback: () => back(state),
      onforward: () => forward(state),
      onrefresh: () => void load(state),
      ontoggleHidden: () => (state.showHidden = !state.showHidden),
      onsort: (key) => changeSort(state, key),
      ondelete: (entry) => {
        state.selectedPath = entry.path;
        void deleteSelected(state);
      },
      onrename: (entry) => {
        state.selectedPath = entry.path;
        renameSelected(state);
      },
      onnewfolder: () => newFolder(state),
      oninspect: (entry) => {
        state.selectedPath = entry.path;
        inspectSelected(state);
      }
    });
    if (handled) {
      event.preventDefault();
    }
  }

  $effect(() => {
    const id = tabId;
    untrack(() => {
      if (!id || id === appliedTabId) {
        return;
      }
      appliedTabId = id;
      remote.sortKey = defaultSortKey;
      remote.sortDirection = defaultSortDirection;
      remote.showHidden = defaultShowHidden;
      remote.filter = defaultFilter;
    });
  });

  let connectionApplied = false;
  let appliedConnectionId: string | null = null;
  $effect(() => {
    const id = connectionId;
    untrack(() => {
      if (connectionApplied && id === appliedConnectionId) {
        return;
      }
      connectionApplied = true;
      appliedConnectionId = id;
      if (id) {
        remote.path = remotePath || ".";
        remote.history = [remote.path];
        remote.historyIndex = 0;
        void load(remote);
      } else {
        remote.entries = [];
        remote.listingId = null;
        remote.state = "pending";
      }
    });
  });

  $effect(() => {
    const path = remotePath;
    untrack(() => {
      if (path && connectionId && path !== remote.path) {
        const previous = remote.path;
        remote.path = path;
        remote.history = [path];
        remote.historyIndex = 0;
        void load(remote, false);
        const transition = relativeNavigation(previous, path);
        if (transition) {
          void mirrorTransition(remote, transition);
        }
      }
    });
  });

  $effect(() => {
    const path = localPath;
    untrack(() => {
      if (path && path !== local.path) {
        // While linked, the remote pane is the navigation origin. Let the
        // remote transition drive the local pane so a tab or favorite that
        // changes both paths produces exactly one mirror operation.
        if (linked) {
          return;
        }
        const previous = local.path;
        local.path = path;
        local.history = [path];
        local.historyIndex = 0;
        void load(local, false);
        const transition = relativeNavigation(previous, path);
        if (transition) {
          void mirrorTransition(local, transition);
        }
      }
    });
  });

  $effect(() => {
    untrack(() => {
      void load(local);
    });
  });

  // The shell stores these settings per tab and feeds them back as defaults, so
  // notifying on every render would echo straight back into this effect.
  let notifiedView: string | null = null;

  $effect(() => {
    if (!connectionId) {
      return;
    }
    const view = {
      sortKey: remote.sortKey,
      sortDirection: remote.sortDirection,
      showHidden: remote.showHidden,
      filter: remote.filter
    };
    const signature = `${tabId}\u0000${view.sortKey}\u0000${view.sortDirection}\u0000${view.showHidden}\u0000${view.filter}`;
    if (signature === notifiedView) {
      return;
    }
    notifiedView = signature;
    onviewchange?.(view);
  });

  let splitContainer = $state<HTMLElement | null>(null);

  $effect(() => {
    const signal = refreshSignal;
    if (signal === 0) {
      return;
    }
    untrack(() => {
      if (activePane === "local") {
        void load(local);
      } else if (connectionId) {
        void load(remote);
      }
    });
  });

  const splitStyle = $derived(
    `grid-template-columns: minmax(0, ${splitRatio}fr) 1px minmax(0, ${1 - splitRatio}fr)`
  );

  $effect(() => {
    activePanel.set(activePane);
  });

  function changeSplit(next: number) {
    splitRatio = next;
  }

  function commitSplit(next: number) {
    splitRatio = next;
    onsplitcommit?.(next);
  }

  function activatePane(pane: BrowserSource) {
    activePane = pane;
  }

  // Tab stays inside the two listings so focus never escapes the panes (FR-005).
  function handlePaneTab(event: KeyboardEvent) {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const lists = Array.from(
      splitContainer?.querySelectorAll<HTMLElement>('.pane .viewport[role="listbox"]') ??
        []
    );
    const current = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '.viewport[role="listbox"]'
    );
    const index = current ? lists.indexOf(current) : -1;
    if (index < 0) {
      return;
    }
    const next = lists[event.shiftKey ? index - 1 : index + 1];
    if (!next || next === current) {
      return;
    }
    event.preventDefault();
    next.focus();
    activePane = next === lists[1] ? "remote" : "local";
  }
</script>

<div class="dual">
  <Toolbar
    active={activePane}
    connected={Boolean(connectionId)}
    localSelection={selectedEntries(local).length}
    remoteSelection={selectedEntries(remote).length}
    activeWritable={Boolean(connectionId) || activePane === "local"}
    activeBusy={activeState.loading}
    {linked}
    filter={activeState.filter}
    showHidden={activeState.showHidden}
    onupload={() => void uploadSelected()}
    ondownload={() => void downloadSelected()}
    onnewfolder={() => (activePane === "local" ? newFolder(local) : newFolder(remote))}
    onrename={() =>
      activePane === "local" ? renameSelected(local) : renameSelected(remote)}
    ondelete={() =>
      activePane === "local" ? void deleteSelected(local) : void deleteSelected(remote)}
    onlink={() => onlink?.()}
    onfilter={(value) => (activeState.filter = value)}
    onshowhidden={(value) => (activeState.showHidden = value)}
    {dockOpen}
    {dockCount}
    ondock={() => ondock?.()}
  />
  <div
    class="panes"
    role="presentation"
    bind:this={splitContainer}
    style={splitStyle}
    onkeydown={handlePaneTab}
  >
    <Pane
      label="Local files"
      active={activePane === "local"}
      ondragover={(event: DragEvent) => event.preventDefault()}
      ondrop={(event: DragEvent) => void dropOn(event, local)}
      onactivate={() => activatePane("local")}
    >
      {#snippet ident()}
        <PaneIdentity
          tag="Local"
          icon="folder"
          title={local.path === "." ? "Home" : local.path}
          count={localEntries.length}
        >
          <span class="pane-path">{local.path}</span>
          {#snippet actions()}
            <IconButton
              icon="folder-plus"
              label="New folder"
              onclick={() => newFolder(local)}
            />
            <IconButton
              icon="pencil"
              label="Rename"
              onclick={() => renameSelected(local)}
            />
            <IconButton
              icon="trash"
              label="Delete"
              onclick={() => deleteSelected(local)}
            />
            <IconButton icon="eye" label="Info" onclick={() => inspectSelected(local)} />
            <IconButton
              icon="arrow-up"
              label="Upload selected"
              disabled={!connectionId}
              onclick={() => void uploadSelected()}
            />
          {/snippet}
        </PaneIdentity>
      {/snippet}
      {#snippet path()}
        <PanePath
          path={local.path}
          canGoUp={local.path !== "/" && local.path !== "."}
          loading={local.loading}
          onnavigate={(path) => navigate(local, path)}
          onup={() => up(local)}
          onrefresh={() => void load(local)}
        />
      {/snippet}
      {#snippet footer()}
        <PaneFooter
          status={local.loading ? "Loading…" : `${localEntries.length} items`}
          meta={local.error ? "Error" : local.state}
        />
      {/snippet}
      {#if local.error || notice}
        <PaneBanner tone="danger" icon="alert" label="Error" role="alert">
          {local.error ?? notice}
        </PaneBanner>
      {/if}
      <div
        class="list"
        role="presentation"
        onkeydown={(event) => keydown(event, local, localEntries)}
      >
        <PaneColumns
          source="local"
          sortKey={local.sortKey}
          sortDirection={local.sortDirection}
          onsort={(key) => changeSort(local, key)}
        />
        <DirectoryList
          entries={localEntries}
          loading={local.loading}
          listingState={local.state}
          selectedPath={local.selectedPath}
          selectedPaths={local.selectedPaths}
          source="local"
          onselect={(entry, modifiers) => selectEntry(local, entry, modifiers)}
          onopen={(entry) => openEntry(local, entry)}
        />
      </div>
    </Pane>

    <Splitter ratio={splitRatio} onchange={changeSplit} oncommit={commitSplit} />

    <Pane
      label="Remote files"
      active={activePane === "remote"}
      ondragover={(event: DragEvent) => event.preventDefault()}
      ondrop={(event: DragEvent) => void dropOn(event, remote)}
      onactivate={() => activatePane("remote")}
    >
      {#snippet ident()}
        <PaneIdentity
          tag="Remote"
          icon="server"
          title={connectionLabel || "Not connected"}
          count={connectionId ? remoteEntries.length : 0}
        >
          {#if connectionId}
            <ProtoPill {protocol} />
            <SecurityChip {protocol} />
            {#if linked}
              <span class="pane-chip">Linked</span>
            {/if}
          {/if}
          {#snippet actions()}
            {#if connectionId && ondisconnect}
              <IconButton icon="x" label="Disconnect" onclick={ondisconnect} />
            {/if}
            <IconButton
              icon="folder-plus"
              label="New folder"
              disabled={!connectionId}
              onclick={() => newFolder(remote)}
            />
            <IconButton
              icon="pencil"
              label="Rename"
              disabled={!connectionId}
              onclick={() => renameSelected(remote)}
            />
            <IconButton
              icon="trash"
              label="Delete"
              disabled={!connectionId}
              onclick={() => deleteSelected(remote)}
            />
            <IconButton icon="eye" label="Info" onclick={() => inspectSelected(remote)} />
            <IconButton
              icon="arrow-down"
              label="Download selected"
              disabled={!connectionId}
              onclick={() => void downloadSelected()}
            />
          {/snippet}
        </PaneIdentity>
      {/snippet}
      {#snippet path()}
        {#if connectionId}
          <PanePath
            path={remote.path}
            canGoUp={remote.path !== "/" && remote.path !== "."}
            loading={remote.loading}
            onnavigate={(path) => navigate(remote, path)}
            onup={() => up(remote)}
            onrefresh={() => void load(remote)}
          />
        {/if}
      {/snippet}
      {#snippet footer()}
        <PaneFooter
          status={connectionId
            ? remote.loading
              ? "Loading…"
              : `${remoteEntries.length} items`
            : "No session"}
          meta={connectionId ? remote.state : null}
        />
      {/snippet}
      {#if transportWarning}
        <PaneBanner tone="warning" icon="shield" label="Unencrypted connection">
          {transportWarning}
        </PaneBanner>
      {/if}
      {#if connectionId}
        {#if offline}
          <PaneBanner tone="danger" icon="alert" label="Connection lost" role="alert">
            {offline.reason}
            {#snippet actions()}
              <button
                class="banner-action"
                type="button"
                onclick={() => offline?.onreconnect?.()}
              >
                Reconnect
              </button>
              <button
                class="banner-action"
                type="button"
                onclick={() => offline?.onchoose?.()}
              >
                Choose another
              </button>
            {/snippet}
          </PaneBanner>
        {/if}
        {#if remote.error}
          <PaneBanner tone="danger" icon="alert" label="Error" role="alert">
            {remote.error}
          </PaneBanner>
        {/if}
        <div
          class="list"
          role="presentation"
          inert={Boolean(offline)}
          onkeydown={(event) => keydown(event, remote, remoteEntries)}
        >
          <PaneColumns
            source="remote"
            sortKey={remote.sortKey}
            sortDirection={remote.sortDirection}
            onsort={(key) => changeSort(remote, key)}
          />
          <DirectoryList
            entries={remoteEntries}
            loading={remote.loading}
            listingState={remote.state}
            selectedPath={remote.selectedPath}
            selectedPaths={remote.selectedPaths}
            source="remote"
            onselect={(entry, modifiers) => selectEntry(remote, entry, modifiers)}
            onopen={(entry) => openEntry(remote, entry)}
          />
        </div>
      {:else if remoteFallback}
        {@render remoteFallback()}
      {:else}
        <p class="empty">Connect to a server to browse remote files.</p>
      {/if}
    </Pane>
  </div>
</div>

{#if conflict}
  <div class="conflict-modal" role="presentation">
    <ConflictDialog
      destination={conflict.destination}
      onexisting={resolveConflict}
      oncancel={() => (conflict = null)}
    />
  </div>
{/if}

{#if textPrompt}
  <div class="conflict-modal" role="presentation">
    <div class="prompt-panel">
      <TextPrompt
        title={textPrompt.title}
        label={textPrompt.label}
        initial={textPrompt.initial}
        onsubmit={(value) => {
          const submit = textPrompt?.submit;
          textPrompt = null;
          submit?.(value);
        }}
        oncancel={() => (textPrompt = null)}
      />
    </div>
  </div>
{/if}

<style>
  .conflict-modal {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .conflict-modal > :global(*) {
    background: Canvas;
    border-radius: 0.5rem;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.2);
    padding: 1rem;
  }
  .prompt-panel {
    background: Canvas;
    border-radius: 0.5rem;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.2);
    padding: 1rem;
  }
  .dual {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .panes {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    gap: 0;
    flex: 1;
    background: var(--border-default);
    min-height: 0;
    min-width: 0;
  }
  .pane-chip {
    font-size: var(--text-xs);
    color: var(--text-muted);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-full);
    padding: 0 var(--space-6);
  }
  .pane-path {
    font-size: var(--text-xs);
    color: var(--text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .banner-action {
    font: inherit;
    font-size: var(--text-xs);
    color: inherit;
    background: var(--surface-raised);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    padding: 0 var(--space-6);
    cursor: pointer;
  }
  .list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .empty {
    color: var(--text-muted);
    font-size: var(--text-sm);
  }
</style>
