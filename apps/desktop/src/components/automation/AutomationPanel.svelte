<script lang="ts">
  import type {
    ApprovalInput,
    AuditEventView,
    AutomationStatus,
    EnrollmentRequestView
  } from "../../lib/automation/types";
  import Button from "../common/Button.svelte";
  import AuditView from "./AuditView.svelte";
  import ClientList from "./ClientList.svelte";
  import PendingApprovalDialog from "./PendingApprovalDialog.svelte";

  let {
    status,
    audit = [],
    auditValid = null,
    onenable,
    ondisable,
    onapprove,
    ondeny,
    onrevoke,
    ondisconnect
  }: {
    status: AutomationStatus | null;
    audit?: AuditEventView[];
    auditValid?: boolean | null;
    onenable: (mode: string) => void;
    ondisable: () => void;
    onapprove: (input: ApprovalInput) => void;
    ondeny: (requestId: string) => void;
    onrevoke: (fingerprint: string) => void;
    ondisconnect: (fingerprint: string) => void;
  } = $props();

  let pending = $derived<EnrollmentRequestView[]>(status?.pendingRequests ?? []);
</script>

<section class="automation-panel" aria-label="MCP automation">
  <header>
    <p class="lede">
      Local-only MCP server. Off by default; clients must be enrolled and approved before
      they can call a tool.
    </p>
    {#if status?.enabled}
      <Button onclick={ondisable}>Disable MCP</Button>
    {:else}
      <Button variant="primary" onclick={() => onenable("embedded")}>Enable MCP</Button>
    {/if}
  </header>

  {#if status}
    <dl class="summary">
      <dt>Mode</dt>
      <dd>{status.mode}</dd>
      <dt>Host role</dt>
      <dd>{status.hostRole}</dd>
      <dt>Active grants</dt>
      <dd>{status.grants.length}</dd>
    </dl>

    {#if status.grants.length > 0}
      <h3>Grants</h3>
      <ul class="grants">
        {#each status.grants as grant (grant.grantId)}
          <li>
            <div class="grant-head">
              <strong>{grant.grantId.slice(0, 8)}…</strong>
              <span class="policy">disconnect: {grant.disconnectPolicy}</span>
            </div>
            <p class="operations">{grant.operations.join(", ")}</p>
            <ul>
              {#each grant.scopes as scope (scope.id)}
                <li>{scope.kind}: {scope.canonicalPath}</li>
              {/each}
            </ul>
          </li>
        {/each}
      </ul>
    {/if}

    {#if pending.length > 0}
      <h3>Pending requests</h3>
      {#each pending as request (request.id)}
        <PendingApprovalDialog {request} {onapprove} {ondeny} />
      {/each}
    {/if}

    <ClientList
      clients={status.clients}
      sessions={status.sessions}
      {onrevoke}
      {ondisconnect}
    />
  {:else}
    <p class="empty">MCP status is unavailable while the server is stopped.</p>
  {/if}

  <AuditView events={audit} valid={auditValid} />
</section>

<style>
  .automation-panel {
    display: grid;
    gap: var(--space-16);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-12);
  }

  .lede {
    margin: 0;
    max-width: 52ch;
    color: var(--text-tertiary);
    font-size: var(--text-xs);
    line-height: var(--leading-normal);
  }

  .summary {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-4) var(--space-12);
    margin: 0;
    font-size: var(--text-xs);
  }

  dt {
    color: var(--text-tertiary);
  }

  dd {
    margin: 0;
    color: var(--text-secondary);
  }

  h3 {
    margin: 0 0 var(--space-6);
    color: var(--text-primary);
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
  }

  .grants {
    list-style: none;
    display: grid;
    gap: var(--space-8);
    margin: 0;
    padding: 0;
  }

  .grants > li {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-8) var(--space-10);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-size: var(--text-xs);
  }

  .grant-head {
    display: flex;
    justify-content: space-between;
    gap: var(--space-8);
  }

  .policy,
  .operations {
    color: var(--text-tertiary);
  }

  .operations {
    margin: 0;
    font-family: var(--font-mono);
  }

  .grants ul {
    margin: 0;
    padding-left: var(--space-16);
    color: var(--text-secondary);
  }

  .empty {
    margin: 0;
    color: var(--text-tertiary);
    font-size: var(--text-sm);
  }
</style>
