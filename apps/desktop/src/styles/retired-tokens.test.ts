import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sourceRoot = resolve(process.cwd(), "src");
const tokensPath = join(sourceRoot, "styles", "tokens.css");
const compatPath = join(sourceRoot, "styles", "compat.css");

/** Names the compat layer aliases onto design tokens; deleted at S9. */
const shimmed = ["--surface", "--surface-muted", "--text", "--text-muted", "--border"];

/**
 * Names that exist nowhere in the design system. `--space-2`, `--space-4` and
 * `--accent-text` are deliberately absent: the layer keeps those names with a
 * different value, so the pre-port usages were migrated rather than aliased.
 */
const removed = [
  "--space-1",
  "--space-3",
  "--shadow-sm",
  "--shadow-md",
  "--shadow-lg",
  "--danger",
  "--warning",
  "--success"
];

/**
 * Layout properties a pane declares for its own descendants — the shared column
 * grid, for instance. They are not design tokens, so they live with the pane
 * rather than in tokens.css; the assertion below keeps a single declaration
 * site so the header and the rows cannot drift apart.
 */
const paneScoped = ["--pane-grid"];

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "");
}

function componentSources(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules" || entry === "styles") {
      continue;
    }
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      found.push(...componentSources(path));
    } else if (/\.(svelte|css)$/.test(entry)) {
      found.push(path);
    }
  }
  return found;
}

function declaredNames(text: string): string[] {
  return [...text.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(([, name]) => name);
}

function usedNames(text: string): string[] {
  return [...text.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map(([, name]) => name);
}

/**
 * A reference with a fallback cannot break, so only bare references are checked.
 * The legacy surfaces still carry fallback-guarded references to names that were
 * never declared; they disappear with the components themselves at S9.
 */
function bareNames(text: string): string[] {
  return [...text.matchAll(/var\(\s*(--[a-z0-9-]+)\s*\)/g)].map(([, name]) => name);
}

const compat = stripComments(readFileSync(compatPath, "utf8"));
const tokens = stripComments(readFileSync(tokensPath, "utf8"));
const known = new Set([...declaredNames(tokens), ...declaredNames(compat)]);
const consumers = componentSources(sourceRoot).map((path) => ({
  path,
  text: stripComments(readFileSync(path, "utf8"))
}));

describe("retired token names", () => {
  it("has the compat layer alias every shimmed name to a design token", () => {
    const declarations = [...compat.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(
      ([, name, value]) => ({ name, value: value.trim() })
    );
    expect(declarations.map((entry) => entry.name)).toEqual(shimmed);
    for (const { value } of declarations) {
      expect(value).toMatch(/^var\(--[a-z0-9-]+\)$/);
    }
  });

  it("does not consume a name the design system dropped", () => {
    const offenders = consumers
      .filter(({ text }) => removed.some((name) => usedNames(text).includes(name)))
      .map(({ path }) => path);
    expect(offenders).toEqual([]);
  });

  it("keeps the shimmed names confined to the compat layer as declarations", () => {
    const offenders = consumers
      .filter(({ text }) => shimmed.some((name) => declaredNames(text).includes(name)))
      .map(({ path }) => path);
    expect(offenders).toEqual([]);
  });

  it("declares every pane-scoped layout property exactly once, in the pane", () => {
    for (const name of paneScoped) {
      const declaring = consumers.filter(({ text }) =>
        declaredNames(text).includes(name)
      );
      expect(declaring.map(({ path }) => path)).toEqual([
        join(sourceRoot, "components", "pane", "Pane.svelte")
      ]);
    }
  });

  it("declares every token a component references without a fallback", () => {
    const offenders = consumers.flatMap(({ path, text }) => {
      const declared = new Set([...known, ...declaredNames(text), ...paneScoped]);
      return bareNames(text)
        .filter((name) => !declared.has(name))
        .map((name) => `${path}: ${name}`);
    });
    expect(offenders).toEqual([]);
  });
});
