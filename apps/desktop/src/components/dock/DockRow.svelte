<script lang="ts">
  import Icon from "../common/Icon.svelte";
  import IconButton from "../common/IconButton.svelte";
  import Popover from "../common/Popover.svelte";
  import ProgressMeter from "../common/ProgressMeter.svelte";
  import { dockRow } from "../../lib/transfers/dock";
  import type { TransferAction } from "../../lib/transfers/dock";
  import type { IconName } from "../common/icon-paths";
  import type { Priority, TransferView } from "../../lib/ipc/types";

  let {
    transfer,
    onpause,
    onresume,
    oncancel,
    onrestart,
    ondiscard,
    ondismiss,
    onpriority
  }: {
    transfer: TransferView;
    onpause?: (transfer: TransferView) => void;
    onresume?: (transfer: TransferView) => void;
    oncancel?: (transfer: TransferView) => void;
    onrestart?: (transfer: TransferView) => void;
    ondiscard?: (transfer: TransferView) => void;
    ondismiss?: (transfer: TransferView) => void;
    onpriority?: (transfer: TransferView, priority: Priority) => void;
  } = $props();

  const row = $derived(dockRow(transfer));
  const priorities: { value: Priority; label: string }[] = [
    { value: "high", label: "High" },
    { value: "normal", label: "Normal" },
    { value: "low", label: "Low" }
  ];

  const actionIcons: Record<TransferAction, { icon: IconName; label: string }> = {
    pause: { icon: "pause", label: "Pause" },
    resume: { icon: "play", label: "Resume" },
    cancel: { icon: "x", label: "Cancel" },
    restart: { icon: "refresh", label: "Restart" },
    discard: { icon: "trash", label: "Discard partial data" },
    dismiss: { icon: "x", label: "Dismiss" }
  };

  function run(action: TransferAction): void {
    switch (action) {
      case "pause":
        onpause?.(transfer);
        break;
      case "resume":
        onresume?.(transfer);
        break;
      case "cancel":
        oncancel?.(transfer);
        break;
      case "restart":
        onrestart?.(transfer);
        break;
      case "discard":
        ondiscard?.(transfer);
        break;
      case "dismiss":
        ondismiss?.(transfer);
        break;
    }
  }
</script>

<div class="qrow" class:is-failed={row.error !== null}>
  <Icon
    name={transfer.direction === "upload" ? "arrow-up" : "arrow-down"}
    size={13}
    muted
  />
  <span class="qrow__body">
    <span class="qrow__name" title={row.name}>{row.name}</span>
    <span class="qrow__dest" title={row.destination}>{row.destination}</span>
  </span>
  <span class="qrow__prog">
    <ProgressMeter
      value={row.percent / 100}
      state={row.meterState}
      label={`Progress for ${row.name}`}
    />
    <span class="qrow__pct">{row.percent}%</span>
  </span>
  <span class="qrow__meta" title={row.primaryMeta}>{row.primaryMeta}</span>
  <span class="qrow__meta" title={row.secondaryMeta}>{row.secondaryMeta}</span>
  <span class="qrow__act">
    {#if onpriority && (transfer.state === "pending" || transfer.state === "active" || transfer.state === "paused")}
      <Popover label={`Priority for ${row.name}`} role="menu">
        {#snippet trigger({ open, toggle })}
          <IconButton
            icon="more"
            label={`Priority for ${row.name}`}
            size="sm"
            pressed={open}
            onclick={toggle}
          />
        {/snippet}
        {#snippet children({ close })}
          {#each priorities as priority (priority.value)}
            <button
              type="button"
              class="qrow__priority"
              class:is-current={transfer.priority === priority.value}
              role="menuitemradio"
              aria-checked={transfer.priority === priority.value}
              onclick={() => {
                onpriority?.(transfer, priority.value);
                close();
              }}
            >
              {priority.label}
            </button>
          {/each}
        {/snippet}
      </Popover>
    {/if}
    {#each row.actions as action (action)}
      <IconButton
        icon={actionIcons[action].icon}
        label={`${actionIcons[action].label} ${row.name}`}
        size="sm"
        onclick={() => run(action)}
      />
    {/each}
  </span>
</div>

<style>
  .qrow {
    display: grid;
    grid-template-columns:
      var(--col-icon) minmax(0, 1fr) minmax(120px, 1.4fr)
      82px 66px 56px;
    align-items: center;
    gap: var(--space-8);
    height: 32px;
    padding: 0 var(--space-6);
    border-radius: var(--radius-xs);
  }

  .qrow.is-failed {
    background: color-mix(in srgb, var(--danger-bg) 60%, transparent);
  }

  .qrow__body {
    display: flex;
    align-items: baseline;
    gap: var(--space-8);
    min-width: 0;
  }

  .qrow__name {
    overflow: hidden;
    font-size: var(--text-xs);
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .qrow__dest {
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .qrow__prog {
    display: flex;
    align-items: center;
    gap: var(--space-6);
  }

  .qrow__pct {
    width: 30px;
    font-size: var(--text-2xs);
    font-variant-numeric: tabular-nums;
    color: var(--text-secondary);
    text-align: right;
  }

  .qrow__meta {
    overflow: hidden;
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .qrow__act {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    opacity: 0;
  }

  .qrow:hover .qrow__act,
  .qrow:focus-within .qrow__act,
  .qrow.is-failed .qrow__act {
    opacity: 1;
  }

  .qrow__priority {
    padding: var(--space-4) var(--space-8);
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    font-size: var(--text-xs);
    color: var(--text-secondary);
    text-align: left;
  }

  .qrow__priority:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .qrow__priority.is-current {
    color: var(--accent-text);
  }
</style>
