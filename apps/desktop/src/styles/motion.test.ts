import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const srcDir = __dirname.replace(/\/styles$/, "");

/** Every component and stylesheet that ships in the app. */
function styleSources(): { path: string; css: string }[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (/\.(svelte|css)$/.test(entry)) {
        files.push(full);
      }
    }
  };
  walk(srcDir);
  return files
    .filter((file) => !file.endsWith("tokens.css"))
    .map((file) => ({ path: relative(srcDir, file), css: readFileSync(file, "utf8") }));
}

const sources = styleSources();
const componentSources = sources.filter((s) => s.path.includes("components/"));

/** Declarations of a property, e.g. `outline: 2px solid var(--focus-ring)`. */
function declarations(css: string, property: string): string[] {
  const pattern = new RegExp(`(?:^|[{;\\s])${property}\\s*:([^;}]+)`, "g");
  return Array.from(css.matchAll(pattern), (match) =>
    match[1].replace(/\s+/g, " ").trim()
  );
}

describe("motion tokens", () => {
  it("declares the three durations and the single easing", () => {
    const tokens = readFileSync(join(srcDir, "styles/tokens.css"), "utf8");
    for (const value of ["--dur-1: 90ms", "--dur-2: 140ms", "--dur-3: 220ms"]) {
      expect(tokens).toContain(value);
    }
    expect(tokens).toMatch(/--ease-out:\s*cubic-bezier\(0\.22, 0\.61, 0\.36, 1\)/);
  });

  it("only animates and transitions on the duration and easing tokens", () => {
    const offenders: string[] = [];
    for (const { path, css } of sources) {
      for (const property of ["animation", "transition"]) {
        for (const value of declarations(css, property)) {
          if (value === "none") continue;
          const isToken = value.includes(`var(--dur-`) && value.includes(`var(--ease-`);
          if (!isToken) offenders.push(`${path}: ${property}: ${value}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("never bounces: no custom timing function outside the token layer", () => {
    const offenders = componentSources.filter((s) => /cubic-bezier|steps\(/.test(s.css));
    expect(offenders.map((s) => s.path)).toEqual([]);
  });

  it("doubles every duration down to nothing when motion is reduced", () => {
    const app = readFileSync(join(srcDir, "app.css"), "utf8");
    const block =
      app.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(block).toContain("animation-duration: 0.01ms !important");
    expect(block).toContain("animation-iteration-count: 1 !important");
    expect(block).toContain("transition-duration: 0.01ms !important");
    expect(block).toContain("scroll-behavior: auto !important");
  });
});

describe("focus ring", () => {
  it("declares the 2 px ring at 1 px offset globally", () => {
    const app = readFileSync(join(srcDir, "app.css"), "utf8");
    expect(app).toMatch(
      /:focus-visible \{\s*outline: 2px solid var\(--focus-ring\);\s*outline-offset: 1px;/
    );
  });

  it("draws every outline from the focus-ring token", () => {
    const offenders: string[] = [];
    for (const { path, css } of componentSources) {
      for (const value of declarations(css, "outline")) {
        if (value === "0" || value === "none") continue;
        if (value !== "2px solid var(--focus-ring)")
          offenders.push(`${path}: outline: ${value}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("only insets the ring on scrolling or clipped containers", () => {
    const allowed = new Set(["1px", "-1px", "-2px"]);
    const offenders: string[] = [];
    for (const { path, css } of componentSources) {
      for (const value of declarations(css, "outline-offset")) {
        if (!allowed.has(value)) offenders.push(`${path}: outline-offset: ${value}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("never removes the ring without a container ring standing in for it", () => {
    const offenders = componentSources
      .filter((s) => /(^|[\s{;])outline:\s*(0|none)/.test(s.css))
      .filter((s) => !s.css.includes("outline: 2px solid var(--focus-ring)"))
      .map((s) => s.path);
    expect(offenders).toEqual([]);
  });

  it("gives the command palette field a focus ring of its own", () => {
    const palette = sources.find((s) => s.path.endsWith("CommandPalette.svelte"));
    expect(palette?.css).toMatch(
      /\.palette__field:focus-within \{[^}]*var\(--focus-ring\)/
    );
  });

  it("gives the toolbar search field a focus ring of its own", () => {
    const toolbar = sources.find((s) => s.path.endsWith("Toolbar.svelte"));
    expect(toolbar?.css).toMatch(/\.field:focus-within \{[^}]*var\(--focus-ring\)/);
  });
});
