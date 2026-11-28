<script lang="ts">
  import ContextMenu from "./ContextMenu.svelte";
  import type { MenuEntry } from "./menu-types";

  let {
    onselect = () => {},
    onclose = () => {}
  }: {
    onselect?: (id: string) => void;
    onclose?: () => void;
  } = $props();

  const entries: MenuEntry[] = [
    { kind: "item", item: { id: "open", label: "Open" } },
    {
      kind: "item",
      item: {
        id: "quick-look",
        label: "Quick look",
        shortcut: { key: " " },
        disabled: true
      }
    },
    { kind: "separator" },
    {
      kind: "item",
      item: { id: "delete", label: "Delete from server…", danger: true }
    }
  ];
</script>

<ContextMenu
  label="Readme.txt"
  x={40}
  y={60}
  {entries}
  onselect={(item) => onselect(item.id)}
  {onclose}
/>
