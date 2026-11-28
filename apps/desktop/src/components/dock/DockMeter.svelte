<script lang="ts">
  import ProgressMeter from "../common/ProgressMeter.svelte";
  import { dockAggregate } from "../../lib/transfers/dock";
  import { formatBytes, formatSpeed } from "../../lib/transfers/stats";
  import type { ConnectionTransferStats } from "../../lib/transfers/stats";
  import type { TransferView } from "../../lib/ipc/types";

  let {
    transfers,
    stats
  }: { transfers: TransferView[]; stats: ConnectionTransferStats[] } = $props();

  const aggregate = $derived(dockAggregate(transfers));
  const percent = $derived(
    aggregate.fraction === null ? null : Math.round(aggregate.fraction * 100)
  );
  const state = $derived(aggregate.allPaused ? "paused" : "active");
</script>

<div class="dock-meter">
  <span class="dock-meter__rate">{formatSpeed(aggregate.bytesPerSecond)}</span>
  <ProgressMeter
    value={aggregate.fraction ?? 0}
    {state}
    aggregate
    label="Aggregate transfer progress"
  />
  <span class="dock-meter__percent">{percent === null ? "—" : `${percent}%`}</span>
  <ul class="dock-meter__stats" aria-label="Connection transfer statistics">
    {#each stats as stat (stat.connectionId)}
      <li class="dock-meter__stat">
        <strong>{stat.displayName}</strong>
        {stat.completedFiles} files · {formatBytes(stat.completedBytes)} · {formatSpeed(
          stat.averageBytesPerSecond
        )}
      </li>
    {:else}
      <li class="dock-meter__stat dock-meter__stat--empty">
        No transfers completed this session
      </li>
    {/each}
  </ul>
</div>

<style>
  .dock-meter {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    min-width: 0;
  }

  .dock-meter__rate,
  .dock-meter__percent {
    font-size: var(--text-2xs);
    font-variant-numeric: tabular-nums;
    color: var(--text-secondary);
    white-space: nowrap;
  }

  .dock-meter__stats {
    display: flex;
    gap: var(--space-12);
    min-width: 0;
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .dock-meter__stat {
    overflow: hidden;
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .dock-meter__stat strong {
    font-weight: var(--weight-medium);
    color: var(--text-secondary);
  }

  .dock-meter__stat--empty {
    font-style: italic;
  }
</style>
