<script lang="ts">
  import { untrack } from "svelte";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import TextField from "../common/TextField.svelte";

  let {
    path,
    onsave,
    oncancel
  }: {
    path: string;
    onsave: (label: string, path: string) => void;
    oncancel: () => void;
  } = $props();

  let label = $state(untrack(() => path.split("/").filter(Boolean).pop() ?? "Favorite"));
  let draftPath = $state(untrack(() => path));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onsave(label.trim(), draftPath.trim());
  }
</script>

<form onsubmit={submit} aria-label="Save directory favorite">
  <Dialog title="Save directory favorite" {oncancel}>
    <div class="fields">
      <TextField label="Label" bind:value={label} maxlength={200} required />
      <TextField label="Path" bind:value={draftPath} required monospace />
    </div>
    {#snippet footer()}
      <Button variant="quiet" onclick={oncancel}>Cancel</Button>
      <Button
        variant="primary"
        type="submit"
        disabled={!label.trim() || !draftPath.trim()}
      >
        Save
      </Button>
    {/snippet}
  </Dialog>
</form>

<style>
  .fields {
    display: grid;
    gap: var(--space-12);
  }
</style>
