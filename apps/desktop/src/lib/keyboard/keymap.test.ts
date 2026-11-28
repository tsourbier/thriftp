import { describe, expect, it } from "vitest";

import {
  KEYMAP,
  bindingsFor,
  matchKeymap,
  matchesShortcut,
  shortcutFor,
  type KeyboardIntent,
  type KeymapScope,
  type Shortcut
} from "./keymap";
import type { Platform } from "../platform/glyphs";

const MAC: Platform = "mac";
const OTHER: Platform = "other";
const SCOPES: KeymapScope[] = ["pane", "app", "overlay"];

function press(init: KeyboardEventInit & { key: string }): KeyboardEvent {
  return new KeyboardEvent("keydown", init);
}

function comboId(binding: (typeof KEYMAP)[number], platform: Platform): string {
  const shortcut = binding.shortcut;
  const primary = Boolean(shortcut.mod);
  const effective = shortcut.platform === undefined ? platform : shortcut.platform;
  return [
    binding.scope,
    effective,
    shortcut.key.toLowerCase(),
    primary ? "mod" : "-",
    shortcut.shift ? "shift" : "-",
    shortcut.alt ? "alt" : "-"
  ].join("|");
}

describe("keymap table", () => {
  it("claims every combo only once per scope and platform", () => {
    const seen = new Map<string, string>();
    for (const platform of [MAC, OTHER]) {
      for (const binding of KEYMAP) {
        if (binding.shortcut.platform && binding.shortcut.platform !== platform) {
          continue;
        }
        const id = comboId(binding, platform);
        expect(seen.has(id)).toBe(false);
        seen.set(id, binding.intent);
      }
    }
    expect(seen.size).toBeGreaterThan(20);
  });

  it("gives every binding an intent and a label", () => {
    for (const binding of KEYMAP) {
      expect(binding.intent).toMatch(/^[a-z][a-z-]+$/);
      expect(binding.label.length).toBeGreaterThan(0);
      expect(SCOPES).toContain(binding.scope);
    }
  });

  it("never binds the sidebar shortcut that FR-077 removed", () => {
    for (const binding of KEYMAP) {
      const isModB = binding.shortcut.key.toLowerCase() === "b" && binding.shortcut.mod;
      expect(isModB).toBe(false);
    }
  });

  it("marks only the carried-over aliases as aliases", () => {
    expect(bindingsFor("parent").map((binding) => Boolean(binding.alias))).toEqual([
      false,
      true
    ]);
    expect(bindingsFor("inspect")[0].alias).toBe(true);
    expect(bindingsFor("palette")[0].alias).toBeUndefined();
  });
});

describe("FR-076 coverage", () => {
  const required: Array<[KeyboardIntent, KeymapScope]> = [
    ["cursor-down", "pane"],
    ["cursor-up", "pane"],
    ["extend-down", "pane"],
    ["extend-up", "pane"],
    ["cursor-first", "pane"],
    ["cursor-last", "pane"],
    ["page-up", "pane"],
    ["page-down", "pane"],
    ["open", "pane"],
    ["parent", "pane"],
    ["quick-look", "pane"],
    ["select-all", "pane"],
    ["upload", "pane"],
    ["download", "pane"],
    ["rename", "pane"],
    ["delete", "pane"],
    ["filter", "pane"],
    ["palette", "app"],
    ["link-panes", "app"],
    ["toggle-dock", "app"],
    ["toggle-hidden", "app"],
    ["refresh-panes", "app"],
    ["close-overlay", "overlay"]
  ];

  it.each(required)("%s is bound in the %s scope", (intent, scope) => {
    expect(
      KEYMAP.filter((binding) => binding.intent === intent).map((b) => b.scope)
    ).toContain(scope);
  });

  it("keeps every FR-078 alias resolvable", () => {
    expect(matchKeymap(press({ key: "Backspace" }), "pane", OTHER)).toBe("parent");
    expect(matchKeymap(press({ key: "ArrowLeft", altKey: true }), "pane", OTHER)).toBe(
      "back"
    );
    expect(matchKeymap(press({ key: "ArrowRight", altKey: true }), "pane", OTHER)).toBe(
      "forward"
    );
    expect(matchKeymap(press({ key: "i", ctrlKey: true }), "pane", OTHER)).toBe(
      "inspect"
    );
    expect(matchKeymap(press({ key: "h", ctrlKey: true }), "app", OTHER)).toBe(
      "toggle-hidden"
    );
  });

  it("leaves Cmd+H to the operating system on macOS", () => {
    expect(matchKeymap(press({ key: "h", metaKey: true }), "app", MAC)).toBeNull();
    expect(
      matchKeymap(press({ key: "h", metaKey: true, shiftKey: true }), "app", MAC)
    ).toBe("toggle-hidden");
  });
});

describe("shortcut matching", () => {
  const shortcut: Shortcut = { key: "h", mod: true, shift: true };

  it("requires the exact modifier set", () => {
    expect(
      matchesShortcut(press({ key: "H", metaKey: true, shiftKey: true }), shortcut, MAC)
    ).toBe(true);
    expect(
      matchesShortcut(press({ key: "h", ctrlKey: true, shiftKey: true }), shortcut, MAC)
    ).toBe(false);
    expect(
      matchesShortcut(
        press({ key: "h", metaKey: true, shiftKey: true, altKey: true }),
        shortcut,
        MAC
      )
    ).toBe(false);
    expect(matchesShortcut(press({ key: "h", metaKey: true }), shortcut, MAC)).toBe(
      false
    );
    expect(
      matchesShortcut(press({ key: "h", ctrlKey: true, shiftKey: true }), shortcut, OTHER)
    ).toBe(true);
  });

  it("maps the primary modifier per platform", () => {
    const plain: Shortcut = { key: "j", mod: true };
    expect(matchesShortcut(press({ key: "j", metaKey: true }), plain, MAC)).toBe(true);
    expect(matchesShortcut(press({ key: "j", ctrlKey: true }), plain, OTHER)).toBe(true);
    expect(matchesShortcut(press({ key: "j" }), plain, OTHER)).toBe(false);
  });

  it("does not fire a plain key when a modifier is held", () => {
    expect(matchKeymap(press({ key: "ArrowDown", ctrlKey: true }), "pane", OTHER)).toBe(
      null
    );
    expect(matchKeymap(press({ key: "ArrowDown" }), "pane", OTHER)).toBe("cursor-down");
  });

  it("advertises a shortcut for intents used by menus", () => {
    expect(shortcutFor("select-all")).toEqual({ key: "a", mod: true });
    expect(shortcutFor("quick-look")).toEqual({ key: " " });
  });
});
