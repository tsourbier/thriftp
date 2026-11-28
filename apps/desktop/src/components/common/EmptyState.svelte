<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icon-paths";

  let {
    icon,
    title,
    detail,
    children
  }: {
    icon: IconName;
    title: string;
    detail?: string;
    children?: Snippet;
  } = $props();
</script>

<div class="empty-state">
  <Icon name={icon} size={22} muted />
  <p class="empty-state__title">{title}</p>
  {#if detail}
    <p class="empty-state__detail">{detail}</p>
  {/if}
  {#if children}
    <div class="empty-state__actions">{@render children()}</div>
  {/if}
</div>

<style>
  .empty-state {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-6);
    min-height: 0;
    padding: var(--space-24);
    text-align: center;
  }

  .empty-state__title {
    margin: 0;
    font-size: var(--text-base);
    font-weight: var(--weight-medium);
    color: var(--text-secondary);
  }

  .empty-state__detail {
    margin: 0;
    max-width: 36ch;
    font-size: var(--text-xs);
    line-height: var(--leading-normal);
    color: var(--text-tertiary);
  }

  .empty-state__actions {
    display: flex;
    gap: var(--space-8);
    margin-top: var(--space-6);
  }
</style>
