<script lang="ts">
  import Icon from "../common/Icon.svelte";
  import IconButton from "../common/IconButton.svelte";
  import Popover from "../common/Popover.svelte";
  import type { IconName } from "../common/icon-paths";
  import type { Place } from "../../lib/browser/places";
  import type { DirectoryFavorite } from "../../lib/ipc/types";

  let {
    source,
    places = [],
    directoryFavorites = [],
    favoritesAvailable = false,
    favoritesReason = "Connect to a server to open its directory favourites.",
    currentPath = ".",
    onplace,
    onfavorite
  }: {
    source: "local" | "remote";
    places?: Place[];
    directoryFavorites?: DirectoryFavorite[];
    favoritesAvailable?: boolean;
    favoritesReason?: string;
    currentPath?: string;
    onplace?: (place: Place) => void;
    onfavorite?: (favorite: DirectoryFavorite) => void;
  } = $props();

  const isLocal = $derived(source === "local");
  const menuLabel = $derived(isLocal ? "Local places and favorites" : "Remote options");

  function placeIcon(place: Place): IconName {
    return place.icon;
  }
</script>

<Popover label={menuLabel} role="menu" align={isLocal ? "start" : "end"}>
  {#snippet trigger({ open, toggle })}
    <span data-act={isLocal ? "local-places" : "remote-more"}>
      <IconButton
        icon="more"
        label={isLocal ? "More local actions" : "More remote actions"}
        pressed={open}
        onclick={toggle}
      />
    </span>
  {/snippet}
  {#snippet children({ close })}
    {#if places.length > 0}
      <p class="menu__group">Places</p>
      {#each places as place (place.id)}
        <button
          type="button"
          class="menu__item"
          class:menu__item--current={place.path === currentPath}
          aria-current={place.path === currentPath ? "true" : undefined}
          onclick={() => {
            onplace?.(place);
            close();
          }}
        >
          <span class="menu__icon" aria-hidden="true">
            <Icon name={placeIcon(place)} size={14} muted />
          </span>
          <span class="menu__label">{place.label}</span>
        </button>
      {/each}
    {/if}

    {#if places.length > 0}
      <div class="menu__sep" role="presentation"></div>
    {/if}

    {#if !favoritesAvailable}
      <button
        type="button"
        class="menu__item"
        disabled
        aria-describedby={`pane-menu-${source}-favorites-note`}
      >
        <span class="menu__icon" aria-hidden="true">
          <Icon name="star" size={14} muted />
        </span>
        <span class="menu__label">Directory favorites</span>
      </button>
      <p class="menu__note" id={`pane-menu-${source}-favorites-note`}>
        {favoritesReason}
      </p>
    {:else}
      <p class="menu__group">Directory favorites</p>
      {#if directoryFavorites.length === 0}
        <p class="menu__note">No directory favorites on this connection yet.</p>
      {:else}
        {#each directoryFavorites as favorite (favorite.id)}
          <button
            type="button"
            class="menu__item"
            aria-current={favorite.path === currentPath ? "true" : undefined}
            onclick={() => {
              onfavorite?.(favorite);
              close();
            }}
          >
            <span class="menu__icon" aria-hidden="true">
              <Icon name="star" size={14} muted />
            </span>
            <span class="menu__label">{favorite.label}</span>
            <span class="menu__path">{favorite.path}</span>
          </button>
        {/each}
      {/if}
    {/if}
  {/snippet}
</Popover>

<style>
  .menu__group {
    margin: var(--space-2) var(--space-6) var(--space-2);
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
    font-weight: 600;
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
  }
  .menu__note {
    margin: 0;
    padding: var(--space-2) var(--space-6);
    color: var(--text-tertiary);
    font-size: var(--text-sm);
  }
  .menu__item {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    width: 100%;
    height: var(--h-row);
    padding: 0 var(--space-6);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: default;
  }
  .menu__item:hover,
  .menu__item:focus-visible {
    background: var(--surface-selected);
  }
  .menu__item--current {
    font-weight: 600;
  }
  .menu__icon {
    display: inline-flex;
    flex: none;
  }
  .menu__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--text-sm);
  }
  .menu__path {
    flex: none;
    max-width: 50%;
    overflow: hidden;
    color: var(--text-tertiary);
    font-size: var(--text-2xs);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .menu__sep {
    height: 1px;
    margin: var(--space-2) 0;
    background: var(--border-subtle);
  }
</style>
