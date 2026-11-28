<script lang="ts">
  import Menu from "./Menu.svelte";
  import type { MenuEntry } from "./menu-types";

  let {
    onselect = () => {}
  }: {
    onselect?: (id: string) => void;
  } = $props();

  const entries: MenuEntry[] = [
    { kind: "group", label: "Places" },
    {
      kind: "item",
      item: { id: "home", label: "Home", icon: "home", onselect: () => onselect("home") }
    },
    {
      kind: "item",
      item: {
        id: "docs",
        label: "Documents",
        icon: "folder",
        onselect: () => onselect("docs")
      }
    },
    {
      kind: "item",
      item: {
        id: "trash",
        label: "Trash",
        icon: "trash",
        onselect: () => onselect("trash")
      }
    },
    { kind: "separator" },
    {
      kind: "item",
      item: {
        id: "favorites",
        label: "Directory favorites",
        icon: "star",
        disabled: true
      }
    },
    { kind: "note", text: "Connect to a server to open its directory favourites." },
    { kind: "separator" },
    {
      kind: "item",
      item: {
        id: "delete",
        label: "Delete",
        icon: "trash",
        danger: true,
        shortcut: { key: "Delete", mod: true },
        onselect: () => onselect("delete")
      }
    }
  ];
</script>

<Menu label="Places and favorites" align="start" {entries}>
  {#snippet trigger({ open, toggle })}
    <button type="button" data-act="menu-trigger" aria-expanded={open} onclick={toggle}>
      More
    </button>
  {/snippet}
</Menu>
