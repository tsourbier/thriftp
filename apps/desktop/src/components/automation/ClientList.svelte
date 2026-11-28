<script lang="ts">
  import Button from "../common/Button.svelte";
  import type { McpClientView, SessionView } from "../../lib/automation/types";

  let {
    clients = [],
    sessions = [],
    onrevoke,
    ondisconnect
  }: {
    clients?: McpClientView[];
    sessions?: SessionView[];
    onrevoke: (fingerprint: string) => void;
    ondisconnect: (fingerprint: string) => void;
  } = $props();

  function sessionCount(fingerprint: string): number {
    return sessions.filter(
      (session) => session.fingerprint === fingerprint && !session.disconnected
    ).length;
  }
</script>

<section class="clients" aria-label="Enrolled MCP clients">
  {#if clients.length === 0}
    <p class="empty">No MCP clients are enrolled.</p>
  {:else}
    <ul>
      {#each clients as client (client.id)}
        <li class:revoked={client.state === "revoked"}>
          <div class="identity">
            <span class="name">{client.displayName}</span>
            <span class="fingerprint" title={client.fingerprint}>
              {client.fingerprint.slice(0, 16)}…
            </span>
            <span class="state">{client.state}</span>
            <span class="sessions"
              >{sessionCount(client.fingerprint)} active sessions</span
            >
          </div>
          <div class="actions">
            <Button
              size="sm"
              ariaLabel={`Disconnect ${client.displayName}`}
              onclick={() => ondisconnect(client.fingerprint)}>Disconnect</Button
            >
            <Button
              size="sm"
              variant="danger"
              ariaLabel={`Revoke ${client.displayName}`}
              onclick={() => onrevoke(client.fingerprint)}>Revoke</Button
            >
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .clients ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .clients li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-10);
    padding: var(--space-6) 0;
    border-bottom: 1px solid var(--border-subtle);
  }

  .clients li.revoked .name {
    color: var(--text-tertiary);
  }

  .identity {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-6);
    min-width: 0;
  }

  .name {
    color: var(--text-primary);
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
  }

  .fingerprint,
  .state,
  .sessions {
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
  }

  .fingerprint {
    font-family: var(--font-mono);
  }

  .actions {
    display: flex;
    flex: none;
    gap: var(--space-6);
  }

  .empty {
    margin: 0;
    color: var(--text-tertiary);
    font-size: var(--text-sm);
  }
</style>
