<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    label,
    role = "dialog",
    align = "end",
    trigger,
    children
  }: {
    /** Accessible name for the panel. */
    label: string;
    role?: "dialog" | "menu";
    align?: "start" | "end";
    trigger: Snippet<[{ open: boolean; toggle: () => void }]>;
    children: Snippet<[{ close: () => void }]>;
  } = $props();

  let open = $state(false);
  let anchor = $state<HTMLDivElement | null>(null);

  function close(): void {
    open = false;
  }

  $effect(() => {
    if (!open) {
      return;
    }
    const dismiss = (event: PointerEvent) => {
      if (anchor?.contains(event.target as Node)) {
        return;
      }
      close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      event.stopPropagation();
      close();
    };
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", escape);
    };
  });
</script>

<div class="popover" bind:this={anchor}>
  {@render trigger({ open, toggle: () => (open = !open) })}
  {#if open}
    <div
      class="popover__panel"
      class:popover__panel--start={align === "start"}
      {role}
      aria-label={label}
    >
      {@render children({ close })}
    </div>
  {/if}
</div>

<style>
  .popover {
    position: relative;
    display: inline-flex;
  }

  .popover__panel {
    position: absolute;
    top: calc(100% + var(--space-4));
    right: 0;
    z-index: 20;
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
    min-width: 190px;
    padding: var(--space-8);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-md);
    background: var(--surface-raised);
    box-shadow: var(--shadow-menu);
  }

  .popover__panel--start {
    right: auto;
    left: 0;
  }
</style>
