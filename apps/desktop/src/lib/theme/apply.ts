export type Theme = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * The preference the app last applied. Tracked here rather than in `main.ts` so
 * a system appearance change only re-resolves while the preference is System,
 * and an explicit Light/Dark choice is never overridden by the OS.
 */
let currentTheme: Theme = "system";

export function resolveTheme(theme: Theme, prefersDark: boolean): ResolvedTheme {
  if (theme === "system") {
    return prefersDark ? "dark" : "light";
  }
  return theme;
}

export function currentThemePreference(): Theme {
  return currentTheme;
}

export function prefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(DARK_QUERY).matches
  );
}

/**
 * Writes `data-theme` and `color-scheme` on the root element. Called before the
 * first paint, so the window never shows the wrong palette.
 */
export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement) {
  currentTheme = theme;
  const resolved = resolveTheme(theme, prefersDark());
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  return resolved;
}

type ThemeMediaQuery = Pick<MediaQueryList, "addEventListener" | "removeEventListener">;

/**
 * Re-applies the theme when the OS switches appearance, but only while the
 * preference is System. Returns an unsubscribe function.
 */
export function watchSystemTheme(
  media: ThemeMediaQuery | null = typeof window !== "undefined" &&
  typeof window.matchMedia === "function"
    ? window.matchMedia(DARK_QUERY)
    : null,
  root: HTMLElement = document.documentElement
): () => void {
  if (media === null) {
    return () => {};
  }
  const onChange = () => {
    if (currentTheme === "system") {
      applyTheme("system", root);
    }
  };
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
