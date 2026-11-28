<script lang="ts">
  import type { Protocol } from "../../lib/ipc/types";

  let { protocol }: { protocol: Protocol | null | undefined } = $props();

  const LABELS: Record<Protocol, string> = {
    sftp: "SFTP",
    ftpsExplicit: "FTPS",
    ftpsImplicit: "FTPS",
    ftp: "FTP"
  };

  /** Presentation only: all FTPS variants get the one FTPS pill. */
  const family = $derived(
    protocol === "sftp" ? "sftp" : protocol === "ftp" ? "ftp" : "ftps"
  );
  const text = $derived(protocol ? LABELS[protocol] : "—");
</script>

<span
  class="proto"
  class:proto--sftp={family === "sftp"}
  class:proto--ftps={family === "ftps"}
  class:proto--ftp={family === "ftp"}
>
  {text}
</span>

<style>
  .proto {
    display: inline-flex;
    align-items: center;
    height: 15px;
    padding: 0 4px;
    border-radius: var(--radius-xs);
    font-size: var(--text-2xs);
    font-weight: var(--weight-semibold);
    letter-spacing: var(--tracking-wide);
    border: 1px solid transparent;
    white-space: nowrap;
  }

  .proto--sftp {
    color: var(--accent-text);
    background: var(--accent-soft);
    border-color: color-mix(in srgb, var(--accent) 26%, transparent);
  }

  .proto--ftps {
    color: var(--success-text);
    background: var(--success-bg);
    border-color: var(--success-border);
  }

  .proto--ftp {
    color: var(--warning-text);
    background: var(--warning-bg);
    border-color: var(--warning-border);
  }
</style>
