<script lang="ts">
  import Button from "../common/Button.svelte";
  import Icon from "../common/Icon.svelte";
  import type { ServerFavoriteView } from "../../lib/ipc/types";
  import { resolveTarget, type ParsedTarget } from "../../lib/connect/composer";

  let {
    profiles = [],
    disabled = false,
    query = $bindable(""),
    lastError = null,
    onconnect,
    onedit,
    onexit
  }: {
    profiles?: ServerFavoriteView[];
    disabled?: boolean;
    query?: string;
    /** The previous attempt's failure, kept until a new attempt starts. */
    lastError?: string | null;
    /** Starts `connecting` for a saved profile. */
    onconnect?: (profileId: string) => void;
    /** Opens the editor prefilled; never creates a profile implicitly. */
    onedit?: (target: ParsedTarget) => void;
    /** Escape on an empty input leaves the view. */
    onexit?: () => void;
  } = $props();

  let message = $state<{ tone: "error" | "info"; text: string } | null>(null);
  let candidates = $state<ServerFavoriteView[]>([]);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (disabled) {
      return;
    }
    candidates = [];
    const match = resolveTarget(query, profiles);
    switch (match.kind) {
      case "unique":
        message = null;
        onconnect?.(match.profileId);
        break;
      case "ambiguous":
        message = null;
        candidates = profiles.filter((profile) =>
          match.profileIds.includes(profile.connectionProfileId)
        );
        break;
      case "unknown":
        message = null;
        onedit?.(match.parsed);
        break;
      case "none":
        message = { tone: "info", text: "Type a host, or pick a saved server above." };
        break;
      case "invalid":
        message = { tone: "error", text: match.reason };
        break;
    }
  }

  function keydown(event: KeyboardEvent) {
    if (event.key !== "Escape") {
      return;
    }
    event.stopPropagation();
    if (query) {
      query = "";
      message = null;
      candidates = [];
      return;
    }
    onexit?.();
  }
</script>

<form class="composer" onsubmit={submit}>
  <label class="composer__field">
    <span class="composer__label">Connect to</span>
    <span class="composer__input">
      <Icon name="server" size={14} muted />
      <input
        type="text"
        bind:value={query}
        {disabled}
        placeholder="user@host:port"
        spellcheck="false"
        autocomplete="off"
        onkeydown={keydown}
      />
    </span>
  </label>

  {#if candidates.length > 0}
    <ul class="composer__candidates" aria-label="Matching servers">
      {#each candidates as candidate (candidate.connectionProfileId)}
        <li>
          <button
            type="button"
            onclick={() => onconnect?.(candidate.connectionProfileId)}
          >
            {candidate.displayName}
            <span class="composer__candidate-host mono"
              >{candidate.host}:{candidate.port}</span
            >
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  {#if message}
    <p class="composer__note" class:composer__note--error={message.tone === "error"}>
      {message.text}
    </p>
  {:else if lastError}
    <p class="composer__note composer__note--error">{lastError}</p>
  {/if}

  <div class="composer__actions">
    <Button type="submit" variant="primary" size="sm" {disabled}>Connect</Button>
  </div>
</form>

<style>
  .composer {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
    padding-top: var(--space-12);
    border-top: 1px solid var(--border-subtle);
  }
  .composer__field {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  .composer__label {
    font-size: var(--text-2xs);
    font-weight: var(--weight-medium);
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--text-tertiary);
  }
  .composer__input {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    padding: 0 var(--space-8);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    background: var(--surface-base);
  }
  .composer__input:focus-within {
    border-color: var(--border-accent);
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .composer__input input {
    flex: 1 1 auto;
    min-width: 0;
    height: var(--h-row);
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
    font-family: var(--font-mono);
    font-size: var(--text-sm);
  }
  .composer__input input:focus {
    outline: none;
  }
  .composer__candidates {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .composer__candidates button {
    display: flex;
    justify-content: space-between;
    gap: var(--space-8);
    width: 100%;
    padding: var(--space-6) var(--space-8);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: var(--surface-base);
    color: var(--text-primary);
    font: inherit;
    font-size: var(--text-sm);
    text-align: left;
    cursor: pointer;
  }
  .composer__candidates button:hover {
    background: var(--surface-hover);
  }
  .composer__candidates button:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }
  .composer__candidate-host {
    font-size: var(--text-xs);
    color: var(--text-tertiary);
  }
  .composer__note {
    margin: 0;
    font-size: var(--text-xs);
    line-height: var(--leading-snug);
    color: var(--text-secondary);
  }
  .composer__note--error {
    color: var(--danger-text);
  }
  .composer__actions {
    display: flex;
    justify-content: flex-end;
  }
</style>
