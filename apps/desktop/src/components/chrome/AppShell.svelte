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

  /**
   * The collapsed dock is clipped, not unmounted, so it still needs to leave the
   * tab order and the accessibility tree.
   */
  function inertWhen(node: HTMLElement, inert: boolean) {
    const apply = (on: boolean) => {
      if (on) {
        node.setAttribute("inert", "");
      } else {
        node.removeAttribute("inert");
      }
    };
    apply(inert);
    return { update: apply };
  }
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
  {#if dock}
    <div
      class="shell__area shell__area--dock"
      class:is-open={dockOpen}
      use:inertWhen={!dockOpen}
      data-open={dockOpen}
    >
      {@render dock()}
    </div>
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
    overflow: hidden;
    max-height: 0;
    transition: max-height var(--dur-3) var(--ease-out);
  }

  /* The dock keeps its own `min(216px, 24vh)` cap, so the shell animates to
     exactly that bound and the panes give the space back at the same rate. */
  .shell__area--dock.is-open {
    max-height: min(216px, 24vh);
  }
  .shell__area--statusbar {
    grid-area: statusbar;
  }

  @media (prefers-reduced-motion: reduce) {
    .shell__area--dock {
      transition: none;
    }
  }
</style>
