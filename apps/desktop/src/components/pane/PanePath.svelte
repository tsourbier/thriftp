<script lang="ts">
  import type { Snippet } from "svelte";
  import BreadcrumbBar from "../browser/BreadcrumbBar.svelte";
  import IconButton from "../common/IconButton.svelte";

  let {
    path,
    canGoUp = true,
    loading = false,
    onnavigate,
    onup,
    onrefresh,
    actions
  }: {
    path: string;
    canGoUp?: boolean;
    loading?: boolean;
    onnavigate?: (path: string) => void;
    onup?: () => void;
    onrefresh?: () => void;
    /** Extra controls that belong to the path row, such as the pane menu. */
    actions?: Snippet;
  } = $props();
</script>

<IconButton
  icon="up-level"
  label="Parent directory"
  size="sm"
  disabled={!canGoUp}
  onclick={() => onup?.()}
/>
<BreadcrumbBar {path} hasLocation={Boolean(path)} {onnavigate} />
<IconButton
  icon="refresh"
  label="Refresh"
  size="sm"
  disabled={loading}
  onclick={() => onrefresh?.()}
/>
{#if actions}{@render actions()}{/if}
