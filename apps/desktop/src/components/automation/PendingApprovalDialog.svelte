<script lang="ts">
  import Button from "../common/Button.svelte";
  import SelectField from "../common/SelectField.svelte";
  import TextField from "../common/TextField.svelte";
  import type {
    ApprovalInput,
    DisconnectPolicy,
    EnrollmentRequestView
  } from "../../lib/automation/types";

  let {
    request,
    onapprove,
    ondeny
  }: {
    request: EnrollmentRequestView;
    onapprove: (input: ApprovalInput) => void;
    ondeny: (requestId: string) => void;
  } = $props();

  const formId = $props.id();

  let disconnectPolicy = $state<DisconnectPolicy>("continue");
  let directories = $state("");
  let localDirectories = $state("");
  let operations = $state("browse.list,transfers.list");

  const policyOptions = [
    { value: "continue", label: "Continue transfers" },
    { value: "cancel", label: "Cancel transfers" }
  ];

  function submit() {
    onapprove({
      requestId: request.id,
      profileIds: [],
      directories: split(directories),
      localDirectories: split(localDirectories),
      operations: split(operations),
      disconnectPolicy,
      preApprove: []
    });
  }

  function split(value: string): string[] {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
</script>

<form
  class="approval"
  id={formId}
  aria-label={`Approve ${request.displayName}`}
  onsubmit={(event) => {
    event.preventDefault();
    submit();
  }}
>
  <header>
    <h3>Approve {request.displayName}</h3>
    <p class="fingerprint">{request.fingerprint}</p>
  </header>

  <TextField
    label="Remote directories (profile:path, comma separated)"
    bind:value={directories}
    monospace
  />
  <TextField
    label="Local directories (comma separated)"
    bind:value={localDirectories}
    monospace
  />
  <TextField label="Operations" bind:value={operations} monospace />
  <SelectField
    label="On disconnect"
    bind:value={disconnectPolicy}
    options={policyOptions}
  />

  <div class="actions">
    <Button variant="quiet" onclick={() => ondeny(request.id)}>Deny</Button>
    <Button variant="primary" type="submit">Approve</Button>
  </div>
</form>

<style>
  .approval {
    display: grid;
    gap: var(--space-10);
    padding: var(--space-12);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-md);
    background: var(--surface-raised);
  }

  header {
    display: grid;
    gap: var(--space-4);
  }

  h3 {
    margin: 0;
    color: var(--text-primary);
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
  }

  .fingerprint {
    margin: 0;
    color: var(--text-tertiary);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-8);
  }
</style>
