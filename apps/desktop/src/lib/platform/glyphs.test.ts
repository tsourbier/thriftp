import { describe, expect, it } from "vitest";

import {
  detectPlatform,
  keyGlyph,
  shortcutGlyphs,
  shortcutText,
  type Platform
} from "./glyphs";

describe("platform detection", () => {
  it("recognises macOS from the user agent or platform", () => {
    expect(detectPlatform({ platform: "MacIntel" })).toBe("mac");
    expect(
      detectPlatform({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15"
      })
    ).toBe("mac");
  });

  it("falls back to the generic platform", () => {
    expect(detectPlatform({ platform: "Win32" })).toBe("other");
    expect(detectPlatform({ platform: "Linux x86_64" })).toBe("other");
    expect(detectPlatform(undefined)).toBe("other");
  });
});

describe("shortcut glyphs", () => {
  const mac: Platform = "mac";
  const other: Platform = "other";

  it("maps navigation keys per platform", () => {
    expect(keyGlyph("ArrowUp", mac)).toBe("↑");
    expect(keyGlyph("ArrowUp", other)).toBe("Up");
    expect(keyGlyph("PageDown", mac)).toBe("⇟");
    expect(keyGlyph("PageDown", other)).toBe("PageDown");
    expect(keyGlyph(" ", mac)).toBe("Space");
    expect(keyGlyph("F5", other)).toBe("F5");
  });

  it("orders modifiers the way each platform writes them", () => {
    expect(shortcutGlyphs({ key: "h", mod: true, shift: true }, mac)).toEqual([
      "⇧",
      "⌘",
      "H"
    ]);
    expect(shortcutGlyphs({ key: "h", mod: true, shift: true }, other)).toEqual([
      "Ctrl",
      "Shift",
      "H"
    ]);
    expect(shortcutGlyphs({ key: "ArrowUp", mod: true }, mac)).toEqual(["⌘", "↑"]);
    expect(shortcutGlyphs({ key: "ArrowLeft", alt: true }, other)).toEqual([
      "Alt",
      "Left"
    ]);
  });

  it("spells shortcuts out for screen readers", () => {
    expect(shortcutText({ key: "h", mod: true, shift: true }, mac)).toBe(
      "Shift Command H"
    );
    expect(shortcutText({ key: "h", mod: true, shift: true }, other)).toBe(
      "Control Shift H"
    );
    expect(shortcutText({ key: " ", mod: false }, mac)).toBe("Space");
    expect(shortcutText({ key: "Enter" }, other)).toBe("Enter");
  });
});
