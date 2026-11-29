import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRawSnippet } from "svelte";
import AppShell from "./AppShell.svelte";
import Titlebar from "./Titlebar.svelte";
import StatusBar from "./StatusBar.svelte";
import Pane from "../pane/Pane.svelte";
import PaneIdentity from "../pane/PaneIdentity.svelte";
import PaneFooter from "../pane/PaneFooter.svelte";
import Splitter from "../pane/Splitter.svelte";

afterEach(cleanup);

const createSnippet = (html: string) => createRawSnippet(() => ({ render: () => html }));
const label = (text: string) => createSnippet(`<span>${text}</span>`);

describe("AppShell", () => {
  it("lays out exactly two panes and no sidebar region", () => {
    render(AppShell, {
      props: {
        titlebar: createSnippet("<span>Thriftp</span>"),
        panes: createSnippet("<div>panes</div>")
      }
    });

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByLabelText(/saved servers/i)).toBeNull();
  });

  it("renders the optional rows only when supplied", async () => {
    const { container, rerender } = render(AppShell, {
      props: {
        titlebar: createSnippet("<span>Thriftp</span>"),
        panes: createSnippet("<div>panes</div>")
      }
    });
    expect(container.querySelector(".shell__area--tabs")).toBeNull();
    expect(container.querySelector(".shell__area--banner")).toBeNull();

    await rerender({
      titlebar: createSnippet("<span>Thriftp</span>"),
      tabs: createSnippet("<div>tabs</div>"),
      toolbar: createSnippet("<div>toolbar</div>"),
      panes: createSnippet("<div>panes</div>"),
      dock: createSnippet("<div>dock</div>"),
      dockOpen: true,
      statusbar: createSnippet("<div>status</div>")
    });

    expect(container.querySelector(".shell__area--tabs")).not.toBeNull();
    expect(container.querySelector(".shell__area--toolbar")).not.toBeNull();
    expect(container.querySelector(".shell__area--dock")).not.toBeNull();
    expect(container.querySelector(".shell__area--statusbar")).not.toBeNull();
  });

  it("keeps the dock collapsed and inert while dockOpen is false", async () => {
    // The row stays mounted so opening and closing animate on a real
    // transition instead of popping; `inert` keeps it out of reach meanwhile.
    const { container, rerender } = render(AppShell, {
      props: {
        titlebar: createSnippet("<span>Thriftp</span>"),
        panes: createSnippet("<div>panes</div>"),
        dock: createSnippet('<button type="button">Cancel all</button>')
      }
    });

    const area = container.querySelector(".shell__area--dock");
    expect(area).not.toBeNull();
    expect(area?.classList.contains("is-open")).toBe(false);
    expect(area?.hasAttribute("inert")).toBe(true);
    expect(area?.getAttribute("data-open")).toBe("false");

    await rerender({
      titlebar: createSnippet("<span>Thriftp</span>"),
      panes: createSnippet("<div>panes</div>"),
      dock: createSnippet('<button type="button">Cancel all</button>'),
      dockOpen: true
    });

    const open = container.querySelector(".shell__area--dock");
    expect(open?.classList.contains("is-open")).toBe(true);
    expect(open?.hasAttribute("inert")).toBe(false);
    expect(open?.getAttribute("data-open")).toBe("true");
  });
});

describe("Titlebar", () => {
  it("announces the connection state and renders the identity", () => {
    render(Titlebar, {
      props: { title: "Local ↔ Example", state: "connected", statusLabel: "Connected" }
    });
    expect(screen.getByText("Thriftp")).toBeTruthy();
    expect(screen.getByText("Local ↔ Example")).toBeTruthy();
    expect(screen.getByText("Connected")).toBeTruthy();
  });
});

describe("StatusBar", () => {
  it("hides the security and throughput items when absent", () => {
    const { container } = render(StatusBar, {
      props: { connectionState: "disconnected", message: "Ready" }
    });
    expect(screen.getByText("Not connected")).toBeTruthy();
    expect(screen.getByText("Ready")).toBeTruthy();
    expect(container.querySelector(".statusbar__item--security")).toBeNull();
    expect(container.querySelector(".statusbar__item--throughput")).toBeNull();
  });

  it("shows connection, security, summary and throughput when available", () => {
    render(StatusBar, {
      props: {
        connectionState: "connected",
        connectionLabel: "Example",
        securityLabel: "SFTP · verified",
        message: "2 items selected",
        summary: "↑ 2 · ↓ 1 active",
        throughput: "12.4 MB/s"
      }
    });
    expect(screen.getByText("Connected · Example")).toBeTruthy();
    expect(screen.getByText("SFTP · verified")).toBeTruthy();
    expect(screen.getByText("2 items selected")).toBeTruthy();
    expect(screen.getByText("↑ 2 · ↓ 1 active")).toBeTruthy();
    expect(screen.getByText("12.4 MB/s")).toBeTruthy();
  });
});

describe("Pane", () => {
  it("renders identity, body and footer for the local pane", () => {
    render(Pane, {
      props: {
        label: "Local files",
        active: true,
        ident: createSnippet(
          '<div class="pane__ident"><span class="pane__tag">Local</span></div>'
        ),
        children: createSnippet('<div data-testid="body">body</div>'),
        footer: createSnippet("<div>1 item</div>")
      }
    });

    const region = screen.getByRole("region", { name: "Local files" });
    expect(region.classList.contains("is-active")).toBe(true);
    expect(screen.getByTestId("body")).toBeTruthy();
    expect(screen.getByText("1 item")).toBeTruthy();
  });

  it("marks the inactive pane with no active treatment", () => {
    render(Pane, {
      props: {
        label: "Remote files",
        ident: label("Remote"),
        children: label("body")
      }
    });
    expect(
      screen.getByRole("region", { name: "Remote files" }).classList.contains("is-active")
    ).toBe(false);
  });

  it("exposes identity and footer regions", () => {
    render(PaneIdentity, {
      props: { tag: "Local", icon: "hard-drive", title: "This Mac", count: "25 items" }
    });
    expect(screen.getByText("Local")).toBeTruthy();
    expect(screen.getByText("This Mac")).toBeTruthy();
    expect(screen.getByText("25 items")).toBeTruthy();

    cleanup();
    render(PaneFooter, { props: { status: "2 selected", meta: "1.2 GB" } });
    expect(screen.getByText("2 selected")).toBeTruthy();
    expect(screen.getByText("1.2 GB")).toBeTruthy();
  });
});

describe("Splitter", () => {
  it("exposes the separator value and clamps keyboard moves", async () => {
    const onchange = vi.fn();
    const oncommit = vi.fn();
    const { rerender } = render(Splitter, { props: { ratio: 0.5, onchange, oncommit } });

    const separator = screen.getByRole("separator");
    expect(separator.getAttribute("aria-valuemin")).toBe("20");
    expect(separator.getAttribute("aria-valuemax")).toBe("80");
    expect(separator.getAttribute("aria-valuenow")).toBe("50");
    expect(separator.getAttribute("tabindex")).toBe("0");

    await fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(onchange).toHaveBeenCalledWith(0.52);
    expect(oncommit).toHaveBeenCalledWith(0.52);

    await rerender({ ratio: 0.21, onchange, oncommit });
    await fireEvent.keyDown(screen.getByRole("separator"), { key: "Home" });
    expect(onchange).toHaveBeenLastCalledWith(0.2);

    await rerender({ ratio: 0.4, onchange, oncommit });
    await fireEvent.keyDown(screen.getByRole("separator"), { key: "Enter" });
    expect(onchange).toHaveBeenLastCalledWith(0.5);
  });

  it("ignores keys outside the bound set", async () => {
    const onchange = vi.fn();
    render(Splitter, { props: { ratio: 0.5, onchange } });
    await fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowUp" });
    expect(onchange).not.toHaveBeenCalled();
  });
});
