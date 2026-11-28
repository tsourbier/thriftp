<script lang="ts">
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";

  let {
    onkeep,
    ondelete,
    oncancel
  }: {
    onkeep: () => void;
    ondelete: () => void;
    oncancel: () => void;
  } = $props();
</script>

<Dialog title="Keep or delete the credential?" {oncancel}>
  <p>
    No favorite references this credential anymore. Keeping it preserves it for later
    reuse.
  </p>
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button onclick={onkeep}>Keep</Button>
    <Button variant="danger" onclick={ondelete}>Delete</Button>
  {/snippet}
</Dialog>
