<script lang="ts">
  import type { Snippet } from "svelte";
  import DirectoryList from "../browser/DirectoryList.svelte";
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
  import type { PaneEngine } from "../../lib/browser/pane-engine.svelte";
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
          {onplace}
          {onfavorite}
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
      onkeydown={(event) => engine.keydown(event, state, entries)}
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
        onkeydown={(event) => engine.keydown(event, state, entries)}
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
        />
      </div>
    {:else if fallback}
      {@render fallback()}
    {:else}
      <p class="empty">Connect to a server to browse remote files.</p>
    {/if}
  {/if}
</Pane>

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
