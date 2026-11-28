<script lang="ts">
  import {
    applySplitKey,
    clampSplit,
    MAX_SPLIT_RATIO,
    MIN_SPLIT_RATIO
  } from "../../lib/workspace/layout";

  let {
    ratio,
    label = "Resize file panes",
    onchange,
    oncommit
  }: {
    ratio: number;
    label?: string;
    onchange?: (ratio: number) => void;
    oncommit?: (ratio: number) => void;
  } = $props();

  let element = $state<HTMLElement | null>(null);
  let dragging = $state(false);

  const percent = $derived(Math.round(ratio * 100));

  function ratioAt(clientX: number): number {
    const container = element?.parentElement;
    if (!container) {
      return ratio;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) {
      return ratio;
    }
    return clampSplit((clientX - rect.left) / rect.width);
  }

  function startDrag(event: PointerEvent) {
    dragging = true;
    element?.setPointerCapture?.(event.pointerId);
  }

  function drag(event: PointerEvent) {
    if (!dragging) {
      return;
    }
    onchange?.(ratioAt(event.clientX));
  }

  function endDrag(event: PointerEvent) {
    if (!dragging) {
      return;
    }
    dragging = false;
    element?.releasePointerCapture?.(event.pointerId);
    const next = ratioAt(event.clientX);
    if (next !== ratio) {
      onchange?.(next);
    }
    oncommit?.(next);
  }

  function keydown(event: KeyboardEvent) {
    const next = applySplitKey(ratio, event.key);
    if (next === ratio) {
      return;
    }
    event.preventDefault();
    onchange?.(next);
    oncommit?.(next);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
<div
  class="splitter"
  class:is-dragging={dragging}
  role="separator"
  aria-orientation="vertical"
  aria-label={label}
  aria-valuemin={Math.round(MIN_SPLIT_RATIO * 100)}
  aria-valuemax={Math.round(MAX_SPLIT_RATIO * 100)}
  aria-valuenow={percent}
  tabindex="0"
  bind:this={element}
  onpointerdown={startDrag}
  onpointermove={drag}
  onpointerup={endDrag}
  onpointercancel={endDrag}
  onkeydown={keydown}
  title="Drag to resize; use arrow keys, Home, End, or Enter to reset"
></div>

<style>
  .splitter {
    position: relative;
    z-index: 2;
    flex: none;
    width: 1px;
    background: var(--border-default);
    cursor: col-resize;
    touch-action: none;
  }
  .splitter::before {
    content: "";
    position: absolute;
    inset: 0 -5px;
  }
  .splitter:hover,
  .splitter.is-dragging {
    background: var(--accent);
  }
  .splitter:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: -2px;
  }
</style>
