<script lang="ts">
  import { ICON_PATHS, ICON_VIEWBOX, type IconName } from "./icon-paths";

  let {
    name,
    size = 16,
    muted = false,
    label
  }: {
    name: IconName;
    size?: number;
    muted?: boolean;
    /** Provide only when the icon is the sole content of a control. */
    label?: string;
  } = $props();

  const paths = $derived(ICON_PATHS[name]);
</script>

<svg
  class="ico"
  class:ico--muted={muted}
  viewBox={ICON_VIEWBOX}
  width={size}
  height={size}
  role={label ? "img" : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : "true"}
  focusable="false"
>
  {#each paths as d (d)}
    <path {d} />
  {/each}
</svg>

<style>
  .ico {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .ico--muted {
    color: var(--text-tertiary);
  }
</style>
