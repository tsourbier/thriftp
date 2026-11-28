/* Thriftp main-window prototype — vanilla JS, no dependencies. */
(function () {
  "use strict";

  /* ------------------------------------------------------------- helpers */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  const esc = (s) =>
    String(s).replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
    );

  const NOW = new Date("2025-08-14T10:32:00");
  const kb = (n) => Math.round(n * 1024);
  const mb = (n) => Math.round(n * 1024 * 1024);

  /* ---------------------------------------------------------------- data */

  const D = (name, mtime) => ({ name, type: "dir", size: null, mtime });
  const F = (name, size, mtime) => ({ name, type: "file", size, mtime });
  const L = (name, mtime, target) => ({ name, type: "link", size: null, mtime, target });

  const LOCAL = {
    "~": [
      D("Desktop", "2025-08-14T09:02"),
      D("Documents", "2025-08-13T18:22"),
      D("Downloads", "2025-08-14T10:18"),
      D("Library", "2025-08-14T08:00"),
      D("Movies", "2025-06-19T20:41"),
      D("Pictures", "2025-07-28T17:05"),
      D("Projects", "2025-08-14T10:21"),
      F(".gitconfig", 486, "2025-05-06T12:30"),
      F(".zshrc", kb(4.2), "2025-07-19T21:44"),
      F("todo.md", kb(2.1), "2025-08-13T08:55")
    ],
    "~/Projects": [
      D("thriftp", "2025-08-14T10:21"),
      D("website", "2025-07-02T14:10"),
      F("README.md", kb(1.2), "2025-04-11T09:30")
    ],
    "~/Projects/website": [
      D("src", "2025-07-02T14:10"),
      F("package.json", kb(1.8), "2025-07-02T13:55"),
      F("README.md", kb(2.6), "2025-06-24T10:12")
    ],
    "~/Projects/website/src": [
      F("index.html", kb(3.4), "2025-07-02T14:10"),
      F("style.css", kb(5.9), "2025-07-01T16:22")
    ],
    "~/Desktop": [
      D("Screenshots", "2025-08-14T09:02"),
      F("q3-plan.md", kb(7.4), "2025-08-13T22:10"),
      F("thriftp-icon.png", kb(184), "2025-08-09T15:31"),
      F("todo.txt", 512, "2025-08-12T07:44")
    ],
    "~/Desktop/Screenshots": [
      F("Screenshot 2025-08-14 at 09.02.11.png", mb(2.4), "2025-08-14T09:02"),
      F("Screenshot 2025-08-13 at 18.22.47.png", mb(1.9), "2025-08-13T18:22")
    ],
    "~/Downloads": [
      D("archive", "2025-07-30T11:04"),
      F("rust-1.99.1-aarch64-apple-darwin.pkg", mb(312), "2025-08-14T10:18"),
      F("spec-006-browser-workflow.pdf", mb(1.2), "2025-08-13T14:05"),
      F("thriftp_0.9.2_aarch64.dmg", mb(48.7), "2025-08-11T19:33")
    ],
    "~/Downloads/archive": [
      F("design-v3.zip", mb(12.8), "2025-07-30T11:04"),
      F("notes-2024.md", kb(31.5), "2025-02-08T09:12")
    ],
    "~/Documents": [
      D("Finance", "2025-08-05T10:22"),
      D("Notes", "2025-08-12T20:04"),
      F("contract-thriftp.pdf", mb(3.3), "2025-07-14T11:48"),
      F("meeting-2025-08-12.md", kb(9.6), "2025-08-12T18:30")
    ],
    "~/Documents/Finance": [
      F("2025-invoices.xlsx", kb(76.4), "2025-08-05T10:22"),
      F("receipts.pdf", mb(1.1), "2025-07-22T15:19")
    ],
    "~/Documents/Notes": [
      F("idea-thriftp-redesign.md", kb(5.2), "2025-08-12T20:04"),
      F("reading-list.md", kb(3.7), "2025-07-16T09:41")
    ],
    "~/Projects/thriftp": [
      D("apps", "2025-08-14T09:58"),
      D("crates", "2025-08-14T10:04"),
      D("design", "2025-08-14T10:21"),
      D("docs", "2025-08-13T18:40"),
      D("node_modules", "2025-08-12T14:02"),
      D("scripts", "2025-08-11T11:15"),
      D("specs", "2025-08-14T09:12"),
      D("target", "2025-08-14T08:47"),
      D("tests", "2025-08-08T16:20"),
      D(".cargo", "2025-05-02T09:00"),
      D(".github", "2025-08-06T13:12"),
      D(".specify", "2025-08-14T09:02"),
      F(".editorconfig", 412, "2025-08-02T10:11"),
      F(".gitignore", 906, "2025-08-09T17:44"),
      F("AGENTS.md", kb(8.4), "2025-08-14T10:12"),
      F("CHANGELOG.md", kb(22.6), "2025-08-13T17:03"),
      F("CONTRIBUTING.md", kb(6.1), "2025-08-04T12:22"),
      F("Cargo.lock", kb(148), "2025-08-14T10:02"),
      F("Cargo.toml", kb(3.8), "2025-08-14T09:56"),
      F("LICENSE", kb(1.1), "2024-03-02T08:00"),
      F("README.md", kb(14.2), "2025-08-12T09:31"),
      F("SECURITY.md", kb(4.7), "2025-07-28T15:02"),
      F("clippy.toml", 226, "2025-06-19T10:44"),
      F("rust-toolchain.toml", 198, "2025-08-14T08:20")
    ],
    "~/Projects/thriftp/apps": [
      D("desktop", "2025-08-14T09:58"),
      F("README.md", kb(2.2), "2025-08-10T11:02")
    ],
    "~/Projects/thriftp/apps/desktop": [
      D("src", "2025-08-14T10:21"),
      D("src-tauri", "2025-08-14T10:18"),
      D("node_modules", "2025-08-12T14:02"),
      F("index.html", 884, "2025-07-30T09:12"),
      F("package.json", kb(2.4), "2025-08-14T09:55"),
      F("svelte.config.js", 742, "2025-06-11T14:30"),
      F("tsconfig.json", 618, "2025-06-11T14:31"),
      F("vite.config.ts", kb(1.4), "2025-08-01T16:40")
    ],
    "~/Projects/thriftp/apps/desktop/src": [
      D("components", "2025-08-14T10:21"),
      D("lib", "2025-08-14T10:19"),
      F("app.css", kb(6.8), "2025-08-14T10:21"),
      F("app.html", 342, "2025-07-30T09:12"),
      F("main.ts", kb(1.2), "2025-08-13T11:05")
    ],
    "~/Projects/thriftp/crates": [
      D("thriftp-cli", "2025-08-14T09:40"),
      D("thriftp-core", "2025-08-14T10:04"),
      D("thriftp-credentials-keyring", "2025-08-09T15:22"),
      D("thriftp-mcp", "2025-08-14T09:41"),
      D("thriftp-protocols", "2025-08-13T20:18"),
      D("thriftp-storage-json", "2025-08-14T08:31"),
      D("thriftp-tests", "2025-08-12T17:09")
    ],
    "~/Projects/thriftp/crates/thriftp-core": [
      D("src", "2025-08-14T10:04"),
      D("tests", "2025-08-12T17:09"),
      F("Cargo.toml", kb(1.6), "2025-08-14T10:04"),
      F("README.md", kb(3.1), "2025-08-08T09:44")
    ],
    "~/Projects/thriftp/crates/thriftp-core/src": [
      D("queue", "2025-08-14T09:52"),
      D("transfer", "2025-08-14T10:04"),
      F("browser.rs", kb(18.4), "2025-08-14T09:12"),
      F("lib.rs", kb(2.8), "2025-08-14T10:04"),
      F("queue.rs", kb(24.1), "2025-08-14T09:52"),
      F("recovery.rs", kb(11.7), "2025-08-11T15:30"),
      F("transfer.rs", kb(31.5), "2025-08-14T10:01")
    ],
    "~/Projects/thriftp/design": [
      D("prototype", "2025-08-14T10:21"),
      F("tokens.css", kb(6.6), "2025-08-14T10:20"),
      F("design-system.html", kb(18.2), "2025-08-14T10:21")
    ],
    "~/Projects/thriftp/docs": [
      D("adr", "2025-08-06T10:15"),
      F("architecture.md", kb(21.3), "2025-08-13T18:40"),
      F("desktop.md", kb(29.8), "2025-08-14T09:31"),
      F("security.md", kb(13.4), "2025-08-11T09:12"),
      F("testing.md", kb(9.7), "2025-08-09T14:26")
    ],
    "~/Projects/thriftp/scripts": [
      F("test-integration.sh", kb(4.1), "2025-08-11T11:15"),
      F("validate-contributor-build.sh", kb(2.3), "2025-08-07T16:48")
    ],
    "~/Projects/thriftp/specs": [
      D("001-desktop-file-transfer", "2025-06-02T09:00"),
      D("002-cli-mcp-support", "2025-06-24T11:30"),
      D("003-server-favorites", "2025-07-09T14:12"),
      D("004-workspace-ui-refresh", "2025-07-22T10:00"),
      D("005-dependency-upgrade", "2025-08-01T08:15"),
      D("006-browser-workflow-polish", "2025-08-14T09:12")
    ],
    "~/Projects/thriftp/tests": [
      D("integration", "2025-08-08T16:20"),
      F("README.md", kb(1.9), "2025-07-14T12:00")
    ]
  };

  const REMOTE_ROOT = "/home/deploy";

  const REMOTE = {
    "/home/deploy": [
      D("backups", "2025-08-14T03:00"),
      D("logs", "2025-08-14T10:28"),
      D("public_html", "2025-08-14T10:24"),
      D("releases", "2025-08-14T09:40"),
      D("tmp", "2025-08-14T10:30"),
      D(".ssh", "2025-07-02T11:00"),
      L("current", "2025-08-14T09:41", "releases/0.4.2"),
      F(".bashrc", 3771, "2025-07-02T11:02"),
      F("SHA256SUMS", 512, "2025-08-14T10:26"),
      F("maintenance.flag", 0, "2025-08-11T22:14"),
      F("release-notes.md", kb(3.4), "2025-08-14T10:15"),
      F("thriftp-0.4.2-aarch64.dmg", mb(92.4), "2025-08-14T10:22"),
      F("thriftp-0.4.2.AppImage", mb(81.2), "2025-08-14T10:21"),
      F("thriftp_0.4.2_amd64.deb", mb(68.1), "2025-08-14T10:19"),
      F("thriftp_0.4.2_x64.msi", mb(74.6), "2025-08-14T10:20")
    ],
    "/home/deploy/public_html": [
      D("assets", "2025-08-14T10:24"),
      D("downloads", "2025-08-14T10:23"),
      F("404.html", kb(3.1), "2025-07-30T09:12"),
      F("index.html", kb(12.4), "2025-08-14T10:24"),
      F("favicon.ico", kb(15.1), "2025-05-12T08:00"),
      F("robots.txt", 218, "2025-06-18T10:20"),
      F("sitemap.xml", kb(1.6), "2025-06-18T10:21")
    ],
    /* Two of these names also sit in ~/Downloads, at a different size and age,
       so uploading or downloading either one raises a real conflict. */
    "/home/deploy/public_html/downloads": [
      F("checksums.txt", 642, "2025-08-14T09:52"),
      F("README.txt", kb(1.8), "2025-08-02T12:11"),
      F("spec-006-browser-workflow.pdf", mb(1.4), "2025-08-14T09:50"),
      F("thriftp_0.9.2_aarch64.dmg", mb(46.2), "2025-07-28T16:04")
    ],
    "/home/deploy/releases": [
      D("0.4.1", "2025-07-28T17:20"),
      D("0.4.2", "2025-08-14T09:40"),
      L("latest", "2025-08-14T09:41", "0.4.2"),
      F("CHANGELOG.md", kb(22.6), "2025-08-14T09:38")
    ],
    "/home/deploy/releases/0.4.2": [
      F("SHA256SUMS", 512, "2025-08-14T09:39"),
      F("release-notes.md", kb(3.4), "2025-08-14T09:38"),
      F("thriftp-0.4.2-aarch64.dmg", mb(92.4), "2025-08-14T09:36"),
      F("thriftp-0.4.2.AppImage", mb(81.2), "2025-08-14T09:35"),
      F("thriftp_0.4.2_amd64.deb", mb(68.1), "2025-08-14T09:34")
    ],
    "/home/deploy/backups": [
      F("db-2025-08-14.sql.gz", mb(412), "2025-08-14T03:00"),
      F("db-2025-08-13.sql.gz", mb(408), "2025-08-13T03:00"),
      F("db-2025-08-12.sql.gz", mb(401), "2025-08-12T03:00")
    ],
    "/home/deploy/logs": [
      F("access.log", mb(38.2), "2025-08-14T10:28"),
      F("error.log", kb(914), "2025-08-14T10:11"),
      F("transfer.log", kb(228), "2025-08-14T10:27")
    ],
    "/home/deploy/tmp": [
      F(".sftp-upload-9f2c.part", mb(41.7), "2025-08-14T10:30")
    ]
  };

  const ALT_ROOTS = {
    prod: {
      host: "prod-web.thriftp.dev",
      port: 21,
      proto: "FTPS",
      user: "release",
      root: "/var/www/thriftp",
      tree: [
        D("backups", "2025-08-14T03:00"),
        D("logs", "2025-08-14T10:31"),
        D("public_html", "2025-08-14T10:29"),
        D("ssl", "2025-07-01T09:00"),
        F(".htaccess", kb(1.2), "2025-06-20T14:15"),
        F("health.json", 184, "2025-08-14T10:31"),
        F("index.html", kb(12.4), "2025-08-14T10:29"),
        F("robots.txt", 218, "2025-06-18T10:20")
      ],
      security: { ok: true, label: "TLS 1.3 · ECDHE-RSA-AES256-GCM" }
    },
    legacy: {
      host: "legacy-vault.internal",
      port: 21,
      proto: "FTP",
      user: "archive",
      root: "/vault",
      tree: [
        D("incoming", "2025-08-11T09:12"),
        D("outgoing", "2025-08-13T15:48"),
        F("MIGRATION.txt", kb(2.6), "2025-08-11T09:15"),
        F("readme.txt", 894, "2024-11-02T10:00")
      ],
      security: { ok: false, label: "Unencrypted — no transport security" }
    },
    nas: {
      host: "archive.nas.lan",
      port: 22,
      proto: "SFTP",
      user: "admin",
      root: "/volume1/archive",
      tree: [
        D("media", "2025-08-09T20:02"),
        D("snapshots", "2025-08-14T02:00"),
        D("restore", "2025-08-12T11:30"),
        F("manifest.sha256", kb(18.4), "2025-08-14T02:01"),
        F("notes.md", kb(4.2), "2025-08-13T19:22")
      ],
      security: { ok: true, label: "Host key verified · ed25519 SHA256:9c1f…" }
    }
  };

  const SERVERS = {
    staging: {
      host: "staging.thriftp.dev",
      port: 22,
      proto: "SFTP",
      user: "deploy",
      root: REMOTE_ROOT,
      tree: REMOTE,
      security: { ok: true, label: "SFTP · chacha20-poly1305@openssh.com" }
    },
    prod: ALT_ROOTS.prod,
    legacy: ALT_ROOTS.legacy,
    nas: ALT_ROOTS.nas
  };

  /* -------------------------------------------------------- initial state */

  const state = {
    theme: "light",
    os: "mac",
    /* The right pane is a connection chooser until a session is opened. */
    connected: false,
    /* Last host used. Only meaningful while `connected` is true; kept while
       disconnected so reconnecting reopens the same session. */
    server: "staging",
    active: "local",
    dockOpen: false,
    dockTab: "queue",
    hidden: false,
    filter: "",
    split: 50,
    history: [],
    panes: {
      local: {
        path: "~/Projects/thriftp",
        sort: { key: "name", dir: 1 },
        selection: new Set(),
        anchor: "AGENTS.md",
        cursor: "AGENTS.md"
      },
      remote: {
        path: REMOTE_ROOT,
        sort: { key: "name", dir: 1 },
        selection: new Set(),
        anchor: "public_html",
        cursor: "public_html",
        link: true
      }
    }
  };

  const queue = [
    {
      id: "q1",
      dir: "up",
      name: "thriftp-0.4.2-aarch64.dmg",
      dest: "/home/deploy/public_html/downloads",
      status: "active",
      pct: 64,
      rate: mb(4.2),
      eta: "2m 14s"
    },
    {
      id: "q2",
      dir: "up",
      name: "thriftp_0.4.2_amd64.deb",
      dest: "/home/deploy/public_html/downloads",
      status: "active",
      pct: 21,
      rate: mb(1.8),
      eta: "8m 02s"
    },
    {
      id: "q3",
      dir: "down",
      name: "hero-dark@2x.png",
      dest: "~/Downloads/thriftp-assets",
      status: "active",
      pct: 88,
      rate: mb(3.1),
      eta: "4s"
    },
    {
      id: "q4",
      dir: "up",
      name: "SHA256SUMS",
      dest: "/home/deploy/public_html/downloads",
      status: "queued",
      pct: 0,
      rate: 0,
      eta: "queued"
    },
    {
      id: "q5",
      dir: "up",
      name: "release-notes.md",
      dest: "/home/deploy/public_html/downloads",
      status: "queued",
      pct: 0,
      rate: 0,
      eta: "queued"
    },
    {
      id: "c1",
      dir: "down",
      name: "thriftp_0.4.1_amd64.deb",
      dest: "~/Downloads",
      status: "done",
      pct: 100,
      rate: 0,
      eta: "done"
    },
    {
      id: "c2",
      dir: "up",
      name: "about.html",
      dest: "/home/deploy/public_html",
      status: "done",
      pct: 100,
      rate: 0,
      eta: "done"
    },
    {
      id: "f1",
      dir: "up",
      name: "thriftp_0.4.2_x64.msi",
      dest: "/home/deploy/public_html/downloads",
      status: "failed",
      pct: 37,
      rate: 0,
      eta: "Permission denied (550)"
    }
  ];

  /* ---------------------------------------------------------- formatting */

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    if (d.toDateString() === NOW.toDateString()) return pad(d.getHours()) + ":" + pad(d.getMinutes());
    const y = new Date(NOW);
    y.setDate(y.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    const month = d.toLocaleString("en-US", { month: "short" });
    return d.getFullYear() === NOW.getFullYear()
      ? d.getDate() + " " + month
      : d.getDate() + " " + month + " " + d.getFullYear();
  }

  function fmtSize(n) {
    if (n === null || n === undefined) return "—";
    if (n === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let v = n;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) {
      v /= 1024;
      i++;
    }
    const shown = i === 0 || v >= 100 ? Math.round(v) : v.toFixed(1);
    return shown + " " + units[i];
  }

  const KIND = {
    md: "Markdown",
    toml: "TOML",
    lock: "Lockfile",
    json: "JSON",
    js: "JavaScript",
    ts: "TypeScript",
    css: "Stylesheet",
    html: "HTML",
    rs: "Rust source",
    sh: "Shell script",
    txt: "Plain text",
    log: "Log",
    png: "PNG image",
    ico: "Icon",
    dmg: "Disk image",
    deb: "Debian package",
    msi: "Windows installer",
    gz: "Gzip archive",
    xml: "XML",
    part: "Partial transfer"
  };

  function kindOf(entry) {
    if (entry.type === "dir") return "Folder";
    if (entry.type === "link") return "Link";
    const ext = entry.name.split(".").pop().toLowerCase();
    if (entry.name === "SHA256SUMS") return "Checksums";
    return KIND[ext] || (ext.length <= 4 ? ext.toUpperCase() : "Document");
  }

  function iconOf(entry) {
    if (entry.type === "dir") return "i-folder";
    if (entry.type === "link") return "i-link";
    const ext = entry.name.split(".").pop().toLowerCase();
    if (["png", "jpg", "jpeg", "ico", "svg"].includes(ext)) return "i-file-image";
    if (["rs", "ts", "js", "sh", "html", "css", "json", "toml"].includes(ext))
      return "i-file-code";
    if (["md", "txt", "log"].includes(ext)) return "i-file-text";
    if (["gz", "zip", "dmg", "deb", "msi", "appimage"].includes(ext)) return "i-file-archive";
    return "i-file";
  }

  function modeOf(entry) {
    if (entry.type === "dir") return "drwxr-xr-x";
    if (entry.type === "link") return "lrwxrwxrwx";
    return "-rw-r--r--";
  }

  /* ------------------------------------------------------------ pane data */

  function server() {
    return SERVERS[state.server];
  }

  function tree(paneName) {
    const s = server();
    if (paneName === "local") return LOCAL;
    if (Array.isArray(s.tree)) {
      return { [s.root]: s.tree };
    }
    return s.tree;
  }

  function entries(paneName, path) {
    const map = tree(paneName);
    return map[path] || [];
  }

  function parentOf(paneName, path) {
    if (paneName === "local") {
      if (path === "~") return "~";
      const idx = path.lastIndexOf("/");
      return idx <= 0 ? "~" : path.slice(0, idx);
    }
    const s = server();
    if (path === s.root) return s.root;
    const idx = path.lastIndexOf("/");
    return idx <= 0 ? "/" : path.slice(0, idx);
  }

  function childPath(paneName, path, name) {
    if (path === "/") return path + name;
    return path.replace(/\/$/, "") + "/" + name;
  }

  function visibleEntries(paneName) {
    const p = state.panes[paneName];
    const showHidden = state.hidden;
    const filter = paneName === state.active ? state.filter.trim().toLowerCase() : "";
    let list = entries(paneName, p.path)
      .filter((e) => showHidden || !e.name.startsWith("."))
      .filter((e) => !filter || e.name.toLowerCase().includes(filter));

    const key = p.sort.key;
    const dir = p.sort.dir;
    list = list.slice().sort((a, b) => {
      const aDir = a.type === "dir" ? 0 : 1;
      const bDir = b.type === "dir" ? 0 : 1;
      if (aDir !== bDir) return aDir - bDir;
      let cmp = 0;
      if (key === "name") cmp = a.name.localeCompare(b.name, "en", { numeric: true });
      else if (key === "size") cmp = (a.size || 0) - (b.size || 0);
      else if (key === "mtime") cmp = new Date(a.mtime) - new Date(b.mtime);
      else if (key === "type") cmp = kindOf(a).localeCompare(kindOf(b));
      else if (key === "mode") cmp = modeOf(a).localeCompare(modeOf(b));
      return cmp * dir;
    });
    return list;
  }

  /* ------------------------------------------------------------ rendering */

  const COLUMNS = {
    local: [
      { key: "name", label: "Name" },
      { key: "size", label: "Size", num: true },
      { key: "mtime", label: "Modified" },
      { key: "type", label: "Kind" }
    ],
    remote: [
      { key: "name", label: "Name" },
      { key: "size", label: "Size", num: true },
      { key: "mtime", label: "Modified" },
      { key: "mode", label: "Permissions" }
    ]
  };

  function renderColumns(paneName) {
    const pane = state.panes[paneName];
    const host = $('[data-role="' + paneName + '-columns"]');
    if (!host) return;
    const cells = COLUMNS[paneName]
      .map((col) => {
        const sorted = pane.sort.key === col.key;
        const arrow = sorted ? (pane.sort.dir === 1 ? "▲" : "▼") : "";
        const cls = ["col-sort"];
        if (sorted) cls.push("is-sorted");
        if (col.num) cls.push("col-sort--num");
        return (
          '<button class="' +
          cls.join(" ") +
          '" data-sort="' +
          col.key +
          '" type="button">' +
          col.label +
          (arrow ? ' <span class="col-sort__arrow">' + arrow + "</span>" : "") +
          "</button>"
        );
      })
      .join("");
    host.innerHTML = '<span class="col--icon"></span>' + cells;
  }

  function rowHtml(entry, paneName) {
    const pane = state.panes[paneName];
    const selected = pane.selection.has(entry.name);
    const isDir = entry.type === "dir";
    const meta = paneName === "local" ? kindOf(entry) : modeOf(entry);
    const action =
      paneName === "local"
        ? '<button type="button" data-row-act="download" title="Download"><svg class="ico"><use href="#i-arrow-down"/></svg></button>'
        : '<button type="button" data-row-act="upload" title="Upload"><svg class="ico"><use href="#i-arrow-up"/></svg></button>';
    const classes = ["row"];
    if (isDir) classes.push("is-dir");
    if (selected) classes.push("is-selected");

    return (
      '<div class="' +
      classes.join(" ") +
      '" role="option" aria-selected="' +
      selected +
      '" data-name="' +
      esc(entry.name) +
      '">' +
      '<span class="row__icon"><svg class="ico"><use href="#' +
      iconOf(entry) +
      '"/></svg></span>' +
      '<span class="row__name">' +
      esc(entry.name) +
      "</span>" +
      '<span class="row__size">' +
      fmtSize(entry.size) +
      "</span>" +
      '<span class="row__date">' +
      fmtDate(entry.mtime) +
      "</span>" +
      '<span class="row__meta"><span class="row__meta-text">' +
      esc(meta) +
      "</span><span class=\"row__hover\">" +
      action +
      '<button type="button" data-row-act="more" title="More"><svg class="ico"><use href="#i-more"/></svg></button>' +
      "</span></span>" +
      "</div>"
    );
  }

  function renderPane(paneName) {
    renderColumns(paneName);
    /* Nothing is mounted while the pane is a chooser, and no stale rows from
       the previous session stay in the document. */
    if (paneName === "remote" && !state.connected) {
      const stale = $('[data-role="remote-list"]');
      if (stale) stale.innerHTML = "";
      const crumbs = $('[data-role="remote-crumbs"]');
      if (crumbs) crumbs.innerHTML = "";
      return;
    }
    const host = $('[data-role="' + paneName + '-list"]');
    if (!host) return;
    const list = visibleEntries(paneName);
    const pane = state.panes[paneName];

    host.innerHTML = list.length
      ? list.map((e) => rowHtml(e, paneName)).join("")
      : '<div class="empty">' +
        (state.filter && paneName === state.active
          ? "No items match “" + esc(state.filter) + "”."
          : "This folder is empty.") +
        "</div>";

    const names = new Set(list.map((e) => e.name));
    pane.selection.forEach((n) => {
      if (!names.has(n)) pane.selection.delete(n);
    });
    if (!names.has(pane.cursor)) pane.cursor = list.length ? list[0].name : null;

    $$(".row", host).forEach((row) => {
      if (row.dataset.name === pane.cursor) row.classList.add("is-cursor");
    });

    renderCrumbs(paneName);
    renderPaneFoot(paneName, list);
  }

  function renderCrumbs(paneName) {
    const host = $('[data-role="' + paneName + '-crumbs"]');
    if (!host) return;
    const path = state.panes[paneName].path;
    const isLocal = paneName === "local";
    const parts = path.split("/").filter(Boolean);
    let build = isLocal && path.startsWith("~") ? "~" : "";

    const crumbs = parts.map((part, i) => {
      if (i === 0 && part === "~") {
        return { label: "~", path: "~", home: true };
      }
      build = build ? (build === "~" ? "~/" + part : build + "/" + part) : "/" + part;
      return { label: part, path: build };
    });

    host.innerHTML = crumbs
      .map((c, i) => {
        const last = i === crumbs.length - 1;
        const inner = c.home
          ? '<svg class="ico"><use href="#i-home"/></svg>'
          : esc(c.label);
        return (
          '<button class="crumb' +
          (last ? " is-current" : "") +
          '" type="button" data-goto="' +
          esc(c.path) +
          '" title="' +
          esc(c.path) +
          '">' +
          inner +
          "</button>"
        );
      })
      .join('<span class="crumb-sep" aria-hidden="true">›</span>');
  }

  function renderPaneFoot(paneName, list) {
    const pane = state.panes[paneName];
    const status = $('[data-role="' + paneName + '-status"]');
    const count = $('[data-role="' + paneName + '-count"]');
    if (count) {
      count.textContent = list.length + (list.length === 1 ? " item" : " items");
    }
    if (!status) return;
    const sel = list.filter((e) => pane.selection.has(e.name));
    if (!sel.length) {
      status.textContent = list.length + (list.length === 1 ? " item" : " items");
      return;
    }
    const bytes = sel.reduce((sum, e) => sum + (e.size || 0), 0);
    status.textContent =
      sel.length +
      " selected" +
      (bytes ? " · " + fmtSize(bytes) : "") +
      (sel.length === 1 ? " · " + kindOf(sel[0]) : "");
  }

  function renderServer() {
    const s = server();
    const live = state.connected;
    const pane = $("#pane-remote");
    const proto = $('[data-role="remote-proto"]');
    const title = $('[data-role="window-title"]');
    const winProto = $('[data-role="window-proto"]');
    const session = $('[data-role="remote-session"]');
    const sec = $('[data-role="remote-security"]');
    const banner = $('[data-role="remote-banner"]');
    const statusSec = $('[data-role="status-security"]');
    const statusLabel = $('[data-role="status-connection-label"]');
    const statusSep = $('[data-role="status-sep"]');

    /* One pane shell; connecting only swaps which half of it is visible. */
    pane.classList.toggle("is-idle", !live);

    title.textContent = live ? s.host : "No connection";
    winProto.hidden = !live;
    session.textContent = s.user + "@" + s.host + ":" + s.port;
    /* The session label ellipsizes in a narrow pane; the title keeps it recoverable. */
    session.title = session.textContent;
    [proto, winProto].forEach((el) => {
      el.textContent = s.proto;
      el.className =
        "proto proto--" + (s.proto === "SFTP" ? "sftp" : s.proto === "FTPS" ? "ftps" : "ftp");
    });

    [$('[data-role="status-dot"]'), $('[data-role="titlebar-dot"]')].forEach((dot) =>
      dot.classList.toggle("status-dot--online", live)
    );
    statusLabel.textContent = live ? "Connected" : "Not connected";
    statusSep.hidden = !live;

    const secured = s.security.ok;
    sec.className = "sec-chip" + (secured ? "" : " sec-chip--warn");
    sec.innerHTML =
      '<svg class="ico"><use href="#i-' +
      (secured ? "shield" : "alert") +
      '"/></svg>' +
      esc(secured ? (s.proto === "SFTP" ? "Host key verified" : "TLS secured") : "Unencrypted");

    banner.hidden = !live || secured;
    statusSec.hidden = !live;
    statusSec.innerHTML =
      '<svg class="ico"><use href="#i-' +
      (secured ? "shield" : "alert") +
      '"/></svg>' +
      esc(s.security.label);
    statusSec.querySelector(".ico").style.color = secured
      ? "var(--success-mark)"
      : "var(--warning-mark)";

    const cap = $('[data-role="remote-capacity"]');
    if (cap) {
      cap.textContent =
        state.server === "staging"
          ? "1.9 TB free"
          : state.server === "nas"
            ? "4.4 TB free"
            : "no quota reported";
    }

    renderConnect();
    syncRemoteControls();
  }

  /* The chooser lists every host the app knows about, including ad-hoc ones
     added this session. */
  function renderConnect() {
    const list = $('[data-role="connect-list"]');
    if (!list) return;
    list.innerHTML = Object.keys(SERVERS)
      .map((id) => {
        const s = SERVERS[id];
        const cls = s.proto === "SFTP" ? "sftp" : s.proto === "FTPS" ? "ftps" : "ftp";
        const meta =
          esc(s.user + " · port " + s.port) +
          (s.security.ok ? "" : ' · <span class="ccard__warn">unencrypted</span>');
        return (
          '<button class="ccard' +
          (s.security.ok ? "" : " ccard--warn") +
          '" type="button" data-connect="' +
          esc(id) +
          '" title="' +
          esc(s.security.label) +
          '">' +
          '<span class="ccard__mark"><svg class="ico"><use href="#i-server"/></svg></span>' +
          '<span class="ccard__body">' +
          '<span class="ccard__host">' +
          esc(s.host) +
          "</span>" +
          '<span class="ccard__meta">' +
          meta +
          "</span>" +
          "</span>" +
          '<span class="proto proto--' +
          cls +
          '">' +
          esc(s.proto) +
          "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  /* Remote-only actions cannot do anything without a session. */
  const BASE_TITLES = {};
  function syncRemoteControls() {
    ["upload", "download", "toggle-link"].forEach((act) => {
      const btn = $('[data-act="' + act + '"]');
      if (!btn) return;
      if (!(act in BASE_TITLES)) BASE_TITLES[act] = btn.getAttribute("title") || "";
      btn.disabled = !state.connected;
      btn.title = state.connected ? BASE_TITLES[act] : "Connect a server first";
    });
  }

  function renderDock() {
    const host = $('[data-role="dock-list"]');
    const tab = state.dockTab;
    const groups = {
      queue: queue.filter((q) => ["active", "queued", "paused"].includes(q.status)),
      done: queue.filter((q) => q.status === "done"),
      failed: queue.filter((q) => q.status === "failed")
    };
    const items = groups[tab];
    const held = !state.connected && queue.some((q) => q.status === "active");

    host.innerHTML = items.length
      ? items.map((item) => dockRow(item, held)).join("")
      : '<div class="empty">Nothing here.</div>';

    const counts = {
      queue: groups.queue.length,
      done: groups.done.length,
      failed: groups.failed.length
    };
    $('[data-role="tab-queue"]').textContent = counts.queue;
    $('[data-role="tab-done"]').textContent = counts.done;
    $('[data-role="dock-badge"]').textContent = counts.queue;

    /* Transfers run over a session, so without one the queue is held, not moving. */
    const pending = queue.filter((q) => q.status === "active");
    const active = state.connected ? pending : [];
    const rate = active.reduce((n, q) => n + q.rate, 0);
    const pct = pending.length
      ? Math.round(pending.reduce((n, q) => n + q.pct, 0) / pending.length)
      : 0;

    $(".dock__agg-label").textContent = held ? "Paused" : rate ? fmtSize(rate) + "/s" : "Idle";
    $(".dock__agg-value").textContent = pct + "%";
    const meter = $(".meter--agg .meter__fill");
    if (meter) meter.style.width = pct + "%";

    const ups = active.filter((q) => q.dir === "up").length;
    const downs = active.filter((q) => q.dir === "down").length;
    const summary = $('[data-role="status-summary"]');
    if (summary) {
      summary.textContent = held
        ? "Queue paused · " + pending.length + " waiting"
        : "↑ " + ups + " · ↓ " + downs + " active";
    }
    const throughput = $('[data-role="status-throughput"]');
    if (throughput) {
      throughput.hidden = held;
      throughput.textContent = rate ? fmtSize(rate) + "/s" : "idle";
    }
    const throughputSep = $(".statusbar__sep--trailing");
    if (throughputSep) throughputSep.hidden = held;

    $$(".tab").forEach((t, i) => {
      t.classList.toggle("is-active", ["queue", "done", "failed"][i] === tab);
      t.setAttribute("aria-selected", String(["queue", "done", "failed"][i] === tab));
    });
  }

  function dockRow(item, held) {
    const failed = item.status === "failed";
    const done = item.status === "done";
    /* Only a transfer that was running is held; a queued one is still queued. */
    const stalled = held && item.status === "active";
    const paused = item.status === "paused" || stalled;
    const classes = ["qrow"];
    if (item.dir === "down") classes.push("is-down");
    if (failed) classes.push("is-failed");
    if (done) classes.push("is-done");
    if (done || failed) classes.push("is-idle");

    const fillCls = failed
      ? "meter meter--danger"
      : done
        ? "meter meter--done"
        : paused
          ? "meter meter--paused"
          : "meter";

    const metaLeft = failed
      ? '<span class="qrow__meta qrow__meta--error">' + esc(item.eta) + "</span>"
      : done
        ? '<span class="qrow__meta">' + fmtDate("2025-08-14T10:29") + "</span>"
        : '<span class="qrow__meta">' +
          (item.rate && !stalled ? fmtSize(item.rate) + "/s" : "—") +
          "</span>";

    const metaRight = failed
      ? "" // the error message spans both meta columns
      : done
        ? '<span class="qrow__meta">Done</span>'
        : '<span class="qrow__meta">' + esc(paused ? "Paused" : item.eta) + "</span>";

    const actions = failed
      ? '<button type="button" data-q="retry" title="Retry"><svg class="ico"><use href="#i-refresh"/></svg></button>' +
        '<button type="button" data-q="dismiss" title="Dismiss"><svg class="ico"><use href="#i-x"/></svg></button>'
      : done
        ? '<button type="button" data-q="reveal" title="Show in folder"><svg class="ico"><use href="#i-folder"/></svg></button>'
        : (stalled
            ? ""
            : '<button type="button" data-q="' +
              (paused ? "resume" : "pause") +
              '" title="' +
              (paused ? "Resume" : "Pause") +
              '"><svg class="ico"><use href="#i-' +
              (paused ? "play" : "pause") +
              '"/></svg></button>') +
          '<button type="button" data-q="cancel" title="Cancel"><svg class="ico"><use href="#i-x"/></svg></button>';

    return (
      '<div class="' +
      classes.join(" ") +
      '" data-id="' +
      item.id +
      '">' +
      '<span class="qrow__dir"><svg class="ico"><use href="#i-' +
      (item.dir === "up" ? "arrow-up" : "arrow-down") +
      '"/></svg></span>' +
      '<span class="qrow__body"><span class="qrow__name">' +
      esc(item.name) +
      '</span><span class="qrow__dest">' +
      esc(item.dest) +
      "</span></span>" +
      '<span class="qrow__prog"><span class="' +
      fillCls +
      '"><span class="meter__fill" style="width:' +
      item.pct +
      '%"></span></span><span class="qrow__pct">' +
      item.pct +
      "%</span></span>" +
      metaLeft +
      metaRight +
      '<span class="qrow__act">' +
      actions +
      "</span>" +
      "</div>"
    );
  }

  function renderAll() {
    renderServer();
    renderPane("local");
    renderPane("remote");
    renderDock();
    syncPaneLink();
  }

  /* -------------------------------------------------------------- actions */

  function setActive(paneName) {
    /* The connection chooser holds no rows, so it cannot take keyboard focus. */
    if (paneName === "remote" && !state.connected) return;
    state.active = paneName;
    $$(".pane").forEach((el) => el.classList.toggle("is-active", el.dataset.pane === paneName));
    const filter = $('[data-role="filter"]');
    filter.placeholder = "Filter " + (paneName === "local" ? "Local" : "Remote");
  }

  function statusMessage(text) {
    $('[data-role="status-message"]').textContent = text;
  }

  function navigate(paneName, path) {
    const pane = state.panes[paneName];
    const map = tree(paneName);
    if (!map[path]) return false;
    pane.path = path;
    pane.selection.clear();
    pane.cursor = null;
    pane.anchor = null;
    renderPane(paneName);
    if (paneName === "remote") renderServer();
    statusMessage(
      (paneName === "local" ? "Local" : server().host) + " · " + path
    );
    if (state.panes.remote.link) mirror(paneName, path);
    return true;
  }

  function mirror(fromPane, path) {
    const other = fromPane === "local" ? "remote" : "local";
    const otherMap = tree(other);
    const base = path.split("/").filter(Boolean).pop();
    if (!base || !otherMap[other]) return;
    const match = Object.keys(otherMap).find(
      (p) => p !== otherMap[other] && p.split("/").filter(Boolean).pop() === base
    );
    if (match && match !== state.panes[other].path) {
      state.panes[other].path = match;
      state.panes[other].selection.clear();
      state.panes[other].cursor = null;
      renderPane(other);
    }
  }

  /* Pane linking is one piece of state; both headers and the toolbar read it here. */
  function syncPaneLink() {
    /* Linking to a pane with no session would silently do nothing. */
    const linked = state.panes.remote.link && state.connected;
    $$('[data-role="pane-link"]').forEach((chip) => {
      chip.hidden = !linked;
    });
    const btn = $('[data-act="toggle-link"]');
    btn.setAttribute("aria-pressed", String(linked));
    btn.classList.toggle("is-on", linked);
  }

  function goUp(paneName) {
    const pane = state.panes[paneName];
    const target = parentOf(paneName, pane.path);
    if (target === pane.path) {
      statusMessage("Already at the top level for this session");
      return;
    }
    if (!tree(paneName)[target]) {
      statusMessage("That folder is not part of this prototype data set");
      return;
    }
    navigate(paneName, target);
  }

  function refresh(paneName) {
    const host = $('[data-role="' + paneName + '-list"]');
    host.setAttribute("aria-busy", "true");
    statusMessage("Refreshing " + state.panes[paneName].path + "…");
    setTimeout(() => {
      host.removeAttribute("aria-busy");
      renderPane(paneName);
      statusMessage("Ready");
    }, 320);
  }

  function entriesOf(paneName) {
    return visibleEntries(paneName);
  }

  function selectedEntries(paneName) {
    const pane = state.panes[paneName];
    return entriesOf(paneName).filter((e) => pane.selection.has(e.name));
  }

  function moveCursor(paneName, delta, extend) {
    const list = entriesOf(paneName);
    if (!list.length) return;
    const pane = state.panes[paneName];
    const index = list.findIndex((e) => e.name === pane.cursor);
    const next = clamp((index === -1 ? 0 : index + delta), 0, list.length - 1);
    const name = list[next].name;
    pane.cursor = name;
    if (!pane.anchor) pane.anchor = name;
    if (extend) {
      const start = list.findIndex((e) => e.name === pane.anchor);
      pane.selection.clear();
      const [lo, hi] = start < next ? [start, next] : [next, start];
      for (let i = lo; i <= hi; i++) pane.selection.add(list[i].name);
    }
    renderPane(paneName);
    scrollCursorIntoView(paneName, name);
  }

  function scrollCursorIntoView(paneName, name) {
    const host = $('[data-role="' + paneName + '-list"]');
    const row = Array.from(host.children).find((el) => el.dataset.name === name);
    if (row) row.scrollIntoView({ block: "nearest" });
  }

  function selectRow(paneName, name, mode) {
    const pane = state.panes[paneName];
    if (mode === "toggle") {
      if (pane.selection.has(name)) pane.selection.delete(name);
      else pane.selection.add(name);
      pane.anchor = name;
    } else if (mode === "range") {
      const list = entriesOf(paneName).map((e) => e.name);
      const from = list.indexOf(pane.anchor || name);
      const to = list.indexOf(name);
      if (from !== -1 && to !== -1) {
        pane.selection.clear();
        const [lo, hi] = from < to ? [from, to] : [to, from];
        for (let i = lo; i <= hi; i++) pane.selection.add(list[i]);
      }
    } else {
      pane.selection = new Set([name]);
      pane.anchor = name;
    }
    pane.cursor = name;
    renderPane(paneName);
  }

  function openEntry(paneName, entry) {
    if (!entry) return;
    if (entry.type === "dir") {
      const target = childPath(paneName, state.panes[paneName].path, entry.name);
      if (tree(paneName)[target]) {
        navigate(paneName, target);
      } else {
        statusMessage(
          "Opening " + entry.name + "… (folder contents are not part of this prototype)"
        );
      }
      return;
    }
    statusMessage("Opening " + entry.name + " with the system default application…");
  }

  /* A batch that would land on an existing name stops here until the user has
     decided what happens; nothing enters the queue until every conflict is
     answered, so cancelling leaves the queue exactly as it was. */
  let transfer = null;

  function destListing(direction, target) {
    const map = tree(direction === "up" ? "remote" : "local");
    return (map && map[target]) || [];
  }

  function twinOf(direction, target, name) {
    return destListing(direction, target).find((e) => e.name === name) || null;
  }

  function enqueue(direction, items, dest) {
    if (!items.length) {
      statusMessage("Select one or more files first");
      return;
    }
    /* Without an explicit destination a transfer lands in the other pane's
       current folder, which is what both toolbars and the shortcuts imply. */
    transfer = {
      direction,
      dest,
      target:
        dest ||
        (direction === "up" ? state.panes.remote.path : state.panes.local.path),
      items: items.slice(),
      resolved: new Map(),
      applyAll: null,
      cursor: 0
    };
    stepTransfer();
  }

  function stepTransfer() {
    const run = transfer;
    if (!run) return;
    while (run.cursor < run.items.length) {
      const entry = run.items[run.cursor];
      if (twinOf(run.direction, run.target, entry.name)) {
        if (run.applyAll) {
          run.resolved.set(entry.name, { action: run.applyAll });
        } else {
          askConflict(run, entry);
          return;
        }
      }
      run.cursor += 1;
    }
    commitTransfer();
  }

  /* Starting a transfer the user then has to interrupt should not take pane
     height, so the queue still waits for the dock to be opened. */
  function commitTransfer() {
    const run = transfer;
    transfer = null;
    if (!run) return;
    const { direction, dest, target } = run;
    const map = tree(direction === "up" ? "remote" : "local");
    const listing = destListing(direction, target);
    /* Renames append to a copy so a batch keeps every renamed file; assigning
       from the original listing each time would drop all but the last. */
    const grown = listing.slice();
    let overwritten = 0;
    let skipped = 0;
    let renamed = 0;
    const accepted = [];

    run.items.forEach((entry) => {
      const pick = run.resolved.get(entry.name);
      if (pick && pick.action === "skip") {
        skipped += 1;
        return;
      }
      let name = entry.name;
      if (pick && pick.action === "rename" && pick.renameTo) {
        name = pick.renameTo;
        renamed += 1;
        grown.push(Object.assign({}, entry, { name }));
      } else if (pick && pick.action === "overwrite") {
        const twin = listing.find((e) => e.name === name);
        if (twin) {
          twin.size = entry.size;
          twin.mtime = entry.mtime;
          overwritten += 1;
        }
      } else {
        /* Nothing collided, so it arrives under its own name; the row has to
           exist in the destination or the pane looks like the transfer failed. */
        grown.push(Object.assign({}, entry, { name }));
      }
      accepted.push(Object.assign({}, entry, { name }));
    });

    if (grown.length !== listing.length) map[target] = grown;

    accepted.forEach((entry, i) => {
      queue.unshift({
        id: "n" + Date.now() + i,
        dir: direction,
        name: entry.name,
        dest: target,
        status: i === 0 ? "active" : "queued",
        pct: i === 0 ? 4 : 0,
        rate: i === 0 ? mb(2.6) : 0,
        eta: i === 0 ? "estimating…" : "queued"
      });
    });

    /* The queue badge and status bar report the new items; the dock itself stays
       collapsed so starting a transfer never takes pane height from the user. */
    renderDock();
    renderPane(direction === "up" ? "remote" : "local");
    const how = [];
    if (!accepted.length) {
      statusMessage(
        "Nothing transferred — " +
          skipped +
          (skipped === 1 ? " item was" : " items were") +
          " skipped"
      );
      return;
    }
    if (overwritten) how.push(overwritten + " overwritten");
    if (skipped) how.push(skipped + " skipped");
    if (renamed) how.push(renamed + " renamed");
    statusMessage(
      (direction === "up" ? "Uploading " : "Downloading ") +
        accepted.length +
        (accepted.length === 1 ? " item" : " items") +
        (dest ? " to " + dest : "") +
        (how.length ? " · " + how.join(", ") : "") +
        " — added to the queue"
    );
  }

  function cancelTransfer(run) {
    transfer = null;
    const count = run.items.length;
    statusMessage(
      "Transfer cancelled — " +
        count +
        (count === 1 ? " item was" : " items were") +
        " not transferred"
    );
  }

  /* ------------------------------------------------------------- conflict */

  /* Two files with the same name rarely differ only in date, so the dialog
     states the exact timestamp rather than the relative one the file list
     shows — "Yesterday" is no help when both copies are close in time. */
  function stampOf(iso) {
    const d = new Date(iso);
    const month = d.toLocaleString("en-US", { month: "short" });
    return (
      d.getDate() + " " + month + " " + d.getFullYear() + ", " +
      pad(d.getHours()) + ":" + pad(d.getMinutes())
    );
  }

  function conflictSidesHTML(run, entry, twin) {
    const up = run.direction === "up";
    const sides = [
      {
        role: "Source",
        where: up ? "This Mac" : server().host,
        dir: up ? state.panes.local.path : state.panes.remote.path,
        file: entry
      },
      {
        role: "Destination",
        where: up ? server().host : "This Mac",
        dir: run.target,
        file: twin
      }
    ];
    return (
      '<div class="dialog__compare">' +
      sides
        .map(
          (side) =>
            '<div class="dialog__side">' +
            '<span class="dialog__side-role">' + esc(side.role) + "</span>" +
            '<span class="dialog__side-name">' + esc(side.file.name) + "</span>" +
            '<span class="dialog__side-where">' +
            esc(side.where + " · " + side.dir) +
            "</span>" +
            '<span class="dialog__side-fact"><span>Size</span><span>' +
            esc(fmtSize(side.file.size)) +
            "</span></span>" +
            '<span class="dialog__side-fact"><span>Modified</span><span>' +
            esc(stampOf(side.file.mtime)) +
            "</span></span>" +
            "</div>"
        )
        .join("") +
      "</div>"
    );
  }

  function remainingConflicts(run) {
    let n = 0;
    for (let i = run.cursor + 1; i < run.items.length; i += 1) {
      if (twinOf(run.direction, run.target, run.items[i].name)) n += 1;
    }
    return n;
  }

  /* Answering writes the decision into the run and hands control back to
     stepTransfer, which asks about the next collision or commits the batch. */
  function askConflict(run, entry) {
    const twin = twinOf(run.direction, run.target, entry.name);
    if (!twin) {
      run.cursor += 1;
      stepTransfer();
      return;
    }
    const up = run.direction === "up";
    const rest = remainingConflicts(run);

    const settle = (action, renameTo) => {
      run.resolved.set(entry.name, renameTo ? { action, renameTo } : { action });
      run.cursor += 1;
      stepTransfer();
    };

    openDialog({
      wide: true,
      enter: 3,
      onDismiss: () => cancelTransfer(run),
      title: "Replace “" + entry.name + "”?",
      body:
        "The destination already has a file with this name. " +
        "Choose what should happen to the incoming copy.",
      notice: up
        ? "Overwriting replaces the file on " + server().host + " and cannot be undone."
        : "Overwriting replaces the file at " + run.target + " on this Mac.",
      extra:
        conflictSidesHTML(run, entry, twin) +
        (rest
          ? '<label class="check"><input type="checkbox" id="dialog-all" /><span>Use this choice for the other ' +
            rest +
            (rest === 1 ? " conflict" : " conflicts") +
            "</span></label>"
          : ""),
      actions: [
        {
          label: "Cancel",
          kind: "btn--quiet",
          run: () => cancelTransfer(run)
        },
        {
          label: "Rename…",
          kind: "btn--quiet",
          run: () => {
            run.applyAll = null;
            renameStage(run, entry);
          }
        },
        {
          label: "Skip",
          kind: "btn--quiet",
          run: (value, form) => {
            noteApplyAll(run, form, "skip");
            settle("skip");
          }
        },
        {
          label: "Overwrite",
          kind: "btn--primary",
          run: (value, form) => {
            noteApplyAll(run, form, "overwrite");
            settle("overwrite");
          }
        }
      ]
    });
  }

  /* "Use this choice for the rest" is only meaningful for the two answers that
     need no per-file input, so Rename deliberately clears it instead. */
  function noteApplyAll(run, form, action) {
    run.applyAll = form && form["dialog-all"] ? action : null;
  }

  function renameStage(run, entry, attempt) {
    const taken = new Set(destListing(run.direction, run.target).map((e) => e.name));
    run.resolved.forEach((pick, name) => {
      if (pick.renameTo) taken.add(pick.renameTo);
      taken.add(name);
    });
    const dot = entry.name.lastIndexOf(".");
    const stem = dot > 0 ? entry.name.slice(0, dot) : entry.name;
    const ext = dot > 0 ? entry.name.slice(dot) : "";
    let candidate = stem + " copy" + ext;
    let n = 2;
    while (taken.has(candidate)) {
      candidate = stem + " copy " + n + ext;
      n += 1;
    }
    const value = attempt !== undefined ? attempt : candidate;

    openDialog({
      title: "Keep both",
      enter: 1,
      onDismiss: () => cancelTransfer(run),
      body:
        "Save the incoming <strong>" + esc(entry.name) + "</strong> under a new name in " +
        "<strong>" + esc(run.target) + "</strong>. The existing file is left untouched.",
      input: value,
      actions: [
        { label: "Cancel", kind: "btn--quiet", run: () => cancelTransfer(run) },
        {
          label: "Save as",
          kind: "btn--primary",
          run: (typed) => {
            const name = (typed || "").trim();
            if (!name || name === entry.name || taken.has(name)) {
              if (!name) {
                renameStage(run, entry, value);
              } else if (name === entry.name) {
                askConflict(run, entry);
              } else {
                renameStage(run, entry, name);
              }
              return;
            }
            run.resolved.set(entry.name, { action: "rename", renameTo: name });
            run.cursor += 1;
            stepTransfer();
          }
        }
      ]
    });
  }

  /* --------------------------------------------------------------- dialogs */

  let dialogClose = null;
  let dialogKey = null;
  let dialogReturn = null;
  let dialogDismiss = null;

  /* Every control in the dialog, keyed by name, so an action can read a whole
     form rather than only the single text value the first dialogs needed. */
  function dialogForm(dialog) {
    const form = {};
    $$("[name]", dialog).forEach((el) => {
      form[el.name] = el.type === "checkbox" ? el.checked : el.value;
    });
    const input = $("#dialog-input");
    if (input) form.value = input.value;
    const all = $("#dialog-all");
    if (all) form["dialog-all"] = all.checked;
    return form;
  }

  function dialogFocusables(dialog) {
    return $$("button, input, select, textarea", dialog).filter(
      (el) => !el.disabled && el.offsetParent !== null
    );
  }

  /* Read the form first, close, then run: an action may open the next dialog
     in a chain, and it should do so against a dialog that is already gone. */
  function runDialogAction(opts, index) {
    const action = opts.actions[index];
    if ($("#dialog").hidden || !action) return;
    const form = dialogForm($("#dialog"));
    closeDialog(false);
    if (action.run) action.run(form.value, form);
  }

  function openDialog(opts) {
    const dialog = $("#dialog");
    const scrim = $("#scrim");

    /* Built for keyboard use: the caret goes back to whatever had it before
       the dialog opened, which is the pane list when there was no button. */
    const origin = document.activeElement;
    dialogReturn =
      origin && origin !== document.body && !origin.closest("#dialog")
        ? origin
        : $("#pane-" + state.active + " .pane__list");

    /* Enter follows the default action: the primary (or destructive) button
       unless a caller names another index, with `enter: null` opting out. */
    const primary = opts.actions.reduce(
      (found, a, i) =>
        found < 0 && (a.kind === "btn--primary" || a.kind === "btn--danger")
          ? i
          : found,
      -1
    );
    dialogDismiss = opts.onDismiss || null;
    dialogKey =
      opts.enter === undefined ? (primary < 0 ? null : primary) : opts.enter;
    dialog.className = opts.wide ? "dialog dialog--wide" : "dialog";

    dialog.innerHTML =
      '<h2 class="dialog__title">' +
      esc(opts.title) +
      "</h2>" +
      '<p class="dialog__body">' +
      opts.body +
      "</p>" +
      (opts.notice
        ? '<div class="dialog__notice"><svg class="ico"><use href="#i-alert"/></svg><span>' +
          esc(opts.notice) +
          "</span></div>"
        : "") +
      (opts.note
        ? '<div class="dialog__note"><svg class="ico"><use href="#i-alert"/></svg><span>' +
          esc(opts.note) +
          "</span></div>"
        : "") +
      (opts.extra || "") +
      (opts.input !== undefined
        ? '<label class="field" style="margin-bottom:16px"><input id="dialog-input" type="text" value="' +
          esc(opts.input) +
          '" /></label>'
        : "") +
      '<div class="dialog__actions">' +
      opts.actions
        .map(
          (a, i) =>
            '<button class="btn ' +
            (a.kind || "btn--quiet") +
            '" type="button" data-i="' +
            i +
            '">' +
            esc(a.label) +
            "</button>"
        )
        .join("") +
      "</div>";

    dialog.hidden = false;
    scrim.hidden = false;

    const input = $("#dialog-input");
    if (input) {
      input.focus();
      input.select();
    } else {
      const buttons = $$("[data-i]", dialog);
      const first = buttons[dialogKey === null ? 0 : dialogKey];
      if (first) first.focus();
    }

    $$("[data-i]", dialog).forEach((btn) => {
      btn.addEventListener("click", () =>
        runDialogAction(opts, Number(btn.dataset.i))
      );
    });

    /* Assigned rather than added so reopening a dialog never stacks listeners. */
    dialog.onkeydown = (event) => {
      if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
        if (event.target.tagName === "BUTTON" || dialogKey === null) return;
        event.preventDefault();
        runDialogAction(opts, dialogKey);
        return;
      }
      if (event.key !== "Tab") return;
      const items = dialogFocusables(dialog);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    dialogClose = closeDialog;
  }

  /* dismissed = closed without choosing, so the caller can treat Escape and a
     click outside the way it treats its own Cancel button. */
  function closeDialog(dismissed) {
    const dismiss = dialogDismiss;
    const back = dialogReturn;
    dialog.onkeydown = null;
    $("#dialog").hidden = true;
    $("#scrim").hidden = true;
    dialogClose = null;
    dialogKey = null;
    dialogReturn = null;
    dialogDismiss = null;
    if (back && back.isConnected && typeof back.focus === "function") back.focus();
    if (dismissed && dismiss) dismiss();
  }

  function confirmDelete(paneName) {
    const items = selectedEntries(paneName);
    if (!items.length) {
      statusMessage("Select one or more items to delete");
      return;
    }
    const names =
      items.length === 1
        ? "<strong>" + esc(items[0].name) + "</strong>"
        : "<strong>" + items.length + " items</strong>";
    const remote = paneName === "remote";
    openDialog({
      title: remote ? "Delete from " + server().host + "?" : "Move to Trash?",
      body: remote
        ? names +
          " will be deleted from the server. Remote deletions cannot be undone."
        : names + " will be moved to the Trash. You can restore from there.",
      note: remote ? "This permanently removes the item on the remote host." : "",
      /* A remote delete cannot be undone, so Enter falls on Cancel there. */
      enter: remote ? 0 : undefined,
      actions: [
        { label: "Cancel", kind: "btn--quiet", run: () => statusMessage("Delete cancelled") },
        {
          label: remote ? "Delete remotely" : "Move to Trash",
          kind: remote ? "btn--danger" : "btn--primary",
          run: () => {
            const map = tree(paneName);
            const path = state.panes[paneName].path;
            const set = new Set(items.map((e) => e.name));
            map[path] = (map[path] || []).filter((e) => !set.has(e.name));
            state.panes[paneName].selection.clear();
            renderPane(paneName);
            statusMessage(
              items.length === 1
                ? items[0].name + (remote ? " deleted" : " moved to Trash")
                : items.length + " items " + (remote ? "deleted" : "moved to Trash")
            );
          }
        }
      ]
    });
  }

  function promptName(paneName, mode) {
    const pane = state.panes[paneName];
    const current =
      mode === "rename" ? Array.from(pane.selection)[0] || pane.cursor || "" : "";
    openDialog({
      title: mode === "rename" ? "Rename" : "New folder",
      body:
        mode === "rename"
          ? "Choose a new name for <strong>" + esc(current) + "</strong>."
          : "Create a folder in <strong>" + esc(pane.path) + "</strong>.",
      input: mode === "rename" ? current : "untitled folder",
      actions: [
        { label: "Cancel", kind: "btn--quiet" },
        {
          label: mode === "rename" ? "Rename" : "Create",
          kind: "btn--primary",
          run: (value) => {
            const name = (value || "").trim();
            if (!name) return;
            const map = tree(paneName);
            const list = map[pane.path] || [];
            if (mode === "rename") {
              const target = list.find((e) => e.name === current);
              if (target) target.name = name;
              pane.selection = new Set([name]);
              pane.cursor = name;
            } else {
              list.unshift({ name, type: "dir", size: null, mtime: NOW.toISOString() });
              pane.selection = new Set([name]);
              pane.cursor = name;
            }
            renderPane(paneName);
            statusMessage(
              (mode === "rename" ? "Renamed to " : "Created folder ") + name
            );
          }
        }
      ]
    });
  }

  const QUICK_LOOK = {
    md: "# Thriftp\n\nCross-platform file transfer for FTP, FTPS and SFTP.\n\nThe same Rust core powers the desktop app, the\nthriftp CLI and the local MCP server.",
    toml: '[workspace]\nresolver = "3"\nmembers = ["crates/*"]\n\n[workspace.package]\nedition = "2024"\nrust-version = "1.99.1"',
    rs: "pub async fn transfer(\n    source: &RemotePath,\n    target: &LocalPath,\n) -> Result<TransferId, TransferError> { … }",
    ts: 'export const connect = async (profile: Profile) =>\n  invoke<Session>("connect", { profile });',
    css: ":root {\n  --surface-base: #ffffff;\n  --text-primary: #14161b;\n}",
    txt: "Uploaded 3 files to /home/deploy/public_html",
    log: "10:28:14  GET /downloads/thriftp-0.4.2-aarch64.dmg  200  92.4 MB",
    sh: "#!/usr/bin/env bash\nset -euo pipefail\n./scripts/test-integration.sh"
  };

  function quickLook(paneName) {
    const items = selectedEntries(paneName);
    const entry = items[0];
    if (!entry) {
      statusMessage("Select an item to preview");
      return;
    }
    const ext = entry.name.split(".").pop().toLowerCase();
    const excerpt = QUICK_LOOK[ext];
    openDialog({
      title: entry.name,
      body:
        '<span style="display:grid;grid-template-columns:auto 1fr;gap:4px 16px;font-size:12px">' +
        '<span style="color:var(--text-tertiary)">Size</span><span>' +
        fmtSize(entry.size) +
        "</span>" +
        '<span style="color:var(--text-tertiary)">Type</span><span>' +
        esc(kindOf(entry)) +
        "</span>" +
        '<span style="color:var(--text-tertiary)">Modified</span><span>' +
        fmtDate(entry.mtime) +
        "</span>" +
        '<span style="color:var(--text-tertiary)">Location</span><span class="mono">' +
        esc(
          paneName === "local"
            ? state.panes.local.path
            : server().user + "@" + server().host + ":" + state.panes.remote.path
        ) +
        "</span>" +
        "</span>" +
        (excerpt
          ? '<pre style="margin:14px 0 0;padding:12px;border-radius:6px;background:var(--surface-inset);font-family:var(--font-mono);font-size:11px;line-height:1.6;color:var(--text-secondary);white-space:pre-wrap;overflow:hidden;max-height:170px">' +
            esc(excerpt) +
            "</pre>"
          : '<p style="margin:14px 0 0;padding:18px;border-radius:6px;background:var(--surface-inset);font-size:12px;color:var(--text-tertiary);text-align:center">No inline preview for this file type</p>'),
      actions: [
        { label: "Close", kind: "btn--quiet" },
        {
          label: paneName === "local" ? "Reveal" : "Download",
          kind: "btn--primary",
          run: () => statusMessage("Opening " + entry.name + "…")
        }
      ]
    });
  }

  /* ----------------------------------------------------------------- menu */

  function openMenu(x, y, items) {
    const menu = $("#menu");
    menu.innerHTML = items
      .map((item) => {
        if (item.sep) return '<div class="menu__sep"></div>';
        return (
          '<button class="menu__item' +
          (item.danger ? " menu__item--danger" : "") +
          (item.current ? " is-current" : "") +
          '" type="button" data-act="' +
          item.id +
          '">' +
          '<svg class="ico"><use href="#' +
          item.icon +
          '"/></svg>' +
          '<span class="menu__item-label">' +
          esc(item.label) +
          "</span>" +
          (item.kbd ? "<kbd>" + esc(item.kbd) + "</kbd>" : "") +
          (item.current
            ? '<svg class="ico menu__item-check"><use href="#i-check"/></svg>'
            : "") +
          "</button>"
        );
      })
      .join("");
    menu.hidden = false;
    const rect = menu.getBoundingClientRect();
    menu.style.left = clamp(x, 8, window.innerWidth - rect.width - 8) + "px";
    menu.style.top = clamp(y, 8, window.innerHeight - rect.height - 8) + "px";

    $$(".menu__item", menu).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = items.find((i) => i.id === btn.dataset.act);
        closeMenu();
        if (item && item.run) item.run();
      });
    });
  }

  function closeMenu() {
    $("#menu").hidden = true;
  }

  function rowMenu(paneName, name, x, y) {
    const entry = entriesOf(paneName).find((e) => e.name === name);
    if (!entry) return;
    if (!state.panes[paneName].selection.has(name)) selectRow(paneName, name, "replace");
    const items = [
      {
        id: "open",
        label: entry.type === "dir" ? "Open" : "Open with default app",
        icon: entry.type === "dir" ? "i-folder" : "i-file",
        kbd: "↵",
        run: () => openEntry(paneName, entry)
      },
      {
        id: "look",
        label: "Quick look",
        icon: "i-eye",
        kbd: "Space",
        run: () => quickLook(paneName)
      },
      { sep: true },
      {
        id: paneName === "local" ? "upload" : "download",
        label: paneName === "local" ? "Upload to remote" : "Download to local",
        icon: paneName === "local" ? "i-arrow-up" : "i-arrow-down",
        kbd: paneName === "local" ? "⌘U" : "⌘D",
        run: () =>
          enqueue(
            paneName === "local" ? "up" : "down",
            selectedEntries(paneName)
          )
      },
      {
        id: "rename",
        label: "Rename…",
        icon: "i-pencil",
        kbd: "F2",
        run: () => promptName(paneName, "rename")
      },
      { sep: true },
      {
        id: "copy",
        label: "Copy path",
        icon: "i-file-text",
        run: () =>
          statusMessage(
            "Copied " + childPath(paneName, state.panes[paneName].path, entry.name)
          )
      },
      {
        id: "delete",
        label: paneName === "remote" ? "Delete from server…" : "Move to Trash…",
        icon: "i-trash",
        kbd: "⌫",
        danger: true,
        run: () => confirmDelete(paneName)
      }
    ];
    openMenu(x, y, items);
  }

  /* -------------------------------------------------------------- palette */

  const PALETTE_ITEMS = () => {
    const items = [
      {
        group: "Servers",
        label: "deploy@staging.thriftp.dev",
        sub: "SFTP",
        keywords: "connect open switch ssh sftp staging deploy server host",
        icon: "i-server",
        run: () => connectServer("staging")
      },
      {
        group: "Servers",
        label: "release@prod-web.thriftp.dev",
        sub: "FTPS",
        keywords: "connect open switch tls ftps prod web live release server host",
        icon: "i-server",
        run: () => connectServer("prod")
      },
      {
        group: "Servers",
        label: "archive@legacy-vault.internal",
        sub: "FTP",
        keywords: "connect open switch ftp legacy vault archive insecure server host",
        icon: "i-server",
        run: () => connectServer("legacy")
      },
      {
        group: "Folders",
        label: "~/Projects/thriftp/design",
        sub: "Local",
        keywords: "go cd jump local folder design projects thriftp navigate",
        icon: "i-folder",
        run: () => navigate("local", "~/Projects/thriftp/design")
      },
      {
        group: "Folders",
        label: "/home/deploy/public_html",
        sub: "staging",
        keywords: "go cd jump remote folder web root html public navigate",
        icon: "i-folder",
        run: () => navigate("remote", "/home/deploy/public_html")
      },
      {
        group: "Folders",
        label: "/home/deploy/releases",
        sub: "staging",
        keywords: "go cd jump remote folder builds releases navigate",
        icon: "i-folder",
        run: () => navigate("remote", "/home/deploy/releases")
      },
      {
        group: "Actions",
        label: "Upload to remote",
        sub: "⌘U",
        keywords: "up put send push copy transfer to remote",
        icon: "i-arrow-up",
        run: () => enqueue("up", selectedEntries("local"))
      },
      {
        group: "Actions",
        label: "Download to local",
        sub: "⌘D",
        keywords: "down get pull fetch copy transfer to local",
        icon: "i-arrow-down",
        run: () => enqueue("down", selectedEntries("remote"))
      },
      {
        group: "Actions",
        label: "New folder",
        sub: "⇧⌘N",
        keywords: "mkdir create directory make add",
        icon: "i-folder-plus",
        run: () => promptName(state.active, "new")
      },
      {
        group: "Actions",
        label: "Rename selection",
        sub: "F2",
        keywords: "rename edit name move retitle",
        icon: "i-pencil",
        run: () => promptName(state.active, "rename")
      },
      {
        group: "Actions",
        label: "Delete selection",
        sub: "⌘⌫",
        keywords: "delete remove trash bin rm erase destroy",
        icon: "i-trash",
        run: () => confirmDelete(state.active)
      },
      {
        group: "Actions",
        label: "Quick look",
        sub: "Space",
        keywords: "quick look preview peek inspect view space",
        icon: "i-document",
        run: () => quickLook(state.active)
      },
      {
        group: "Actions",
        label: "Refresh active pane",
        sub: "F5",
        keywords: "refresh reload rescan update sync",
        icon: "i-refresh",
        run: () => refresh(state.active)
      },
      {
        group: "Actions",
        label: "Toggle hidden files",
        sub: "⇧⌘H",
        keywords: "hidden dotfiles show hide visibility filter",
        icon: "i-eye",
        run: () => toggleHidden()
      },
      {
        group: "Actions",
        label: "Show transfer queue",
        sub: "⌘J",
        keywords: "queue transfers dock jobs progress activity",
        icon: "i-arrow-down",
        run: () => toggleQueue(true)
      },
      {
        group: "Actions",
        label: "Connect to server…",
        keywords: "connect open new session ssh sftp ftps ftp host mount",
        icon: "i-server",
        run: openConnectForm
      },
      ...(state.connected
        ? [
            {
              group: "Actions",
              label: "Disconnect from " + server().host,
              keywords: "disconnect close end session logout hang up sever",
              icon: "i-x",
              run: disconnect
            }
          ]
        : [])
    ];
    return items;
  };

  let paletteIndex = 0;
  let paletteResults = [];

  function openPalette() {
    $("#scrim").hidden = false;
    $("#palette").hidden = false;
    const input = $("#palette-input");
    input.value = "";
    input.focus();
    filterPalette("");
  }

  function closePalette() {
    $("#palette").hidden = true;
    if ($("#dialog").hidden) $("#scrim").hidden = true;
    $("#palette-input").value = "";
  }

  function filterPalette(query) {
    const q = query.trim().toLowerCase();
    paletteResults = PALETTE_ITEMS().filter((i) => {
      if (!q) return true;
      const haystack = [i.label, i.group, i.sub, i.keywords].join(" ").toLowerCase();
      return haystack.includes(q);
    });
    paletteIndex = 0;
    renderPalette();
  }

  function renderPalette() {
    const host = $("#palette-list");
    if (!paletteResults.length) {
      host.innerHTML = '<div class="palette__empty">No matches</div>';
      return;
    }
    let group = null;
    let html = "";
    paletteResults.forEach((item, i) => {
      if (item.group !== group) {
        group = item.group;
        html += '<div class="palette__group">' + esc(group) + "</div>";
      }
      html +=
        '<button class="palette__item' +
        (i === paletteIndex ? " is-hot" : "") +
        '" type="button" data-i="' +
        i +
        '"><svg class="ico"><use href="#' +
        item.icon +
        '"/></svg><span>' +
        esc(item.label) +
        '</span><span class="palette__item-sub">' +
        esc(state.os === "win" ? toWin(item.sub) : item.sub) +
        "</span></button>";
    });
    host.innerHTML = html;
    $$(".palette__item", host).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = paletteResults[Number(btn.dataset.i)];
        closePalette();
        if (item && item.run) item.run();
      });
    });
  }

  /* ---------------------------------------------------------------- chrome */

  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    $$('[data-control="theme"] .seg__btn').forEach((b) =>
      b.classList.toggle("is-on", b.dataset.value === theme)
    );
  }

  function toWin(keys) {
    return keys
      .replace(/⇧/g, "Shift+")
      .replace(/⌘/g, "Ctrl+")
      .replace(/⌥/g, "Alt+")
      .replace(/⌫/g, "Delete")
      .replace(/↑/g, "Up")
      .replace(/↓/g, "Down")
      .replace(/←/g, "Left")
      .replace(/→/g, "Right")
      .replace(/Shift\+Ctrl\+/g, "Ctrl+Shift+");
  }

  function setOs(os) {
    state.os = os;
    document.documentElement.dataset.os = os;
    $$('[data-control="os"] .seg__btn').forEach((b) =>
      b.classList.toggle("is-on", b.dataset.value === os)
    );
    $$("[data-kbd]").forEach((el) => {
      if (!el.dataset.baseTitle) el.dataset.baseTitle = el.title;
      const keys = os === "win" ? toWin(el.dataset.kbd) : el.dataset.kbd;
      el.title = el.dataset.baseTitle + " (" + keys + ")";
    });
    $$(".kbd--inline").forEach((el) => {
      el.textContent = os === "win" ? "Ctrl+F" : "⌘F";
    });
  }

  function toggleHidden() {
    state.hidden = !state.hidden;
    $('[data-act="toggle-hidden"]').setAttribute("aria-pressed", String(state.hidden));
    renderPane("local");
    renderPane("remote");
    statusMessage(state.hidden ? "Showing hidden files" : "Hiding dotfiles");
  }

  function toggleQueue(force) {
    state.dockOpen = force !== undefined ? force : !state.dockOpen;
    $("#dock").classList.toggle("is-closed", !state.dockOpen);
    const queueBtn = $('[data-act="toggle-queue"]');
    queueBtn.setAttribute("aria-pressed", String(state.dockOpen));
    queueBtn.classList.toggle("is-on", state.dockOpen);
    $('[data-control="dock"]').checked = state.dockOpen;
  }

  /* A session is either open or it is not; every surface derives from this pair. */
  function connectServer(id) {
    const s = SERVERS[id];
    if (!s) return;
    state.connected = true;
    state.server = id;
    state.panes.remote.path = s.root;
    state.panes.remote.selection.clear();
    state.panes.remote.cursor = null;
    state.panes.remote.anchor = null;
    closeConnectForm();
    renderAll();
    statusMessage(
      "Connected to " + s.host + " over " + s.proto + (s.security.ok ? " (verified)" : " — unencrypted")
    );
  }

  function disconnect() {
    if (!state.connected) return;
    const s = server();
    state.connected = false;
    state.panes.remote.selection.clear();
    state.panes.remote.cursor = null;
    state.panes.remote.anchor = null;
    /* The pane can no longer take focus, so focus and the filter field follow
       it back to the local side rather than pointing at an empty chooser. */
    renderAll();
    if (state.active === "remote") setActive("local");
    statusMessage("Disconnected from " + s.host);
  }

  /* Pending reachability probe; bumped to drop a stale result. */
  let connectCheck = 0;

  /* The connect panel's quiet button: drop any live session, then ask. */
  function startNewConnection() {
    if (state.connected) disconnect();
    openConnectForm();
  }

  function openConnectForm() {
    $('[data-role="connect-form"]').hidden = false;
    $('[data-role="connect-new"]').hidden = true;
    connectCheck += 1;
    setConnectBusy(false);
    markConnectHost(false);
    connectNote("");
    const input = $('[data-role="connect-host"]');
    input.value = "";
    input.focus();
  }

  function closeConnectForm() {
    const form = $('[data-role="connect-form"]');
    if (form) form.hidden = true;
    $('[data-role="connect-new"]').hidden = false;
    connectCheck += 1;
    setConnectBusy(false);
    markConnectHost(false);
    connectNote("");
  }

  function connectNote(text, kind) {
    const note = $('[data-role="connect-note"]');
    note.textContent = text;
    note.hidden = !text;
    note.classList.toggle("is-error", kind === "error");
    note.classList.toggle("is-info", kind === "info");
  }

  function markConnectHost(invalid) {
    const input = $('[data-role="connect-host"]');
    const field = input.closest(".field");
    if (field) field.classList.toggle("is-invalid", !!invalid);
    if (invalid) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function setConnectBusy(busy) {
    const submit = $('[data-role="connect-submit"]');
    if (!submit) return;
    submit.disabled = !!busy;
    submit.textContent = busy ? "Connecting…" : "Connect";
  }

  /* Splits user@host:port, rejecting anything the adapters could not use. */
  function parseConnectAddress(raw, proto) {
    if (!raw) return { error: "Enter a host name or address." };
    if (/\s/.test(raw)) return { error: "Remove the spaces from the address." };
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
      return { error: "Enter the host only — drop the sftp:// or ftp:// prefix." };
    }

    let user = "anonymous";
    let address = raw;
    const at = address.indexOf("@");
    if (at === 0) return { error: "Enter a user name before the @." };
    if (at > 0) {
      user = address.slice(0, at);
      address = address.slice(at + 1);
    }

    let port = proto === "SFTP" ? 22 : 21;
    const colon = address.lastIndexOf(":");
    if (colon !== -1) {
      const text = address.slice(colon + 1);
      address = address.slice(0, colon);
      if (!text) return { error: "Enter a port after the colon, or drop the colon." };
      if (!/^\d+$/.test(text)) return { error: "A port must be a whole number, 1 to 65535." };
      const parsed = Number(text);
      if (parsed < 1 || parsed > 65535) {
        return { error: "A port must be a whole number, 1 to 65535." };
      }
      port = parsed;
    }

    if (!address) return { error: "Enter a host name or address." };
    if (!/^[a-zA-Z0-9._-]+$/.test(address)) {
      return { error: "A host name can only hold letters, digits, dots and dashes." };
    }
    return { user, address, port };
  }

  /* Prototype reachability stand-in: with no DNS, single-label names and the
     reserved test domains behave like hosts that would not resolve. */
  function unreachableReason(address) {
    const host = address.toLowerCase();
    if (host === "localhost") return "";
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return "";
    if (/\.(invalid|test|example)$/.test(host)) return "Could not reach " + address + ".";
    if (host.indexOf(".") === -1) return "Could not resolve " + address + ".";
    return "";
  }

  /* No password field by design: the keychain or the agent supplies it. */
  function submitConnectForm(event) {
    event.preventDefault();
    const raw = $('[data-role="connect-host"]').value.trim();
    const seg = $('[data-role="connect-form"] .seg__btn.is-on');
    const proto = seg ? seg.dataset.proto : "SFTP";

    const target = parseConnectAddress(raw, proto);
    if (target.error) {
      markConnectHost(true);
      connectNote(target.error, "error");
      $('[data-role="connect-host"]').focus();
      return;
    }

    markConnectHost(false);
    const { user, address, port } = target;
    const blocked = unreachableReason(address);
    const ticket = ++connectCheck;
    setConnectBusy(true);
    connectNote("Checking " + address + "…", "info");

    window.setTimeout(() => {
      if (ticket !== connectCheck) return;
      setConnectBusy(false);
      if (blocked) {
        markConnectHost(true);
        connectNote(blocked + " Check the address and try again.", "error");
        $('[data-role="connect-host"]').focus();
        return;
      }

      /* A saved host typed by hand should reconnect that host, not clone it. */
      const known = Object.keys(SERVERS).find(
        (id) => SERVERS[id].host === address || SERVERS[id].host.split(":")[0] === address
      );
      if (known) {
        connectServer(known);
        return;
      }

      const id = "custom:" + address;
      const home = "/home/" + user;
      SERVERS[id] = {
        host: address,
        port,
        proto,
        user,
        root: home,
        /* A plausible landing directory, so a hand-typed host still browses. */
        tree: {
          [home]: [
            D("public", "2025-08-14T09:12"),
            D("uploads", "2025-08-14T10:04"),
            F(".bashrc", 3771, "2025-03-02T11:08"),
            F("notes.md", kb(6.2), "2025-08-13T16:40")
          ],
          [home + "/uploads"]: [
            D("2025-08", "2025-08-14T10:04"),
            F("bundle.tar.gz", mb(74.6), "2025-08-14T10:04")
          ]
        },
        security:
          proto === "SFTP"
            ? { ok: true, label: "SFTP · host key accepted for this session" }
            : proto === "FTPS"
              ? { ok: true, label: "FTPS · TLS negotiated for this session" }
              : { ok: false, label: "Unencrypted — no transport security" }
      };
      connectServer(id);
    }, 420);
  }

  /* --------------------------------------------------------- pane menus */

  const PLACES = [
    { label: "Home", path: "~", icon: "i-home" },
    { label: "Desktop", path: "~/Desktop", icon: "i-desktop" },
    { label: "Downloads", path: "~/Downloads", icon: "i-download" },
    { label: "Documents", path: "~/Documents", icon: "i-document" },
    { sep: true },
    { label: "Projects", path: "~/Projects", icon: "i-folder" },
    { label: "Thriftp", path: "~/Projects/thriftp", icon: "i-folder" }
  ];

  function openPlacesMenu(anchor) {
    const rect = anchor.getBoundingClientRect();
    const current = state.panes.local.path;
    openMenu(
      rect.left,
      rect.bottom + 4,
      PLACES.map((place, index) =>
        place.sep
          ? { sep: true }
          : {
              id: "place-" + index,
              label: place.label,
              icon: place.icon,
              current: place.path === current,
              run: () => navigate("local", place.path)
            }
      )
    );
  }

  function openRemoteMenu(anchor) {
    const rect = anchor.getBoundingClientRect();
    const path = state.panes.remote.path;
    openMenu(rect.left, rect.bottom + 4, [
      { id: "remote-refresh", label: "Refresh", icon: "i-refresh", kbd: "F5", run: () => refresh("remote") },
      {
        id: "remote-hidden",
        label: state.hidden ? "Show hidden files" : "Hide hidden files",
        icon: state.hidden ? "i-eye" : "i-eye-off",
        kbd: toWin("⌘⇧."),
        run: toggleHidden
      },
      {
        id: "remote-copy",
        label: "Copy path",
        icon: "i-document",
        run: () => statusMessage("Copied " + server().host + ":" + path)
      },
      { sep: true },
      {
        id: "remote-disconnect",
        label: "Disconnect",
        icon: "i-x",
        danger: true,
        run: disconnect
      }
    ]);
  }

  /* ----------------------------------------------------------- drag to move */

  /* Rows are dragged with the pointer API rather than HTML5 drag events so the
     ghost can carry Thriftp's styling, a folder row wins over the pane behind
     it, and a plain click is untouched: no drag begins until the pointer has
     actually travelled. Keyboard users keep the Upload/Download shortcuts. */
  const DRAG_THRESHOLD = 4;

  let drag = null;
  let swallowClick = false;

  function entryNamed(paneName, name) {
    return entriesOf(paneName).find((e) => e.name === name) || null;
  }

  /* Dragging a row that belongs to the selection moves the whole selection;
     dragging any other row moves just that row, as native file managers do. */
  function dragNames(paneName, name) {
    const pane = state.panes[paneName];
    if (!pane.selection.has(name)) return [name];
    const names = entriesOf(paneName)
      .filter((e) => pane.selection.has(e.name))
      .map((e) => e.name);
    return names.length ? names : [name];
  }

  function dragBytes(paneName, names) {
    return names.reduce((n, name) => {
      const entry = entryNamed(paneName, name);
      return n + (entry && entry.type !== "dir" ? entry.size || 0 : 0);
    }, 0);
  }

  function dragCount(n) {
    return n + (n === 1 ? " item" : " items");
  }

  function ghostHtml(paneName, names) {
    const entry = entryNamed(paneName, names[0]);
    const bytes = dragBytes(paneName, names);
    return (
      '<span class="dragghost__icon"><svg class="ico"><use href="#' +
      (entry ? iconOf(entry) : "i-file") +
      '"/></svg></span><span class="dragghost__body"><span class="dragghost__name">' +
      esc(names.length === 1 ? names[0] : dragCount(names.length)) +
      '</span><span class="dragghost__meta">' +
      (bytes ? esc(fmtSize(bytes)) : names.length === 1 ? "Folder" : "Multiple folders") +
      "</span></span>"
    );
  }

  function placeGhost(x, y) {
    const ghost = $("#dragghost");
    if (!ghost || ghost.hidden) return;
    ghost.style.left =
      Math.max(8, Math.min(x + 14, window.innerWidth - ghost.offsetWidth - 8)) + "px";
    ghost.style.top =
      Math.max(8, Math.min(y + 14, window.innerHeight - ghost.offsetHeight - 8)) + "px";
  }

  /* What a drop at this point would do. Resolved from the element under the
     pointer so a folder row is a better target than the list behind it, and so
     the idle right pane can answer with its own reason. */
  function dropPlan(x, y) {
    const hit = document.elementFromPoint(x, y);
    const paneEl = hit && hit.closest(".pane");
    if (!paneEl) return null;
    const to = paneEl.dataset.pane;
    const from = drag.paneName;
    const row = hit.closest(".row");
    const entry = row ? entryNamed(to, row.dataset.name) : null;
    const folder = entry && entry.type === "dir" ? entry : null;
    const dest = folder
      ? childPath(to, state.panes[to].path, folder.name)
      : state.panes[to].path;

    if (to === from) {
      if (!folder) return null;
      if (drag.names.indexOf(folder.name) !== -1) {
        return { kind: "blocked", reason: "A folder cannot move into itself", pane: to, dest, folder };
      }
      return { kind: "move", verb: "Move", pane: to, dest, folder };
    }
    if (to === "remote" && !state.connected) {
      return { kind: "blocked", reason: "Connect a server first", pane: to, dest, folder };
    }
    const kind = from === "local" ? "up" : "down";
    return { kind, verb: kind === "up" ? "Upload" : "Download", pane: to, dest, folder };
  }

  function dropPill(plan) {
    const icon =
      plan.kind === "blocked"
        ? "i-alert"
        : plan.kind === "down"
          ? "i-arrow-down"
          : plan.kind === "move"
            ? "i-folder"
            : "i-arrow-up";
    const text =
      plan.kind === "blocked"
        ? plan.reason
        : plan.verb + " " + dragCount(drag.names.length) + " to " + plan.dest;
    return (
      '<span class="pane__drop-pill"><svg class="ico"><use href="#' +
      icon +
      '"/></svg><span class="pane__drop-text">' +
      esc(text) +
      "</span></span>"
    );
  }

  function paintDrop(plan) {
    const key = plan
      ? [plan.pane, plan.kind, plan.dest, plan.reason || "", drag.names.length].join("|")
      : "";
    if (key === drag.paint) return;
    drag.paint = key;

    $$(".pane").forEach((pane) => pane.classList.remove("is-drop", "is-drop-blocked"));
    $$(".row.is-drop-into").forEach((row) => row.classList.remove("is-drop-into"));
    $$(".pane__drop").forEach((drop) => {
      drop.hidden = true;
      drop.innerHTML = "";
    });
    if (!plan) return;

    const pane = $("#pane-" + plan.pane);
    if (pane) pane.classList.add(plan.kind === "blocked" ? "is-drop-blocked" : "is-drop");

    const drop = $('[data-role="' + plan.pane + '-drop"]');
    if (drop) {
      drop.innerHTML = dropPill(plan);
      drop.hidden = false;
    }
    if (plan.folder) {
      const rows = $$('[data-role="' + plan.pane + '-list"] .row');
      for (let i = 0; i < rows.length; i += 1) {
        if (rows[i].dataset.name === plan.folder.name) {
          rows[i].classList.add("is-drop-into");
          break;
        }
      }
    }
  }

  function resolveDrag(x, y) {
    if (!drag || !drag.active) return;
    drag.x = x;
    drag.y = y;
    placeGhost(x, y);
    const plan = dropPlan(x, y);
    drag.plan = plan;
    paintDrop(plan);
    scrollWhileDragging(y);
  }

  /* Dragging to the end of a long folder is the one place a pointer drag needs
     help, so the list scrolls while the pointer rests near its edges. */
  function scrollWhileDragging(y) {
    const pane = $("#pane-" + drag.paneName);
    if (!pane) return;
    const list = $('[data-role="' + drag.paneName + '-list"]', pane);
    const other = drag.plan && drag.plan.pane !== drag.paneName ? $("#pane-" + drag.plan.pane) : null;
    const target = other && !other.classList.contains("is-idle")
      ? $('[data-role="' + drag.plan.pane + '-list"]', other)
      : list;
    if (!target) return;
    const box = target.getBoundingClientRect();
    const edge = 28;
    if (y < box.top + edge) target.scrollTop -= 10;
    else if (y > box.bottom - edge) target.scrollTop += 10;
  }

  function dragTick() {
    if (!drag || !drag.active) return;
    scrollWhileDragging(drag.y);
    requestAnimationFrame(dragTick);
  }

  function beginDrag(event, paneName, name) {
    endDrag(false);
    drag = {
      paneName,
      name,
      names: [name],
      plan: null,
      paint: "",
      x: event.clientX,
      y: event.clientY,
      y0: event.clientY,
      x0: event.clientX,
      active: false
    };
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragUp);
    window.addEventListener("pointercancel", onDragCancel);
    window.addEventListener("keydown", onDragKey, true);
  }

  function liftDrag(event) {
    drag.active = true;
    /* A row dragged without a prior click becomes the selection, matching what
       the same gesture does in Finder and Explorer. */
    if (!state.panes[drag.paneName].selection.has(drag.name)) {
      selectRow(drag.paneName, drag.name, "replace");
    }
    drag.names = dragNames(drag.paneName, drag.name);

    const rows = $$('[data-role="' + drag.paneName + '-list"] .row');
    for (let i = 0; i < rows.length; i += 1) {
      if (drag.names.indexOf(rows[i].dataset.name) !== -1) rows[i].classList.add("is-dragging");
    }
    document.documentElement.classList.add("is-row-dragging");

    const ghost = $("#dragghost");
    if (ghost) {
      ghost.innerHTML = ghostHtml(drag.paneName, drag.names);
      ghost.hidden = false;
    }
    resolveDrag(event.clientX, event.clientY);
    requestAnimationFrame(dragTick);
  }

  function onDragMove(event) {
    if (!drag) return;
    if (!drag.active) {
      if (
        Math.abs(event.clientX - drag.x0) < DRAG_THRESHOLD &&
        Math.abs(event.clientY - drag.y0) < DRAG_THRESHOLD
      ) {
        return;
      }
      liftDrag(event);
      return;
    }
    event.preventDefault();
    resolveDrag(event.clientX, event.clientY);
  }

  function onDragUp() {
    endDrag(true);
  }

  function onDragCancel() {
    endDrag(false);
  }

  function onDragKey(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    endDrag(false);
  }

  function endDrag(commit) {
    if (!drag) return;
    const plan = commit && drag.active ? drag.plan : null;
    const from = drag.paneName;
    const names = drag.names;

    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragUp);
    window.removeEventListener("pointercancel", onDragCancel);
    window.removeEventListener("keydown", onDragKey, true);

    if (drag.active) {
      /* The click that closes the gesture would otherwise select the row under
         the pointer — often the drop target — after the drop has run. */
      swallowClick = true;
      setTimeout(() => {
        swallowClick = false;
      }, 0);
      document.documentElement.classList.remove("is-row-dragging");
      $$(".row.is-dragging").forEach((row) => row.classList.remove("is-dragging"));
      const ghost = $("#dragghost");
      if (ghost) {
        ghost.hidden = true;
        ghost.innerHTML = "";
      }
      if (plan) paintDrop(null);
      else $$(".pane").forEach((pane) => pane.classList.remove("is-drop", "is-drop-blocked"));
      $$(".row.is-drop-into").forEach((row) => row.classList.remove("is-drop-into"));
      $$(".pane__drop").forEach((drop) => {
        drop.hidden = true;
        drop.innerHTML = "";
      });
    }
    drag = null;
    if (!plan) return;
    if (plan.kind === "blocked") statusMessage(plan.reason);
    else runDrop(from, names, plan);
  }

  function runDrop(from, names, plan) {
    const items = names.map((n) => entryNamed(from, n)).filter(Boolean);
    if (!items.length) return;
    if (plan.kind === "up" || plan.kind === "down") {
      enqueue(plan.kind, items, plan.dest);
    } else if (plan.kind === "move") {
      moveIntoTarget(from, items, plan.dest);
    }
  }

  /* The prototype has no filesystem to write to, so an in-pane move edits the
     mock tree directly — enough to show the gesture and its feedback. */
  function moveIntoTarget(paneName, items, dest) {
    const map = tree(paneName);
    const source = map[state.panes[paneName].path];
    if (!source) return;
    const names = items.map((e) => e.name);
    let target = map[dest];
    if (!target) {
      target = [];
      map[dest] = target;
    }
    for (let i = source.length - 1; i >= 0; i -= 1) {
      if (names.indexOf(source[i].name) !== -1) source.splice(i, 1);
    }
    items.forEach((entry) => target.push(entry));
    state.panes[paneName].selection.clear();
    renderPane(paneName);
    statusMessage("Moved " + dragCount(items.length) + " to " + dest);
  }

  /* ------------------------------------------------------------- listeners */

  function bind() {
    /* toolbar */
    $('[data-act="upload"]').addEventListener("click", () =>
      enqueue("up", selectedEntries("local"))
    );
    $('[data-act="download"]').addEventListener("click", () =>
      enqueue("down", selectedEntries("remote"))
    );
    $('[data-act="new-folder"]').addEventListener("click", () => promptName(state.active, "new"));
    $('[data-act="rename"]').addEventListener("click", () => promptName(state.active, "rename"));
    $('[data-act="delete"]').addEventListener("click", () => confirmDelete(state.active));
    $('[data-act="toggle-hidden"]').addEventListener("click", toggleHidden);
    $('[data-act="toggle-queue"]').addEventListener("click", () => toggleQueue());
    $('[data-act="close-queue"]').addEventListener("click", () => toggleQueue(false));
    $('[data-act="palette"]').addEventListener("click", openPalette);
    $('[data-act="disconnect"]').addEventListener("click", disconnect);

    /* connection chooser */
    $('[data-role="connect-list"]').addEventListener("click", (event) => {
      const card = event.target.closest("[data-connect]");
      if (card) connectServer(card.dataset.connect);
    });
    $$('[data-act="new-connection"]').forEach((b) =>
      b.addEventListener("click", startNewConnection)
    );
    $('[data-act="cancel-connection"]').addEventListener("click", closeConnectForm);
    $('[data-role="connect-form"]').addEventListener("submit", submitConnectForm);
    $('[data-role="connect-host"]').addEventListener("input", () => {
      markConnectHost(false);
      connectNote("");
    });
    $$('[data-role="connect-form"] .seg__btn').forEach((b) =>
      b.addEventListener("click", () => {
        $$('[data-role="connect-form"] .seg__btn').forEach((o) =>
          o.classList.toggle("is-on", o === b)
        );
        if (b.dataset.proto === "FTP") {
          connectNote("Plain FTP sends credentials and files unencrypted. Use SFTP if the host supports it.");
        } else {
          connectNote("");
        }
      })
    );

    /* pane menus */
    $$('[data-act="local-places"]').forEach((b) =>
      b.addEventListener("click", () => openPlacesMenu(b))
    );
    $$('[data-act="remote-more"]').forEach((b) =>
      b.addEventListener("click", () => openRemoteMenu(b))
    );

    /* theme + os + dock controls */
    $$('[data-control="theme"] .seg__btn').forEach((b) =>
      b.addEventListener("click", () => setTheme(b.dataset.value))
    );
    $$('[data-control="os"] .seg__btn').forEach((b) =>
      b.addEventListener("click", () => setOs(b.dataset.value))
    );
    $('[data-control="dock"]').addEventListener("change", (e) => toggleQueue(e.target.checked));

    /* dock tabs */
    $$(".tab").forEach((tab, index) =>
      tab.addEventListener("click", () => {
        state.dockTab = ["queue", "done", "failed"][index];
        renderDock();
      })
    );

    /* dock rows */
    $("#dock").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-q]");
      if (!btn) return;
      const row = btn.closest(".qrow");
      const item = queue.find((q) => q.id === row.dataset.id);
      if (!item) return;
      const action = btn.dataset.q;
      if (action === "pause") {
        item.status = "paused";
        item.rate = 0;
        item.eta = "paused";
      } else if (action === "resume") {
        item.status = "active";
        item.rate = mb(2.4);
        item.eta = "estimating…";
      } else if (action === "cancel" || action === "dismiss") {
        queue.splice(queue.indexOf(item), 1);
      } else if (action === "retry") {
        item.status = "active";
        item.pct = 0;
        item.rate = mb(1.2);
        item.eta = "estimating…";
      }
      renderDock();
    });

    /* panes */
    ["local", "remote"].forEach((paneName) => {
      const pane = $("#pane-" + paneName);
      const list = $('[data-role="' + paneName + '-list"]');

      pane.addEventListener("mousedown", (event) => {
        if (event.target.closest(".pane__head")) setActive(paneName);
      });
      list.addEventListener("focus", () => setActive(paneName));

      /* Pressing a row only arms a possible drag; the gesture starts once the
         pointer has travelled far enough, so clicks and double-clicks are
         unaffected. Row action buttons are excluded so they stay clickable. */
      list.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target.closest("[data-row-act]")) return;
        const row = event.target.closest(".row");
        if (row) beginDrag(event, paneName, row.dataset.name);
      });

      list.addEventListener("click", (event) => {
        if (swallowClick) {
          swallowClick = false;
          return;
        }
        setActive(paneName);
        const row = event.target.closest(".row");
        if (!row) {
          state.panes[paneName].selection.clear();
          renderPane(paneName);
          return;
        }
        const act = event.target.closest("[data-row-act]");
        if (act) {
          const entry = entriesOf(paneName).find((e) => e.name === row.dataset.name);
          if (act.dataset.rowAct === "more") {
            const rect = act.getBoundingClientRect();
            rowMenu(paneName, row.dataset.name, rect.left - 180, rect.bottom + 4);
          } else {
            selectRow(paneName, row.dataset.name, "replace");
            enqueue(paneName === "local" ? "up" : "down", [entry]);
          }
          return;
        }
        const mode = event.metaKey || event.ctrlKey ? "toggle" : event.shiftKey ? "range" : "replace";
        selectRow(paneName, row.dataset.name, mode);
      });

      list.addEventListener("dblclick", (event) => {
        const row = event.target.closest(".row");
        if (!row) return;
        const entry = entriesOf(paneName).find((e) => e.name === row.dataset.name);
        openEntry(paneName, entry);
      });

      list.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        setActive(paneName);
        const row = event.target.closest(".row");
        if (row) {
          rowMenu(paneName, row.dataset.name, event.clientX, event.clientY);
        } else {
          openMenu(event.clientX, event.clientY, [
            {
              id: "new",
              label: "New folder…",
              icon: "i-folder-plus",
              kbd: "⇧⌘N",
              run: () => promptName(paneName, "new")
            },
            {
              id: "refresh",
              label: "Refresh",
              icon: "i-refresh",
              kbd: "F5",
              run: () => refresh(paneName)
            },
            { sep: true },
            {
              id: "hidden",
              label: state.hidden ? "Hide dotfiles" : "Show hidden files",
              icon: "i-eye",
              kbd: "⇧⌘H",
              run: toggleHidden
            }
          ]);
        }
      });

      list.addEventListener("keydown", (event) => onPaneKey(event, paneName));

      pane.addEventListener("click", (event) => {
        const sort = event.target.closest("[data-sort]");
        if (sort) {
          const p = state.panes[paneName];
          const key = sort.dataset.sort;
          p.sort = { key, dir: p.sort.key === key ? -p.sort.dir : 1 };
          renderPane(paneName);
          return;
        }
        const goto = event.target.closest("[data-goto]");
        if (goto) {
          navigate(paneName, goto.dataset.goto);
          return;
        }
        const act = event.target.closest("[data-act]");
        if (act) {
          const name = act.dataset.act;
          if (name === "up") goUp(paneName);
          if (name === "refresh") refresh(paneName);
          return;
        }
        if (event.target.closest(".pane__head, .pane__path")) setActive(paneName);
      });
    });

    /* splitter */
    const splitter = $('[data-role="splitter"]');
    const panes = $("#panes");
    let dragging = false;

    function applySplit(px) {
      const rect = panes.getBoundingClientRect();
      const pct = clamp((px - rect.left) / rect.width, 0.25, 0.75);
      state.split = pct;
      $("#pane-local").style.flex = "0 0 " + (pct * 100).toFixed(2) + "%";
      $("#pane-remote").style.flex = "1 1 0";
    }

    splitter.addEventListener("pointerdown", (event) => {
      dragging = true;
      splitter.classList.add("is-dragging");
      splitter.setPointerCapture(event.pointerId);
    });
    splitter.addEventListener("pointermove", (event) => {
      if (dragging) applySplit(event.clientX);
    });
    splitter.addEventListener("pointerup", (event) => {
      dragging = false;
      splitter.classList.remove("is-dragging");
      splitter.releasePointerCapture(event.pointerId);
    });
    splitter.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const delta = event.key === "ArrowLeft" ? -0.02 : 0.02;
      state.split = clamp(state.split + delta, 0.25, 0.75);
      $("#pane-local").style.flex = "0 0 " + (state.split * 100).toFixed(2) + "%";
    });

    $('[data-act="toggle-link"]').addEventListener("click", () => {
      state.panes.remote.link = !state.panes.remote.link;
      syncPaneLink();
      statusMessage(
        state.panes.remote.link ? "Panes linked — navigation mirrors" : "Panes unlinked"
      );
    });

    /* filter */
    const filter = $('[data-role="filter"]');
    filter.addEventListener("input", () => {
      state.filter = filter.value;
      renderPane(state.active);
    });
    filter.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        filter.value = "";
        state.filter = "";
        renderPane(state.active);
        filter.blur();
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        $('[data-role="' + state.active + '-list"]').focus();
        moveCursor(state.active, 1, false);
      }
    });

    /* palette */
    $("#palette-input").addEventListener("input", (e) => filterPalette(e.target.value));
    $("#palette-input").addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closePalette();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const delta = event.key === "ArrowDown" ? 1 : -1;
        paletteIndex = clamp(paletteIndex + delta, 0, paletteResults.length - 1);
        renderPalette();
      } else if (event.key === "Enter") {
        const item = paletteResults[paletteIndex];
        closePalette();
        if (item) item.run();
      }
    });

    /* global dismissal + shortcuts */
    $("#scrim").addEventListener("click", () => {
      if (!$("#palette").hidden) closePalette();
      else if (!$("#dialog").hidden) closeDialog(true);
    });

    document.addEventListener("mousedown", (event) => {
      if (event.target.closest("#menu")) return;
      if (event.target.closest("[data-row-act]")) return;
      closeMenu();
    });

    document.addEventListener("keydown", (event) => onGlobalKey(event));

    window.addEventListener("resize", () => closeMenu());
  }

  function onPaneKey(event, paneName) {
    const key = event.key;
    const meta = event.metaKey || event.ctrlKey;
    const shift = event.shiftKey;

    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        moveCursor(paneName, 1, shift);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (meta) goUp(paneName);
        else moveCursor(paneName, -1, shift);
        break;
      case "Home":
        event.preventDefault();
        moveCursorToIndex(paneName, 0, shift);
        break;
      case "End":
        event.preventDefault();
        moveCursorToIndex(paneName, -1, shift);
        break;
      case "PageDown":
        event.preventDefault();
        moveCursor(paneName, 12, shift);
        break;
      case "PageUp":
        event.preventDefault();
        moveCursor(paneName, -12, shift);
        break;
      case "Enter": {
        event.preventDefault();
        const entry = entriesOf(paneName).find((e) => e.name === state.panes[paneName].cursor);
        if (entry) openEntry(paneName, entry);
        break;
      }
      case " ":
        event.preventDefault();
        quickLook(paneName);
        break;
      case "Backspace":
        event.preventDefault();
        if (meta) confirmDelete(paneName);
        else goUp(paneName);
        break;
      case "Delete":
        event.preventDefault();
        confirmDelete(paneName);
        break;
      case "F2":
        event.preventDefault();
        promptName(paneName, "rename");
        break;
      case "Escape":
        state.panes[paneName].selection.clear();
        renderPane(paneName);
        break;
      case "a":
        if (meta) {
          event.preventDefault();
          const list = entriesOf(paneName);
          state.panes[paneName].selection = new Set(list.map((e) => e.name));
          renderPane(paneName);
        }
        break;
      default:
        break;
    }

    if (key === "ArrowLeft" && meta) {
      event.preventDefault();
      goUp(paneName);
    }
  }

  function moveCursorToIndex(paneName, index, extend) {
    const list = entriesOf(paneName);
    if (!list.length) return;
    const target = index === -1 ? list.length - 1 : index;
    const current = list.findIndex((e) => e.name === state.panes[paneName].cursor);
    moveCursor(paneName, target - (current === -1 ? 0 : current), extend);
  }

  function onGlobalKey(event) {
    const key = event.key;
    const meta = event.metaKey || event.ctrlKey;
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);

    if (key === "Escape") {
      if (!event.target.closest("#menu")) closeMenu();
      if (!$("#palette").hidden) {
        closePalette();
        return;
      }
      if (!$("#dialog").hidden) {
        closeDialog(true);
        return;
      }
    }

    if (meta && key.toLowerCase() === "k") {
      event.preventDefault();
      openPalette();
      return;
    }
    if (meta && key.toLowerCase() === "f") {
      event.preventDefault();
      $('[data-role="filter"]').focus();
      return;
    }
    if (meta && event.shiftKey && key.toLowerCase() === "l") {
      event.preventDefault();
      $('[data-act="toggle-link"]').click();
      return;
    }
    if (meta && key.toLowerCase() === "l") {
      event.preventDefault();
      editPath(state.active);
      return;
    }
    if (meta && key.toLowerCase() === "b") {
      event.preventDefault();
      toggleSidebar();
      return;
    }
    if (meta && key.toLowerCase() === "j") {
      event.preventDefault();
      toggleQueue();
      return;
    }
    if (meta && event.shiftKey && key.toLowerCase() === "h") {
      event.preventDefault();
      toggleHidden();
      return;
    }
    if (meta && key.toLowerCase() === "n") {
      event.preventDefault();
      promptName(state.active, "new");
      return;
    }
    if (key === "F5") {
      event.preventDefault();
      refresh(state.active);
      return;
    }
    if (typing) return;
    if (key === "Tab") {
      const order = ["local", "remote"];
      const next = order[(order.indexOf(state.active) + 1) % 2];
      /* The chooser is not a focusable pane, so Tab has nowhere to go. */
      if (next === "remote" && !state.connected) return;
      event.preventDefault();
      setActive(next);
      $('[data-role="' + next + '-list"]').focus();
    }
  }

  function editPath(paneName) {
    const host = $('[data-role="' + paneName + '-crumbs"]');
    const path = state.panes[paneName].path;
    const wrap = document.createElement("div");
    wrap.className = "field";
    wrap.style.flex = "1 1 auto";
    wrap.innerHTML =
      '<svg class="ico ico--muted"><use href="#i-folder"/></svg><input type="text" spellcheck="false" />';
    const input = wrap.querySelector("input");
    input.value = path;
    host.replaceChildren(wrap);
    input.focus();
    input.select();

    let settled = false;
    const commit = () => {
      /* Committing re-renders the crumbs, which blurs the input and fires
         commit again while the old nodes are still being removed. */
      if (settled) return;
      settled = true;
      const value = input.value.trim();
      if (value && tree(paneName)[value]) navigate(paneName, value);
      else if (value) statusMessage("No such path in this prototype data set: " + value);
      renderPane(paneName);
    };
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") commit();
      if (event.key === "Escape") renderPane(paneName);
    });
    input.addEventListener("blur", commit);
  }

  /* ------------------------------------------------------------------ init */

  function init() {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(prefersDark ? "dark" : "light");
    setOs("mac");
    bind();
    renderAll();
    setActive("local");
    statusMessage("Ready");

    /* Default selection so the first screenshot shows selection semantics. */
    state.panes.local.selection = new Set(["AGENTS.md", "Cargo.toml"]);
    renderPane("local");

    /* Render the dock state from the model so the markup cannot drift from it. */
    toggleQueue(state.dockOpen);

    /* Same for the pane-link affordance. */
    syncPaneLink();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
