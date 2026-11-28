<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { Protocol } from "../../lib/ipc/types";

  let { protocol }: { protocol: Protocol } = $props();

  /** Plain FTP is never presented as a neutral state. */
  const insecure = $derived(protocol === "ftp");
</script>

<span class="sec-chip" class:sec-chip--warn={insecure}>
  <Icon name={insecure ? "alert" : "shield"} size={12} />
  {insecure ? "Not encrypted" : "Verified"}
</span>

<style>
  .sec-chip {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
    height: 18px;
    padding: 0 6px;
    border-radius: var(--radius-xs);
    font-size: var(--text-2xs);
    font-weight: var(--weight-medium);
    white-space: nowrap;
    color: var(--success-text);
    background: var(--success-bg);
  }

  .sec-chip :global(.ico) {
    width: 12px;
    height: 12px;
    stroke-width: 1.8;
  }

  .sec-chip--warn {
    color: var(--warning-text);
    background: var(--warning-bg);
  }
</style>
