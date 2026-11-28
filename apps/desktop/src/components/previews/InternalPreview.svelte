<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { ipc } from "../../lib/ipc/client";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import type { BrowserSource } from "../../lib/ipc/types";

  let {
    source,
    connectionId = null,
    path,
    name,
    onclose
  }: {
    source: BrowserSource;
    connectionId?: string | null;
    path: string;
    name: string;
    onclose: () => void;
  } = $props();

  type Phase = "idle" | "loading" | "text" | "image" | "metadata" | "error";

  let phase: Phase = $state("idle");
  let content = $state("");
  let message = $state("");
  let truncated = $state(false);
  let previewId = $state<string | null>(null);
  let consentNeeded = $state(untrack(() => source === "remote"));

  onMount(() => {
    if (source === "local") {
      void openPreview(false);
    }
  });

  async function openPreview(allowDownload: boolean) {
    consentNeeded = false;
    phase = "loading";
    try {
      const result = await ipc.previewOpen(
        source,
        path,
        connectionId ?? undefined,
        allowDownload
      );
      previewId = result.previewId;
      if (result.mode === "metadata") {
        message = result.reason ?? "Only file metadata is available for this file.";
        phase = "metadata";
        return;
      }
      if (result.mode === "native") {
        message = "Opened with the operating system's default application.";
        phase = "metadata";
        return;
      }
      const preview = await ipc.previewRead(source, path, previewId ?? undefined);
      content = preview.content;
      truncated = preview.truncated;
      phase = preview.kind;
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
      phase = "error";
    }
  }

  async function close() {
    if (previewId) {
      try {
        await ipc.previewClose(previewId);
      } catch {
        // Closing a preview must never block the UI.
      }
    }
    onclose();
  }

  function mimeType() {
    const extension = name.split(".").pop()?.toLowerCase() ?? "";
    switch (extension) {
      case "png":
        return "image/png";
      case "jpg":
      case "jpeg":
        return "image/jpeg";
      case "gif":
        return "image/gif";
      case "webp":
        return "image/webp";
      case "bmp":
        return "image/bmp";
      case "svg":
        return "image/svg+xml";
      default:
        return "application/octet-stream";
    }
  }
</script>

<Dialog title={name} size="panel" oncancel={close}>
  {#if consentNeeded}
    <p>
      This file is on the remote server. Previewing it downloads the file temporarily and
      is limited to 25 MB.
    </p>
    <button type="button" onclick={() => openPreview(true)}>Download for preview</button>
  {:else if phase === "loading"}
    <p role="status">Loading preview…</p>
  {:else if phase === "text"}
    {#if truncated}
      <p class="notice" role="status">Preview truncated at the inline size limit.</p>
    {/if}
    <pre>{content}</pre>
  {:else if phase === "image"}
    <img src={`data:${mimeType()};base64,${content}`} alt={name} />
  {:else if phase === "metadata" || phase === "error"}
    <p class:error={phase === "error"} role={phase === "error" ? "alert" : "status"}>
      {message}
    </p>
  {/if}
  {#snippet footer()}
    <Button variant="quiet" onclick={close}>Close</Button>
  {/snippet}
</Dialog>

<style>
  pre {
    margin: 0;
    padding: var(--space-10);
    overflow: auto;
    max-height: 60vh;
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-primary);
  }
  img {
    max-width: 100%;
    max-height: 60vh;
    object-fit: contain;
  }
  .notice {
    color: var(--text-tertiary);
    font-size: var(--text-xs);
  }
  .error {
    color: var(--danger-text);
  }
</style>
