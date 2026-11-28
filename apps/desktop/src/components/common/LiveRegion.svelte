<script lang="ts">
  import { announcement } from "../../lib/accessibility/announcer.svelte";

  const live = $derived(announcement());
</script>

<div class="live" role="status" aria-live="polite" aria-atomic="true" data-live-region>
  {#key live.seq}
    <span>{live.text}</span>
  {/key}
</div>

<style>
  .live {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
