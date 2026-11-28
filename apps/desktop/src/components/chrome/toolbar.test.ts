import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import Toolbar from "./Toolbar.svelte";

afterEach(cleanup);

function props(overrides: Record<string, unknown> = {}) {
  return {
    active: "local" as const,
    connected: true,
    onupload: vi.fn(),
    ondownload: vi.fn(),
    onnewfolder: vi.fn(),
    onrename: vi.fn(),
    ondelete: vi.fn(),
    onlink: vi.fn(),
    onfilter: vi.fn(),
    onshowhidden: vi.fn(),
    ondock: vi.fn(),
    ...overrides
  };
}

describe("Toolbar", () => {
  it("names the pane the filter applies to", () => {
    render(Toolbar, { props: props({ active: "remote" }) });
    const filter = screen.getByLabelText("Filter entries") as HTMLInputElement;
    expect(filter.placeholder).toBe("Filter remote files");
  });

  it("reports typed filter text without owning the value", async () => {
    const onfilter = vi.fn();
    render(Toolbar, { props: props({ onfilter }) });

    await fireEvent.input(screen.getByLabelText("Filter entries"), {
      target: { value: "log" }
    });
    expect(onfilter).toHaveBeenCalledWith("log");
  });

  it("toggles the hidden-file setting through aria-pressed", async () => {
    const onshowhidden = vi.fn();
    const { rerender } = render(Toolbar, { props: props({ onshowhidden }) });

    const toggle = screen.getByRole("button", { name: "Show hidden files" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(toggle);
    expect(onshowhidden).toHaveBeenCalledWith(true);

    await rerender(props({ onshowhidden, showHidden: true }));
    expect(
      screen
        .getByRole("button", { name: "Show hidden files" })
        .getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("links the panes and shows the pressed state", async () => {
    const onlink = vi.fn();
    const { rerender } = render(Toolbar, { props: props({ onlink }) });

    const link = screen.getByRole("button", { name: "Link panes" });
    expect(link.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(link);
    expect(onlink).toHaveBeenCalledOnce();

    await rerender(props({ onlink, linked: true }));
    expect(
      screen.getByRole("button", { name: "Link panes" }).getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("disables the navigation actions until the panes have a selection", () => {
    const { rerender } = render(Toolbar, { props: props() });

    expect(
      (screen.getByRole("button", { name: /Upload selected/ }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: /Download selected/ }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    rerender(props({ localSelection: 2, remoteSelection: 3 }));
    expect(
      (screen.getByRole("button", { name: "Upload selected (2)" }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      (screen.getByRole("button", { name: "Download selected (3)" }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });

  it("routes each action to its own handler", async () => {
    const onnewfolder = vi.fn();
    const onrename = vi.fn();
    const ondelete = vi.fn();
    render(Toolbar, { props: props({ onnewfolder, onrename, ondelete }) });

    await fireEvent.click(screen.getByRole("button", { name: "New folder" }));
    await fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    await fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(onnewfolder).toHaveBeenCalledOnce();
    expect(onrename).toHaveBeenCalledOnce();
    expect(ondelete).toHaveBeenCalledOnce();
  });

  it("keeps the mutating actions off while the focused pane is busy", () => {
    render(Toolbar, { props: props({ activeBusy: true }) });

    expect(
      (screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it("toggles the dock and badges the live transfer count", async () => {
    const ondock = vi.fn();
    const { rerender } = render(Toolbar, { props: props({ ondock }) });

    const toggle = screen.getByRole("button", { name: "Transfer queue" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(toggle);
    expect(ondock).toHaveBeenCalledOnce();

    await rerender(props({ ondock, dockOpen: true, dockCount: 3 }));
    const open = screen.getByRole("button", { name: "Transfer queue" });
    expect(open.getAttribute("aria-pressed")).toBe("true");
    expect(open.textContent).toContain("3");
  });
});
