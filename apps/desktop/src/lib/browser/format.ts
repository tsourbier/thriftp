import type { IconName } from "../../components/common/icon-paths";
import type { FileEntryView } from "../ipc/types";

/*
 * Presentation-only formatting for a directory listing. Sizes may be `null`
 * (the protocol did not report one) and `modifiedAt` may be `null`; both render
 * as an em dash so a column never shows a misleading value.
 */

const UNITS = ["B", "KB", "MB", "GB", "TB"];

export function sizeLabel(size: number | null): string {
  if (size === null) {
    return "—";
  }
  let value = size;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const shown = unit === 0 || value >= 100 ? Math.round(value) : value.toFixed(1);
  return `${shown} ${UNITS[unit]}`;
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

export function modifiedLabel(modifiedAt: string | null, now = new Date()): string {
  if (!modifiedAt) {
    return "—";
  }
  const date = new Date(modifiedAt);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  if (date.toDateString() === now.toDateString()) {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  const month = date.toLocaleString("en-US", { month: "short" });
  return date.getFullYear() === now.getFullYear()
    ? `${date.getDate()} ${month}`
    : `${date.getDate()} ${month} ${date.getFullYear()}`;
}

const KIND_BY_EXTENSION: Record<string, string> = {
  md: "Markdown",
  txt: "Text",
  log: "Log",
  json: "JSON",
  toml: "TOML",
  rs: "Rust",
  ts: "TypeScript",
  js: "JavaScript",
  sh: "Shell",
  html: "HTML",
  css: "Stylesheet",
  png: "PNG image",
  jpg: "JPEG image",
  jpeg: "JPEG image",
  gif: "GIF image",
  svg: "SVG image",
  zip: "Archive",
  gz: "Archive",
  dmg: "Disk image",
  deb: "Package",
  msi: "Installer"
};

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "ico", "svg", "webp"]);
const CODE_EXTENSIONS = new Set([
  "rs",
  "ts",
  "js",
  "sh",
  "html",
  "css",
  "json",
  "toml",
  "py",
  "go"
]);
const TEXT_EXTENSIONS = new Set(["md", "txt", "log", "csv"]);
const ARCHIVE_EXTENSIONS = new Set(["gz", "zip", "dmg", "deb", "msi", "appimage"]);

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** The `Kind` column for a local entry. */
export function kindLabel(entry: FileEntryView): string {
  switch (entry.entryType) {
    case "directory":
      return "Folder";
    case "symlink":
      return "Link";
    case "other":
      return "Special";
    default:
      break;
  }
  const extension = extensionOf(entry.name);
  return KIND_BY_EXTENSION[extension] ?? (extension ? extension.toUpperCase() : "File");
}

/** The `Permissions` column for a remote entry, straight from the protocol. */
export function permissionsLabel(entry: FileEntryView): string {
  return entry.permissions ?? "—";
}

export function entryIcon(entry: FileEntryView): IconName {
  switch (entry.entryType) {
    case "directory":
      return "folder";
    case "symlink":
      return "link";
    case "other":
      return "document";
    default:
      break;
  }
  const extension = extensionOf(entry.name);
  if (IMAGE_EXTENSIONS.has(extension)) {
    return "file-image";
  }
  if (CODE_EXTENSIONS.has(extension)) {
    return "file-code";
  }
  if (TEXT_EXTENSIONS.has(extension)) {
    return "file-text";
  }
  if (ARCHIVE_EXTENSIONS.has(extension)) {
    return "file-archive";
  }
  return "file";
}
