<script lang="ts">
  import type { Snippet } from "svelte";
  import Toolbar from "../chrome/Toolbar.svelte";
  import ConflictDialog from "../transfers/ConflictDialog.svelte";
  import ConfirmDialog from "../common/ConfirmDialog.svelte";
  import TextPrompt from "../common/TextPrompt.svelte";
  import PaneView from "./PaneView.svelte";
  import Splitter from "./Splitter.svelte";
  import type { PaneEngine } from "../../lib/browser/pane-engine.svelte";
  import type { Place } from "../../lib/browser/places";
  import type { DirectoryFavorite, Protocol } from "../../lib/ipc/types";

  let {
    engine,
    connectionId = null,
    connectionLabel = "",
    protocol = null,
    transportWarning = null,
    offline = null,
    linked = false,
    onlink,
    ondisconnect,
    fallback,
    dockOpen = false,
    dockCount = 0,
    ondock,
    places = [],
    directoryFavorites = [],
    favoritesAvailable = false,
    favoritesReason = undefined,
    onplace,
    onfavorite
  }: {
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
    onlink?: () => void;
    ondisconnect?: () => void;
    fallback?: Snippet;
    dockOpen?: boolean;
    dockCount?: number;
    ondock?: () => void;
    places?: Place[];
    directoryFavorites?: DirectoryFavorite[];
    favoritesAvailable?: boolean;
    favoritesReason?: string;
    onplace?: (place: Place) => void;
    onfavorite?: (favorite: DirectoryFavorite) => void;
  } = $props();

  let container = $state<HTMLElement | null>(null);

  const splitStyle = $derived(
    `grid-template-columns: minmax(0, ${engine.splitRatio}fr) 1px minmax(0, ${1 - engine.splitRatio}fr)`
  );

  // Tab stays inside the two listings so focus never escapes the panes (FR-005).
  function handlePaneTab(event: KeyboardEvent) {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const lists = Array.from(
      container?.querySelectorAll<HTMLElement>('.pane .viewport[role="listbox"]') ?? []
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
    engine.activate(next === lists[1] ? "remote" : "local");
  }
</script>

<div class="workspace">
  <Toolbar
    active={engine.active}
    connected={Boolean(connectionId)}
    localSelection={engine.selectedEntries(engine.local).length}
    remoteSelection={engine.selectedEntries(engine.remote).length}
    activeWritable={Boolean(connectionId) || engine.active === "local"}
    activeBusy={engine.activeState.loading}
    {linked}
    filter={engine.activeState.filter}
    showHidden={engine.activeState.showHidden}
    onupload={() => void engine.uploadSelected()}
    ondownload={() => void engine.downloadSelected()}
    onnewfolder={() => engine.newFolder(engine.activeState)}
    onrename={() => engine.renameSelected(engine.activeState)}
    ondelete={() => void engine.deleteSelected(engine.activeState)}
    onlink={() => onlink?.()}
    onfilter={(value) => (engine.activeState.filter = value)}
    onshowhidden={(value) => {
      engine.local.showHidden = value;
      engine.remote.showHidden = value;
    }}
    filterFocus={engine.filterFocusTick}
    {dockOpen}
    {dockCount}
    ondock={() => ondock?.()}
  />

  <div
    class="panes"
    role="presentation"
    bind:this={container}
    style={splitStyle}
    onkeydown={handlePaneTab}
  >
    <PaneView
      source="local"
      {engine}
      {connectionId}
      {connectionLabel}
      {protocol}
      {transportWarning}
      {offline}
      {linked}
      {places}
      {directoryFavorites}
      {favoritesAvailable}
      {favoritesReason}
      {onplace}
      {onfavorite}
      {ondisconnect}
    />
    <Splitter
      ratio={engine.splitRatio}
      onchange={(next) => engine.previewSplit(next)}
      oncommit={(next) => engine.commitSplit(next)}
    />
    <PaneView
      source="remote"
      {engine}
      {connectionId}
      {connectionLabel}
      {protocol}
      {transportWarning}
      {offline}
      {linked}
      {places}
      {directoryFavorites}
      {favoritesAvailable}
      {favoritesReason}
      {onplace}
      {onfavorite}
      {ondisconnect}
      {fallback}
    />
  </div>
</div>

{#if engine.conflict}
  <div class="overlay" role="presentation">
    <div class="panel">
      <ConflictDialog
        destination={engine.conflict.destination}
        onexisting={(policy, applyToAll, renamed) =>
          void engine.resolveConflict(policy, applyToAll, renamed)}
        oncancel={() => engine.cancelConflict()}
      />
    </div>
  </div>
{/if}

{#if engine.confirmation}
  <div class="overlay" role="presentation">
    <div class="panel">
      <ConfirmDialog
        title={engine.confirmation.title}
        message={engine.confirmation.message}
        detail={engine.confirmation.detail}
        confirmLabel={engine.confirmation.confirmLabel}
        tone={engine.confirmation.tone}
        onconfirm={() => engine.resolveConfirmation(true)}
        oncancel={() => engine.resolveConfirmation(false)}
      />
    </div>
  </div>
{/if}

{#if engine.prompt}
  <div class="overlay" role="presentation">
    <div class="panel">
      <TextPrompt
        title={engine.prompt.title}
        label={engine.prompt.label}
        initial={engine.prompt.initial}
        onsubmit={(value) => engine.submitPrompt(value)}
        oncancel={() => engine.cancelPrompt()}
      />
    </div>
  </div>
{/if}

<style>
  .workspace {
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
  .overlay {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .panel {
    background: var(--surface-raised);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-dialog);
    padding: 1rem;
  }
</style>
