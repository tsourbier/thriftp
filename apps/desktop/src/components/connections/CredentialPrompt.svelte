<script lang="ts">
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import TextField from "../common/TextField.svelte";

  let {
    profileName,
    message,
    secretKind = "password",
    onsubmit,
    oncancel
  }: {
    profileName: string;
    message?: string;
    secretKind?: "password" | "passphrase";
    onsubmit: (secret: string) => void;
    oncancel: () => void;
  } = $props();

  let secret = $state("");
  const label = $derived(secretKind === "passphrase" ? "SSH key passphrase" : "Password");
  const title = $derived(
    secretKind === "passphrase" ? "SSH key passphrase required" : "Credentials required"
  );

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!secret) {
      return;
    }
    onsubmit(secret);
  }
</script>

<form onsubmit={submit} aria-label={title}>
  <Dialog {title} {oncancel}>
    <p>Enter the {label.toLowerCase()} for <strong>{profileName}</strong>.</p>
    {#if message}
      <p class="dialog__notice" role="alert">{message}</p>
    {/if}
    <TextField
      {label}
      bind:value={secret}
      type="password"
      autocomplete="current-password"
      required
    />
    {#snippet footer()}
      <Button variant="quiet" onclick={oncancel}>Cancel</Button>
      <Button variant="primary" type="submit" disabled={!secret}>Connect</Button>
    {/snippet}
  </Dialog>
</form>
