<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    title = "Thriftp",
    state = "disconnected",
    statusLabel,
    actions
  }: {
    title?: string;
    state?: "disconnected" | "connecting" | "connected" | "error";
    statusLabel?: string;
    actions?: Snippet;
  } = $props();
</script>

<header class="titlebar">
  <div class="titlebar__lead">
    <span class="wordmark">Thriftp</span>
  </div>
  <div class="titlebar__center">
    <span
      class="dot"
      class:dot--busy={state === "connecting"}
      class:dot--on={state === "connected"}
      class:dot--error={state === "error"}
      aria-hidden="true"
    ></span>
    <span class="titlebar__title">{title}</span>
    {#if statusLabel}
      <span class="visually-hidden">{statusLabel}</span>
    {/if}
  </div>
  <div class="titlebar__trail">
    {#if actions}{@render actions()}{/if}
  </div>
</header>

<style>
  .titlebar {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: var(--space-8);
    height: var(--h-titlebar);
    padding: 0 10px 0 14px;
    background: var(--surface-sunken);
    border-bottom: 1px solid var(--border-default);
  }
  .titlebar__lead,
  .titlebar__trail {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    min-width: 0;
  }
  .titlebar__trail {
    justify-content: flex-end;
  }
  .titlebar__center {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    min-width: 0;
  }
  .wordmark {
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
    letter-spacing: var(--tracking-tight);
    color: var(--text-secondary);
  }
  .titlebar__title {
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: var(--radius-full);
    background: var(--text-tertiary);
  }
  .dot--on {
    background: var(--success-mark);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--success-mark) 18%, transparent);
  }
  .dot--busy {
    background: var(--accent);
  }
  .dot--error {
    background: var(--danger-mark);
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
