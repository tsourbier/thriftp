<script lang="ts">
  import Icon from "../common/Icon.svelte";

  let {
    connectionState = "disconnected",
    connectionLabel,
    securityLabel,
    securityPlaintext = false,
    message,
    summary,
    throughput
  }: {
    connectionState?: "disconnected" | "connecting" | "connected" | "error";
    connectionLabel?: string;
    securityLabel?: string;
    /** Plain FTP must be flagged without relying on colour alone. */
    securityPlaintext?: boolean;
    message?: string;
    summary?: string;
    throughput?: string;
  } = $props();

  const connectionText = $derived.by(() => {
    switch (connectionState) {
      case "connected":
        return connectionLabel ? `Connected · ${connectionLabel}` : "Connected";
      case "connecting":
        return connectionLabel ? `Connecting · ${connectionLabel}` : "Connecting";
      case "error":
        return connectionLabel ? `Error · ${connectionLabel}` : "Connection error";
      default:
        return "Not connected";
    }
  });
</script>

<footer class="statusbar">
  <span class="statusbar__item statusbar__item--connection" role="status">
    <span
      class="dot"
      class:dot--busy={connectionState === "connecting"}
      class:dot--on={connectionState === "connected"}
      class:dot--error={connectionState === "error"}
      aria-hidden="true"
    ></span>
    <span>{connectionText}</span>
  </span>
  {#if securityLabel}
    <span class="statusbar__sep" aria-hidden="true"></span>
    <span
      class="statusbar__item statusbar__item--security"
      class:statusbar__item--warn={securityPlaintext}
    >
      <Icon name={securityPlaintext ? "alert" : "shield"} size={12} />
      <span>{securityLabel}</span>
    </span>
  {/if}
  {#if message}
    <span class="statusbar__sep" aria-hidden="true"></span>
    <span class="statusbar__item statusbar__item--muted statusbar__item--grow">
      {message}
    </span>
  {/if}
  <span class="statusbar__spacer"></span>
  {#if summary}
    <span class="statusbar__item statusbar__item--summary">{summary}</span>
  {/if}
  {#if summary && throughput}
    <span class="statusbar__sep" aria-hidden="true"></span>
  {/if}
  {#if throughput}
    <span class="statusbar__item statusbar__item--throughput mono">{throughput}</span>
  {/if}
</footer>

<style>
  .statusbar {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    height: var(--h-statusbar);
    padding: 0 var(--space-10);
    border-top: 1px solid var(--border-default);
    background: var(--surface-sunken);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }
  .statusbar__item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
    min-width: 0;
  }
  .statusbar__item--grow {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .statusbar__item--muted {
    color: var(--text-tertiary);
  }
  .statusbar__item--warn {
    color: var(--warning-text);
    font-weight: var(--weight-medium);
  }
  .statusbar__item :global(.ico) {
    color: var(--success-mark);
  }
  .statusbar__item--warn :global(.ico) {
    color: var(--warning-mark);
  }
  .statusbar__sep {
    flex: none;
    width: 1px;
    height: 12px;
    background: var(--border-default);
  }
  .statusbar__spacer {
    flex: 1 1 auto;
  }
  .dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: var(--radius-full);
    background: var(--text-tertiary);
  }
  .dot--on {
    background: var(--success-mark);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--success-mark) 18%, transparent);
  }
  .dot--busy {
    background: var(--accent);
  }
  .dot--error {
    background: var(--danger-mark);
  }
  .mono {
    font-family: var(--font-mono);
  }
</style>
