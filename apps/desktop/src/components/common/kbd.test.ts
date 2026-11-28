import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Kbd from "./Kbd.svelte";

afterEach(cleanup);

describe("Kbd", () => {
  it("renders one keycap per glyph with screen-reader text", () => {
    render(Kbd, {
      props: { shortcut: { key: "h", mod: true, shift: true }, platform: "mac" }
    });
    const group = screen.getByRole("img");
    expect(group.getAttribute("aria-label")).toBe("Shift Command H");
    const caps = group.querySelectorAll(".kbd");
    expect(Array.from(caps).map((cap) => cap.textContent)).toEqual(["⇧", "⌘", "H"]);
  });

  it("spells modifiers out on other platforms", () => {
    render(Kbd, {
      props: { shortcut: { key: "a", mod: true }, platform: "other" }
    });
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Control A");
    expect(
      Array.from(screen.getByRole("img").querySelectorAll(".kbd")).map(
        (cap) => cap.textContent
      )
    ).toEqual(["Ctrl", "A"]);
  });
});
