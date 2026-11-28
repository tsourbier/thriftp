import type {
  BrowsingSession,
  ConnectionHistoryEntry,
  FileEntryView,
  PathResolution,
  ServerFavoriteView,
  SshKeyCandidate,
  SshKeyValidation,
  TransferView,
  WorkspaceLayout
} from "../ipc/types";

const now = "2026-11-05T00:00:00Z";

export const workspaceLayout: WorkspaceLayout = {
  splitRatio: 0.5,
  sidebarVisible: true,
  sidebarSections: {
    servers: true,
    directoryFavorites: true,
    automation: true
  },
  hubTab: "favorites"
};

export function serverFavorite(
  overrides: Partial<ServerFavoriteView> = {}
): ServerFavoriteView {
  return {
    id: "favorite-1",
    connectionProfileId: "profile-1",
    displayName: "Production",
    groupLabel: null,
    protocol: "sftp",
    host: "prod.example",
    port: 22,
    username: "deploy",
    authMethod: "password",
    timeoutSeconds: 30,
    sshKeyRef: null,
    pinned: false,
    lastUsedAt: now,
    credentialPolicy: "ask",
    hasSavedCredential: false,
    localPath: "/Users/me/Projects",
    remotePath: "/srv/www",
    createdAt: now,
    updatedAt: now,
    ...overrides
  };
}

export function historyEntry(
  overrides: Partial<ConnectionHistoryEntry> = {}
): ConnectionHistoryEntry {
  return {
    favoriteId: "favorite-1",
    connectionProfileId: "profile-1",
    displayName: "Production",
    protocol: "sftp",
    host: "prod.example",
    port: 22,
    username: "deploy",
    lastUsedAt: now,
    ...overrides
  };
}

export const sshKeyCandidate: SshKeyCandidate = {
  fileName: "id_ed25519",
  path: "/Users/me/.ssh/id_ed25519"
};

export const sshKeyValidation: SshKeyValidation = {
  valid: true
};

export function browsingSession(
  overrides: Partial<BrowsingSession> = {}
): BrowsingSession {
  return {
    id: "tab-1",
    connectionProfileId: "profile-1",
    currentPath: "/srv/www",
    localPath: "/Users/me/Projects",
    history: ["/srv/www"],
    historyIndex: 0,
    viewSettings: {
      sortKey: "name",
      sortDirection: "asc",
      showHidden: false,
      filter: ""
    },
    selectedItems: [],
    localSelectedItems: [],
    createdAt: now,
    restored: false,
    ...overrides
  };
}

export function pathResolution(overrides: Partial<PathResolution> = {}): PathResolution {
  return {
    originalPath: "/srv/www",
    path: "/srv/www",
    fallback: "none",
    ...overrides
  };
}

export function fileEntry(overrides: Partial<FileEntryView> = {}): FileEntryView {
  return {
    name: "report.txt",
    path: "/local/report.txt",
    entryType: "file",
    size: 1024,
    modifiedAt: now,
    permissions: null,
    ownership: null,
    hidden: false,
    capabilities: {
      resume: true,
      permissions: false,
      ownership: false,
      hiddenFiles: true,
      symbolicLinks: true,
      serverSideRename: true,
      serverSideDelete: true,
      maxPathLength: null
    },
    ...overrides
  };
}

export function transferView(overrides: Partial<TransferView> = {}): TransferView {
  return {
    id: "transfer-1",
    direction: "upload",
    connectionProfileId: "profile-1",
    sourcePath: "/local/report.txt",
    destinationPath: "/srv/www/report.txt",
    totalBytes: 2048,
    transferredBytes: 1024,
    state: "active",
    priority: "normal",
    order: 0,
    speedBytesPerSecond: 1024,
    estimatedRemainingSeconds: 1,
    resumable: true,
    partialDataId: null,
    error: null,
    createdAt: now,
    updatedAt: now,
    startedAt: now,
    completedAt: null,
    ...overrides
  };
}
