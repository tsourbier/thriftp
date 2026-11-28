<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    label,
    value = $bindable(""),
    type = "text",
    placeholder,
    maxlength,
    min,
    max,
    autocomplete,
    required = false,
    monospace = false,
    spellcheck = true,
    description,
    trailing
  }: {
    label: string;
    value?: string;
    type?: "text" | "password" | "number";
    placeholder?: string;
    maxlength?: number;
    min?: number;
    max?: number;
    autocomplete?: HTMLInputElement["autocomplete"];
    required?: boolean;
    monospace?: boolean;
    spellcheck?: boolean;
    /** Shown under the input, never as the accessible name. */
    description?: string;
    trailing?: Snippet;
  } = $props();

  const id = $props.id();
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <div class="field__row">
    <input
      {id}
      class="field__input"
      class:field__input--mono={monospace}
      bind:value
      {type}
      {placeholder}
      {maxlength}
      {min}
      {max}
      {autocomplete}
      {required}
      {spellcheck}
      aria-describedby={description ? `${id}-description` : undefined}
    />
    {@render trailing?.()}
  </div>
  {#if description}
    <span class="field__description" id={`${id}-description`}>{description}</span>
  {/if}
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
  .field__row {
    display: flex;
    gap: var(--space-6);
    min-width: 0;
  }
  .field__row > input {
    flex: 1;
    min-width: 0;
  }
  .field__input {
    height: 28px;
    padding: 0 var(--space-8);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-inset);
    color: var(--text-primary);
    font: inherit;
    font-size: var(--text-sm);
  }
  .field__input--mono {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
  }
  .field__input:focus-visible {
    border-color: var(--border-accent);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .field__description {
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
  }
</style>
