import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "svelte";
import MenuHarness from "./menu.harness.svelte";

function render(): { target: HTMLElement; onselect: ReturnType<typeof vi.fn> } {
  const target = document.createElement("div");
  document.body.append(target);
  const onselect = vi.fn();
  mount(MenuHarness, { target, props: { onselect } });
  return { target, onselect };
}

function trigger(target: HTMLElement): HTMLButtonElement {
  return target.querySelector<HTMLButtonElement>("[data-act='menu-trigger']")!;
}

async function open(target: HTMLElement): Promise<HTMLElement> {
  trigger(target).click();
  await vi.waitFor(() => expect(target.querySelector("[role='menu']")).not.toBeNull());
  return target.querySelector<HTMLElement>("[role='menu']")!;
}

function rows(target: HTMLElement): HTMLButtonElement[] {
  return [...target.querySelectorAll<HTMLButtonElement>(".menu__item:not([disabled])")];
}

function focusedId(): string | null {
  return document.activeElement?.getAttribute("data-menu-id") ?? null;
}

function press(key: string, init: KeyboardEventInit = {}): void {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
  );
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("menu", () => {
  it("opens from the trigger and focuses the first applicable row", async () => {
    const { target } = render();
    await open(target);

    expect(trigger(target).getAttribute("aria-expanded")).toBe("true");
    expect(focusedId()).toBe("home");
  });

  it("moves focus with the arrow keys, wrapping and skipping disabled rows", async () => {
    const { target } = render();
    await open(target);

    press("ArrowDown");
    expect(focusedId()).toBe("docs");

    press("ArrowUp");
    press("ArrowUp");
    expect(focusedId()).toBe("delete");

    press("ArrowDown");
    expect(focusedId()).toBe("home");
  });

  it("jumps to the first and last applicable row with Home and End", async () => {
    const { target } = render();
    await open(target);

    press("End");
    expect(focusedId()).toBe("delete");

    press("Home");
    expect(focusedId()).toBe("home");
  });

  it("focuses a row by typeahead", async () => {
    const { target } = render();
    await open(target);

    press("t");
    expect(focusedId()).toBe("trash");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const { target } = render();
    await open(target);

    press("Escape");
    await vi.waitFor(() => expect(target.querySelector("[role='menu']")).toBeNull());

    expect(trigger(target).getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger(target));
  });

  it("runs the row's action and closes", async () => {
    const { target, onselect } = render();
    await open(target);

    rows(target)[1].click();
    await vi.waitFor(() => expect(target.querySelector("[role='menu']")).toBeNull());

    expect(onselect).toHaveBeenCalledWith("docs");
  });

  it("reports inapplicable rows as disabled rather than hiding them", async () => {
    const { target } = render();
    await open(target);

    const disabled = target.querySelector<HTMLButtonElement>(
      "[data-menu-id='favorites']"
    );
    expect(disabled?.disabled).toBe(true);
    expect(target.querySelector(".menu__note")?.textContent).toContain(
      "Connect to a server"
    );
  });

  it("dismisses on a press outside the menu", async () => {
    const { target } = render();
    await open(target);

    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await vi.waitFor(() => expect(target.querySelector("[role='menu']")).toBeNull());
  });
});
