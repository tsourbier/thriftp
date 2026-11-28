import { cleanup, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppShell from "../../components/chrome/AppShell.svelte";
import Titlebar from "../../components/chrome/Titlebar.svelte";
import StatusBar from "../../components/chrome/StatusBar.svelte";
import BreadcrumbBar from "../../components/browser/BreadcrumbBar.svelte";
import PaneWorkspaceHarness from "../../components/pane/pane-workspace.harness.svelte";
import Toolbar from "../../components/chrome/Toolbar.svelte";
import CommandPalette from "../../components/workspace/CommandPalette.svelte";
import { buildEntries } from "../commands/registry";
import { createRawSnippet } from "svelte";

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

vi.mock("../ipc/client", () => ({
  ipc: {
    openLocal: vi.fn().mockResolvedValue({ listingId: "local-1" }),
    openRemote: vi.fn().mockResolvedValue({ listingId: "remote-1" }),
    cancelListing: vi.fn().mockResolvedValue({ cancelled: true })
  }
}));

afterEach(cleanup);

describe("workspace accessibility", () => {
  it("renders exactly two panes and no sidebar landmark", () => {
    const { container } = render(AppShell, {
      props: {
        titlebar: snippet("<header>Thriftp</header>"),
        panes: snippet(
          '<div><section aria-label="Local files"></section><section aria-label="Remote files"></section></div>'
        )
      }
    });

    const panes = Array.from(
      container.querySelectorAll(".shell__area--panes section")
    ).map((pane) => pane.getAttribute("aria-label"));
    expect(panes).toEqual(["Local files", "Remote files"]);
    expect(container.querySelector("[role='complementary']")).toBeNull();
    expect(container.querySelector("aside")).toBeNull();
    expect(container.querySelector("[role='navigation']")).toBeNull();
  });

  it("keeps the local pane on the left and the remote pane on the right", () => {
    const { container } = render(PaneWorkspaceHarness, { props: { connectionId: null } });
    const panes = Array.from(container.querySelectorAll("section.pane"));

    expect(panes).toHaveLength(2);
    expect(panes[0]?.getAttribute("aria-label")).toBe("Local files");
    expect(panes[1]?.getAttribute("aria-label")).toBe("Remote files");
  });

  it("orders focus from the header through the panes to the status bar", () => {
    const { container } = render(AppShell, {
      props: {
        titlebar: snippet('<header><button type="button">Preferences</button></header>'),
        toolbar: snippet('<button type="button">Upload</button>'),
        panes: snippet('<div class="viewport" role="listbox" tabindex="0"></div>'),
        statusbar: snippet('<footer><span role="status">Ready</span></footer>')
      }
    });

    const order = Array.from(
      container.querySelectorAll<HTMLElement>("header, button, [role='listbox'], footer")
    );
    const labels = order.map((element) =>
      element instanceof HTMLButtonElement ? element.textContent : element.tagName
    );

    expect(labels).toEqual(["HEADER", "Preferences", "Upload", "DIV", "FOOTER"]);
  });

  it("announces connection state in the title bar and status bar", () => {
    render(Titlebar, {
      props: { title: "Thriftp", state: "connected", statusLabel: "Example" }
    });
    render(StatusBar, { props: { connectionState: "connected" } });

    expect(screen.getByText("Connected")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Connected");
  });

  it("marks the current breadcrumb and exposes full paths", () => {
    render(BreadcrumbBar, { props: { path: "/srv/www/app" } });
    const current = screen.getByRole("button", { name: "/srv/www/app" });
    expect(current.getAttribute("aria-current")).toBe("location");
    expect(current.getAttribute("title")).toBe("/srv/www/app");
  });

  it("exposes the split separator and its value", () => {
    render(PaneWorkspaceHarness, { props: { connectionId: null } });
    const separator = screen.getByRole("separator");
    expect(separator.getAttribute("aria-valuenow")).toBe("50");
    expect(separator.getAttribute("tabindex")).toBe("0");
  });

  it("exposes the pane link state through an accessible toggle", async () => {
    const onlink = vi.fn();
    const toolbarProps = {
      active: "local" as const,
      connected: true,
      onupload: vi.fn(),
      ondownload: vi.fn(),
      onnewfolder: vi.fn(),
      onrename: vi.fn(),
      ondelete: vi.fn(),
      onlink,
      onfilter: vi.fn(),
      onshowhidden: vi.fn()
    };
    const { rerender } = render(Toolbar, { props: { ...toolbarProps, linked: false } });
    const link = screen.getByRole("button", { name: "Link panes" });
    expect(link.getAttribute("aria-pressed")).toBe("false");

    await rerender({ ...toolbarProps, linked: true });
    const linked = screen.getByRole("button", { name: "Link panes" });
    expect(linked.getAttribute("aria-pressed")).toBe("true");
  });

  it("renders the palette as a modal dialog", () => {
    const entries = buildEntries({
      servers: [],
      directoryFavorites: [],
      tabs: [],
      recent: [],
      connectedProfileIds: [],
      canRefresh: false
    });
    render(CommandPalette, { props: { entries } });
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(within(dialog).getByRole("textbox")).toBeTruthy();
  });
});
