<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../common/Icon.svelte";
  import type { IconName } from "../common/icon-paths";

  let {
    tag,
    icon,
    title,
    count,
    children,
    actions
  }: {
    tag: string;
    icon?: IconName;
    title?: string;
    count?: string;
    children?: Snippet;
    actions?: Snippet;
  } = $props();
</script>

<div class="pane__ident">
  <span class="pane__tag">{tag}</span>
  {#if icon}
    <Icon name={icon} size={14} muted />
  {/if}
  {#if title}
    <span class="pane__title">{title}</span>
  {/if}
  {#if count}
    <span class="pane__count">{count}</span>
  {/if}
  {#if children}{@render children()}{/if}
  <div class="pane__actions">
    {#if actions}{@render actions()}{/if}
  </div>
</div>

<style>
  .pane__ident {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    height: var(--h-pane-ident);
    padding: 0 var(--space-8) 0 var(--space-10);
    min-width: 0;
  }
  .pane__tag {
    flex: none;
    font-size: var(--text-2xs);
    font-weight: var(--weight-semibold);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
    color: var(--text-tertiary);
  }
  .pane__title {
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pane__count {
    flex: none;
    font-size: var(--text-xs);
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  .pane__actions {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: var(--space-4);
    flex: none;
  }
</style>
