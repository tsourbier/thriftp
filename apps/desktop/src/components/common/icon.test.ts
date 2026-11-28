import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ICON_NAMES, ICON_PATHS, ICON_VIEWBOX } from "./icon-paths";

const sourceRoot = resolve(process.cwd(), "src");

function sources(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules") {
      continue;
    }
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      found.push(...sources(path));
    } else if (entry.endsWith(".svelte")) {
      found.push(path);
    }
  }
  return found;
}

const files = sources(sourceRoot);

describe("icon set", () => {
  it("declares the design system's 37 icons", () => {
    expect(ICON_NAMES).toHaveLength(37);
    expect(new Set(ICON_NAMES).size).toBe(37);
  });

  it("gives every icon at least one path on a 24x24 grid", () => {
    expect(ICON_VIEWBOX).toBe("0 0 24 24");
    for (const name of ICON_NAMES) {
      expect(ICON_PATHS[name].length).toBeGreaterThan(0);
      for (const d of ICON_PATHS[name]) {
        expect(d).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/);
      }
    }
  });

  it("only records icons the design system actually ships", () => {
    const reference = readFileSync(
      resolve(process.cwd(), "../../design/prototype/index.html"),
      "utf8"
    );
    const shipped = [...reference.matchAll(/<symbol id="i-([a-z-]+)"/g)].map(
      ([, name]) => name
    );
    expect([...ICON_NAMES].sort()).toEqual(shipped.sort());
  });

  it("resolves every icon name a component asks for", () => {
    const declared = new Set<string>(ICON_NAMES);
    const unknown: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(/<Icon\b[^>]*?\bname="([^"{]+)"/g)) {
        if (!declared.has(match[1])) {
          unknown.push(`${file}: ${match[1]}`);
        }
      }
    }
    expect(unknown).toEqual([]);
  });
});
