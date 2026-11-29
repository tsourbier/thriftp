<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "./Icon.svelte";
  import Kbd from "./Kbd.svelte";
  import { createMenuNavigator } from "../../lib/accessibility/menu";
  import type { MenuEntry, MenuItem } from "./menu-types";

  let {
    label,
    entries,
    align = "end",
    floating = null,
    onselect,
    onclose
  }: {
    /** Accessible name for the menu. */
    label: string;
    entries: MenuEntry[];
    /** Anchored menus hang from their trigger; `start` left-aligns them. */
    align?: "start" | "end";
    /** Pointer position for a context menu; it is clamped inside the viewport. */
    floating?: { x: number; y: number } | null;
    onselect: (item: MenuItem) => void;
    onclose: () => void;
  } = $props();

  let panel = $state<HTMLDivElement | null>(null);
  let left = $state(0);
  let top = $state(0);
  const navigator = createMenuNavigator(
    () => panel,
    () => onclose()
  );

  onMount(() => {
    navigator.focusFirst();
    if (!floating || !panel) {
      return;
    }
    const rect = panel.getBoundingClientRect();
    left = Math.min(
      Math.max(floating.x, 8),
      Math.max(8, window.innerWidth - rect.width - 8)
    );
    top = Math.min(
      Math.max(floating.y, 8),
      Math.max(8, window.innerHeight - rect.height - 8)
    );
  });

  function choose(item: MenuItem): void {
    if (item.disabled) {
      return;
    }
    onselect(item);
  }
</script>

<div
  class="menu"
  class:menu--start={!floating && align === "start"}
  class:menu--floating={Boolean(floating)}
  role="menu"
  aria-label={label}
  tabindex="-1"
  bind:this={panel}
  style:left={floating ? `${left}px` : undefined}
  style:top={floating ? `${top}px` : undefined}
  onkeydown={(event) => navigator.keydown(event)}
>
  {#each entries as entry, index (index)}
    {#if entry.kind === "group"}
      <p class="menu__group">{entry.label}</p>
    {:else if entry.kind === "separator"}
      <div class="menu__sep" role="separator"></div>
    {:else if entry.kind === "note"}
      <p class="menu__note">{entry.text}</p>
    {:else}
      <button
        type="button"
        class="menu__item"
        class:menu__item--danger={entry.item.danger}
        class:menu__item--current={entry.item.current}
        role={entry.item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
        aria-checked={entry.item.checked}
        aria-current={entry.item.current ? "true" : undefined}
        disabled={entry.item.disabled}
        aria-disabled={entry.item.disabled ? "true" : undefined}
        data-menu-id={entry.item.id}
        onclick={() => choose(entry.item)}
      >
        {#if entry.item.icon}
          <span class="menu__icon" aria-hidden="true">
            <Icon name={entry.item.icon} size={14} muted />
          </span>
        {/if}
        {#if entry.item.checked}
          <span class="menu__check" aria-hidden="true">
            <Icon name="check" size={13} />
          </span>
        {/if}
        <span class="menu__label">{entry.item.label}</span>
        {#if entry.item.detail}
          <span class="menu__detail">{entry.item.detail}</span>
        {/if}
        {#if entry.item.shortcut}
          <Kbd shortcut={entry.item.shortcut} />
        {/if}
      </button>
    {/if}
  {/each}
</div>

<style>
  .menu {
    position: absolute;
    top: calc(100% + var(--space-4));
    right: 0;
    z-index: var(--z-menu);
    display: flex;
    flex-direction: column;
    min-width: 232px;
    padding: var(--space-4);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-md);
    background: var(--surface-overlay);
    box-shadow: var(--shadow-menu);
    animation: menu-in var(--dur-1) var(--ease-out);
  }

  /* Menus fade in at 90 ms and never move: the design system allows no
     second spring, and a fade collapses cleanly to nothing for reduced
     motion. */
  @keyframes menu-in {
    from {
      opacity: 0;
    }
  }

  .menu--start {
    right: auto;
    left: 0;
  }

  .menu--floating {
    position: fixed;
    top: 0;
    left: 0;
    z-index: calc(var(--z-dialog) + 2);
    min-width: 208px;
  }

  .menu__group {
    margin: var(--space-4) var(--space-6) var(--space-2);
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
    font-weight: var(--weight-medium);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
  }

  .menu__note {
    margin: 0;
    padding: var(--space-2) var(--space-6) var(--space-4);
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
  }

  .menu__item {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    width: 100%;
    height: 26px;
    padding: 0 7px;
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    font-size: var(--text-sm);
    text-align: left;
    cursor: default;
  }

  .menu__item:hover,
  .menu__item:focus-visible {
    background: var(--accent-soft);
    color: var(--accent-text);
  }

  .menu__item[disabled] {
    color: var(--text-tertiary);
  }

  .menu__item--current {
    font-weight: var(--weight-medium);
  }

  .menu__item--danger:hover,
  .menu__item--danger:focus-visible {
    background: var(--danger-bg);
    color: var(--danger-text);
  }

  .menu__icon,
  .menu__check {
    display: inline-flex;
    flex: none;
  }

  .menu__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .menu__detail {
    flex: none;
    max-width: 50%;
    overflow: hidden;
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .menu__sep {
    height: 1px;
    margin: var(--space-4) 0;
    background: var(--border-subtle);
  }
</style>
