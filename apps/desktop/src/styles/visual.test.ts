import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const srcDir = __dirname.replace(/\/styles$/, "");

/** Every component that ships in the app, with its `app.css`-independent styles. */
function components(): { path: string; css: string }[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (entry.endsWith(".svelte")) {
        files.push(full);
      }
    }
  };
  walk(join(srcDir, "components"));
  return files.map((file) => ({
    path: relative(srcDir, file),
    css: readFileSync(file, "utf8")
  }));
}

function declarations(css: string, property: string): string[] {
  const pattern = new RegExp(`(?:^|[{;\\s])${property}\\s*:([^;}]+)`, "g");
  return Array.from(css.matchAll(pattern), (match) =>
    match[1].replace(/\s+/g, " ").trim()
  );
}

const sources = components();

describe("the design system's never-do list", () => {
  it("never uses a gradient", () => {
    const offenders = sources.filter((s) => /gradient\(/.test(s.css)).map((s) => s.path);
    expect(offenders).toEqual([]);
  });

  it("never uses glass", () => {
    const offenders = sources
      .filter((s) => /backdrop-filter|blur\(/.test(s.css))
      .map((s) => s.path);
    expect(offenders).toEqual([]);
  });

  it("only lets overlays cast a shadow, and never a rounded-everything radius", () => {
    const elevations = new Set(["var(--shadow-dialog)", "var(--shadow-menu)"]);
    const offenders: string[] = [];
    for (const { path, css } of sources) {
      for (const value of declarations(css, "box-shadow")) {
        if (elevations.has(value)) continue;
        // Hairlines and hard status rings are lines, not depth.
        if (value.includes("--shadow-hairline")) continue;
        if (value.startsWith("inset ")) continue;
        if (/^0 0 0 [0-9]+px /.test(value)) continue;
        offenders.push(`${path}: box-shadow: ${value}`);
      }
      for (const value of declarations(css, "border-radius")) {
        if (value.startsWith("var(--radius-") || value === "inherit" || value === "50%")
          continue;
        offenders.push(`${path}: border-radius: ${value}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("draws type and radii from the token layer", () => {
    const offenders: string[] = [];
    for (const { path, css } of sources) {
      for (const property of [
        "font-size",
        "font-weight",
        "letter-spacing",
        "line-height",
        "border-radius"
      ]) {
        for (const value of declarations(css, property)) {
          const allowed =
            value.startsWith("var(--") ||
            value === "inherit" ||
            value === "normal" ||
            value === "1";
          if (!allowed) offenders.push(`${path}: ${property}: ${value}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("caps the radius at 10 px unless it is a full round", () => {
    const tokens = readFileSync(join(srcDir, "styles/tokens.css"), "utf8");
    const radii = Array.from(tokens.matchAll(/--radius-[a-z]+:\s*(\d+)px/g), (m) => ({
      name: m[0],
      px: Number(m[1])
    }));
    expect(radii.length).toBeGreaterThan(0);
    const nonRound = radii.filter((radius) => !radius.name.startsWith("--radius-full"));
    expect(Math.max(...nonRound.map((radius) => radius.px))).toBeLessThanOrEqual(10);
  });
});
