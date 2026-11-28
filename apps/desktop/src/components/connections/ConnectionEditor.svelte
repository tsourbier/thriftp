<script lang="ts">
  import { untrack } from "svelte";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import SshKeyField from "./SshKeyField.svelte";
  import type { ParsedTarget } from "../../lib/connect/composer";
  import type {
    AuthMethod,
    ConnectionProfile,
    ConnectionProfileInput,
    Protocol
  } from "../../lib/ipc/types";

  let {
    profile,
    prefill = null,
    onsave,
    oncancel
  }: {
    profile?: ConnectionProfile | null;
    /** Seeds host/port/protocol/user from the composer; never a saved field. */
    prefill?: ParsedTarget | null;
    onsave: (profile: ConnectionProfile, secret?: string) => void;
    oncancel: () => void;
  } = $props();

  const formId = $props.id();

  const defaultPorts: Record<Protocol, number> = {
    ftp: 21,
    ftpsExplicit: 21,
    ftpsImplicit: 990,
    sftp: 22
  };

  let displayName = $state(untrack(() => profile?.displayName ?? ""));
  let groupLabel = $state(untrack(() => profile?.groupLabel ?? ""));
  let protocol = $state<Protocol>(
    untrack(() => profile?.protocol ?? prefill?.protocol ?? "sftp")
  );
  let host = $state(untrack(() => profile?.host ?? prefill?.host ?? ""));
  let port = $state(
    untrack(() => profile?.port ?? prefill?.port ?? defaultPorts[protocol])
  );
  let username = $state(untrack(() => profile?.username ?? prefill?.user ?? ""));
  let authMethod = $state<AuthMethod>(untrack(() => profile?.authMethod ?? "password"));
  let timeoutSeconds = $state(untrack(() => profile?.timeoutSeconds ?? 30));
  let sshKeyRef = $state(untrack(() => profile?.sshKeyRef ?? ""));
  let secret = $state("");
  let previousProtocol = untrack(() => protocol);

  function changeProtocol(value: Protocol) {
    if (port === defaultPorts[previousProtocol]) {
      port = defaultPorts[value];
    }
    previousProtocol = value;
    if (value !== "sftp" && authMethod === "sshPrivateKey") {
      authMethod = "password";
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const now = new Date().toISOString();
    const input: ConnectionProfileInput = {
      displayName: displayName.trim(),
      groupLabel: groupLabel.trim() || null,
      protocol,
      host: host.trim(),
      port,
      username: username.trim(),
      authMethod,
      timeoutSeconds,
      sshKeyRef: authMethod === "sshPrivateKey" ? sshKeyRef.trim() : null
    };
    onsave(
      {
        ...input,
        id: profile?.id ?? crypto.randomUUID(),
        createdAt: profile?.createdAt ?? now,
        updatedAt: now,
        lastUsedAt: profile?.lastUsedAt ?? null
      },
      secret || undefined
    );
  }

  const canSubmit = $derived(
    displayName.trim().length > 0 &&
      host.trim().length > 0 &&
      username.trim().length > 0 &&
      (authMethod !== "sshPrivateKey" || sshKeyRef.trim().length > 0)
  );
</script>

<Dialog title={profile ? "Edit connection" : "New connection"} {oncancel}>
  <form id={formId} class="editor" onsubmit={submit}>
    <label>
      Name
      <input bind:value={displayName} required maxlength="200" />
    </label>

    <label>
      Group
      <input bind:value={groupLabel} maxlength="100" placeholder="Optional" />
    </label>

    <label>
      Protocol
      <select
        bind:value={protocol}
        onchange={(event) => changeProtocol(event.currentTarget.value as Protocol)}
      >
        <option value="ftp">FTP</option>
        <option value="ftpsExplicit">FTPS (explicit)</option>
        <option value="ftpsImplicit">FTPS (implicit)</option>
        <option value="sftp">SFTP</option>
      </select>
    </label>

    <label>
      Host
      <input bind:value={host} required maxlength="255" />
    </label>

    <label>
      Port
      <input type="number" bind:value={port} min="1" max="65535" required />
    </label>

    <label>
      Username
      <input bind:value={username} required maxlength="255" />
    </label>

    <label>
      Authentication
      <select bind:value={authMethod}>
        <option value="password">Password</option>
        {#if protocol === "sftp"}
          <option value="sshPrivateKey">SSH private key</option>
        {/if}
      </select>
    </label>

    {#if authMethod === "sshPrivateKey"}
      <SshKeyField bind:value={sshKeyRef} />
    {/if}

    <label>
      {authMethod === "sshPrivateKey" ? "Key passphrase" : "Password"}
      <input
        type="password"
        bind:value={secret}
        autocomplete="new-password"
        placeholder={profile
          ? "Leave blank to keep the saved credential"
          : "Optional; saved in the OS keychain"}
      />
    </label>

    <label>
      Timeout (seconds)
      <input type="number" bind:value={timeoutSeconds} min="1" max="300" required />
    </label>
  </form>
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button variant="primary" type="submit" form={formId} disabled={!canSubmit}>
      {profile ? "Save" : "Create"}
    </Button>
  {/snippet}
</Dialog>

<style>
  .editor {
    display: grid;
    gap: var(--space-12);
  }
  label {
    display: grid;
    gap: var(--space-4);
    font-size: var(--text-sm);
    color: var(--text-secondary);
  }
  input,
  select {
    height: 28px;
    padding: 0 var(--space-8);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-sunken);
    font: inherit;
    font-size: var(--text-sm);
    color: var(--text-primary);
  }
  input:focus-visible,
  select:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
</style>
