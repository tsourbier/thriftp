<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    label,
    active = false,
    ident,
    path,
    footer,
    onactivate,
    ondragover,
    ondrop,
    children
  }: {
    label: string;
    active?: boolean;
    ident: Snippet;
    path?: Snippet;
    footer?: Snippet;
    onactivate?: () => void;
    ondragover?: (event: DragEvent) => void;
    ondrop?: (event: DragEvent) => void;
    children: Snippet;
  } = $props();
</script>

<section
  class="pane"
  class:is-active={active}
  aria-label={label}
  onfocusin={onactivate}
  onpointerdown={onactivate}
  {ondragover}
  {ondrop}
>
  <div class="pane__head">
    {@render ident()}
    {#if path}
      <div class="pane__path">{@render path()}</div>
    {/if}
  </div>
  <div class="pane__body">{@render children()}</div>
  {#if footer}
    <div class="pane__foot">{@render footer()}</div>
  {/if}
</section>

<style>
  .pane {
    /* One grid for the column header and every row, so the two never drift. */
    --pane-grid: var(--col-icon) minmax(0, 1fr) var(--col-size) var(--col-date)
      var(--col-meta);
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    position: relative;
    background: var(--surface-base);
  }
  @media (max-width: 900px) {
    .pane {
      --col-size: 64px;
      --col-date: 0px;
      --col-meta: 84px;
    }
  }
  .pane__head {
    flex: none;
    border-bottom: 1px solid var(--border-subtle);
  }
  .pane.is-active .pane__head {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .pane__path {
    display: flex;
    align-items: center;
    min-width: 0;
    height: var(--h-pane-path);
    padding: 0 var(--space-8) 0 var(--space-6);
    background: var(--surface-sunken);
    border-top: 1px solid var(--border-subtle);
  }
  .pane__body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }
  .pane__foot {
    flex: none;
    border-top: 1px solid var(--border-subtle);
    background: var(--surface-base);
  }
</style>
