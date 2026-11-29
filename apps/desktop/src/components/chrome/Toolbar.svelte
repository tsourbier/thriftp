<script lang="ts">
  import Icon from "../common/Icon.svelte";
  import IconButton from "../common/IconButton.svelte";
  import {
    toolbarAvailability,
    toolbarFilterPlaceholder,
    toolbarLabel,
    type ToolbarAction
  } from "../../lib/workspace/toolbar-availability";
  import type { BrowserSource } from "../../lib/ipc/types";

  let {
    active,
    connected,
    localSelection = 0,
    remoteSelection = 0,
    activeWritable = true,
    activeBusy = false,
    linked = false,
    filter = "",
    showHidden = false,
    dockOpen = false,
    dockCount = 0,
    filterFocus = 0,
    onupload,
    ondownload,
    onnewfolder,
    onrename,
    ondelete,
    onlink,
    onfilter,
    onshowhidden,
    ondock
  }: {
    active: BrowserSource;
    connected: boolean;
    localSelection?: number;
    remoteSelection?: number;
    activeWritable?: boolean;
    activeBusy?: boolean;
    linked?: boolean;
    filter?: string;
    showHidden?: boolean;
    dockOpen?: boolean;
    dockCount?: number;
    filterFocus?: number;
    onupload: () => void;
    ondownload: () => void;
    onnewfolder: () => void;
    onrename: () => void;
    ondelete: () => void;
    onlink: () => void;
    onfilter: (value: string) => void;
    onshowhidden: (value: boolean) => void;
    ondock: () => void;
  } = $props();

  let filterInput = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (filterFocus > 0) {
      filterInput?.focus();
    }
  });

  function onFilterKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && filter !== "") {
      event.stopPropagation();
      onfilter("");
    }
  }

  const availability = $derived(
    toolbarAvailability({
      active,
      connected,
      localSelection,
      remoteSelection,
      activeWritable,
      activeBusy,
      linked,
      showHidden,
      dockOpen
    })
  );

  function run(action: ToolbarAction) {
    switch (action) {
      case "upload":
        return onupload();
      case "download":
        return ondownload();
      case "newFolder":
        return onnewfolder();
      case "rename":
        return onrename();
      case "delete":
        return ondelete();
      case "link":
        return onlink();
      case "hidden":
        return onshowhidden(!showHidden);
      case "dock":
        return ondock();
    }
  }
</script>

<div class="toolbar" role="toolbar" aria-label="Pane actions">
  <div class="group">
    <button
      class="tb"
      type="button"
      disabled={!availability.actions.upload.enabled}
      aria-label={toolbarLabel("upload", localSelection)}
      onclick={() => run("upload")}
    >
      <Icon name="arrow-up" size={14} />
      <span>Upload</span>
    </button>
    <button
      class="tb"
      type="button"
      disabled={!availability.actions.download.enabled}
      aria-label={toolbarLabel("download", remoteSelection)}
      onclick={() => run("download")}
    >
      <Icon name="arrow-down" size={14} />
      <span>Download</span>
    </button>
  </div>

  <span class="sep" aria-hidden="true"></span>

  <div class="group">
    <IconButton
      icon="folder-plus"
      label={toolbarLabel("newFolder")}
      size="sm"
      disabled={!availability.actions.newFolder.enabled}
      onclick={() => run("newFolder")}
    />
    <IconButton
      icon="pencil"
      label={toolbarLabel("rename")}
      size="sm"
      disabled={!availability.actions.rename.enabled}
      onclick={() => run("rename")}
    />
    <IconButton
      icon="trash"
      label={toolbarLabel("delete")}
      size="sm"
      disabled={!availability.actions.delete.enabled}
      onclick={() => run("delete")}
    />
  </div>

  <span class="spacer"></span>

  <label class="field">
    <Icon name="search" size={13} />
    <input
      bind:this={filterInput}
      value={filter}
      oninput={(event) => onfilter((event.currentTarget as HTMLInputElement).value)}
      onkeydown={onFilterKeydown}
      type="search"
      placeholder={toolbarFilterPlaceholder(active)}
      aria-label="Filter entries"
      autocomplete="off"
      spellcheck="false"
    />
  </label>

  <div class="group">
    <IconButton
      icon="link"
      label={toolbarLabel("link")}
      size="sm"
      disabled={!availability.actions.link.enabled}
      pressed={availability.actions.link.pressed}
      onclick={() => run("link")}
    />
    <IconButton
      icon={availability.actions.hidden.pressed ? "eye" : "eye-off"}
      label={toolbarLabel("hidden")}
      size="sm"
      pressed={availability.actions.hidden.pressed}
      onclick={() => run("hidden")}
    />
    <button
      class="tb tb--icon"
      type="button"
      aria-pressed={availability.actions.dock.pressed}
      title={toolbarLabel("dock")}
      aria-label={toolbarLabel("dock")}
      onclick={() => run("dock")}
    >
      <Icon name="arrow-down" size={14} />
      {#if dockCount > 0}
        <span class="badge" aria-hidden="true">{dockCount}</span>
      {/if}
    </button>
  </div>
</div>

<style>
  .toolbar {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--space-8);
    height: var(--h-toolbar);
    padding: 0 var(--space-10);
    border-top: 1px solid var(--border-subtle);
    border-bottom: 1px solid var(--border-subtle);
    background: var(--surface-base);
  }
  .group {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .spacer {
    flex: 1 1 auto;
  }
  .sep {
    width: 1px;
    height: 18px;
    margin: 0 var(--space-4);
    background: var(--border-default);
  }
  .tb {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: var(--space-6);
    height: 26px;
    padding: 0 var(--space-8);
    border-radius: var(--radius-sm);
    font-size: var(--text-xs);
    font-weight: var(--weight-medium);
    color: var(--text-secondary);
    white-space: nowrap;
  }
  .tb:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .tb:disabled {
    color: var(--text-disabled);
  }
  .tb--icon {
    width: 26px;
    padding: 0;
    justify-content: center;
  }
  .badge {
    position: absolute;
    top: 0;
    right: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: var(--radius-full);
    font-size: var(--text-2xs);
    font-weight: var(--weight-semibold);
    font-variant-numeric: tabular-nums;
    background: var(--accent);
    color: var(--text-on-accent);
    transform: translate(22%, -22%);
  }
  .field {
    display: flex;
    flex: 0 1 14rem;
    align-items: center;
    gap: var(--space-6);
    height: 26px;
    padding: 0 var(--space-8);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    color: var(--text-tertiary);
  }
  .field:focus-within {
    border-color: var(--border-accent);
    color: var(--accent-text);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .field input {
    flex: 1;
    min-width: 0;
    height: 100%;
    font: inherit;
    font-size: var(--text-xs);
    color: var(--text-primary);
    background: transparent;
    border: 0;
    outline: 0;
  }
  .field input::placeholder {
    color: var(--text-tertiary);
  }
</style>
