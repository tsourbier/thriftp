<script lang="ts">
  import type { Snippet } from "svelte";
  import { focusTrap } from "../../lib/accessibility/focus";

  let {
    title,
    wide = false,
    size = "default",
    role = "dialog",
    dismissable = true,
    oncancel,
    footer,
    children
  }: {
    title: string;
    /** Kept for call sites that predate `size`. */
    wide?: boolean;
    /** `panel` is the wide surface for inspectors, previews and the editor. */
    size?: "default" | "wide" | "panel";
    /** Security prompts that demand a decision use `alertdialog`. */
    role?: "dialog" | "alertdialog";
    /** A blocking dialog ignores Escape until the user acts on it. */
    dismissable?: boolean;
    oncancel?: () => void;
    footer?: Snippet;
    children: Snippet;
  } = $props();

  const titleId = $props.id();

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !dismissable) {
      return;
    }
    event.stopPropagation();
    oncancel?.();
  }
</script>

<div class="scrim" aria-hidden="true"></div>

<div
  class="dialog"
  class:dialog--wide={wide || size === "wide"}
  class:dialog--panel={size === "panel"}
  {role}
  aria-modal="true"
  aria-labelledby={titleId}
  tabindex="-1"
  use:focusTrap
  {onkeydown}
>
  <h2 class="dialog__title" id={titleId}>{title}</h2>
  <div class="dialog__body">
    {@render children()}
  </div>
  {#if footer}
    <div class="dialog__actions">
      {@render footer()}
    </div>
  {/if}
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: var(--z-dialog);
    background: var(--surface-scrim);
  }

  .dialog {
    position: fixed;
    z-index: calc(var(--z-dialog) + 1);
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 420px;
    max-width: calc(100vw - 40px);
    max-height: calc(100vh - 40px);
    overflow: auto;
    padding: var(--space-20);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-lg);
    background: var(--surface-overlay);
    box-shadow: var(--shadow-dialog);
    animation: dialog-in var(--dur-2) var(--ease-out);
  }

  .scrim {
    animation: scrim-in var(--dur-2) var(--ease-out);
  }

  /* Overlays arrive with a short decelerate and nothing else. */
  @keyframes dialog-in {
    from {
      opacity: 0;
      transform: translate(-50%, calc(-50% + 4px));
    }
    to {
      opacity: 1;
      transform: translate(-50%, -50%);
    }
  }

  @keyframes scrim-in {
    from {
      opacity: 0;
    }
  }

  .dialog--wide {
    width: 520px;
  }

  .dialog--panel {
    width: min(760px, calc(100vw - 40px));
  }

  .dialog__title {
    margin: 0 0 var(--space-8);
    font-size: var(--text-lg);
    font-weight: var(--weight-semibold);
    letter-spacing: var(--tracking-tight);
    color: var(--text-primary);
  }

  .dialog__body {
    margin: 0 0 var(--space-16);
    font-size: var(--text-base);
    color: var(--text-secondary);
    line-height: var(--leading-normal);
  }

  .dialog__body :global(strong) {
    color: var(--text-primary);
    font-weight: var(--weight-medium);
  }

  .dialog__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-8);
  }

  .dialog__actions :global(.dialog__push) {
    margin-right: auto;
  }

  .dialog__body :global(p) {
    margin: 0 0 var(--space-10);
  }

  .dialog__body :global(p:last-child) {
    margin-bottom: 0;
  }

  .dialog__body :global(code) {
    font-family: var(--font-mono);
  }

  :global(.dialog__note),
  :global(.dialog__notice) {
    display: flex;
    align-items: flex-start;
    gap: var(--space-8);
    margin: 0 0 var(--space-16);
    padding: var(--space-8) var(--space-10);
    border-radius: var(--radius-sm);
    font-size: var(--text-xs);
  }

  :global(.dialog__note) {
    background: var(--warning-bg);
    color: var(--warning-text);
  }

  :global(.dialog__notice) {
    background: var(--danger-bg);
    color: var(--danger-text);
  }

  :global(.dialog__note .ico),
  :global(.dialog__notice .ico) {
    margin-top: 2px;
  }

  :global(.dialog__compare) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-10);
    margin-bottom: var(--space-16);
  }

  :global(.dialog__side) {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: var(--space-10);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
  }

  :global(.dialog__side-role) {
    font-size: var(--text-2xs);
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
    color: var(--text-tertiary);
  }

  :global(.dialog__side-name) {
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    color: var(--text-primary);
    overflow-wrap: anywhere;
  }
</style>
