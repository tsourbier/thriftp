<script lang="ts">
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import TextField from "../common/TextField.svelte";

  let {
    code = "credential_missing",
    favoriteName = "this favorite",
    secretKind = "password",
    onsubmit,
    oncancel
  }: {
    code?: string;
    favoriteName?: string;
    secretKind?: "password" | "privateKey" | "passphrase";
    onsubmit: (secret: string, save: boolean) => void;
    oncancel: () => void;
  } = $props();

  let secret = $state("");
  let save = $state(false);

  const canSave = $derived(code !== "credential_store_unavailable");
  const credentialLabel = $derived(
    secretKind === "passphrase"
      ? "SSH key passphrase"
      : secretKind === "privateKey"
        ? "Private key"
        : "Password"
  );
  const requirement = $derived(
    secretKind === "passphrase" ? "an SSH key passphrase" : "a password"
  );
  const message = $derived(
    code === "credential_store_unavailable"
      ? `The operating-system credential store is unavailable. You can use a credential for ${favoriteName} for this session only.`
      : code === "credential_rejected"
        ? secretKind === "passphrase"
          ? `The saved SSH key passphrase for ${favoriteName} was not accepted. Enter it again.`
          : `The server rejected the saved credential for ${favoriteName}. Enter a new credential.`
        : `${favoriteName} needs ${requirement} before connecting.`
  );
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    onsubmit(secret, canSave && save);
  }}
  aria-label="Credential required"
>
  <Dialog title="Credential required" {oncancel}>
    <p>{message}</p>
    <TextField
      label={credentialLabel}
      bind:value={secret}
      type="password"
      autocomplete="current-password"
      required
    />
    <label class="save">
      <input type="checkbox" bind:checked={save} disabled={!canSave} />
      Save securely
    </label>
    {#if code === "credential_store_unavailable"}
      <p class="dialog__note" role="alert">
        Saving is unavailable; this credential will be discarded after the session.
      </p>
    {/if}
    {#snippet footer()}
      <Button variant="quiet" onclick={oncancel}>Cancel</Button>
      <Button variant="primary" type="submit">Connect</Button>
    {/snippet}
  </Dialog>
</form>

<style>
  .save {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    margin-top: var(--space-12);
    color: var(--text-secondary);
    font-size: var(--text-xs);
  }
</style>
