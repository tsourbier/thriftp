<script lang="ts">
  import type {
    CredentialPolicy,
    ReusableCredential,
    ServerFavoriteInput,
    ServerFavoriteView
  } from "../../lib/ipc/types";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import SaveFavoriteDialog from "./SaveFavoriteDialog.svelte";

  let {
    favorite,
    reusable = [],
    onsave,
    ontest,
    onremovecredential,
    oncancel
  }: {
    favorite: ServerFavoriteView;
    reusable?: ReusableCredential[];
    onsave: (
      profile: ServerFavoriteInput,
      policy: CredentialPolicy,
      secret?: string,
      credentialRefId?: string
    ) => void;
    onremovecredential?: () => void;
    ontest?: (
      profile: ServerFavoriteInput,
      secret?: string
    ) => Promise<{ ok: boolean; error?: { message?: string } | unknown }>;
    oncancel: () => void;
  } = $props();

  let dirty = $state(false);
  let confirmDiscard = $state(false);

  function requestCancel() {
    if (dirty) {
      confirmDiscard = true;
      return;
    }
    oncancel();
  }
</script>

<SaveFavoriteDialog
  initial={favorite}
  initialPolicy={favorite.credentialPolicy}
  title="Edit server favorite"
  {reusable}
  {onsave}
  {ontest}
  onchange={() => (dirty = true)}
  oncancel={requestCancel}
>
  {#snippet note()}
    <p class="dialog__note" role="note">
      Editing connection identity fields invalidates the current credential. Active
      connections keep their original settings.
    </p>
  {/snippet}
  {#snippet secondaryAction()}
    {#if favorite.hasSavedCredential && onremovecredential}
      <Button variant="quiet" onclick={onremovecredential}>Remove saved credential</Button
      >
    {/if}
  {/snippet}
</SaveFavoriteDialog>

{#if confirmDiscard}
  <Dialog
    title="Discard unsaved changes?"
    role="alertdialog"
    oncancel={() => (confirmDiscard = false)}
  >
    <p>Your edits to this favorite will be lost.</p>
    {#snippet footer()}
      <span class="dialog__push"></span>
      <Button variant="quiet" onclick={() => (confirmDiscard = false)}>
        Keep editing
      </Button>
      <Button variant="danger" onclick={oncancel}>Discard changes</Button>
    {/snippet}
  </Dialog>
{/if}
