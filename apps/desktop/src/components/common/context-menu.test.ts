import { afterEach, describe, expect, it, vi } from "vitest";
import { mount, unmount } from "svelte";
import ContextMenuHarness from "./context-menu.harness.svelte";

type Props = { onselect?: (id: string) => void; onclose?: () => void };

function render(props: Props = {}) {
  const target = document.createElement("div");
  document.body.append(target);
  const component = mount(ContextMenuHarness, { target, props });
  return { target, component };
}

function menu(target: HTMLElement): HTMLElement {
  return target.querySelector<HTMLElement>("[role='menu']")!;
}

function press(key: string, init: KeyboardEventInit = {}): void {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
  );
}

async function focusedId(): Promise<string | null> {
  await vi.waitFor(() =>
    expect(document.activeElement?.getAttribute("data-menu-id")).not.toBeNull()
  );
  return document.activeElement?.getAttribute("data-menu-id") ?? null;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("context menu", () => {
  it("names itself after the row it was opened on", () => {
    const { target } = render();
    expect(menu(target).getAttribute("aria-label")).toBe("Readme.txt");
  });

  it("floats at the pointer position, clamped inside the viewport", async () => {
    const { target } = render();
    const panel = menu(target);
    expect(panel.classList.contains("menu--floating")).toBe(true);
    await vi.waitFor(() => expect(panel.style.left).toBe("40px"));
    expect(Number.parseInt(panel.style.top, 10)).toBeGreaterThanOrEqual(8);
  });

  it("takes focus on open", async () => {
    render();
    expect(await focusedId()).toBe("open");
  });

  it("returns focus to the row that opened it when it closes", async () => {
    const row = document.createElement("button");
    row.type = "button";
    document.body.append(row);
    row.focus();

    const onclose = vi.fn();
    const { component } = render({ onclose });
    await focusedId();

    press("Escape");
    expect(onclose).toHaveBeenCalled();

    unmount(component);
    expect(document.activeElement).toBe(row);
  });

  it("runs the chosen row's action", () => {
    const onselect = vi.fn();
    const { target } = render({ onselect });

    menu(target).querySelector<HTMLElement>("[data-menu-id='delete']")?.click();

    expect(onselect).toHaveBeenCalledWith("delete");
  });

  it("reports an inapplicable row as disabled and does not fire it", () => {
    const onselect = vi.fn();
    const { target } = render({ onselect });
    const row = menu(target).querySelector<HTMLButtonElement>(
      "[data-menu-id='quick-look']"
    )!;

    expect(row.disabled).toBe(true);
    row.click();
    expect(onselect).not.toHaveBeenCalled();
  });
});
