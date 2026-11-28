<script lang="ts">
  import IconButton from "../common/IconButton.svelte";
  import Menu from "../common/Menu.svelte";
  import type { MenuEntry } from "../common/menu-types";
  import type { Place } from "../../lib/browser/places";
  import type { DirectoryFavorite } from "../../lib/ipc/types";

  let {
    source,
    places = [],
    directoryFavorites = [],
    favoritesAvailable = false,
    favoritesReason = "Connect to a server to open its directory favourites.",
    currentPath = ".",
    showHidden = false,
    onplace,
    onfavorite,
    onnewfolder,
    onrefresh,
    onshowhidden,
    onfavoritecurrent
  }: {
    source: "local" | "remote";
    places?: Place[];
    directoryFavorites?: DirectoryFavorite[];
    favoritesAvailable?: boolean;
    favoritesReason?: string;
    currentPath?: string;
    showHidden?: boolean;
    onplace?: (place: Place) => void;
    onfavorite?: (favorite: DirectoryFavorite) => void;
    onnewfolder?: () => void;
    onrefresh?: () => void;
    onshowhidden?: () => void;
    onfavoritecurrent?: () => void;
  } = $props();

  const isLocal = $derived(source === "local");
  const menuLabel = $derived(isLocal ? "Local places and favorites" : "Remote options");

  const placeEntries: MenuEntry[] = $derived(
    places.length === 0
      ? []
      : [
          { kind: "group", label: "Places" },
          ...places.map<MenuEntry>((place) => ({
            kind: "item",
            item: {
              id: `place-${place.id}`,
              label: place.label,
              icon: place.icon,
              current: place.path === currentPath,
              onselect: () => onplace?.(place)
            }
          }))
        ]
  );

  const favoriteEntries: MenuEntry[] = $derived(
    favoritesAvailable
      ? [
          { kind: "group", label: "Directory favorites" },
          ...(directoryFavorites.length === 0
            ? [
                {
                  kind: "note",
                  text: "No directory favorites on this connection yet."
                } satisfies MenuEntry
              ]
            : directoryFavorites.map<MenuEntry>((favorite) => ({
                kind: "item",
                item: {
                  id: `favorite-${favorite.id}`,
                  label: favorite.label,
                  icon: "star",
                  detail: favorite.path,
                  current: favorite.path === currentPath,
                  onselect: () => onfavorite?.(favorite)
                }
              })))
        ]
      : [
          {
            kind: "item",
            item: {
              id: "favorites-unavailable",
              label: "Directory favorites",
              icon: "star",
              disabled: true
            }
          },
          { kind: "note", text: favoritesReason }
        ]
  );

  const entries: MenuEntry[] = $derived([
    ...placeEntries,
    { kind: "separator" },
    { kind: "group", label: "This folder" },
    {
      kind: "item",
      item: {
        id: "new-folder",
        label: "New folder…",
        icon: "folder-plus",
        shortcut: { key: "n", mod: true, shift: true },
        onselect: () => onnewfolder?.()
      }
    },
    {
      kind: "item",
      item: {
        id: "refresh",
        label: "Refresh",
        icon: "refresh",
        shortcut: { key: "F5" },
        onselect: () => onrefresh?.()
      }
    },
    {
      kind: "item",
      item: {
        id: "show-hidden",
        label: showHidden ? "Hide dotfiles" : "Show hidden files",
        icon: showHidden ? "eye-off" : "eye",
        shortcut: { key: "h", mod: true, shift: true },
        checked: showHidden,
        onselect: () => onshowhidden?.()
      }
    },
    ...(favoritesAvailable
      ? [
          {
            kind: "item",
            item: {
              id: "favorite-current",
              label: "Favorite this folder…",
              icon: "star",
              onselect: () => onfavoritecurrent?.()
            }
          } satisfies MenuEntry
        ]
      : []),
    { kind: "separator" },
    ...favoriteEntries
  ]);
</script>

<Menu label={menuLabel} align={isLocal ? "start" : "end"} {entries}>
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
</Menu>
