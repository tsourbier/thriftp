<script lang="ts">
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import Icon from "../common/Icon.svelte";

  let {
    title,
    message,
    confirmLabel = "Continue",
    danger = false,
    onconfirm,
    oncancel
  }: {
    title: string;
    message: string;
    confirmLabel?: string;
    /** Certificate and host-key refusals are shown as dangerous. */
    danger?: boolean;
    onconfirm: () => void;
    oncancel: () => void;
  } = $props();
</script>

<Dialog {title} role="alertdialog" {oncancel}>
  <p class={danger ? "dialog__notice" : "dialog__note"}>
    <Icon name="alert" size={13} />
    <span>{message}</span>
  </p>
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant={danger ? "danger" : "primary"} onclick={onconfirm}
      >{confirmLabel}</Button
    >
  {/snippet}
</Dialog>
