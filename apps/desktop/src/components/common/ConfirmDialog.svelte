<script lang="ts">
  import Button from "./Button.svelte";

  let {
    title,
    message,
    detail = null,
    confirmLabel = "Confirm",
    tone = "default",
    onconfirm,
    oncancel
  }: {
    title: string;
    message: string;
    detail?: string | null;
    confirmLabel?: string;
    tone?: "default" | "danger";
    onconfirm: () => void;
    oncancel: () => void;
  } = $props();

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      oncancel();
    }
  }
</script>

<svelte:window {onkeydown} />

<div
  class="confirm"
  role="alertdialog"
  aria-modal="true"
  aria-labelledby="confirm-title"
  aria-describedby="confirm-message"
  data-tone={tone}
>
  <h2 id="confirm-title">
    {#if tone === "danger"}
      <span class="mark" aria-hidden="true"></span>
    {/if}
    {title}
  </h2>
  <p id="confirm-message">{message}</p>
  {#if detail}
    <p class="detail">{detail}</p>
  {/if}
  <div class="actions">
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant={tone === "danger" ? "danger" : "primary"} onclick={onconfirm}>
      {confirmLabel}
    </Button>
  </div>
</div>

<style>
  .confirm {
    display: grid;
    gap: var(--space-8);
    width: min(26rem, 84vw);
  }
  h2 {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    margin: 0;
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
    color: var(--text-primary);
  }
  .mark {
    width: 8px;
    height: 8px;
    border-radius: var(--radius-full);
    background: var(--danger-mark);
  }
  p {
    margin: 0;
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
    color: var(--text-secondary);
  }
  .detail {
    color: var(--text-tertiary);
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-8);
  }
</style>
