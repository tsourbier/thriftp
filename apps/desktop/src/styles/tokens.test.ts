import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

function repoRoot(): string {
  let directory = process.cwd();
  while (!existsSync(resolve(directory, "design/tokens.css"))) {
    const parent = dirname(directory);
    if (parent === directory) {
      throw new Error("Could not locate design/tokens.css");
    }
    directory = parent;
  }
  return directory;
}

const root = repoRoot();
const vendored = resolve(process.cwd(), "src/styles/tokens.css");
const source = resolve(root, "design/tokens.css");

function read(path: string): string {
  return readFileSync(path, "utf8");
}

function declaredNames(css: string, start: number, end: number): Set<string> {
  const block = css.slice(start, end);
  const names = new Set<string>();
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:/g)) {
    names.add(match[1]);
  }
  return names;
}

const css = read(vendored);

const lightStart = css.indexOf(':root[data-theme="light"]');
const lightBlock = css.slice(lightStart, css.indexOf("}", lightStart));
const darkStart = css.indexOf(':root[data-theme="dark"]');
const darkBlock = css.slice(darkStart, css.indexOf("}", darkStart));
const metrics = css.slice(css.lastIndexOf("\n:root {"));

const lightNames = declaredNames(lightBlock, 0, lightBlock.length);
const darkNames = declaredNames(darkBlock, 0, darkBlock.length);
const metricNames = declaredNames(metrics, 0, metrics.length);

/** Colour tokens must resolve in both themes so no component needs theme-specific CSS. */
const colourTokens = [
  "--surface-base",
  "--surface-sunken",
  "--surface-raised",
  "--surface-overlay",
  "--surface-hover",
  "--surface-active",
  "--surface-selected",
  "--surface-inset",
  "--surface-scrim",
  "--text-primary",
  "--text-secondary",
  "--text-tertiary",
  "--text-disabled",
  "--text-inverse",
  "--text-on-accent",
  "--text-on-selection",
  "--text-link",
  "--border-subtle",
  "--border-default",
  "--border-strong",
  "--border-accent",
  "--accent",
  "--accent-hover",
  "--accent-active",
  "--accent-soft",
  "--accent-soft-hover",
  "--accent-text",
  "--success-bg",
  "--success-text",
  "--success-border",
  "--success-mark",
  "--warning-bg",
  "--warning-text",
  "--warning-border",
  "--warning-mark",
  "--danger-bg",
  "--danger-text",
  "--danger-border",
  "--danger-mark",
  "--focus-ring",
  "--scrollbar-thumb",
  "--scrollbar-thumb-hover"
];

/** Non-colour tokens are declared once on a plain `:root`. */
const metricTokens = [
  "--font-ui",
  "--font-mono",
  "--text-2xs",
  "--text-xs",
  "--text-sm",
  "--text-base",
  "--text-md",
  "--text-lg",
  "--text-xl",
  "--text-2xl",
  "--leading-tight",
  "--leading-snug",
  "--leading-normal",
  "--weight-regular",
  "--weight-medium",
  "--weight-semibold",
  "--tracking-wide",
  "--tracking-tight",
  "--space-2",
  "--space-4",
  "--space-6",
  "--space-8",
  "--space-10",
  "--space-12",
  "--space-16",
  "--space-20",
  "--space-24",
  "--space-32",
  "--space-40",
  "--radius-xs",
  "--radius-sm",
  "--radius-md",
  "--radius-lg",
  "--radius-full",
  "--ease-out",
  "--ease-in-out",
  "--dur-1",
  "--dur-2",
  "--dur-3",
  "--h-titlebar",
  "--h-toolbar",
  "--h-statusbar",
  "--h-row",
  "--h-pane-ident",
  "--h-pane-path",
  "--h-columns",
  "--h-pane-footer",
  "--col-icon",
  "--col-size",
  "--col-date",
  "--col-meta",
  "--z-menu",
  "--z-dialog",
  "--z-strip"
];

/* ------------------------------------------------------------------ *
 * Contrast (T072 / FR-066 / SC-006)
 *
 * The design system publishes a contrast table for both themes. These
 * assertions re-derive it from the vendored values, so a palette edit
 * that dims a pair fails here instead of shipping.
 * ------------------------------------------------------------------ */

type Rgb = [number, number, number];

function themeValues(theme: "light" | "dark"): Map<string, string> {
  const selector =
    theme === "light" ? ':root[data-theme="light"]' : ':root[data-theme="dark"]';
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf("}", start));
  const values = new Map<string, string>();
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    values.set(match[1], match[2].trim());
  }
  return values;
}

function parseRgb(value: string): Rgb {
  const hex = value.startsWith("#") ? value.slice(1) : null;
  if (hex === null) {
    throw new Error(`Contrast pairs must use hex colours, got "${value}"`);
  }
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((digit) => digit + digit)
          .join("")
      : hex;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16)
  ];
}

function relativeLuminance([red, green, blue]: Rgb): number {
  const channel = (raw: number) => {
    const value = raw / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function contrast(
  theme: "light" | "dark",
  foreground: string,
  background: string
): number {
  const values = themeValues(theme);
  const read = (name: string) => {
    const value = values.get(name);
    if (value === undefined) {
      throw new Error(`${name} is not declared in the ${theme} theme`);
    }
    return parseRgb(value);
  };
  const first = relativeLuminance(read(foreground));
  const second = relativeLuminance(read(background));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** Pairs the design system publishes at 4.5:1 — body and small text. */
const bodyPairs: [string, string][] = [
  ["--text-primary", "--surface-base"],
  ["--text-secondary", "--surface-base"],
  ["--text-tertiary", "--surface-base"],
  ["--text-on-selection", "--surface-selected"],
  ["--accent-text", "--accent-soft"],
  ["--text-on-accent", "--accent"],
  ["--text-on-accent", "--danger-mark"],
  ["--success-text", "--success-bg"],
  ["--warning-text", "--warning-bg"],
  ["--danger-text", "--danger-bg"]
];

/** Pairs the design system publishes at 3:1 — UI components and graphics. */
const uiPairs: [string, string][] = [
  ["--accent", "--surface-base"],
  ["--focus-ring", "--surface-base"]
];

/** Text on the other surfaces a row, card or dialog can sit on. */
const surfacePairs: [string, string][] = [
  ["--text-primary", "--surface-raised"],
  ["--text-secondary", "--surface-raised"],
  ["--text-primary", "--surface-sunken"],
  ["--text-secondary", "--surface-sunken"],
  ["--focus-ring", "--surface-raised"],
  ["--focus-ring", "--surface-sunken"],
  ["--accent-text", "--surface-base"],
  ["--text-link", "--surface-base"]
];

describe("theme contrast", () => {
  it.each(["light", "dark"] as const)(
    "keeps body text at WCAG AA in the %s theme",
    (theme) => {
      for (const [foreground, background] of bodyPairs) {
        expect(
          contrast(theme, foreground, background),
          `${foreground} on ${background}`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  );

  it.each(["light", "dark"] as const)(
    "keeps UI affordances at 3:1 in the %s theme",
    (theme) => {
      for (const [foreground, background] of uiPairs) {
        expect(
          contrast(theme, foreground, background),
          `${foreground} on ${background}`
        ).toBeGreaterThanOrEqual(3);
      }
    }
  );

  it.each(["light", "dark"] as const)(
    "keeps text legible on every surface in the %s theme",
    (theme) => {
      for (const [foreground, background] of surfacePairs) {
        const minimum = foreground === "--focus-ring" ? 3 : 4.5;
        expect(
          contrast(theme, foreground, background),
          `${foreground} on ${background}`
        ).toBeGreaterThanOrEqual(minimum);
      }
    }
  );

  it.each(["light", "dark"] as const)(
    "keeps disabled text visible without shouting in the %s theme",
    (theme) => {
      // WCAG exempts inactive controls from 1.4.3. We still hold 2:1 so a
      // disabled row stays readable while clearly reading as inert.
      for (const background of [
        "--surface-base",
        "--surface-raised",
        "--surface-sunken"
      ]) {
        expect(
          contrast(theme, "--text-disabled", background),
          `--text-disabled on ${background}`
        ).toBeGreaterThanOrEqual(2);
      }
    }
  );

  it("reproduces the published contrast table", () => {
    expect(contrast("light", "--text-primary", "--surface-base")).toBeCloseTo(18.1, 1);
    expect(contrast("light", "--text-tertiary", "--surface-base")).toBeCloseTo(4.77, 1);
    expect(contrast("dark", "--text-primary", "--surface-base")).toBeCloseTo(14.03, 1);
    expect(contrast("dark", "--text-tertiary", "--surface-base")).toBeCloseTo(5.05, 1);
  });
});

describe("vendored design tokens", () => {
  it("is a byte-for-byte copy of the frozen reference", () => {
    expect(css).toBe(read(source));
  });

  it("declares every colour token in both themes", () => {
    expect([...colourTokens].filter((name) => !lightNames.has(name))).toEqual([]);
    expect([...colourTokens].filter((name) => !darkNames.has(name))).toEqual([]);
  });

  it("declares every metric token once on the base root", () => {
    expect([...metricTokens].filter((name) => !metricNames.has(name))).toEqual([]);
  });

  it("falls back to the light palette before a preference has been applied", () => {
    // `main.ts` applies data-theme before the first paint, but a window that
    // renders ahead of that must still paint the light theme rather than an
    // unstyled page (T078, FR-065).
    const base = css.slice(0, css.indexOf(':root[data-theme="dark"]'));
    expect(base).toContain(':root,\n:root[data-theme="light"]');
    expect(base).toContain("color-scheme: light");
    const unthemed = declaredNames(base, 0, base.length);
    expect([...colourTokens].filter((name) => !unthemed.has(name))).toEqual([]);
  });

  it("keys themes off data-theme so the shell never needs theme-specific CSS", () => {
    expect(css).toContain(':root[data-theme="light"]');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(lightNames.size).toBe(darkNames.size);
    expect([...lightNames].filter((name) => !darkNames.has(name))).toEqual([]);
  });
});
