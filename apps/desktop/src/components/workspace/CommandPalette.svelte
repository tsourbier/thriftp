<script lang="ts">
  import { onMount } from "svelte";
  import Kbd from "../common/Kbd.svelte";
  import {
    groupEntries,
    recentOrSuggested,
    searchEntries,
    type CommandPaletteEntry
  } from "../../lib/commands/registry";
  import { focusTrap } from "../../lib/accessibility/focus";
  import type { ConnectionHistoryEntry } from "../../lib/ipc/types";

  let {
    entries = [],
    recent = [],
    onrun,
    onclose
  }: {
    entries?: CommandPaletteEntry[];
    recent?: ConnectionHistoryEntry[];
    onrun?: (entry: CommandPaletteEntry) => void;
    onclose?: () => void;
  } = $props();

  let query = $state("");
  let highlighted = $state(0);
  let search: HTMLInputElement | null = $state(null);

  const results = $derived(
    query.trim() ? searchEntries(entries, query) : recentOrSuggested(entries, recent)
  );
  const groups = $derived(groupEntries(results));
  const flat = $derived(groups.flatMap((group) => group.entries));

  onMount(() => {
    search?.focus();
  });

  function move(delta: number) {
    if (flat.length === 0) {
      return;
    }
    highlighted = (highlighted + delta + flat.length) % flat.length;
  }

  function run(entry: CommandPaletteEntry | undefined) {
    if (!entry) {
      return;
    }
    if (!entry.enabled) {
      return;
    }
    onrun?.(entry);
  }

  function keydown(event: KeyboardEvent) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "Enter":
        event.preventDefault();
        run(flat[highlighted]);
        break;
      case "Escape":
        event.preventDefault();
        onclose?.();
        break;
    }
  }
</script>

<div
  class="palette-backdrop"
  role="presentation"
  onmousedown={(event) => {
    if (event.target === event.currentTarget) {
      onclose?.();
    }
  }}
>
  <div
    class="palette"
    role="dialog"
    aria-modal="true"
    aria-label="Command palette"
    tabindex="-1"
    use:focusTrap
    onkeydown={keydown}
  >
    <div class="palette__field">
      <input
        bind:this={search}
        bind:value={query}
        oninput={() => (highlighted = 0)}
        placeholder="Search servers, favorites, tabs, and actions"
        aria-label="Search commands"
        autocomplete="off"
        spellcheck="false"
      />
    </div>
    {#if flat.length === 0}
      <p class="palette__empty">No matching commands. Keep typing or press Escape.</p>
    {:else}
      <div class="palette__list">
        {#each groups as group (group.category)}
          <div class="palette__group" role="presentation">{group.category}</div>
          {#each group.entries as entry (entry.id)}
            {@const index = flat.indexOf(entry)}
            <button
              type="button"
              class="palette__item"
              class:is-hot={index === highlighted}
              class:is-disabled={!entry.enabled}
              aria-disabled={!entry.enabled}
              onmouseenter={() => (highlighted = index)}
              onclick={() => run(entry)}
            >
              <span class="palette__item-label">{entry.label}</span>
              {#if entry.subtitle}
                <span class="palette__item-sub">{entry.subtitle}</span>
              {/if}
              {#if !entry.enabled && entry.disabledReason}
                <span class="palette__item-reason">{entry.disabledReason}</span>
              {/if}
            </button>
          {/each}
        {/each}
      </div>
    {/if}
    <footer class="palette__hints">
      <span class="hint"><Kbd shortcut={{ key: "ArrowDown" }} /> navigate</span>
      <span class="hint"><Kbd shortcut={{ key: "Enter" }} /> run</span>
      <span class="hint"><Kbd shortcut={{ key: "Escape" }} /> close</span>
    </footer>
  </div>
</div>

<style>
  .palette-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-dialog);
    background: var(--surface-scrim);
  }
  .palette {
    position: fixed;
    z-index: calc(var(--z-dialog) + 2);
    top: 12%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    width: 560px;
    max-width: calc(100vw - 32px);
    overflow: hidden;
    border: 1px solid var(--border-default);
    border-radius: var(--radius-lg);
    background: var(--surface-overlay);
    box-shadow: var(--shadow-dialog);
    animation: palette-in var(--dur-2) var(--ease-out);
  }

  @keyframes palette-in {
    from {
      opacity: 0;
      transform: translate(-50%, -4px);
    }
  }
  .palette__field {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    height: 44px;
    padding: 0 var(--space-12);
    border-bottom: 1px solid var(--border-default);
  }
  .palette__field:focus-within {
    outline: 2px solid var(--focus-ring);
    outline-offset: -2px;
  }

  .palette__field input {
    flex: 1 1 auto;
    border: 0;
    outline: 0;
    background: none;
    font: inherit;
    font-size: var(--text-md);
    color: var(--text-primary);
  }
  .palette__field input::placeholder {
    color: var(--text-tertiary);
  }
  .palette__list {
    max-height: 340px;
    overflow-y: auto;
    padding: var(--space-4);
    scrollbar-width: thin;
    scrollbar-color: var(--scrollbar-thumb) transparent;
  }
  .palette__group {
    padding: var(--space-6) var(--space-8) var(--space-2);
    font-size: var(--text-2xs);
    font-weight: var(--weight-semibold);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
    color: var(--text-tertiary);
  }
  .palette__item {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    width: 100%;
    height: 30px;
    padding: 0 var(--space-8);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--text-primary);
    font: inherit;
    font-size: var(--text-sm);
    text-align: left;
  }
  .palette__item-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .palette__item-sub {
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  .palette__item-reason {
    font-size: var(--text-2xs);
    color: var(--warning-text);
    white-space: nowrap;
  }
  .palette__item.is-hot {
    background: var(--accent-soft);
    color: var(--accent-text);
  }
  .palette__item.is-hot .palette__item-sub,
  .palette__item.is-hot .palette__item-reason {
    color: var(--accent-text);
  }
  .palette__item.is-disabled {
    color: var(--text-tertiary);
  }
  .palette__empty {
    padding: var(--space-24);
    text-align: center;
    font-size: var(--text-sm);
    color: var(--text-tertiary);
  }
  .palette__hints {
    display: flex;
    gap: var(--space-12);
    padding: var(--space-8) var(--space-12);
    border-top: 1px solid var(--border-default);
  }
  .hint {
    display: inline-flex;
    align-items: center;
    gap: var(--space-4);
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
  }
</style>
