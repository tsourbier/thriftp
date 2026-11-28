import { describe, expect, it } from "vitest";
import {
  entryIcon,
  kindLabel,
  modifiedLabel,
  permissionsLabel,
  sizeLabel
} from "./format";
import { fileEntry } from "../test-utils/fixtures";

describe("sizeLabel", () => {
  it("renders an em dash for an unknown size", () => {
    expect(sizeLabel(null)).toBe("—");
  });

  it("keeps small sizes whole and rounds large ones", () => {
    expect(sizeLabel(0)).toBe("0 B");
    expect(sizeLabel(999)).toBe("999 B");
    expect(sizeLabel(1536)).toBe("1.5 KB");
    expect(sizeLabel(1536 * 100)).toBe("150 KB");
    expect(sizeLabel(1024 * 1024 * 1024 * 2)).toBe("2.0 GB");
  });
});

describe("modifiedLabel", () => {
  const now = new Date("2026-03-15T12:00:00");

  it("renders an em dash for a missing or invalid timestamp", () => {
    expect(modifiedLabel(null, now)).toBe("—");
    expect(modifiedLabel("not-a-date", now)).toBe("—");
  });

  it("shows the time for today and the word for yesterday", () => {
    expect(modifiedLabel("2026-03-15T08:07:00", now)).toBe("08:07");
    expect(modifiedLabel("2026-03-14T08:07:00", now)).toBe("Yesterday");
  });

  it("drops the year within the current year and keeps it otherwise", () => {
    expect(modifiedLabel("2026-01-04T08:07:00", now)).toBe("4 Jan");
    expect(modifiedLabel("2024-01-04T08:07:00", now)).toBe("4 Jan 2024");
  });
});

describe("kindLabel", () => {
  it("names directories, links and special entries", () => {
    expect(kindLabel(fileEntry({ entryType: "directory", name: "src" }))).toBe("Folder");
    expect(kindLabel(fileEntry({ entryType: "symlink", name: "link" }))).toBe("Link");
    expect(kindLabel(fileEntry({ entryType: "other", name: "fifo" }))).toBe("Special");
  });

  it("falls back from a known extension to the bare extension", () => {
    expect(kindLabel(fileEntry({ name: "notes.md" }))).toBe("Markdown");
    expect(kindLabel(fileEntry({ name: "archive.tar.xz" }))).toBe("XZ");
    expect(kindLabel(fileEntry({ name: "Makefile" }))).toBe("File");
  });
});

describe("permissionsLabel", () => {
  it("uses the protocol's mode and falls back to an em dash", () => {
    expect(permissionsLabel(fileEntry({ permissions: "drwxr-xr-x" }))).toBe("drwxr-xr-x");
    expect(permissionsLabel(fileEntry({ permissions: null }))).toBe("—");
  });
});

describe("entryIcon", () => {
  it("maps each entry kind onto the sprite", () => {
    expect(entryIcon(fileEntry({ entryType: "directory" }))).toBe("folder");
    expect(entryIcon(fileEntry({ entryType: "symlink" }))).toBe("link");
    expect(entryIcon(fileEntry({ entryType: "other" }))).toBe("document");
    expect(entryIcon(fileEntry({ name: "photo.png" }))).toBe("file-image");
    expect(entryIcon(fileEntry({ name: "main.rs" }))).toBe("file-code");
    expect(entryIcon(fileEntry({ name: "README.md" }))).toBe("file-text");
    expect(entryIcon(fileEntry({ name: "bundle.zip" }))).toBe("file-archive");
    expect(entryIcon(fileEntry({ name: "data.bin" }))).toBe("file");
  });
});
