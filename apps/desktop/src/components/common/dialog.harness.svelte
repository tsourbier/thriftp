<script lang="ts">
  import Button from "./Button.svelte";
  import Dialog from "./Dialog.svelte";

  let {
    wide = false,
    dismissable = true,
    oncancel = () => undefined,
    onconfirm = () => undefined
  }: {
    wide?: boolean;
    dismissable?: boolean;
    oncancel?: () => void;
    onconfirm?: () => void;
  } = $props();
</script>

<Dialog title="Delete file" {wide} {dismissable} {oncancel}>
  <p>This cannot be undone.</p>
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant="danger" onclick={onconfirm}>Delete</Button>
  {/snippet}
</Dialog>
