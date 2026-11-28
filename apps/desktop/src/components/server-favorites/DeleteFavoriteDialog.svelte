<script lang="ts">
  import type { ServerFavoriteView } from "../../lib/ipc/types";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";

  let {
    favorite,
    onconfirm,
    oncancel
  }: {
    favorite: ServerFavoriteView;
    onconfirm: () => void;
    oncancel: () => void;
  } = $props();
</script>

<Dialog title="Delete favorite?" role="alertdialog" {oncancel}>
  <p>
    Delete <strong>{favorite.displayName}</strong>? The saved connection is removed. Any
    active connection stays connected until you disconnect it.
  </p>
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant="danger" onclick={onconfirm}>Delete</Button>
  {/snippet}
</Dialog>
