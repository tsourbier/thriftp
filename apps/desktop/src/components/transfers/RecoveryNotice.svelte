<script lang="ts">
  import Button from "../common/Button.svelte";
  import type { TransferView } from "../../lib/ipc/types";

  let { transfers, onreview }: { transfers: TransferView[]; onreview: () => void } =
    $props();

  const interrupted = $derived(
    transfers.filter((transfer) => transfer.state === "interrupted")
  );

  /*
   * Dismissal is keyed to the set of interrupted transfers: a new interruption
   * after the user dismissed the notice brings it back, but re-rendering the
   * same set does not.
   */
  let dismissedFor = $state<string | null>(null);
  const key = $derived(
    interrupted
      .map((transfer) => transfer.id)
      .sort()
      .join(",")
  );
  const visible = $derived(interrupted.length > 0 && dismissedFor !== key);
</script>

{#if visible}
  <div class="recovery-notice" role="status">
    <span class="recovery-notice__text">
      {interrupted.length}
      {interrupted.length === 1 ? "transfer was" : "transfers were"} interrupted and can be
      resumed.
    </span>
    <Button size="sm" onclick={onreview}>Review in transfer dock</Button>
    <Button
      size="sm"
      ariaLabel="Dismiss recovery notice"
      onclick={() => (dismissedFor = key)}>Dismiss</Button
    >
  </div>
{/if}

<style>
  .recovery-notice {
    display: flex;
    align-items: center;
    gap: var(--space-10);
    /* In flow, above the panes: the notice never covers a listing. */
    padding: var(--space-6) var(--space-12);
    border-bottom: 1px solid var(--border-subtle);
    background: var(--surface-raised);
    font-size: var(--text-xs);
  }

  .recovery-notice__text {
    flex: 1;
    min-width: 0;
    color: var(--text-secondary);
  }
</style>
