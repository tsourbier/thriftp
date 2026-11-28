<script lang="ts">
  import Popover from "./Popover.svelte";

  let { onpick }: { onpick?: (value: string) => void } = $props();
</script>

<Popover label="Harness menu" role="menu">
  {#snippet trigger({ open, toggle })}
    <button type="button" aria-pressed={open} onclick={toggle}>Open menu</button>
  {/snippet}
  {#snippet children({ close })}
    <button
      type="button"
      role="menuitem"
      onclick={() => {
        onpick?.("first");
        close();
      }}
    >
      First
    </button>
    <button type="button" role="menuitem" onclick={() => onpick?.("second")}>
      Second
    </button>
  {/snippet}
</Popover>

<p>Outside</p>
