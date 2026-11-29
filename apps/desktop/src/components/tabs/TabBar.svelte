<script lang="ts">
  import IconButton from "../common/IconButton.svelte";
  import Button from "../common/Button.svelte";
  import Popover from "../common/Popover.svelte";
  import type { BrowsingSession } from "../../lib/ipc/types";

  let {
    tabs,
    activeId,
    labelFor,
    identityFor,
    onselect,
    onclose,
    onadd,
    connectedProfileIds = [],
    onretry,
    onreopen,
    canReopen = false
  }: {
    tabs: BrowsingSession[];
    activeId: string | null;
    labelFor: (tab: BrowsingSession) => string;
    identityFor?: (tab: BrowsingSession) => string | null;
    onselect: (tab: BrowsingSession) => void;
    onclose: (tab: BrowsingSession) => void;
    onadd: () => void;
    connectedProfileIds?: string[];
    onretry?: (tab: BrowsingSession) => void;
    onreopen?: () => void;
    canReopen?: boolean;
  } = $props();

  function detached(tab: BrowsingSession): boolean {
    return (
      tab.restored &&
      (!tab.connectionProfileId || !connectedProfileIds.includes(tab.connectionProfileId))
    );
  }
</script>

<div class="tabstrip">
  <div class="tabstrip__scroll" role="tablist" aria-label="Browsing tabs">
    {#each tabs as tab (tab.id)}
      <div
        class="tab"
        class:is-active={tab.id === activeId}
        class:is-detached={detached(tab)}
      >
        <button
          type="button"
          role="tab"
          class="tab__button"
          aria-selected={tab.id === activeId}
          title={tab.currentPath}
          onclick={() => onselect(tab)}
        >
          <span class="tab__label">{labelFor(tab)}</span>
          {#if identityFor?.(tab)}
            <span class="tab__identity">{identityFor(tab)}</span>
          {/if}
          {#if detached(tab)}
            <span class="tab__state">disconnected</span>
          {/if}
        </button>
        {#if detached(tab) && onretry}
          <button
            type="button"
            class="tab__retry"
            aria-label={`Retry ${labelFor(tab)}`}
            onclick={() => onretry(tab)}
          >
            Retry
          </button>
        {/if}
        <IconButton
          icon="x"
          label={`Close ${labelFor(tab)}`}
          size="sm"
          onclick={() => onclose(tab)}
        />
      </div>
    {/each}
  </div>

  <div class="tabstrip__actions">
    {#if canReopen && onreopen}
      <Button size="sm" onclick={onreopen}>Reopen</Button>
    {/if}
    {#if tabs.length > 1}
      <Popover label="All tabs" role="menu" align="end">
        {#snippet trigger({ open, toggle })}
          <IconButton
            icon="more"
            label="All tabs"
            size="sm"
            pressed={open}
            onclick={toggle}
          />
        {/snippet}
        {#snippet children({ close })}
          {#each tabs as tab (tab.id)}
            <button
              type="button"
              role="menuitem"
              class="tabstrip__item"
              aria-current={tab.id === activeId ? "true" : undefined}
              onclick={() => {
                onselect(tab);
                close();
              }}
            >
              <span class="tabstrip__item-label">{labelFor(tab)}</span>
              {#if identityFor?.(tab)}
                <span class="tabstrip__item-identity">{identityFor(tab)}</span>
              {/if}
            </button>
          {/each}
        {/snippet}
      </Popover>
    {/if}
    <IconButton icon="folder-plus" label="New tab" size="sm" onclick={onadd} />
  </div>
</div>

<style>
  .tabstrip {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    height: var(--h-row);
    padding: 0 var(--space-6);
    border-bottom: 1px solid var(--border-subtle);
    background: var(--surface-base);
  }

  .tabstrip__scroll {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: thin;
  }

  .tab {
    display: flex;
    flex: none;
    align-items: center;
    border-radius: var(--radius-xs);
    color: var(--text-secondary);
  }

  .tab:hover {
    background: var(--surface-hover);
  }

  .tab.is-active {
    background: var(--surface-selected);
    color: var(--text-primary);
  }

  .tab__button {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    max-width: 190px;
    height: 24px;
    padding: 0 var(--space-2) 0 var(--space-8);
    border: 0;
    background: none;
    font: inherit;
    font-size: var(--text-xs);
    color: inherit;
  }

  /* The tab strip scrolls, so an offset ring is clipped on the first and last
     tab; inset it inside the tab instead. */
  .tab__button:focus-visible,
  .tab__retry:focus-visible {
    outline-offset: -2px;
  }

  /* The close button is an IconButton, so it keeps the global ring; the strip
     gives it room to draw outside its own 20 px box. */
  .tabstrip__scroll {
    padding-block: 2px;
  }

  .tab__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tab__identity,
  .tab__state,
  .tabstrip__item-identity {
    flex: none;
    font-size: var(--text-2xs);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
    color: var(--text-tertiary);
  }

  .tab.is-detached .tab__state {
    color: var(--warning-text);
    letter-spacing: normal;
    text-transform: none;
  }

  .tab__retry {
    height: 20px;
    padding: 0 var(--space-6);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-xs);
    background: var(--surface-raised);
    font: inherit;
    font-size: var(--text-2xs);
    color: var(--text-secondary);
  }

  .tab__retry:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .tabstrip__actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--space-4);
  }

  .tabstrip__item {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    width: 100%;
    height: var(--h-row);
    padding: 0 var(--space-10);
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    font: inherit;
    font-size: var(--text-xs);
    color: var(--text-primary);
    text-align: left;
  }

  .tabstrip__item:hover {
    background: var(--surface-hover);
  }

  .tabstrip__item[aria-current="true"] {
    background: var(--surface-selected);
  }

  .tabstrip__item-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
