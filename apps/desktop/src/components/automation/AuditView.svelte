<script lang="ts">
  import type { AuditEventView } from "../../lib/automation/types";

  let {
    events = [],
    valid = null
  }: { events?: AuditEventView[]; valid?: boolean | null } = $props();
</script>

<section class="audit" aria-label="Audit trail">
  <header>
    <h3>Audit trail</h3>
    {#if valid === true}
      <span class="integrity ok">Chain verified</span>
    {:else if valid === false}
      <span class="integrity broken">Chain broken</span>
    {:else}
      <span class="integrity">Integrity unknown</span>
    {/if}
  </header>
  {#if events.length === 0}
    <p class="empty">No audit records yet.</p>
  {:else}
    <table>
      <thead>
        <tr>
          <th>Seq</th>
          <th>Time</th>
          <th>Interface</th>
          <th>Operation</th>
          <th>Result</th>
        </tr>
      </thead>
      <tbody>
        {#each events as event (event.seq)}
          <tr class:failed={event.result === "failed" || event.result === "denied"}>
            <td>{event.seq}</td>
            <td>{event.timestamp}</td>
            <td>{event.interface}</td>
            <td>{event.operation}</td>
            <td>{event.result}{event.errorCode ? ` (${event.errorCode})` : ""}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>

<style>
  .audit {
    display: grid;
    gap: var(--space-8);
  }

  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-8);
  }

  h3 {
    margin: 0;
    color: var(--text-primary);
    font-size: var(--text-sm);
    font-weight: var(--weight-semibold);
  }

  .integrity {
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
  }

  .integrity.ok {
    color: var(--success-text);
  }

  .integrity.broken {
    color: var(--danger-text);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--text-xs);
  }

  th,
  td {
    padding: var(--space-4) var(--space-6);
    border-bottom: 1px solid var(--border-subtle);
    text-align: left;
  }

  th {
    color: var(--text-tertiary);
    font-weight: var(--weight-medium);
  }

  td {
    color: var(--text-secondary);
  }

  tr.failed td {
    color: var(--danger-text);
  }

  .empty {
    margin: 0;
    color: var(--text-tertiary);
    font-size: var(--text-sm);
  }
</style>
