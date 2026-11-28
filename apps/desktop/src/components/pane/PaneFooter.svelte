<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    status,
    meta,
    children
  }: {
    status?: string;
    meta?: string;
    children?: Snippet;
  } = $props();
</script>

<div class="pane__foot">
  {#if status}<span class="pane__foot-status">{status}</span>{/if}
  {#if children}{@render children()}{/if}
  {#if meta}<span class="pane__foot-meta">{meta}</span>{/if}
</div>

<style>
  .pane__foot {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    height: var(--h-pane-footer);
    padding: 0 var(--space-10);
    font-size: var(--text-xs);
    color: var(--text-secondary);
    min-width: 0;
  }
  .pane__foot-status {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pane__foot-meta {
    margin-left: auto;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
</style>
