/*
 * Icon geometry, transcribed from the design system's 24x24 stroke sprite.
 *
 * Kept as data rather than `<symbol>` + `<use>` so several icons can render
 * without duplicating element ids in the document.
 */

export const ICON_VIEWBOX = "0 0 24 24";

export const ICON_NAMES = [
  "folder",
  "file",
  "file-text",
  "file-code",
  "file-archive",
  "file-image",
  "chevron-right",
  "chevron-down",
  "chevron-up",
  "arrow-up",
  "arrow-down",
  "folder-plus",
  "pencil",
  "trash",
  "search",
  "eye",
  "eye-off",
  "refresh",
  "link",
  "pause",
  "play",
  "x",
  "check",
  "alert",
  "shield",
  "server",
  "home",
  "desktop",
  "download",
  "document",
  "hard-drive",
  "clock",
  "star",
  "more",
  "sidebar",
  "command",
  "up-level"
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export const ICON_PATHS: Record<IconName, readonly string[]> = {
  folder: ["M3 6.5h5.4l1.9 2.2H21v10a1.3 1.3 0 0 1-1.3 1.3H4.3A1.3 1.3 0 0 1 3 18.7z"],
  file: ["M6.5 3.5h7l4 4v13h-11z", "M13.5 3.5v4h4"],
  "file-text": ["M6.5 3.5h7l4 4v13h-11z", "M13.5 3.5v4h4", "M9.5 12.5h5M9.5 16h5"],
  "file-code": [
    "M6.5 3.5h7l4 4v13h-11z",
    "M13.5 3.5v4h4",
    "M10 13l-2 2.2 2 2.2M14.2 13l2 2.2-2 2.2"
  ],
  "file-archive": [
    "M12 3.5l7.5 4.2v8.6L12 20.5 4.5 16.3V7.7z",
    "M4.5 7.7L12 12l7.5-4.3M12 12v8.5"
  ],
  "file-image": [
    "M6.5 3.5h7l4 4v13h-11z",
    "M13.5 3.5v4h4",
    "M9 17l2.2-2.6 1.6 1.8 1.2-1.2 1.6 2"
  ],
  "chevron-right": ["M10 6l6 6-6 6"],
  "chevron-down": ["M6 10l6 6 6-6"],
  "chevron-up": ["M6 14l6-6 6 6"],
  "arrow-up": ["M12 19.5V5M6 11l6-6 6 6"],
  "arrow-down": ["M12 4.5V19M6 13l6 6 6-6"],
  "folder-plus": [
    "M3 6.5h5.4l1.9 2.2H21v10a1.3 1.3 0 0 1-1.3 1.3H4.3A1.3 1.3 0 0 1 3 18.7z",
    "M12 12.6v4M10 14.6h4"
  ],
  pencil: ["M4 20l.9-3.7L16 5.2l3 3L7.7 19.4z", "M14.2 7l3 3"],
  trash: [
    "M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2h8.6L17.2 7",
    "M10.5 10.5v5.5M13.5 10.5v5.5"
  ],
  search: ["M10.6 4a6.6 6.6 0 1 1 0 13.2 6.6 6.6 0 0 1 0-13.2z", "M15.4 15.4L20 20"],
  eye: [
    "M2.5 12S6 6.2 12 6.2 21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12z",
    "M12 9.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z"
  ],
  "eye-off": [
    "M4 5l16 14",
    "M9.5 6.8A9.7 9.7 0 0 1 12 6.2c6 0 9.5 5.8 9.5 5.8a16 16 0 0 1-2.6 3.3",
    "M6.4 8.5A15.8 15.8 0 0 0 2.5 12S6 17.8 12 17.8c1 0 1.9-.2 2.7-.5"
  ],
  refresh: [
    "M4.2 12a7.8 7.8 0 0 1 13.4-5.5M19.8 12a7.8 7.8 0 0 1-13.4 5.5",
    "M17.8 3v4h-4M6.2 21v-4h4"
  ],
  link: [
    "M10.2 13.4a4 4 0 0 0 5.6 0l2.3-2.3a4 4 0 1 0-5.6-5.6l-1.3 1.3",
    "M13.8 10.6a4 4 0 0 0-5.6 0l-2.3 2.3a4 4 0 1 0 5.6 5.6l1.3-1.3"
  ],
  pause: ["M9.5 5v14M14.5 5v14"],
  play: ["M8 5.5l10 6.5-10 6.5z"],
  x: ["M6 6l12 12M18 6L6 18"],
  check: ["M5 13l4.6 4.6L19 7"],
  alert: ["M12 4.2l8.8 15.6H3.2z", "M12 10v4.2M12 17.2v.1"],
  shield: [
    "M12 3l7 2.8v5.6c0 4.4-2.9 7.5-7 9.2-4.1-1.7-7-4.8-7-9.2V5.8z",
    "M9 11.8l2.2 2.2 4-4"
  ],
  server: ["M4 4.8h16v5.4H4zM4 13.8h16v5.4H4z", "M7.6 7.5h.1M7.6 16.5h.1"],
  home: ["M4 11.2L12 4.2l8 7", "M6.2 9.6V20h11.6V9.6"],
  desktop: ["M3 5.2h18v10.6H3zM9 20h6M12 15.8V20"],
  download: ["M4 16.5v3h16v-3", "M12 4.2v9M8 9.4l4 4 4-4"],
  document: ["M6.5 3.5h7l4 4v13h-11z", "M13.5 3.5v4h4M9.5 12.5h5"],
  "hard-drive": [
    "M3 12.4h18M5.4 12.4l1.9-6.2h9.4l1.9 6.2v4.6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
    "M7 15h.1M10 15h.1"
  ],
  clock: ["M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z", "M12 8v4.6l3.1 1.9"],
  star: ["M12 4l2.3 4.9 5.4.7-3.9 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-3.9-3.8 5.4-.7z"],
  more: ["M6 12h.01M12 12h.01M18 12h.01"],
  sidebar: ["M3.2 4.8h17.6v14.4H3.2zM9.4 4.8v14.4"],
  command: [
    "M8.6 4.5a2.1 2.1 0 1 1 2.1 2.1v10.8a2.1 2.1 0 1 1-2.1-2.1h6.8a2.1 2.1 0 1 1 2.1 2.1V6.6a2.1 2.1 0 1 1-2.1 2.1z"
  ],
  "up-level": ["M5 5.5h14", "M12 19.5V8.6M7.4 13.2L12 8.6l4.6 4.6"]
};
