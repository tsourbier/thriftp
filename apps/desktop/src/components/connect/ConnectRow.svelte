<script lang="ts">
  import Icon from "../common/Icon.svelte";
  import type { IconName } from "../common/icon-paths";
  import ProtoPill from "../common/ProtoPill.svelte";
  import SecurityChip from "../common/SecurityChip.svelte";
  import type { Protocol } from "../../lib/ipc/types";

  let {
    title,
    host,
    protocol = null,
    meta = null,
    groupLabel = null,
    pinned = false,
    icon = "server",
    pinLabel = null,
    onactivate,
    onpin,
    onedit,
    ondelete
  }: {
    /** Primary line: the saved name, the session label, or the favourite label. */
    title: string;
    /** Secondary line: host, remote path, or when it was last used. */
    host: string;
    protocol?: Protocol | null;
    /** Optional third line, e.g. the username. */
    meta?: string | null;
    groupLabel?: string | null;
    pinned?: boolean;
    icon?: IconName;
    /** Rendered as a pin toggle when present. */
    pinLabel?: string | null;
    onactivate?: () => void;
    onpin?: () => void;
    onedit?: () => void;
    ondelete?: () => void;
  } = $props();

  const plaintext = $derived(protocol === "ftp");
</script>

<div class="connect-row" class:connect-row--warn={plaintext}>
  <button type="button" class="connect-row__main" onclick={() => onactivate?.()}>
    <span class="connect-row__mark" aria-hidden="true">
      <Icon name={icon} size={14} />
    </span>
    <span class="connect-row__body">
      <span class="connect-row__title">{title}</span>
      <span class="connect-row__host mono">{host}</span>
      {#if meta || groupLabel}
        <span class="connect-row__meta">
          {#if groupLabel}<span class="connect-row__group">{groupLabel}</span>{/if}
          {#if meta}{meta}{/if}
        </span>
      {/if}
    </span>
    <span class="connect-row__trail">
      <ProtoPill {protocol} />
      <SecurityChip {protocol} />
    </span>
  </button>
  {#if pinLabel !== null}
    <button
      type="button"
      class="connect-row__pin"
      aria-pressed={pinned}
      aria-label={pinLabel}
      title={pinLabel}
      onclick={() => onpin?.()}
    >
      <Icon name="star" size={13} />
    </button>
  {/if}
  {#if onedit}
    <button
      type="button"
      class="connect-row__pin"
      aria-label={`Edit ${title}`}
      title={`Edit ${title}`}
      onclick={() => onedit?.()}
    >
      <Icon name="pencil" size={13} />
    </button>
  {/if}
  {#if ondelete}
    <button
      type="button"
      class="connect-row__pin"
      aria-label={`Delete ${title}`}
      title={`Delete ${title}`}
      onclick={() => ondelete?.()}
    >
      <Icon name="trash" size={13} />
    </button>
  {/if}
</div>

<style>
  .connect-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: var(--surface-base);
  }
  .connect-row:hover {
    border-color: var(--border-default);
    background: var(--surface-hover);
  }
  .connect-row__main {
    flex: 1 1 auto;
    min-width: 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-10);
    padding: 7px var(--space-10);
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .connect-row__main:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .connect-row__mark {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    color: var(--text-secondary);
  }
  .connect-row--warn .connect-row__mark {
    color: var(--warning-mark);
  }
  .connect-row__body {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .connect-row__title,
  .connect-row__host,
  .connect-row__meta {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .connect-row__title {
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    color: var(--text-primary);
  }
  .connect-row__host {
    font-size: var(--text-xs);
    color: var(--text-tertiary);
  }
  .connect-row__meta {
    display: flex;
    gap: var(--space-6);
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
  }
  .connect-row__group {
    color: var(--text-secondary);
  }
  .connect-row__trail {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--space-4);
  }
  .connect-row__pin {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    margin-right: var(--space-4);
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-tertiary);
    cursor: pointer;
  }
  .connect-row__pin:hover {
    background: var(--surface-inset);
    color: var(--text-primary);
  }
  .connect-row__pin[aria-pressed="true"] {
    color: var(--accent-text);
  }
  .connect-row__pin:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
</style>
