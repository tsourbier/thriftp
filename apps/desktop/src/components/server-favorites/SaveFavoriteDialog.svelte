<script lang="ts">
  import type { Snippet } from "svelte";
  import type {
    AuthMethod,
    CredentialPolicy,
    Protocol,
    ReusableCredential,
    ServerFavoriteInput,
    ServerFavoriteView
  } from "../../lib/ipc/types";
  import { browseLocalFolder } from "../../lib/favorites/path-browser";
  import SshKeyField from "../connections/SshKeyField.svelte";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import SelectField from "../common/SelectField.svelte";
  import TextField from "../common/TextField.svelte";
  import ReuseCredentialDialog from "./ReuseCredentialDialog.svelte";

  let {
    initial,
    initialPolicy = "ask",
    initialCredentialRefId,
    reusable = [],
    title = "Save server favorite",
    onsave,
    oncancel,
    onchange,
    ontest,
    note,
    secondaryAction
  }: {
    initial?: Partial<ServerFavoriteView>;
    initialPolicy?: CredentialPolicy;
    initialCredentialRefId?: string;
    reusable?: ReusableCredential[];
    title?: string;
    onsave: (
      profile: ServerFavoriteInput,
      policy: CredentialPolicy,
      secret?: string,
      credentialRefId?: string
    ) => void;
    oncancel: () => void;
    onchange?: (dirty: boolean) => void;
    ontest?: (
      profile: ServerFavoriteInput,
      secret?: string
    ) => Promise<{ ok: boolean; error?: { message?: string } | unknown }>;
    /** Rendered above the form, e.g. an edit-specific warning. */
    note?: Snippet;
    /** Rendered on the left of the footer, e.g. a credential removal action. */
    secondaryAction?: Snippet;
  } = $props();

  let displayName = $state(initial?.displayName ?? "");
  let protocol = $state<Protocol>(initial?.protocol ?? "sftp");
  let host = $state(initial?.host ?? "");
  let port = $state(initial?.port ?? 22);
  let username = $state(initial?.username ?? "");
  let groupLabel = $state(initial?.groupLabel ?? "");
  let authMethod = $state<AuthMethod>(initial?.authMethod ?? "password");
  let timeoutSeconds = $state(initial?.timeoutSeconds ?? 30);
  let sshKeyRef = $state(initial?.sshKeyRef ?? "");
  let localPath = $state(initial?.localPath ?? "");
  let remotePath = $state(initial?.remotePath ?? "");
  let pinned = $state(initial?.pinned ?? false);
  let policy = $state<CredentialPolicy>(initialPolicy);
  let credentialRefId = $state(initialCredentialRefId ?? "");
  let secret = $state("");
  let testSecret = $state("");
  let showReuseDialog = $state(false);
  let validationError = $state<string | null>(null);
  let testResult = $state<{ ok: boolean; message: string } | null>(null);
  let testing = $state(false);
  let browsing = $state(false);

  const passwordOnly = $derived(
    protocol === "ftp" || protocol === "ftpsExplicit" || protocol === "ftpsImplicit"
  );
  const usesPrivateKey = $derived(!passwordOnly && authMethod === "sshPrivateKey");
  const hasSavedCredential = $derived(Boolean(initial?.hasSavedCredential));
  const compatibleCredentials = $derived(
    reusable.filter(
      (credential) =>
        credential.protocol === protocol &&
        credential.host === host &&
        credential.port === port &&
        credential.username === username &&
        credential.authMethod === (passwordOnly ? "password" : authMethod)
    )
  );

  function markChanged() {
    onchange?.(true);
    validationError = null;
    testResult = null;
  }

  async function chooseLocalPath() {
    browsing = true;
    try {
      const selected = await browseLocalFolder(localPath);
      if (selected) {
        localPath = selected;
        markChanged();
      }
    } catch (error) {
      validationError =
        error instanceof Error ? error.message : "The folder chooser is unavailable.";
    } finally {
      browsing = false;
    }
  }

  function identityChanged(): boolean {
    if (!initial) {
      return false;
    }
    return (
      initial.protocol !== protocol ||
      initial.host !== host ||
      initial.port !== port ||
      initial.username !== username ||
      initial.authMethod !== authMethod
    );
  }

  function currentProfile(): ServerFavoriteInput {
    return {
      displayName,
      groupLabel: groupLabel || null,
      protocol,
      host,
      port,
      username,
      authMethod: passwordOnly ? "password" : authMethod,
      timeoutSeconds,
      sshKeyRef: usesPrivateKey ? sshKeyRef || null : null,
      pinned,
      localPath: localPath.trim() || null,
      remotePath: remotePath.trim() || null
    };
  }

  function isAbsoluteLocalPath(path: string): boolean {
    return path.startsWith("/") || /^[A-Za-z]:[\\/]/.test(path);
  }

  function validate(): string | null {
    if (!displayName.trim()) {
      return "Name is required.";
    }
    if (!host.trim()) {
      return "Host is required.";
    }
    if (!username.trim()) {
      return "Username is required.";
    }
    if (usesPrivateKey && !sshKeyRef.trim()) {
      return "A private-key reference is required for SSH key authentication.";
    }
    if (localPath.trim() && !isAbsoluteLocalPath(localPath.trim())) {
      return "Local path must be absolute.";
    }
    if (remotePath.trim() && !remotePath.trim().startsWith("/")) {
      return "Remote path must be an absolute server path.";
    }
    if (
      initial &&
      hasSavedCredential &&
      identityChanged() &&
      policy === "save" &&
      !secret &&
      !credentialRefId
    ) {
      return "Connection identity changed. Enter a new credential or choose “Ask when connecting” to clear the saved credential.";
    }
    return null;
  }

  function submit() {
    const error = validate();
    if (error) {
      validationError = error;
      return;
    }
    onsave(
      currentProfile(),
      policy,
      policy === "save" && !credentialRefId && secret ? secret : undefined,
      policy === "save" ? credentialRefId || undefined : undefined
    );
  }

  async function runTest() {
    if (!ontest) {
      return;
    }
    const error = validate();
    if (error) {
      validationError = error;
      return;
    }
    testing = true;
    testResult = null;
    try {
      const result = await ontest(currentProfile(), secret || testSecret || undefined);
      if (result.ok) {
        testResult = { ok: true, message: "Connection test succeeded." };
      } else {
        const failure = result.error as { message?: string } | undefined;
        testResult = {
          ok: false,
          message: failure?.message ?? "Connection test failed."
        };
      }
    } catch (error) {
      testResult = {
        ok: false,
        message: error instanceof Error ? error.message : "Connection test failed."
      };
    } finally {
      testing = false;
    }
  }
</script>

<form
  class="save-favorite"
  oninput={markChanged}
  onchange={markChanged}
  onsubmit={(event) => {
    event.preventDefault();
    submit();
  }}
>
  <Dialog {title} wide {oncancel}>
    {@render note?.()}
    <div class="form-body">
      <div class="grid">
        <TextField label="Name" bind:value={displayName} required maxlength={200} />
        <SelectField
          label="Protocol"
          bind:value={protocol}
          options={[
            { value: "ftp", label: "FTP" },
            { value: "ftpsExplicit", label: "FTPS explicit" },
            { value: "ftpsImplicit", label: "FTPS implicit" },
            { value: "sftp", label: "SFTP" }
          ]}
        />
        <TextField label="Host" bind:value={host} required maxlength={255} monospace />
        <div class="field">
          <label class="field__label" for="favorite-port">Port</label>
          <input
            id="favorite-port"
            class="field__input field__input--mono"
            type="number"
            bind:value={port}
            min="1"
            max="65535"
          />
        </div>
        <TextField label="Username" bind:value={username} required />
        <TextField label="Group" bind:value={groupLabel} maxlength={100} />
        <SelectField
          label="Authentication"
          bind:value={authMethod}
          disabled={passwordOnly}
          options={passwordOnly
            ? [{ value: "password", label: "Password" }]
            : [
                { value: "password", label: "Password" },
                { value: "sshPrivateKey", label: "SSH private key" }
              ]}
        />
        {#if usesPrivateKey}
          <div class="span">
            <SshKeyField bind:value={sshKeyRef} onchange={markChanged} />
          </div>
        {/if}
        <div class="span">
          <TextField
            label="Local path"
            bind:value={localPath}
            placeholder="Optional absolute local folder"
            spellcheck={false}
            monospace
          >
            {#snippet trailing()}
              <Button disabled={browsing} onclick={() => void chooseLocalPath()}>
                {browsing ? "Choosing…" : "Browse"}
              </Button>
            {/snippet}
          </TextField>
        </div>
        <div class="span">
          <TextField
            label="Remote path"
            bind:value={remotePath}
            placeholder="Optional absolute remote folder"
            spellcheck={false}
            monospace
          />
        </div>
        <div class="field">
          <label class="field__label" for="favorite-timeout">Timeout</label>
          <input
            id="favorite-timeout"
            class="field__input field__input--mono"
            type="number"
            bind:value={timeoutSeconds}
            min="1"
            max="300"
          />
        </div>
        <SelectField
          label="Credential policy"
          bind:value={policy}
          options={[
            { value: "ask", label: "Ask when connecting" },
            { value: "save", label: "Save securely" }
          ]}
        />
        {#if policy === "save" && compatibleCredentials.length > 0}
          <div class="span reuse">
            <SelectField
              label="Reuse saved credential"
              bind:value={credentialRefId}
              options={[
                { value: "", label: "Use a new credential" },
                ...compatibleCredentials.map((credential) => ({
                  value: credential.credentialRefId,
                  label: `${credential.username}@${credential.host}:${credential.port} (${credential.affectedFavoriteCount} favorites)`
                }))
              ]}
            />
            <Button onclick={() => (showReuseDialog = true)}>Browse…</Button>
          </div>
        {/if}
        {#if policy === "save" && !credentialRefId}
          <div class="span">
            <TextField
              label={usesPrivateKey ? "SSH key passphrase" : "Password"}
              bind:value={secret}
              type="password"
              placeholder={hasSavedCredential
                ? "Leave blank to keep the saved credential"
                : ""}
              autocomplete="new-password"
            />
          </div>
        {/if}
        {#if ontest}
          <div class="span">
            <TextField
              label={usesPrivateKey ? "Test passphrase" : "Test credential"}
              bind:value={testSecret}
              type="password"
              placeholder="Used only for the test and never saved"
              autocomplete="off"
            />
          </div>
        {/if}
        <label class="checkbox span">
          <input type="checkbox" bind:checked={pinned} />
          Pin to the top
        </label>
      </div>
      {#if validationError}
        <p class="dialog__notice" role="alert">{validationError}</p>
      {/if}
      {#if testResult}
        <p
          class:dialog__notice={!testResult.ok}
          class:dialog__note={testResult.ok}
          role="status"
        >
          {testResult.message}
        </p>
      {/if}
    </div>
    {#snippet footer()}
      <span class="dialog__push">
        {@render secondaryAction?.()}
        {#if ontest}
          <Button variant="quiet" disabled={testing} onclick={runTest}>
            {testing ? "Testing…" : "Test connection"}
          </Button>
        {/if}
      </span>
      <Button variant="quiet" onclick={oncancel}>Cancel</Button>
      <Button variant="primary" type="submit">Save</Button>
    {/snippet}
  </Dialog>
</form>

{#if showReuseDialog}
  <ReuseCredentialDialog
    credentials={compatibleCredentials}
    onselect={(credentialRef) => {
      credentialRefId = credentialRef;
      showReuseDialog = false;
      markChanged();
    }}
    oncancel={() => (showReuseDialog = false)}
  />
{/if}

<style>
  .form-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
    max-height: min(60vh, 34rem);
    overflow: auto;
    padding-right: var(--space-4);
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-12);
  }
  .span {
    grid-column: 1 / -1;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }
  .field__label {
    color: var(--text-tertiary);
    font-size: var(--text-xs);
  }
  .field__input {
    height: 28px;
    padding: 0 var(--space-8);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    color: var(--text-primary);
    font: inherit;
    font-size: var(--text-sm);
  }
  .field__input--mono {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
  }
  .field__input:focus-visible {
    border-color: var(--border-accent);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .reuse {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: end;
    gap: var(--space-8);
  }
  .checkbox {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    color: var(--text-secondary);
    font-size: var(--text-xs);
  }
</style>
