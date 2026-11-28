<script lang="ts">
  import type { CredentialImpact } from "../../lib/ipc/types";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";

  let {
    impact,
    action = "update",
    onconfirm,
    oncancel
  }: {
    impact: CredentialImpact;
    action?: "update" | "remove";
    onconfirm: () => void;
    oncancel: () => void;
  } = $props();
</script>

<Dialog
  title={action === "remove" ? "Remove credential?" : "Update shared credential?"}
  {oncancel}
>
  <p>
    This credential is used by {impact.affectedFavorites.length}
    {impact.affectedFavorites.length === 1 ? "favorite" : "favorites"}:
  </p>
  <ul class="impact">
    {#each impact.affectedFavorites as favorite (favorite.id)}
      <li>{favorite.displayName}</li>
    {/each}
  </ul>
  {#if impact.isShared}
    <p class="dialog__note" role="alert">
      The change applies to every favorite listed above.
    </p>
  {/if}
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant={action === "remove" ? "danger" : "primary"} onclick={onconfirm}>
      Continue
    </Button>
  {/snippet}
</Dialog>

<style>
  .impact {
    margin: 0 0 var(--space-16);
    padding-left: var(--space-16);
    color: var(--text-secondary);
    font-size: var(--text-sm);
  }
</style>
