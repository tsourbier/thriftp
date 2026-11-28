<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../common/Icon.svelte";
  import type { IconName } from "../common/icon-paths";

  let {
    tone = "warning",
    icon = "alert",
    label,
    role = "status",
    actions,
    children
  }: {
    tone?: "warning" | "danger" | "info";
    icon?: IconName;
    /** Names the condition in words, so the tone is never colour-only. */
    label: string;
    role?: "status" | "alert" | null;
    actions?: Snippet;
    children: Snippet;
  } = $props();
</script>

<div class="pane__banner" data-tone={tone} {role}>
  <Icon name={icon} size={14} />
  <p class="pane__banner-text">
    <span class="pane__banner-label">{label}</span>
    {@render children()}
  </p>
  {#if actions}
    <div class="pane__banner-actions">{@render actions()}</div>
  {/if}
</div>

<style>
  .pane__banner {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    padding: 7px var(--space-10);
    font-size: var(--text-sm);
    border-bottom: 1px solid var(--warning-border);
    color: var(--warning-text);
    background: var(--warning-bg);
  }
  .pane__banner[data-tone="danger"] {
    color: var(--danger-text);
    background: var(--danger-bg);
    border-bottom-color: var(--danger-mark);
  }
  .pane__banner[data-tone="info"] {
    color: var(--accent-text);
    background: var(--accent-soft);
    border-bottom-color: transparent;
  }
  .pane__banner-text {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    gap: var(--space-6);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pane__banner-label {
    flex: none;
    font-weight: var(--weight-semibold);
  }
  .pane__banner-actions {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--space-6);
  }
</style>
