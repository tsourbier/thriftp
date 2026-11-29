<script lang="ts">
  import Icon from "../common/Icon.svelte";
  import {
    entryIcon,
    kindLabel,
    modifiedLabel,
    permissionsLabel,
    sizeLabel
  } from "../../lib/browser/format";
  import type { FileEntryView } from "../../lib/ipc/types";

  let {
    entries,
    loading = false,
    listingState = "pending",
    selectedPath = null,
    selectedPaths = [],
    source = "local",
    onselect,
    onopen,
    oncontext
  }: {
    entries: FileEntryView[];
    loading?: boolean;
    listingState?: "pending" | "partial" | "complete" | "cancelled" | "error";
    selectedPath?: string | null;
    selectedPaths?: string[];
    source?: "local" | "remote";
    onselect: (
      entry: FileEntryView,
      modifiers: { shift: boolean; toggle: boolean }
    ) => void;
    onopen: (entry: FileEntryView) => void;
    /** Opens the row context menu; `null` means the empty area below the rows. */
    oncontext?: (entry: FileEntryView | null, position: { x: number; y: number }) => void;
  } = $props();

  /** Kept in step with `--h-row` in tokens.css; the virtual window maths needs it. */
  const rowHeight = 30;

  let viewportHeight = $state(360);
  let scrollTop = $state(0);

  const startIndex = $derived(Math.max(0, Math.floor(scrollTop / rowHeight) - 4));
  const visibleCount = $derived(Math.ceil(viewportHeight / rowHeight) + 8);
  const visibleEntries = $derived(entries.slice(startIndex, startIndex + visibleCount));

  function measureViewport(node: HTMLElement) {
    const update = () => {
      viewportHeight = node.clientHeight;
    };
    update();
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(node);
    window.addEventListener("resize", update);
    return {
      destroy() {
        observer?.disconnect();
        window.removeEventListener("resize", update);
      }
    };
  }

  function onscroll(event: Event) {
    const element = event.currentTarget as HTMLElement;
    scrollTop = element.scrollTop;
    viewportHeight = element.clientHeight;
  }

  function metaLabel(entry: FileEntryView): string {
    return source === "local" ? kindLabel(entry) : permissionsLabel(entry);
  }

  function isSelected(entry: FileEntryView): boolean {
    return selectedPaths.includes(entry.path) || entry.path === selectedPath;
  }
</script>

<div class="directory" aria-label="Directory contents">
  {#if entries.length === 0 && listingState === "complete"}
    <p class="status" role="status">This folder is empty.</p>
  {:else if loading && entries.length === 0}
    <p class="status" role="status">Loading…</p>
  {:else if entries.length === 0}
    <p class="status" role="status">Loading…</p>
  {:else}
    <div
      class="viewport"
      role="listbox"
      aria-multiselectable="true"
      use:measureViewport
      {onscroll}
      oncontextmenu={(event) => {
        if (!oncontext) {
          return;
        }
        event.preventDefault();
        const row = (event.target as HTMLElement | null)?.closest<HTMLElement>(".row");
        const path = row?.dataset.path;
        oncontext(entries.find((entry) => entry.path === path) ?? null, {
          x: event.clientX,
          y: event.clientY
        });
      }}
      tabindex="0"
      aria-label="Files"
    >
      <div style="height: {entries.length * rowHeight}px; position: relative;">
        {#each visibleEntries as entry, index (entry.path)}
          {@const top = (startIndex + index) * rowHeight}
          <div
            class="row"
            class:is-dir={entry.entryType === "directory"}
            class:is-selected={isSelected(entry)}
            role="option"
            aria-selected={isSelected(entry)}
            data-path={entry.path}
            tabindex="-1"
            draggable="true"
            style="transform: translateY({top}px)"
            ondragstart={(event) =>
              event.dataTransfer?.setData(
                "application/thriftp-entry",
                JSON.stringify({ source, path: entry.path, name: entry.name })
              )}
            onclick={(event) =>
              onselect(entry, {
                shift: event.shiftKey,
                toggle: event.metaKey || event.ctrlKey
              })}
            ondblclick={() => onopen(entry)}
            onkeydown={(event) => {
              if (event.key === "Enter") {
                onopen(entry);
              }
            }}
          >
            <span class="row__icon" aria-hidden="true">
              <Icon name={entryIcon(entry)} size={15} />
            </span>
            <span class="row__name" title={entry.path}>{entry.name}</span>
            <span class="row__size"
              >{entry.entryType === "directory" ? "" : sizeLabel(entry.size)}</span
            >
            <span class="row__date">{modifiedLabel(entry.modifiedAt)}</span>
            <span class="row__meta" title={metaLabel(entry)}>{metaLabel(entry)}</span>
          </div>
        {/each}
      </div>
    </div>
    {#if listingState === "partial"}
      <p class="status status--partial" role="status">Still loading…</p>
    {/if}
  {/if}
</div>

<style>
  .directory {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
  .viewport {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 3px var(--space-6);
  }

  /* The viewport holds keyboard focus while arrow keys move the selection, so
     it owns the ring. Inset by the ring width: the scroller would clip an
     outer ring on the first and last row. */
  .viewport:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: -2px;
  }
  .row {
    position: absolute;
    left: 0;
    right: 0;
    display: grid;
    grid-template-columns: var(--pane-grid);
    align-items: center;
    height: var(--h-row);
    padding: 0 var(--space-4);
    border-radius: var(--radius-sm);
    font-size: var(--text-base);
    color: var(--text-primary);
    user-select: none;
    cursor: default;
  }
  .row:hover {
    background: var(--surface-hover);
  }
  .row.is-selected {
    background: var(--surface-selected);
    color: var(--text-on-selection);
  }
  .row__icon {
    display: grid;
    place-items: center;
    color: var(--text-tertiary);
  }
  .row.is-dir .row__icon {
    color: var(--accent);
  }
  .row.is-selected .row__icon {
    color: inherit;
  }
  .row__name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding-right: var(--space-8);
  }
  .row.is-dir .row__name {
    font-weight: var(--weight-medium);
  }
  .row__size,
  .row__date,
  .row__meta {
    font-size: var(--text-xs);
    color: var(--text-secondary);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row__size {
    text-align: right;
    padding-right: var(--space-16);
  }
  .row__meta {
    color: var(--text-tertiary);
    padding-right: var(--space-4);
  }
  .row.is-selected .row__size,
  .row.is-selected .row__date,
  .row.is-selected .row__meta {
    color: inherit;
    opacity: 0.85;
  }
  .status {
    padding: var(--space-12);
    color: var(--text-tertiary);
    font-size: var(--text-sm);
  }
  .status--partial {
    padding: var(--space-4) var(--space-12);
    border-top: 1px solid var(--border-subtle);
  }
</style>
