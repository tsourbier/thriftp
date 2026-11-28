<script lang="ts">
  import type { Preferences } from "../../lib/ipc/types";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";
  import SelectField from "../common/SelectField.svelte";

  let {
    preferences = $bindable(),
    onsave,
    oncancel
  }: {
    preferences: Preferences;
    onsave: (preferences: Preferences) => void;
    oncancel: () => void;
  } = $props();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onsave(preferences);
  }
</script>

<form onsubmit={submit} aria-label="Preferences">
  <Dialog title="Preferences" {oncancel}>
    <div class="grid">
      <SelectField
        label="Theme"
        bind:value={preferences.theme}
        options={[
          { value: "system", label: "System" },
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" }
        ]}
      />
      <SelectField
        label="Preview mode"
        bind:value={preferences.previewMode}
        options={[
          { value: "auto", label: "Automatic" },
          { value: "native", label: "Native when available" },
          { value: "internal", label: "Internal" }
        ]}
      />
      <div class="field">
        <label class="field__label" for="preferences-concurrency">
          Default concurrency
        </label>
        <input
          id="preferences-concurrency"
          class="field__input"
          type="number"
          min="1"
          max="16"
          bind:value={preferences.defaultConcurrency}
        />
      </div>
      <div class="checks">
        <label class="check">
          <input type="checkbox" bind:checked={preferences.restoreTabs} />
          Restore open tabs on launch
        </label>
        <label class="check">
          <input type="checkbox" bind:checked={preferences.showHiddenFiles} />
          Show hidden files by default
        </label>
      </div>
    </div>
    {#snippet footer()}
      <Button variant="quiet" onclick={oncancel}>Cancel</Button>
      <Button variant="primary" type="submit">Save</Button>
    {/snippet}
  </Dialog>
</form>

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-12);
  }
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
  .field__input:focus-visible {
    border-color: var(--border-accent);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .checks {
    display: grid;
    gap: var(--space-8);
    align-content: end;
  }
  .check {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    color: var(--text-secondary);
    font-size: var(--text-xs);
  }
</style>
