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

  it("keys themes off data-theme so the shell never needs theme-specific CSS", () => {
    expect(css).toContain(':root[data-theme="light"]');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(lightNames.size).toBe(darkNames.size);
    expect([...lightNames].filter((name) => !darkNames.has(name))).toEqual([]);
  });
});
