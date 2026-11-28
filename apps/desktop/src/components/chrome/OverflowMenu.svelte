<script lang="ts">
  import IconButton from "../common/IconButton.svelte";
  import Menu from "../common/Menu.svelte";
  import type { MenuEntry } from "../common/menu-types";

  let {
    connected = false,
    onpreferences = () => {},
    onautomation = () => {},
    onnewconnection = () => {},
    onnewsavedserver = () => {},
    onsaveactive = () => {},
    onpalette = () => {}
  }: {
    /** True while the remote pane holds a session worth saving. */
    connected?: boolean;
    onpreferences?: () => void;
    onautomation?: () => void;
    onnewconnection?: () => void;
    onnewsavedserver?: () => void;
    onsaveactive?: () => void;
    onpalette?: () => void;
  } = $props();

  // FR-006: every application-level action the deleted sidebar carried lives
  // here, so nothing becomes unreachable when there is no sidebar.
  const entries: MenuEntry[] = $derived([
    { kind: "group", label: "Application" },
    {
      kind: "item",
      item: { id: "preferences", label: "Preferences…", onselect: onpreferences }
    },
    {
      kind: "item",
      item: { id: "automation", label: "MCP automation…", onselect: onautomation }
    },
    { kind: "separator" },
    { kind: "group", label: "Connections" },
    {
      kind: "item",
      item: { id: "new-connection", label: "New connection…", onselect: onnewconnection }
    },
    {
      kind: "item",
      item: {
        id: "new-saved-server",
        label: "New saved server…",
        onselect: onnewsavedserver
      }
    },
    {
      kind: "item",
      item: {
        id: "save-active",
        label: "Save current connection…",
        disabled: !connected,
        onselect: onsaveactive
      }
    },
    { kind: "separator" },
    {
      kind: "item",
      item: {
        id: "palette",
        label: "Command palette…",
        shortcut: { key: "k", mod: true },
        onselect: onpalette
      }
    }
  ]);
</script>

<Menu label="Application menu" {entries}>
  {#snippet trigger({ open, toggle })}
    <IconButton
      icon="more"
      label="Application menu"
      size="sm"
      pressed={open}
      onclick={toggle}
    />
  {/snippet}
</Menu>
