<script lang="ts">
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";

  let {
    onwait,
    onquit,
    oncancel
  }: {
    onwait: () => void;
    onquit: () => void;
    oncancel: () => void;
  } = $props();
</script>

<Dialog title="Transfers are still running" role="alertdialog" {oncancel}>
  <p>
    Wait for active transfers to finish, or cancel them before quitting. Thriftp does not
    quit silently while transfers remain.
  </p>
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Stay</Button>
    <Button onclick={onwait}>Wait for completion</Button>
    <Button variant="danger" onclick={onquit}>Cancel transfers and quit</Button>
  {/snippet}
</Dialog>
