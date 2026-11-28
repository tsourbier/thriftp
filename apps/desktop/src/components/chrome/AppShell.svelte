<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    titlebar,
    tabs,
    toolbar,
    banner,
    panes,
    dock,
    dockOpen = false,
    statusbar
  }: {
    titlebar: Snippet;
    tabs?: Snippet;
    toolbar?: Snippet;
    banner?: Snippet;
    panes: Snippet;
    dock?: Snippet;
    dockOpen?: boolean;
    statusbar?: Snippet;
  } = $props();
</script>

<div class="shell">
  <div class="shell__area shell__area--titlebar">{@render titlebar()}</div>
  {#if tabs}
    <div class="shell__area shell__area--tabs">{@render tabs()}</div>
  {/if}
  {#if toolbar}
    <div class="shell__area shell__area--toolbar">{@render toolbar()}</div>
  {/if}
  {#if banner}
    <div class="shell__area shell__area--banner">{@render banner()}</div>
  {/if}
  <div class="shell__area shell__area--panes">{@render panes()}</div>
  {#if dockOpen && dock}
    <div class="shell__area shell__area--dock">{@render dock()}</div>
  {/if}
  {#if statusbar}
    <div class="shell__area shell__area--statusbar">{@render statusbar()}</div>
  {/if}
</div>

<style>
  .shell {
    display: grid;
    grid-template-areas:
      "titlebar"
      "tabs"
      "toolbar"
      "banner"
      "panes"
      "dock"
      "statusbar";
    grid-template-rows: auto auto auto auto minmax(0, 1fr) auto auto;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    background: var(--surface-base);
    color: var(--text-primary);
  }
  .shell__area {
    min-width: 0;
  }
  .shell__area--titlebar {
    grid-area: titlebar;
  }
  .shell__area--tabs {
    grid-area: tabs;
  }
  .shell__area--toolbar {
    grid-area: toolbar;
  }
  .shell__area--banner {
    grid-area: banner;
  }
  .shell__area--panes {
    grid-area: panes;
    display: flex;
    min-height: 0;
    overflow: hidden;
  }
  .shell__area--dock {
    grid-area: dock;
  }
  .shell__area--statusbar {
    grid-area: statusbar;
  }
</style>
