<script lang="ts">
  import {
    detectPlatform,
    shortcutGlyphs,
    shortcutText,
    type GlyphShortcut,
    type Platform
  } from "../../lib/platform/glyphs";

  let {
    shortcut,
    platform
  }: {
    shortcut: GlyphShortcut;
    platform?: Platform;
  } = $props();

  const resolved = $derived(platform ?? detectPlatform());
  const glyphs = $derived(shortcutGlyphs(shortcut, resolved));
  const label = $derived(shortcutText(shortcut, resolved));
</script>

<span class="kbd-group" role="img" aria-label={label} title={label}>
  {#each glyphs as glyph, index (index)}
    <kbd class="kbd" aria-hidden="true">{glyph}</kbd>
  {/each}
</span>

<style>
  .kbd-group {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--space-16);
    padding: 1px var(--space-4);
    border: 1px solid var(--border-default);
    border-bottom-width: 2px;
    border-radius: var(--radius-xs);
    background: var(--surface-sunken);
    color: var(--text-tertiary);
    font-family: var(--font-ui);
    font-size: var(--text-2xs);
    font-weight: var(--weight-medium);
    line-height: var(--leading-snug);
    white-space: nowrap;
  }
</style>
