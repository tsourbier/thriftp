<script lang="ts">
  import { untrack } from "svelte";
  import type { ConflictPolicy } from "../../lib/ipc/types";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import TextField from "../common/TextField.svelte";

  let {
    destination,
    onexisting,
    oncancel
  }: {
    destination: string;
    onexisting: (policy: ConflictPolicy, applyToAll: boolean, renamed?: string) => void;
    oncancel: () => void;
  } = $props();

  let applyToAll = $state(false);
  let renamed = $state(untrack(() => renameCandidate(destination)));

  function renameCandidate(path: string) {
    const slash = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
    const directory = slash >= 0 ? path.slice(0, slash + 1) : "";
    const name = slash >= 0 ? path.slice(slash + 1) : path;
    const dot = name.lastIndexOf(".");
    return dot > 0
      ? `${directory}${name.slice(0, dot)} (1)${name.slice(dot)}`
      : `${directory}${name} (1)`;
  }
</script>

<Dialog title="File already exists" role="alertdialog" wide {oncancel}>
  <p><code>{destination}</code> already exists at the destination.</p>

  <TextField label="Rename to" bind:value={renamed} monospace />

  <label class="apply">
    <input type="checkbox" bind:checked={applyToAll} />
    Apply to all remaining conflicts
  </label>

  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
    <Button onclick={() => onexisting("skip", applyToAll)}>Skip</Button>
    <Button onclick={() => onexisting("rename", applyToAll, renamed)}>Rename</Button>
    <Button variant="danger" onclick={() => onexisting("overwrite", applyToAll)}>
      Overwrite
    </Button>
  {/snippet}
</Dialog>

<style>
  .apply {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    margin-top: var(--space-12);
    color: var(--text-secondary);
    font-size: var(--text-xs);
  }
</style>
