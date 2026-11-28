<script lang="ts">
  import { untrack } from "svelte";
  import {
    navigationTarget,
    overflowSegments,
    segmentsForPath
  } from "../../lib/browser/breadcrumbs";

  let {
    path,
    hasLocation = true,
    onnavigate
  }: {
    path: string;
    hasLocation?: boolean;
    onnavigate?: (path: string) => void;
  } = $props();

  let editing = $state(false);
  // eslint-disable-next-line svelte/prefer-writable-derived
  let draft = $state(untrack(() => path));
  let input: HTMLInputElement | null = $state(null);

  const segments = $derived(segmentsForPath(path));
  const shown = $derived(overflowSegments(segments, 5));

  $effect(() => {
    draft = path;
  });

  $effect(() => {
    if (editing) {
      input?.focus();
      input?.select();
    }
  });

  function startEditing() {
    draft = path;
    editing = true;
  }

  function submit() {
    const target = draft.trim();
    if (target) {
      onnavigate?.(target);
    }
    editing = false;
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") {
      draft = path;
      editing = false;
    }
  }

  function globalKeydown(event: KeyboardEvent) {
    if (
      hasLocation &&
      (event.metaKey || event.ctrlKey) &&
      event.key.toLowerCase() === "l"
    ) {
      event.preventDefault();
      startEditing();
    }
  }
</script>

<svelte:window onkeydown={globalKeydown} />

{#if hasLocation}
  <nav class="crumbs" aria-label="Current path">
    {#if editing}
      <input
        bind:this={input}
        bind:value={draft}
        onkeydown={keydown}
        onblur={() => (editing = false)}
        aria-label="Edit current path"
        autocomplete="off"
        spellcheck="false"
      />
      <button class="crumb" type="button" onclick={submit}>Go</button>
      <button class="crumb" type="button" onclick={() => (editing = false)}>Cancel</button
      >
    {:else}
      {#each shown.visible as segment, index (segment.path)}
        {#if index > 0}
          <span class="crumb-sep" aria-hidden="true">/</span>
        {/if}
        {#if index === 1 && shown.overflow.length > 0}
          <details class="overflow">
            <summary class="crumb" aria-label="Show hidden path segments">…</summary>
            <div class="overflow-menu">
              {#each shown.overflow as hidden (hidden.path)}
                <button
                  type="button"
                  onclick={() =>
                    onnavigate?.(
                      navigationTarget(segments, segments.indexOf(hidden)) ?? hidden.path
                    )}
                >
                  {hidden.label}
                </button>
              {/each}
            </div>
          </details>
          <span class="crumb-sep" aria-hidden="true">/</span>
        {/if}
        <button
          type="button"
          class="crumb"
          class:is-current={segment.isCurrent}
          aria-current={segment.isCurrent ? "location" : undefined}
          aria-label={segment.fullPath}
          title={segment.fullPath}
          onclick={() =>
            segment.isCurrent ? startEditing() : onnavigate?.(segment.path)}
        >
          {segment.label}
        </button>
      {/each}
    {/if}
  </nav>
{/if}

<style>
  .crumbs {
    display: flex;
    align-items: center;
    gap: 1px;
    min-width: 0;
    flex: 1 1 auto;
    overflow: hidden;
  }
  .crumb {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 5px;
    border-radius: var(--radius-sm);
    font-size: var(--text-sm);
    color: var(--text-secondary);
    white-space: nowrap;
    max-width: 12rem;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .crumb:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .crumb.is-current {
    color: var(--text-primary);
    font-weight: var(--weight-medium);
  }
  .crumb-sep {
    flex: none;
    color: var(--text-tertiary);
    font-size: var(--text-sm);
    opacity: 0.7;
  }
  input {
    flex: 1;
    min-width: 8rem;
    height: 22px;
    padding: 0 var(--space-6);
    font: inherit;
    font-size: var(--text-sm);
    color: var(--text-primary);
    background: var(--surface-base);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
  }
  input:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: -1px;
  }
  .overflow {
    position: relative;
    flex: none;
  }
  summary {
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  .overflow-menu {
    position: absolute;
    z-index: 10;
    top: 24px;
    left: 0;
    display: grid;
    min-width: 10rem;
    padding: var(--space-4);
    background: var(--surface-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-menu);
  }
  .overflow-menu button {
    text-align: left;
    font: inherit;
    font-size: var(--text-xs);
    padding: var(--space-4) var(--space-6);
    border-radius: var(--radius-xs);
    color: var(--text-primary);
  }
  .overflow-menu button:hover {
    background: var(--surface-hover);
  }
</style>
