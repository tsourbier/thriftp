<script lang="ts">
  import Button from "./Button.svelte";
  import Dialog from "./Dialog.svelte";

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
</script>

<Dialog {title} role="alertdialog" {oncancel}>
  <p>{message}</p>
  {#if detail}
    <p class="detail">{detail}</p>
  {/if}
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant={tone === "danger" ? "danger" : "primary"} onclick={onconfirm}>
      {confirmLabel}
    </Button>
  {/snippet}
</Dialog>

<style>
  .detail {
    color: var(--text-tertiary);
  }
</style>
