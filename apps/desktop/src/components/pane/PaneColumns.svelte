<script lang="ts">
  import type { BrowserSource, SortDirection, SortKey } from "../../lib/ipc/types";

  let {
    source,
    sortKey = "name",
    sortDirection = "asc",
    onsort
  }: {
    source: BrowserSource;
    sortKey?: SortKey;
    sortDirection?: SortDirection;
    onsort?: (key: SortKey) => void;
  } = $props();

  type Column = { key: SortKey | null; label: string; numeric?: boolean };

  const columns: Column[] = $derived(
    source === "local"
      ? [
          { key: "name", label: "Name" },
          { key: "size", label: "Size", numeric: true },
          { key: "date", label: "Modified" },
          { key: "type", label: "Kind" }
        ]
      : [
          { key: "name", label: "Name" },
          { key: "size", label: "Size", numeric: true },
          { key: "date", label: "Modified" },
          { key: null, label: "Permissions" }
        ]
  );

  function ariaSort(key: SortKey | null): "ascending" | "descending" | "none" {
    if (key === null || key !== sortKey) {
      return "none";
    }
    return sortDirection === "asc" ? "ascending" : "descending";
  }

  function arrow(key: SortKey | null): string {
    if (key === null || key !== sortKey) {
      return "";
    }
    return sortDirection === "asc" ? "▲" : "▼";
  }
</script>

<div class="pane__columns" role="row">
  <span class="col--icon" aria-hidden="true"></span>
  {#each columns as column (column.label)}
    <div role="columnheader" aria-sort={ariaSort(column.key)}>
      {#if column.key}
        {@const key = column.key}
        <button
          class="col-sort"
          class:col-sort--num={column.numeric}
          class:is-sorted={key === sortKey}
          type="button"
          onclick={() => onsort?.(key)}
        >
          {column.label}
          {#if arrow(key)}
            <span class="col-sort__arrow" aria-hidden="true">{arrow(key)}</span>
          {/if}
        </button>
      {:else}
        <span class="col-sort col-sort--plain">{column.label}</span>
      {/if}
    </div>
  {/each}
</div>

<style>
  .pane__columns {
    flex: none;
    display: grid;
    grid-template-columns: var(--pane-grid);
    align-items: center;
    height: var(--h-columns);
    padding: 0 var(--space-10);
    border-bottom: 1px solid var(--border-default);
    background: var(--surface-base);
    font-size: var(--text-xs);
    color: var(--text-tertiary);
    user-select: none;
  }
  .col--icon {
    display: block;
    width: var(--col-icon);
    height: 18px;
  }
  .col-sort {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    width: 100%;
    height: 18px;
    gap: 3px;
    padding: 0;
    border-radius: var(--radius-xs);
    font-size: var(--text-xs);
    color: inherit;
    font-weight: var(--weight-medium);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  button.col-sort:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .col-sort--num {
    justify-content: flex-end;
    padding-right: var(--space-16);
  }
  .col-sort--plain {
    cursor: default;
  }
  .is-sorted {
    color: var(--text-primary);
  }
  .col-sort__arrow {
    font-size: var(--text-2xs);
    line-height: var(--leading-tight);
    color: var(--accent-text);
  }
</style>
