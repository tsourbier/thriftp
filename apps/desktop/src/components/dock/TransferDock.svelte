<script lang="ts">
  import Button from "../common/Button.svelte";
  import IconButton from "../common/IconButton.svelte";
  import Popover from "../common/Popover.svelte";
  import DockMeter from "./DockMeter.svelte";
  import DockRow from "./DockRow.svelte";
  import { untrack } from "svelte";
  import { dockBuckets, dockCounts } from "../../lib/transfers/dock";
  import type { DockTab } from "../../lib/transfers/dock";
  import type { ConnectionTransferStats } from "../../lib/transfers/stats";
  import type { Priority, QueueView, TransferView } from "../../lib/ipc/types";

  let {
    transfers,
    queue,
    stats,
    collapsed = false,
    tab = $bindable<DockTab>("queue"),
    onpausequeue,
    onresumequeue,
    onclearhistory,
    oncancelall,
    onsetconcurrency,
    onsetbandwidth,
    onreorder,
    onpause,
    onresume,
    oncancel,
    onrestart,
    ondiscard,
    ondismiss,
    onpriority,
    oncollapse
  }: {
    transfers: TransferView[];
    queue: QueueView | null;
    stats: ConnectionTransferStats[];
    collapsed?: boolean;
    /** Active group; bindable so a notice can lead straight to the failed rows. */
    tab?: DockTab;
    onpausequeue?: () => void;
    onresumequeue?: () => void;
    onclearhistory?: () => void;
    oncancelall?: () => void;
    onsetconcurrency?: (limit: number) => void;
    onsetbandwidth?: (bytesPerSecond: number | null) => void;
    onreorder?: (transferIds: string[]) => void;
    onpause?: (transfer: TransferView) => void;
    onresume?: (transfer: TransferView) => void;
    oncancel?: (transfer: TransferView) => void;
    onrestart?: (transfer: TransferView) => void;
    ondiscard?: (transfer: TransferView) => void;
    ondismiss?: (transfer: TransferView) => void;
    onpriority?: (transfer: TransferView, priority: Priority) => void;
    oncollapse?: () => void;
  } = $props();

  const tabs: { id: DockTab; label: string }[] = [
    { id: "queue", label: "Queue" },
    { id: "completed", label: "Completed" },
    { id: "failed", label: "Failed" }
  ];

  const emptyCopy: Record<DockTab, string> = {
    queue: "Nothing queued.",
    completed: "Nothing completed yet.",
    failed: "No failed transfers."
  };

  let draggingId = $state<string | null>(null);
  let concurrency = $state(4);
  let bandwidthKb = $state(0);

  const buckets = $derived(dockBuckets(transfers));
  const counts = $derived(dockCounts(transfers));
  const paused = $derived(queue?.paused ?? false);
  const rows = $derived(buckets[tab]);

  // Mirror the persisted settings without reading the drafts back in: doing so
  // would overwrite whatever the user is currently typing.
  $effect(() => {
    const limit = queue?.concurrencyLimit ?? 4;
    const bandwidth = queue?.bandwidthLimitBytesPerSecond ?? 0;
    untrack(() => {
      if (limit !== concurrency) {
        concurrency = limit;
      }
      const kb = bandwidth > 0 ? Math.round(bandwidth / 1024) : 0;
      if (kb !== bandwidthKb) {
        bandwidthKb = kb;
      }
    });
  });

  function drop(targetId: string): void {
    const sourceId = draggingId;
    draggingId = null;
    if (!sourceId || sourceId === targetId) {
      return;
    }
    const ids = buckets.queue.map((transfer) => transfer.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) {
      return;
    }
    ids.splice(to, 0, ...ids.splice(from, 1));
    onreorder?.(ids);
  }
</script>

{#if !collapsed}
  <section class="dock" aria-label="Transfer queue">
    <header class="dock__head">
      <div class="tabs" role="tablist" aria-label="Transfer groups">
        {#each tabs as entry (entry.id)}
          <button
            type="button"
            class="tab"
            class:is-active={tab === entry.id}
            role="tab"
            aria-selected={tab === entry.id}
            onclick={() => (tab = entry.id)}
          >
            {entry.label}
            <span
              class="tab__count"
              class:tab__count--danger={entry.id === "failed" && counts.failed > 0}
            >
              {counts[entry.id]}
            </span>
          </button>
        {/each}
      </div>

      <DockMeter {transfers} {stats} />

      <div class="dock__ctrl">
        <IconButton
          icon={paused ? "play" : "pause"}
          label={paused ? "Resume all transfers" : "Pause all transfers"}
          size="sm"
          disabled={counts.queue === 0}
          onclick={() => (paused ? onresumequeue?.() : onpausequeue?.())}
        />
        <Button
          size="sm"
          disabled={counts.completed === 0}
          onclick={() => onclearhistory?.()}
        >
          Clear completed
        </Button>
        <Popover label="Queue settings">
          {#snippet trigger({ open, toggle })}
            <IconButton
              icon="more"
              label="Queue settings"
              size="sm"
              pressed={open}
              onclick={toggle}
            />
          {/snippet}
          {#snippet children({ close })}
            <label class="field">
              Concurrent transfers
              <input
                type="number"
                min="1"
                max="16"
                bind:value={concurrency}
                onchange={() => onsetconcurrency?.(concurrency)}
              />
            </label>
            <label class="field">
              Limit KB/s
              <input
                type="number"
                min="0"
                bind:value={bandwidthKb}
                onchange={() =>
                  onsetbandwidth?.(bandwidthKb > 0 ? bandwidthKb * 1024 : null)}
              />
            </label>
            <Button
              variant="danger"
              size="sm"
              block
              onclick={() => {
                close();
                oncancelall?.();
              }}
            >
              Cancel all transfers
            </Button>
          {/snippet}
        </Popover>
        <IconButton
          icon="chevron-down"
          label="Collapse transfer queue"
          size="sm"
          onclick={oncollapse}
        />
      </div>
    </header>

    <div class="dock__list">
      {#if rows.length === 0}
        <p class="dock__empty">{emptyCopy[tab]}</p>
      {:else if tab === "queue"}
        <ul class="rows" aria-label="Queued transfers">
          {#each rows as transfer (transfer.id)}
            <li
              class="row"
              class:is-dragging={draggingId === transfer.id}
              draggable={onreorder !== undefined}
              ondragstart={() => (draggingId = transfer.id)}
              ondragend={() => (draggingId = null)}
              ondragover={(event) => onreorder && event.preventDefault()}
              ondrop={() => drop(transfer.id)}
            >
              <DockRow
                {transfer}
                {onpause}
                {onresume}
                {oncancel}
                {onrestart}
                {ondiscard}
                {ondismiss}
                {onpriority}
              />
            </li>
          {/each}
        </ul>
      {:else}
        <ul
          class="rows"
          aria-label={tab === "completed" ? "Completed transfers" : "Failed transfers"}
        >
          {#each rows as transfer (transfer.id)}
            <li class="row">
              <DockRow
                {transfer}
                {onpause}
                {onresume}
                {oncancel}
                {onrestart}
                {ondiscard}
                {ondismiss}
              />
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </section>
{/if}

<style>
  .dock {
    display: flex;
    flex: none;
    flex-direction: column;
    max-height: min(216px, 24vh);
    border-top: 1px solid var(--border-default);
    background: var(--surface-sunken);
  }

  .dock__head {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--space-12);
    height: 32px;
    padding: 0 var(--space-10);
    border-bottom: 1px solid var(--border-subtle);
  }

  .tabs {
    display: flex;
    flex: none;
    gap: var(--space-2);
  }

  .tab {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    height: 24px;
    padding: 0 7px;
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    font-size: var(--text-2xs);
    color: var(--text-secondary);
    white-space: nowrap;
  }

  .tab:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .tab.is-active {
    background: var(--surface-raised);
    color: var(--text-primary);
    box-shadow: var(--shadow-hairline);
  }

  .tab__count {
    font-variant-numeric: tabular-nums;
    color: var(--text-tertiary);
  }

  .tab__count--danger {
    color: var(--danger-text);
  }

  .dock__ctrl {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--space-6);
    margin-left: auto;
  }

  .dock__list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: var(--space-4) var(--space-6);
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row.is-dragging {
    opacity: 0.5;
  }

  .dock__empty {
    margin: 0;
    padding: var(--space-12);
    font-size: var(--text-xs);
    color: var(--text-tertiary);
    text-align: center;
  }

  .field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-8);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }

  .field input {
    width: 64px;
    height: 24px;
    padding: 0 var(--space-6);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-xs);
    background: var(--surface-inset);
    font-family: inherit;
    font-size: var(--text-xs);
    color: var(--text-primary);
  }
</style>
