<script lang="ts">
  import type { Snippet } from "svelte";
  import MenuPanel from "./MenuPanel.svelte";
  import { dismissOnOutside } from "../../lib/accessibility/dismiss";
  import type { MenuEntry, MenuItem } from "./menu-types";

  let {
    label,
    align = "end",
    entries,
    trigger
  }: {
    /** Accessible name for the menu. */
    label: string;
    align?: "start" | "end";
    entries: MenuEntry[];
    trigger: Snippet<[{ open: boolean; toggle: () => void }]>;
  } = $props();

  let open = $state(false);
  let anchor = $state<HTMLDivElement | null>(null);
  let triggerHost = $state<HTMLSpanElement | null>(null);

  function close(): void {
    if (!open) {
      return;
    }
    open = false;
    triggerHost?.querySelector<HTMLElement>("button, a, [tabindex]")?.focus();
  }

  function select(item: MenuItem): void {
    close();
    item.onselect?.();
  }

  $effect(() => {
    if (!open) {
      return;
    }
    return dismissOnOutside(anchor, close);
  });
</script>

<div class="menu-anchor" bind:this={anchor}>
  <span class="menu__trigger" bind:this={triggerHost}>
    {@render trigger({ open, toggle: () => (open = !open) })}
  </span>
  {#if open}
    <MenuPanel {label} {align} {entries} onselect={select} onclose={close} />
  {/if}
</div>

<style>
  .menu-anchor {
    position: relative;
    display: inline-flex;
  }

  .menu__trigger {
    display: inline-flex;
  }
</style>
