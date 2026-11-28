<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    variant = "quiet",
    size = "md",
    block = false,
    disabled = false,
    type = "button",
    form,
    title,
    ariaLabel,
    onclick,
    children
  }: {
    variant?: "primary" | "quiet" | "danger";
    size?: "md" | "sm";
    block?: boolean;
    disabled?: boolean;
    type?: "button" | "submit";
    /** Id of a form the button submits, for actions rendered outside it. */
    form?: string;
    title?: string;
    /** Accessible name when the visible text is not enough on its own. */
    ariaLabel?: string;
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  } = $props();
</script>

<button
  class="btn"
  class:btn--primary={variant === "primary"}
  class:btn--quiet={variant === "quiet"}
  class:btn--danger={variant === "danger"}
  class:btn--sm={size === "sm"}
  class:btn--block={block}
  {type}
  {form}
  {disabled}
  {title}
  aria-label={ariaLabel}
  onclick={(event) => onclick?.(event)}
>
  {@render children()}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-6);
    height: 28px;
    padding: 0 11px;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    color: var(--text-primary);
    white-space: nowrap;
    transition:
      background var(--dur-1) var(--ease-out),
      color var(--dur-1) var(--ease-out);
  }

  .btn:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  .btn--sm {
    height: 24px;
    padding: 0 8px;
    font-size: var(--text-xs);
  }

  .btn--block {
    width: 100%;
  }

  .btn :global(.ico) {
    width: 14px;
    height: 14px;
  }

  .btn--primary {
    background: var(--accent);
    color: var(--text-on-accent);
    border-color: color-mix(in srgb, var(--accent) 70%, black);
  }

  .btn--primary:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  .btn--quiet {
    color: var(--text-secondary);
    border-color: var(--border-default);
    background: var(--surface-base);
  }

  .btn--quiet:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .btn--danger {
    background: var(--danger-mark);
    color: var(--text-on-accent);
    border-color: color-mix(in srgb, var(--danger-mark) 70%, black);
  }

  .btn--danger:hover:not(:disabled) {
    filter: brightness(0.94);
  }

  .btn:disabled {
    opacity: 0.5;
  }
</style>
