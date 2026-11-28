<script lang="ts">
  import type { ReusableCredential } from "../../lib/ipc/types";
  import Button from "../common/Button.svelte";
  import Dialog from "../common/Dialog.svelte";

  let {
    credentials,
    onselect,
    oncancel
  }: {
    credentials: ReusableCredential[];
    onselect: (credentialRefId: string) => void;
    oncancel: () => void;
  } = $props();
</script>

<Dialog title="Reuse a saved credential" {oncancel}>
  {#if credentials.length === 0}
    <p>No compatible saved credentials are available.</p>
  {:else}
    <ul class="choices">
      {#each credentials as credential (credential.credentialRefId)}
        <li>
          <button type="button" onclick={() => onselect(credential.credentialRefId)}>
            <span class="choices__name">
              {credential.protocol} · {credential.username}@{credential.host}:{credential.port}
            </span>
            <span class="choices__meta">
              {credential.affectedFavoriteCount} favorites
            </span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet footer()}
    <Button variant="quiet" onclick={oncancel}>Cancel</Button>
  {/snippet}
</Dialog>

<style>
  .choices {
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .choices button {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-12);
    width: 100%;
    height: 26px;
    padding: 0 var(--space-8);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--text-primary);
    font: inherit;
    font-size: var(--text-sm);
    text-align: left;
  }
  .choices button:hover,
  .choices button:focus-visible {
    background: var(--accent-soft);
    color: var(--accent-text);
  }
  .choices__name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .choices__meta {
    flex: none;
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
  }
</style>
