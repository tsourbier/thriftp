<script lang="ts">
  import { untrack } from "svelte";
  import Button from "./Button.svelte";
  import Dialog from "./Dialog.svelte";
  import TextField from "./TextField.svelte";

  let {
    title,
    label,
    initial = "",
    onsubmit,
    oncancel
  }: {
    title: string;
    label: string;
    initial?: string;
    onsubmit: (value: string) => void;
    oncancel: () => void;
  } = $props();

  let value = $state(untrack(() => initial));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed) {
      onsubmit(trimmed);
    }
  }
</script>

<form onsubmit={submit} aria-label={title}>
  <Dialog {title} {oncancel}>
    <TextField {label} bind:value maxlength={200} />
    {#snippet footer()}
      <Button variant="quiet" onclick={oncancel}>Cancel</Button>
      <Button variant="primary" type="submit" disabled={!value.trim()}>OK</Button>
    {/snippet}
  </Dialog>
</form>
