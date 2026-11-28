import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import OverflowMenu from "./OverflowMenu.svelte";
import { detectPlatform, shortcutText } from "../../lib/platform/glyphs";

afterEach(cleanup);

const noop = {
  onpreferences: vi.fn(),
  onautomation: vi.fn(),
  onnewconnection: vi.fn(),
  onnewsavedserver: vi.fn(),
  onsaveactive: vi.fn(),
  onpalette: vi.fn()
};

function trigger(): HTMLElement {
  return screen.getByRole("button", { name: "Application menu" });
}

describe("OverflowMenu", () => {
  it("groups every application action behind an accessible trigger", async () => {
    render(OverflowMenu, { props: { connected: false, ...noop } });
    await fireEvent.click(trigger());

    const menu = screen.getByRole("menu", { name: "Application menu" });
    const rows = Array.from(menu.querySelectorAll("[data-menu-id]"));
    expect(
      rows.map((row) => row.querySelector(".menu__label")?.textContent?.trim())
    ).toEqual([
      "Preferences…",
      "MCP automation…",
      "New connection…",
      "New saved server…",
      "Save current connection…",
      "Command palette…"
    ]);
    const palette = rows.at(-1);
    expect(palette?.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe(
      shortcutText({ key: "k", mod: true }, detectPlatform())
    );
  });

  it("disables saving the current connection while disconnected", async () => {
    render(OverflowMenu, { props: { connected: false, ...noop } });
    await fireEvent.click(trigger());
    const save = screen.getByRole("menuitem", { name: /Save current connection/ });
    expect(save.getAttribute("aria-disabled")).toBe("true");
  });

  it("enables saving once a session is open and dispatches each action", async () => {
    const props = { ...noop, onsaveactive: vi.fn() };
    render(OverflowMenu, { props: { connected: true, ...props } });
    await fireEvent.click(trigger());

    const save = screen.getByRole("menuitem", { name: /Save current connection/ });
    expect(save.getAttribute("aria-disabled")).not.toBe("true");
    await fireEvent.click(save);
    expect(props.onsaveactive).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it.each([
    ["Preferences…", "onpreferences"],
    ["MCP automation…", "onautomation"],
    ["New connection…", "onnewconnection"],
    ["New saved server…", "onnewsavedserver"],
    ["Command palette…", "onpalette"]
  ])("routes %s", async (label, handler) => {
    const props = { ...noop, [handler]: vi.fn() };
    render(OverflowMenu, { props: { connected: true, ...props } });
    await fireEvent.click(trigger());
    await fireEvent.click(screen.getByRole("menuitem", { name: new RegExp(label) }));
    expect(props[handler as keyof typeof props]).toHaveBeenCalledOnce();
  });

  it("returns focus to the trigger after a selection", async () => {
    render(OverflowMenu, { props: { connected: true, ...noop } });
    await fireEvent.click(trigger());
    await fireEvent.click(screen.getByRole("menuitem", { name: /Preferences/ }));
    expect(document.activeElement).toBe(trigger());
  });
});
