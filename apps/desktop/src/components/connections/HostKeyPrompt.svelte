<script lang="ts">
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import Icon from "../common/Icon.svelte";

  let {
    profileName,
    host,
    port,
    fingerprint,
    changed,
    ontrust,
    oncancel
  }: {
    profileName: string;
    host: string;
    port: number;
    fingerprint: string;
    changed: boolean;
    ontrust: () => void;
    oncancel: () => void;
  } = $props();

  let acknowledged = $state(false);

  const displayFingerprint = $derived(
    fingerprint.startsWith("SHA256:") ? fingerprint : `SHA256:${fingerprint}`
  );
  const canTrust = $derived(!changed || acknowledged);
  const title = $derived(changed ? "SSH host key changed" : "Verify SSH host key");
</script>

<Dialog {title} role="alertdialog" {oncancel}>
  <p>
    {#if changed}
      The host key presented by <strong>{host}:{port}</strong> does not match the key you trusted
      before.
    {:else}
      <strong>{profileName}</strong> is connecting to <strong>{host}:{port}</strong> for the
      first time.
    {/if}
  </p>
  <p>Compare this fingerprint with the one shown by the server administrator:</p>
  <code class="fingerprint">{displayFingerprint}</code>
  {#if changed}
    <p class="dialog__notice" role="alert">
      <Icon name="alert" size={13} />
      <span>
        This may indicate interception. Do not trust the new key unless you know why it
        changed.
      </span>
    </p>
    <label class="acknowledge">
      <input type="checkbox" bind:checked={acknowledged} />
      I understand the host key changed and want to replace the trusted key.
    </label>
  {:else}
    <p class="dialog__note">
      <Icon name="shield" size={13} />
      <span
        >Only trust this key if the fingerprint matches the server you expect to reach.</span
      >
    </p>
  {/if}
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant="primary" onclick={ontrust} disabled={!canTrust}>
      Trust and connect
    </Button>
  {/snippet}
</Dialog>

<style>
  .fingerprint {
    display: block;
    margin: 0 0 var(--space-10);
    padding: var(--space-8) var(--space-10);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-primary);
    overflow-wrap: anywhere;
    user-select: all;
  }
  .acknowledge {
    display: flex;
    align-items: flex-start;
    gap: var(--space-6);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }
</style>
