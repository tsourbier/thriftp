<script lang="ts">
  import { onMount } from "svelte";
  import MenuPanel from "./MenuPanel.svelte";
  import { dismissOnOutside } from "../../lib/accessibility/dismiss";
  import type { MenuEntry, MenuItem } from "./menu-types";

  let {
    label,
    x,
    y,
    entries,
    onselect,
    onclose
  }: {
    /** Accessible name for the menu, such as the row it was opened on. */
    label: string;
    /** Pointer position in client coordinates. */
    x: number;
    y: number;
    entries: MenuEntry[];
    onselect: (item: MenuItem) => void;
    /** Closes the menu; the opener restores focus to the row it came from. */
    onclose: () => void;
  } = $props();

  let panel = $state<HTMLDivElement | null>(null);

  // Captured during setup: by the time `onMount` runs the panel has already
  // taken focus, so the opener would be lost.
  const restore = document.activeElement as HTMLElement | null;

  onMount(() => () => restore?.focus?.());

  $effect(() => {
    const host = panel;
    return dismissOnOutside(host, () => onclose());
  });
</script>

<div bind:this={panel} class="context-menu">
  <MenuPanel {label} {entries} floating={{ x, y }} {onselect} onclose={() => onclose()} />
</div>

<style>
  .context-menu {
    display: contents;
  }
</style>
