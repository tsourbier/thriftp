<script lang="ts">
  import Button from "../common/Button.svelte";
  import EmptyState from "../common/EmptyState.svelte";
  import Composer from "./Composer.svelte";
  import ConnectRow from "./ConnectRow.svelte";
  import type {
    ConnectionHistoryEntry,
    DirectoryFavorite,
    Protocol,
    ServerFavoriteView
  } from "../../lib/ipc/types";
  import type { ParsedTarget } from "../../lib/connect/composer";

  /** A live session with no tab bound to it; selecting one rebinds it. */
  export type ReattachableSession = {
    connectionId: string;
    label: string;
    protocol: Protocol;
    host: string;
  };

  let {
    favorites = [],
    directoryFavorites = [],
    history = [],
    sessions = [],
    restoring = false,
    query = $bindable(""),
    lastError = null,
    selectedTargetId = undefined,
    onconnect,
    onsession,
    onrecent,
    ondirectoryfavorite,
    onedit,
    ondelete,
    onpin,
    oncreate,
    onclearhistory,
    onnavigate
  }: {
    favorites?: ServerFavoriteView[];
    directoryFavorites?: DirectoryFavorite[];
    history?: ConnectionHistoryEntry[];
    sessions?: ReattachableSession[];
    restoring?: boolean;
    query?: string;
    lastError?: string | null;
    selectedTargetId?: string;
    onconnect?: (favorite: ServerFavoriteView) => void;
    onsession?: (session: ReattachableSession) => void;
    onrecent?: (entry: ConnectionHistoryEntry) => void;
    ondirectoryfavorite?: (favorite: DirectoryFavorite) => void;
    onedit?: (favorite: ServerFavoriteView) => void;
    ondelete?: (favorite: ServerFavoriteView) => void;
    onpin?: (favorite: ServerFavoriteView, pinned: boolean) => void;
    oncreate?: () => void;
    onclearhistory?: () => void;
    /** The composer parsed a target with no saved profile. */
    onnavigate?: (target: ParsedTarget) => void;
  } = $props();

  const needle = $derived(query.trim().toLocaleLowerCase());

  const visibleFavorites = $derived(
    needle
      ? favorites.filter((favorite) =>
          [
            favorite.displayName,
            favorite.host,
            favorite.groupLabel ?? "",
            favorite.remotePath ?? "",
            favorite.username
          ].some((value) => value.toLocaleLowerCase().includes(needle))
        )
      : favorites
  );

  const profileName = $derived(
    new Map(
      favorites.map((favorite) => [favorite.connectionProfileId, favorite.displayName])
    )
  );

  function connectProfile(profileId: string) {
    const favorite = favorites.find((entry) => entry.connectionProfileId === profileId);
    if (favorite) {
      onconnect?.(favorite);
    }
  }

  function protocolOf(favorite: DirectoryFavorite): Protocol | null {
    return (
      favorites.find(
        (entry) => entry.connectionProfileId === favorite.connectionProfileId
      )?.protocol ?? null
    );
  }
</script>

<section class="connect" aria-label="Connect to a server">
  <div class="connect__panel">
    <header class="connect__head">
      <h2 class="connect__title">Connect to a server</h2>
      <p class="connect__sub">
        Pick a saved host or add a new one. Credentials are read from the system keychain
        or your SSH agent — never typed into the window.
      </p>
    </header>

    {#if restoring}
      <p class="connect__progress" role="status">Restoring your last session…</p>
    {/if}

    <div class="connect__body" class:connect__body--inert={restoring}>
      {#if sessions.length > 0}
        <section class="connect__section" aria-labelledby="connect-sessions">
          <h3 class="connect__label" id="connect-sessions">Open sessions</h3>
          {#each sessions as session (session.connectionId)}
            <ConnectRow
              title={session.label}
              host={session.host}
              protocol={session.protocol}
              icon="link"
              onactivate={() => onsession?.(session)}
            />
          {/each}
        </section>
      {/if}

      <section class="connect__section" aria-labelledby="connect-servers">
        <h3 class="connect__label" id="connect-servers">Saved servers</h3>
        {#if visibleFavorites.length === 0}
          {#if favorites.length === 0}
            <EmptyState
              icon="server"
              title="No saved servers yet"
              detail="Save a host once and it is one click away from here."
            />
          {:else}
            <EmptyState icon="search" title="No matching servers" />
          {/if}
        {:else}
          {#each visibleFavorites as favorite (favorite.id)}
            <ConnectRow
              title={favorite.displayName}
              host={`${favorite.host}:${favorite.port}`}
              meta={favorite.username}
              groupLabel={favorite.groupLabel}
              protocol={favorite.protocol}
              pinned={favorite.pinned}
              pinLabel={favorite.pinned ? "Unpin" : "Pin"}
              onactivate={() => onconnect?.(favorite)}
              onpin={() => onpin?.(favorite, !favorite.pinned)}
              onedit={() => onedit?.(favorite)}
              ondelete={() => ondelete?.(favorite)}
            />
          {/each}
        {/if}
      </section>

      {#if directoryFavorites.length > 0}
        <section class="connect__section" aria-labelledby="connect-directories">
          <h3 class="connect__label" id="connect-directories">Directory favourites</h3>
          {#each directoryFavorites as favorite (favorite.id)}
            <ConnectRow
              title={favorite.label}
              host={favorite.path}
              meta={profileName.get(favorite.connectionProfileId) ?? null}
              protocol={protocolOf(favorite)}
              icon="folder"
              onactivate={() => ondirectoryfavorite?.(favorite)}
            />
          {/each}
        </section>
      {/if}

      {#if history.length > 0}
        <section class="connect__section" aria-labelledby="connect-recents">
          <div class="connect__section-head">
            <h3 class="connect__label" id="connect-recents">Recent connections</h3>
            <Button size="sm" onclick={() => onclearhistory?.()}>Clear history</Button>
          </div>
          {#each history as entry (entry.connectionProfileId + entry.lastUsedAt)}
            <ConnectRow
              title={entry.displayName}
              host={`${entry.host}:${entry.port}`}
              meta={new Date(entry.lastUsedAt).toLocaleString()}
              protocol={entry.protocol}
              icon="clock"
              onactivate={() => onrecent?.(entry)}
            />
          {/each}
        </section>
      {/if}

      <div class="connect__footer">
        <Composer
          profiles={favorites}
          disabled={restoring}
          bind:query
          {lastError}
          onconnect={connectProfile}
          onedit={(target) => onnavigate?.(target)}
        />
        <div class="connect__actions">
          <Button size="sm" disabled={restoring} onclick={() => oncreate?.()}>
            New connection…
          </Button>
          {#if selectedTargetId}
            <span class="connect__remembered">
              Last selected: {profileName.get(selectedTargetId) ?? selectedTargetId}
            </span>
          {/if}
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .connect {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: clamp(24px, 7vh, 64px) var(--space-16) var(--space-32);
  }
  .connect__panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
    width: 100%;
    max-width: 424px;
  }
  .connect__head {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  .connect__title {
    margin: 0;
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
    letter-spacing: var(--tracking-tight);
    color: var(--text-primary);
  }
  .connect__sub {
    margin: 0;
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
    color: var(--text-secondary);
    text-wrap: pretty;
  }
  .connect__progress {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--text-tertiary);
  }
  .connect__body {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
  }
  .connect__body--inert {
    opacity: 0.6;
  }
  .connect__section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  .connect__section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-8);
  }
  .connect__label {
    margin: 0;
    font-size: var(--text-2xs);
    font-weight: var(--weight-medium);
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--text-tertiary);
  }
  .connect__footer {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
  }
  .connect__actions {
    display: flex;
    align-items: center;
    gap: var(--space-8);
  }
  .connect__remembered {
    font-size: var(--text-2xs);
    color: var(--text-tertiary);
  }

  @media (max-height: 780px) {
    .connect {
      padding-block: var(--space-20) var(--space-16);
    }
    .connect__panel {
      gap: var(--space-8);
    }
    .connect__sub {
      display: none;
    }
  }
</style>
