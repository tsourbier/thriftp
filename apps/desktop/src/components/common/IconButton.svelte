<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icon-paths";

  let {
    icon,
    label,
    variant = "quiet",
    size = "md",
    disabled = false,
    pressed,
    onclick
  }: {
    icon: IconName;
    /** Icon-only controls must carry an accessible name. */
    label: string;
    variant?: "plain" | "quiet";
    size?: "md" | "sm";
    disabled?: boolean;
    pressed?: boolean;
    onclick?: (event: MouseEvent) => void;
  } = $props();
</script>

<button
  class="icon-button"
  class:icon-button--quiet={variant === "quiet"}
  class:icon-button--sm={size === "sm"}
  type="button"
  aria-label={label}
  title={label}
  aria-pressed={pressed}
  {disabled}
  onclick={(event) => onclick?.(event)}
>
  <Icon name={icon} size={size === "sm" ? 13 : 15} />
</button>

<style>
  .icon-button {
    display: inline-grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    color: var(--text-secondary);
    transition:
      background var(--dur-1) var(--ease-out),
      color var(--dur-1) var(--ease-out);
  }

  .icon-button--sm {
    width: 22px;
    height: 22px;
  }

  .icon-button:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .icon-button[aria-pressed="true"] {
    background: var(--accent-soft);
    color: var(--accent-text);
  }

  .icon-button:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  .icon-button:disabled {
    color: var(--text-disabled);
  }
</style>
