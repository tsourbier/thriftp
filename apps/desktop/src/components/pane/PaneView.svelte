<script lang="ts">
  import type { Snippet } from "svelte";
  import DirectoryList from "../browser/DirectoryList.svelte";
  import ContextMenu from "../common/ContextMenu.svelte";
  import { createRowMenu } from "../../lib/browser/row-menu.svelte";
  import IconButton from "../common/IconButton.svelte";
  import ProtoPill from "../common/ProtoPill.svelte";
  import SecurityChip from "../common/SecurityChip.svelte";
  import Pane from "./Pane.svelte";
  import PaneBanner from "./PaneBanner.svelte";
  import PaneColumns from "./PaneColumns.svelte";
  import PaneFooter from "./PaneFooter.svelte";
  import PaneIdentity from "./PaneIdentity.svelte";
  import PaneMenu from "./PaneMenu.svelte";
  import PanePath from "./PanePath.svelte";
  import { announce } from "../../lib/accessibility/announcer.svelte";
  import type { MenuEntry, MenuItem } from "../common/menu-types";
  import type { PaneEngine, PaneState } from "../../lib/browser/pane-engine.svelte";
  import type { Place } from "../../lib/browser/places";
  import type {
    BrowserSource,
    DirectoryFavorite,
    FileEntryView,
    Protocol
  } from "../../lib/ipc/types";

  let {
    source,
    engine,
    connectionId = null,
    connectionLabel = "",
    protocol = null,
    transportWarning = null,
    offline = null,
    linked = false,
    places = [],
    directoryFavorites = [],
    favoritesAvailable = false,
    favoritesReason = undefined,
    onplace,
    onfavorite,
    ondisconnect,
    onfavoritepath,
    fallback
  }: {
    source: BrowserSource;
    engine: PaneEngine;
    connectionId?: string | null;
    connectionLabel?: string;
    protocol?: Protocol | null;
    transportWarning?: string | null;
    offline?: {
      reason: string;
      onreconnect?: () => void;
      onchoose?: () => void;
    } | null;
    linked?: boolean;
    places?: Place[];
    directoryFavorites?: DirectoryFavorite[];
    favoritesAvailable?: boolean;
    favoritesReason?: string;
    onplace?: (place: Place) => void;
    onfavorite?: (favorite: DirectoryFavorite) => void;
    ondisconnect?: () => void;
    /** Offers the pane's current directory to the connection's favorites. */
    onfavoritepath?: (path: string) => void;
    fallback?: Snippet;
  } = $props();

  const isLocal = $derived(source === "local");
  const state = $derived(isLocal ? engine.local : engine.remote);
  const entries = $derived(isLocal ? engine.localEntries : engine.remoteEntries);
  function onselect(
    entry: FileEntryView,
    modifiers: { shift: boolean; toggle: boolean }
  ) {
    engine.selectEntry(state, entry, modifiers);
  }

  const rowMenu = createRowMenu();

  const canTransfer = $derived(Boolean(connectionId));

  function selectedCount(target: PaneState): number {
    return engine.selectedEntries(target).length;
  }

  function openRowMenu(entry: FileEntryView | null, position: { x: number; y: number }) {
    if (entry) {
      const selected = state.selectedPaths.includes(entry.path);
      if (!selected) {
        engine.selectEntry(state, entry);
      }
    }
    rowMenu.open(entry, position);
  }

  function copyPath(entry: FileEntryView): void {
    void navigator.clipboard
      .writeText(entry.path)
      .then(() => announce(`Copied ${entry.path}`))
      .catch(() => announce("The path could not be copied to the clipboard."));
  }

  function rowEntries(entry: FileEntryView | null): MenuEntry[] {
    if (!entry) {
      return [
        {
          kind: "item",
          item: {
            id: "new-folder",
            label: "New folder…",
            icon: "folder-plus",
            shortcut: { key: "n", mod: true, shift: true },
            onselect: () => engine.newFolder(state)
          }
        },
        {
          kind: "item",
          item: {
            id: "refresh",
            label: "Refresh",
            icon: "refresh",
            shortcut: { key: "F5" },
            onselect: () => void engine.load(state)
          }
        },
        {
          kind: "item",
          item: {
            id: "show-hidden",
            label: state.showHidden ? "Hide dotfiles" : "Show hidden files",
            icon: state.showHidden ? "eye-off" : "eye",
            shortcut: { key: "h", mod: true, shift: true },
            checked: state.showHidden,
            onselect: () => (state.showHidden = !state.showHidden)
          }
        },
        ...(isLocal ? [] : paneFavoriteEntry())
      ];
    }

    const directory = entry.entryType === "directory";
    const many = selectedCount(state) > 1;
    return [
      {
        kind: "item",
        item: {
          id: "open",
          label: directory ? "Open" : "Open with default app",
          icon: directory ? "folder" : "file",
          shortcut: { key: "Enter" },
          onselect: () => engine.openEntry(state, entry)
        }
      },
      {
        kind: "item",
        item: {
          id: "quick-look",
          label: "Quick look",
          icon: "eye",
          shortcut: { key: "Space" },
          disabled: directory,
          onselect: () => engine.openEntry(state, entry)
        }
      },
      {
        kind: "item",
        item: {
          id: "inspect",
          label: "Get info",
          icon: "file-text",
          onselect: () => engine.inspectSelected(state)
        }
      },
      { kind: "separator" },
      {
        kind: "item",
        item: isLocal
          ? {
              id: "upload",
              label: many ? `Upload ${selectedCount(state)} items` : "Upload to remote",
              icon: "arrow-up",
              shortcut: { key: "u", mod: true },
              disabled: !canTransfer,
              onselect: () => void engine.uploadSelected()
            }
          : {
              id: "download",
              label: many
                ? `Download ${selectedCount(state)} items`
                : "Download to local",
              icon: "arrow-down",
              shortcut: { key: "d", mod: true },
              disabled: !canTransfer,
              onselect: () => void engine.downloadSelected()
            }
      },
      {
        kind: "item",
        item: {
          id: "rename",
          label: "Rename…",
          icon: "pencil",
          shortcut: { key: "F2" },
          disabled: many,
          onselect: () => engine.renameSelected(state)
        }
      },
      { kind: "separator" },
      {
        kind: "item",
        item: {
          id: "copy-path",
          label: "Copy path",
          icon: "file-text",
          onselect: () => copyPath(entry)
        }
      },
      ...(isLocal ? [] : paneFavoriteEntry()),
      { kind: "separator" },
      {
        kind: "item",
        item: {
          id: "delete",
          label: isLocal ? "Move to Trash…" : "Delete from server…",
          icon: "trash",
          danger: true,
          disabled: many,
          shortcut: { key: "Backspace", mod: true },
          onselect: () => void engine.deleteSelected(state)
        }
      }
    ];
  }

  function paneFavoriteEntry(): MenuEntry[] {
    if (!isLocal && favoritesAvailable && onfavoritepath) {
      return [
        {
          kind: "item",
          item: {
            id: "favorite-current",
            label: "Favorite this folder…",
            icon: "star",
            onselect: () => onfavoritepath?.(state.path)
          }
        }
      ];
    }
    return [];
  }

  function selectRowEntry(item: MenuItem): void {
    rowMenu.close();
    item.onselect?.();
  }

  /** Context-menu keys open the menu on the focused row, or on the folder. */
  function contextKeys(event: KeyboardEvent): boolean {
    const wanted = event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
    if (!wanted) {
      return false;
    }
    event.preventDefault();
    const row = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[role="option"]'
    );
    const rect = row?.getBoundingClientRect();
    const entry =
      state.entries.find((candidate) => state.selectedPaths.includes(candidate.path)) ??
      null;
    openRowMenu(entry, {
      x: rect ? rect.left + 24 : 24,
      y: rect ? rect.bottom : 24
    });
    return true;
  }
</script>

<Pane
  label={isLocal ? "Local files" : "Remote files"}
  active={engine.active === source}
  ondragover={(event: DragEvent) => event.preventDefault()}
  ondrop={(event: DragEvent) => void engine.dropOn(event, state)}
  onactivate={() => engine.activate(source)}
>
  {#snippet ident()}
    <PaneIdentity
      tag={isLocal ? "Local" : "Remote"}
      icon={isLocal ? "folder" : "server"}
      title={isLocal
        ? state.path === "."
          ? "Home"
          : state.path
        : connectionLabel || "Not connected"}
      count={isLocal || connectionId ? entries.length : 0}
    >
      {#if isLocal}
        <span class="pane-path">{state.path}</span>
      {:else if connectionId}
        <ProtoPill {protocol} />
        <SecurityChip {protocol} />
        {#if linked}
          <span class="pane-chip">Linked</span>
        {/if}
      {/if}
      {#snippet actions()}
        <PaneMenu
          {source}
          {places}
          {directoryFavorites}
          {favoritesAvailable}
          {favoritesReason}
          currentPath={state.path}
          showHidden={state.showHidden}
          {onplace}
          {onfavorite}
          onnewfolder={() => engine.newFolder(state)}
          onrefresh={() => void engine.load(state)}
          onshowhidden={() => (state.showHidden = !state.showHidden)}
          onfavoritecurrent={() => {
            if (!isLocal) {
              onfavoritepath?.(state.path);
            }
          }}
        />
        {#if !isLocal && connectionId && ondisconnect}
          <IconButton icon="x" label="Disconnect" onclick={ondisconnect} />
        {/if}
      {/snippet}
    </PaneIdentity>
  {/snippet}

  {#snippet path()}
    {#if isLocal || connectionId}
      <PanePath
        path={state.path}
        canGoUp={state.path !== "/" && state.path !== "."}
        loading={state.loading}
        onnavigate={(path) => engine.navigate(state, path)}
        onup={() => engine.up(state)}
        onrefresh={() => void engine.load(state)}
      />
    {/if}
  {/snippet}

  {#snippet footer()}
    <PaneFooter
      status={isLocal || connectionId
        ? state.loading
          ? "Loading…"
          : `${entries.length} items`
        : "No session"}
      meta={isLocal
        ? state.error
          ? "Error"
          : state.state
        : connectionId
          ? state.state
          : null}
    />
  {/snippet}

  {#if isLocal}
    {#if state.error || engine.notice}
      <PaneBanner tone="danger" icon="alert" label="Error" role="alert">
        {state.error ?? engine.notice}
      </PaneBanner>
    {/if}
    <div
      class="list"
      role="presentation"
      onkeydown={(event) => {
        if (!contextKeys(event)) {
          engine.keydown(event, state, entries);
        }
      }}
      oncontextmenu={(event) => {
        event.preventDefault();
        engine.activate(source);
        openRowMenu(null, { x: event.clientX, y: event.clientY });
      }}
    >
      <PaneColumns
        {source}
        sortKey={state.sortKey}
        sortDirection={state.sortDirection}
        onsort={(key) => engine.changeSort(state, key)}
      />
      <DirectoryList
        {entries}
        loading={state.loading}
        listingState={state.state}
        selectedPath={state.selectedPath}
        selectedPaths={state.selectedPaths}
        {source}
        {onselect}
        onopen={(entry) => engine.openEntry(state, entry)}
        oncontext={(entry, position) => {
          engine.activate(source);
          openRowMenu(entry, position);
        }}
      />
    </div>
  {:else}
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
      {#if state.error}
        <PaneBanner tone="danger" icon="alert" label="Error" role="alert">
          {state.error}
        </PaneBanner>
      {/if}
      <div
        class="list"
        role="presentation"
        inert={Boolean(offline)}
        onkeydown={(event) => {
          if (!contextKeys(event)) {
            engine.keydown(event, state, entries);
          }
        }}
        oncontextmenu={(event) => {
          event.preventDefault();
          engine.activate(source);
          openRowMenu(null, { x: event.clientX, y: event.clientY });
        }}
      >
        <PaneColumns
          {source}
          sortKey={state.sortKey}
          sortDirection={state.sortDirection}
          onsort={(key) => engine.changeSort(state, key)}
        />
        <DirectoryList
          {entries}
          loading={state.loading}
          listingState={state.state}
          selectedPath={state.selectedPath}
          selectedPaths={state.selectedPaths}
          {source}
          {onselect}
          onopen={(entry) => engine.openEntry(state, entry)}
          oncontext={(entry, position) => {
            engine.activate(source);
            openRowMenu(entry, position);
          }}
        />
      </div>
    {:else if fallback}
      {@render fallback()}
    {:else}
      <p class="empty">Connect to a server to browse remote files.</p>
    {/if}
  {/if}
</Pane>

{#if rowMenu.target}
  <ContextMenu
    label={isLocal ? "Local file actions" : "Remote file actions"}
    x={rowMenu.target.x}
    y={rowMenu.target.y}
    entries={rowEntries(rowMenu.target.entry)}
    onselect={selectRowEntry}
    onclose={() => rowMenu.close()}
  />
{/if}

<style>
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
