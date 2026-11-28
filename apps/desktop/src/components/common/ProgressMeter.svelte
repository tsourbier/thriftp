<script lang="ts">
  let {
    value,
    state = "active",
    aggregate = false,
    label
  }: {
    /** Completion as a 0..1 fraction. */
    value: number;
    state?: "active" | "paused" | "done" | "error";
    aggregate?: boolean;
    label?: string;
  } = $props();

  const percent = $derived(Math.round(Math.min(1, Math.max(0, value || 0)) * 100));
</script>

<span
  class="meter"
  class:meter--agg={aggregate}
  class:meter--danger={state === "error"}
  class:meter--done={state === "done"}
  class:meter--paused={state === "paused"}
  role="progressbar"
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={percent}
  aria-label={label}
>
  <span class="meter__fill" style:width="{percent}%"></span>
</span>

<style>
  .meter {
    position: relative;
    display: block;
    height: 3px;
    width: 100%;
    border-radius: var(--radius-full);
    background: var(--surface-inset);
    overflow: hidden;
  }

  .meter--agg {
    width: 84px;
  }

  .meter__fill {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: var(--radius-full);
    background: var(--accent);
    transition: width var(--dur-2) var(--ease-out);
  }

  .meter--danger .meter__fill {
    background: var(--danger-mark);
  }

  .meter--done .meter__fill {
    background: var(--success-mark);
  }

  .meter--paused .meter__fill {
    background: var(--border-strong);
  }
</style>
