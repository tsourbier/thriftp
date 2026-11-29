import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyTheme,
  currentThemePreference,
  prefersDark,
  resolveTheme,
  watchSystemTheme
} from "./apply";

type MediaListener = (event: { matches: boolean }) => void;
type MediaQuery = NonNullable<Parameters<typeof watchSystemTheme>[0]>;

/** A controllable stand-in for `window.matchMedia("(prefers-color-scheme: dark)")`. */
function fakeMedia(initial: boolean) {
  const listeners = new Set<MediaListener>();
  const media = {
    matches: initial,
    addEventListener: (_type: string, listener: MediaListener) => listeners.add(listener),
    removeEventListener: (_type: string, listener: MediaListener) =>
      listeners.delete(listener)
  };
  function setMatches(matches: boolean) {
    media.matches = matches;
    for (const listener of listeners) {
      listener({ matches });
    }
  }
  return { media: media as unknown as MediaQuery, setMatches, listeners };
}

function stubSystemAppearance(matches: boolean) {
  const query = {
    matches,
    media: "(prefers-color-scheme: dark)",
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  };
  vi.stubGlobal("matchMedia", () => query);
  return query;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("theme resolution", () => {
  it("resolves system themes", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("reads the OS appearance", () => {
    stubSystemAppearance(true);
    expect(prefersDark()).toBe(true);
    stubSystemAppearance(false);
    expect(prefersDark()).toBe(false);
  });

  it("applies the resolved theme to the root element", () => {
    stubSystemAppearance(false);
    const root = document.createElement("div");
    expect(applyTheme("dark", root)).toBe("dark");
    expect(root.dataset.theme).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");
  });

  it("remembers the preference it applied", () => {
    stubSystemAppearance(false);
    applyTheme("light");
    expect(currentThemePreference()).toBe("light");
  });
});

describe("system appearance changes", () => {
  it("re-resolves the theme when the OS switches while the preference is System", () => {
    const root = document.createElement("div");
    const { media, setMatches } = fakeMedia(false);
    stubSystemAppearance(false);
    const stop = watchSystemTheme(media, root);

    applyTheme("system", root);
    expect(root.dataset.theme).toBe("light");

    stubSystemAppearance(true);
    setMatches(true);
    expect(root.dataset.theme).toBe("dark");

    stubSystemAppearance(false);
    setMatches(false);
    expect(root.dataset.theme).toBe("light");

    stop();
  });

  it("ignores the OS while the preference is an explicit Light or Dark", () => {
    const root = document.createElement("div");
    const { media, setMatches } = fakeMedia(true);
    stubSystemAppearance(true);
    const stop = watchSystemTheme(media, root);

    applyTheme("light", root);
    stubSystemAppearance(false);
    setMatches(false);
    expect(root.dataset.theme).toBe("light");

    applyTheme("dark", root);
    stubSystemAppearance(true);
    setMatches(true);
    expect(root.dataset.theme).toBe("dark");

    stop();
  });

  it("stops listening once unsubscribed", () => {
    const root = document.createElement("div");
    const { media, setMatches, listeners } = fakeMedia(false);
    stubSystemAppearance(false);
    const stop = watchSystemTheme(media, root);

    applyTheme("system", root);
    stop();
    expect(listeners.size).toBe(0);

    stubSystemAppearance(true);
    setMatches(true);
    expect(root.dataset.theme).toBe("light");
  });

  it("subscribes to the OS appearance by default, as main.ts wires it", () => {
    const query = stubSystemAppearance(false);
    const root = document.createElement("div");
    applyTheme("system", root);

    const stop = watchSystemTheme(undefined, root);
    expect(query.addEventListener).toHaveBeenCalledTimes(1);
    expect(query.addEventListener.mock.calls[0][0]).toBe("change");

    stop();
    expect(query.removeEventListener).toHaveBeenCalledTimes(1);
  });

  it("is a no-op where matchMedia is unavailable", () => {
    const root = document.createElement("div");
    applyTheme("system", root);
    const stop = watchSystemTheme(null, root);
    expect(() => stop()).not.toThrow();
    expect(root.dataset.theme).toBe("light");
  });

  it("relaunching with an explicit preference applies it without waiting for the OS", () => {
    // Restart: main.ts applies "system" pre-paint, then the stored preference
    // arrives and wins; a later OS change must not undo it.
    const root = document.createElement("div");
    const { media, setMatches } = fakeMedia(false);
    stubSystemAppearance(false);
    const stop = watchSystemTheme(media, root);

    applyTheme("system", root);
    expect(root.dataset.theme).toBe("light");

    applyTheme("dark", root);
    expect(root.dataset.theme).toBe("dark");

    stubSystemAppearance(true);
    setMatches(true);
    expect(root.dataset.theme).toBe("dark");

    stop();
  });
});
