<script lang="ts">
  let {
    label,
    value = $bindable(""),
    options,
    disabled = false
  }: {
    label: string;
    value?: string;
    options: { value: string; label: string }[];
    disabled?: boolean;
  } = $props();

  const id = $props.id();
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <select {id} class="field__select" bind:value {disabled}>
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
</div>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }
  .field__label {
    color: var(--text-tertiary);
    font-size: var(--text-xs);
  }
  .field__select {
    height: 28px;
    padding: 0 var(--space-6);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    color: var(--text-primary);
    font: inherit;
    font-size: var(--text-sm);
  }
  .field__select:focus-visible {
    border-color: var(--border-accent);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
</style>
