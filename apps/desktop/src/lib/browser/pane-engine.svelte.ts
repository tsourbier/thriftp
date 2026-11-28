import { untrack } from "svelte";
import { IpcError, ipc } from "../ipc/client";
import { activePanel } from "../ipc/stores";
import { openListing, releaseListing } from "./listings";
import { applyRelativeNavigation, relativeNavigation } from "./linked-navigation";
import { applySelection, pruneSelection, selectAll } from "./selection";
import { handleBrowserKey } from "../keyboard/browser";
import type { Platform } from "../platform/glyphs";
import { visibleEntries } from "./view";
import type {
  BrowserSource,
  ConflictPolicy,
  DirectoryBatchPayload,
  FileEntryView,
  SortDirection,
  SortKey
} from "../ipc/types";

export type PaneState = {
  source: BrowserSource;
  path: string;
  entries: FileEntryView[];
  listingId: string | null;
  state: "pending" | "partial" | "complete" | "cancelled" | "error";
  loading: boolean;
  error: string | null;
  selectedPath: string | null;
  selectedPaths: string[];
  selectionAnchor: string | null;
  sortKey: SortKey;
  sortDirection: SortDirection;
  showHidden: boolean;
  filter: string;
  history: string[];
  historyIndex: number;
};

export type PaneViewSettings = {
  sortKey: SortKey;
  sortDirection: SortDirection;
  showHidden: boolean;
  filter: string;
};

export type PaneEngineOptions = {
  connectionId: string | null;
  profileId: string | null;
  remotePath: string | null;
  remoteHistory?: string[];
  remoteHistoryIndex?: number;
  localPath: string;
  linked: boolean;
  tabId: string | null;
  localSelectedItems: string[];
  remoteSelectedItems: string[];
  defaultShowHidden: boolean;
  defaultSortKey: SortKey;
  defaultSortDirection: SortDirection;
  defaultFilter: string;
  refreshSignal: number;
  splitRatio: number;
  /** Shortcut platform, so the pane keymap matches the same table as the shell. */
  platform?: Platform;
  onpreview?: (entry: FileEntryView, source: BrowserSource) => void;
  oninspect?: (entry: FileEntryView, source: BrowserSource) => void;
  ontransferstarted?: () => void;
  onremotepathchange?: (path: string) => void;
  onlocalpathchange?: (path: string) => void;
  onselectionchange?: (source: BrowserSource, paths: string[]) => void;
  onviewchange?: (settings: PaneViewSettings) => void;
  onsplitcommit?: (ratio: number) => void;
};

/**
 * The browsing state of both panes: listings, navigation, selection, mirroring
 * and the transfer entry points. Owns no markup, so `PaneView` can render a pane
 * without owning behaviour and `App.svelte` can stay an orchestrator.
 */
export function createPaneEngine(readOptions: () => PaneEngineOptions) {
  const opts = readOptions;

  function pane(source: BrowserSource, path: string): PaneState {
    const initial = opts();
    return {
      source,
      path,
      entries: [],
      listingId: null,
      state: "pending",
      loading: false,
      error: null,
      selectedPath: null,
      selectedPaths: [],
      selectionAnchor: null,
      sortKey: initial.defaultSortKey,
      sortDirection: initial.defaultSortDirection,
      showHidden: initial.defaultShowHidden,
      filter: initial.defaultFilter,
      history: [path],
      historyIndex: 0
    };
  }

  const initialOptions = untrack(opts);
  const local = $state<PaneState>({
    ...pane("local", initialOptions.localPath),
    selectedPaths: initialOptions.localSelectedItems,
    selectedPath: initialOptions.localSelectedItems[0] ?? null,
    selectionAnchor: initialOptions.localSelectedItems[0] ?? null
  });
  const remote = $state<PaneState>({
    ...pane("remote", "."),
    selectedPaths: initialOptions.remoteSelectedItems,
    selectedPath: initialOptions.remoteSelectedItems[0] ?? null,
    selectionAnchor: initialOptions.remoteSelectedItems[0] ?? null
  });
  let active = $state<BrowserSource>("local");
  let conflict = $state<{
    direction: "upload" | "download";
    sourcePaths: string[];
    destination: string;
    message: string;
  } | null>(null);
  let prompt = $state<{
    title: string;
    label: string;
    initial: string;
    submit: (value: string) => void;
  } | null>(null);
  let confirmation = $state<{
    title: string;
    message: string;
    detail: string | null;
    confirmLabel: string;
    tone: "default" | "danger";
    resolve: (accepted: boolean) => void;
  } | null>(null);
  let notice = $state<string | null>(null);
  let splitRatio = $state(initialOptions.splitRatio);
  /** Bumped when the toolbar's filter field should take focus (Cmd/Ctrl+F). */
  let filterFocusTick = $state(0);

  const activeState = $derived(active === "local" ? local : remote);
  const localEntries = $derived(visibleEntries(local.entries, local));
  const remoteEntries = $derived(visibleEntries(remote.entries, remote));

  function applyBatch(state: PaneState, batch: DirectoryBatchPayload) {
    state.entries = [...state.entries, ...batch.entries];
    state.state = batch.state;
    if (batch.state === "complete") {
      state.loading = false;
      const pruned = pruneSelection(state.entries, {
        selectedPaths: state.selectedPaths,
        anchorPath: state.selectionAnchor,
        activePath: state.selectedPath
      });
      state.selectedPaths = pruned.selectedPaths;
      state.selectionAnchor = pruned.anchorPath;
      state.selectedPath = pruned.activePath;
      opts().onselectionchange?.(state.source, state.selectedPaths);
    }
  }

  async function load(state: PaneState, preserveSelection = true) {
    const previous = state.listingId;
    const connectionId = opts().connectionId;
    state.entries = [];
    state.loading = true;
    state.error = null;
    state.state = "pending";
    if (!preserveSelection) {
      state.selectedPath = null;
      state.selectedPaths = [];
      state.selectionAnchor = null;
    }
    if (previous) {
      releaseListing(previous);
      void ipc.cancelListing(previous).catch(() => undefined);
    }
    try {
      const handle = await openListing(
        () =>
          state.source === "local"
            ? ipc.openLocal(state.path)
            : ipc.openRemote(connectionId ?? "", state.path),
        {
          onBatch: (batch) => applyBatch(state, batch),
          onError: (payload) => {
            state.error = payload.error.message;
            state.loading = false;
            state.state = "error";
          }
        }
      );
      state.listingId = handle.listingId;
    } catch (error) {
      state.error = messageOf(error);
      state.loading = false;
      state.state = "error";
    }
  }

  function otherPane(state: PaneState) {
    return state.source === "local" ? remote : local;
  }

  async function locationIsDirectory(state: PaneState, path: string) {
    if (state.source === "remote" && !opts().connectionId) {
      return false;
    }
    try {
      const entry = await ipc.stat(
        state.source,
        path,
        state.source === "remote" ? (opts().connectionId ?? undefined) : undefined
      );
      if (entry.entryType !== "directory") {
        return false;
      }
      return await ipc.probeDirectory(
        state.source,
        path,
        state.source === "remote" ? (opts().connectionId ?? undefined) : undefined
      );
    } catch {
      return false;
    }
  }

  async function mirrorTransition(
    source: PaneState,
    transition: { up: number; down: string[] }
  ) {
    if (!opts().linked) {
      return;
    }
    const target = otherPane(source);
    const destination = applyRelativeNavigation(target.path, transition);
    if (!destination || !(await locationIsDirectory(target, destination))) {
      return;
    }
    navigate(target, destination, true, false);
  }

  function mirrorNavigation(source: PaneState, destination: string) {
    if (!opts().linked) {
      return;
    }
    const transition = relativeNavigation(source.path, destination);
    if (transition) {
      void mirrorTransition(source, transition);
    }
  }

  function mirrorHistory(source: PaneState, direction: "back" | "forward") {
    if (!opts().linked) {
      return;
    }
    const target = otherPane(source);
    if (direction === "back") {
      back(target, false);
    } else {
      forward(target, false);
    }
  }

  function navigate(state: PaneState, path: string, record = true, mirror = true) {
    const linked = opts().linked;
    if (record && path !== state.path) {
      state.history = state.history.slice(0, state.historyIndex + 1);
      state.history.push(path);
      state.historyIndex = state.history.length - 1;
    }
    if (mirror && linked && path !== state.path) {
      mirrorNavigation(state, path);
    }
    state.path = path;
    if (state.source === "remote") {
      opts().onremotepathchange?.(path);
    } else {
      opts().onlocalpathchange?.(path);
    }
    void load(state, false);
  }

  function back(state: PaneState, mirror = true) {
    if (state.historyIndex <= 0) {
      return;
    }
    state.historyIndex -= 1;
    navigate(state, state.history[state.historyIndex], false, false);
    if (mirror) {
      mirrorHistory(state, "back");
    }
  }

  function forward(state: PaneState, mirror = true) {
    if (state.historyIndex + 1 >= state.history.length) {
      return;
    }
    state.historyIndex += 1;
    navigate(state, state.history[state.historyIndex], false, false);
    if (mirror) {
      mirrorHistory(state, "forward");
    }
  }

  function up(state: PaneState) {
    const parent = applyRelativeNavigation(state.path, { up: 1, down: [] });
    if (parent && parent !== state.path) {
      navigate(state, parent);
    }
  }

  function openEntry(state: PaneState, entry: FileEntryView) {
    const preview = opts().onpreview;
    if (entry.entryType === "directory") {
      navigate(state, entry.path);
    } else if (entry.entryType === "file" && preview) {
      preview(entry, state.source);
    }
  }

  function join(base: string, name: string) {
    if (base.endsWith("/")) {
      return `${base}${name}`;
    }
    return `${base}/${name}`;
  }

  async function startTransfer(
    direction: "upload" | "download",
    sourcePaths: string[],
    destination: string,
    conflictPolicy?: ConflictPolicy
  ) {
    const profileId = opts().profileId;
    if (!profileId || sourcePaths.length === 0) {
      return;
    }
    try {
      const result = await ipc.transfersStart({
        direction,
        profileId,
        sources: sourcePaths,
        destination,
        conflictPolicy
      });
      if (result.skippedLinks?.length) {
        notice = `Skipped symbolic links: ${result.skippedLinks.join(", ")}`;
      }
      opts().ontransferstarted?.();
    } catch (error) {
      if (error instanceof IpcError && error.details.code === "conflict") {
        conflict = {
          direction,
          sourcePaths,
          destination,
          message: error.details.message
        };
        return;
      }
      notice = messageOf(error);
    }
  }

  async function resolveConflict(
    policy: ConflictPolicy,
    _applyToAll: boolean,
    _renamed?: string
  ) {
    const pending = conflict;
    conflict = null;
    if (pending) {
      await startTransfer(
        pending.direction,
        pending.sourcePaths,
        pending.destination,
        policy
      );
    }
  }

  function cancelConflict() {
    conflict = null;
  }

  function inspectEntry(state: PaneState, entry: FileEntryView) {
    state.selectedPath = entry.path;
    state.selectedPaths = [entry.path];
    state.selectionAnchor = entry.path;
    opts().oninspect?.(entry, state.source);
  }

  function inspectSelected(state: PaneState) {
    const entry = state.entries.find(
      (candidate) => candidate.path === state.selectedPath
    );
    if (entry) {
      opts().oninspect?.(entry, state.source);
    }
  }

  function requestFilterFocus() {
    filterFocusTick += 1;
  }

  function selectedEntries(state: PaneState) {
    const paths =
      state.selectedPaths.length > 0
        ? state.selectedPaths
        : state.selectedPath
          ? [state.selectedPath]
          : [];
    return state.entries.filter((entry) => paths.includes(entry.path));
  }

  async function uploadSelected() {
    const entries = selectedEntries(local);
    if (entries.length === 0 || !opts().connectionId) {
      return;
    }
    await startTransfer(
      "upload",
      entries.map((entry) => entry.path),
      remote.path
    );
    await load(remote);
  }

  async function downloadSelected() {
    const entries = selectedEntries(remote);
    if (entries.length === 0 || !opts().connectionId) {
      return;
    }
    await startTransfer(
      "download",
      entries.map((entry) => entry.path),
      local.path
    );
    await load(local);
  }

  async function dropOn(event: DragEvent, state: PaneState) {
    event.preventDefault();
    const payload = event.dataTransfer?.getData("application/thriftp-entry");
    if (!payload) {
      return;
    }
    const data = JSON.parse(payload) as { source: BrowserSource; path: string };
    if (data.source === state.source) {
      return;
    }
    const direction = state.source === "remote" ? "upload" : "download";
    await startTransfer(direction, [data.path], state.path);
    await load(state);
  }

  function submitPrompt(value: string) {
    const submit = prompt?.submit;
    prompt = null;
    submit?.(value);
  }

  function cancelPrompt() {
    prompt = null;
  }

  function newFolder(state: PaneState) {
    prompt = {
      title: "New folder",
      label: "Folder name",
      initial: "",
      submit: (name) => {
        void (async () => {
          try {
            await ipc.mkdir(
              state.source,
              join(state.path, name),
              state.source === "remote" ? (opts().connectionId ?? undefined) : undefined
            );
            await load(state);
          } catch (error) {
            state.error = messageOf(error);
          }
        })();
      }
    };
  }

  function renameSelected(state: PaneState) {
    const entry = state.entries.find(
      (candidate) => candidate.path === state.selectedPath
    );
    if (!entry) {
      return;
    }
    prompt = {
      title: "Rename",
      label: "New name",
      initial: entry.name,
      submit: (name) => {
        void (async () => {
          const destination = join(parentOf(entry.path), name);
          try {
            await ipc.rename(
              state.source,
              entry.path,
              destination,
              state.source === "remote" ? (opts().connectionId ?? undefined) : undefined
            );
            await load(state);
          } catch (error) {
            state.error = messageOf(error);
          }
        })();
      }
    };
  }

  /**
   * In-app confirmation overlay (FR-041). Resolves `false` when the pane unmounts
   * with a confirmation still open, so a pending delete never becomes an accidental
   * approval.
   */
  function requestConfirmation(options: {
    title: string;
    message: string;
    detail: string | null;
    confirmLabel: string;
    tone: "default" | "danger";
  }): Promise<boolean> {
    confirmation?.resolve(false);
    return new Promise<boolean>((resolve) => {
      confirmation = { ...options, resolve };
    });
  }

  function resolveConfirmation(accepted: boolean) {
    const pending = confirmation;
    confirmation = null;
    pending?.resolve(accepted);
  }

  async function deleteSelected(state: PaneState) {
    const entry = state.entries.find(
      (candidate) => candidate.path === state.selectedPath
    );
    if (!entry) {
      return;
    }
    const remoteDelete = state.source === "remote";
    const accepted = await requestConfirmation(
      remoteDelete
        ? {
            title: "Delete on the server?",
            message: `"${entry.name}" will be removed from the server.`,
            detail: "This deletion is permanent and cannot be undone.",
            confirmLabel: "Delete permanently",
            tone: "danger"
          }
        : {
            title: "Move to the Trash?",
            message: `"${entry.name}" will be moved to the Trash.`,
            detail: "You can restore it from the Trash.",
            confirmLabel: "Move to Trash",
            tone: "default"
          }
    );
    if (!accepted) {
      return;
    }
    try {
      await ipc.deletePath(
        state.source,
        entry.path,
        true,
        state.source === "remote" ? (opts().connectionId ?? undefined) : undefined
      );
      await load(state);
    } catch (error) {
      state.error = messageOf(error);
    }
  }

  function parentOf(path: string) {
    const index = path.replace(/\/+$/, "").lastIndexOf("/");
    return index <= 0 ? "/" : path.slice(0, index);
  }

  function messageOf(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }

  function changeSort(state: PaneState, key: SortKey) {
    if (state.sortKey === key) {
      state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
    } else {
      state.sortKey = key;
      state.sortDirection = "asc";
    }
  }

  function selectEntry(
    state: PaneState,
    entry: FileEntryView,
    modifiers: { shift: boolean; toggle: boolean } = {
      shift: false,
      toggle: false
    }
  ) {
    const selection = applySelection(
      visibleEntries(state.entries, state),
      {
        selectedPaths: state.selectedPaths,
        anchorPath: state.selectionAnchor,
        activePath: state.selectedPath
      },
      entry,
      modifiers
    );
    state.selectedPaths = selection.selectedPaths;
    state.selectionAnchor = selection.anchorPath;
    state.selectedPath = selection.activePath;
    opts().onselectionchange?.(state.source, state.selectedPaths);
  }

  function keydown(event: KeyboardEvent, state: PaneState, entries: FileEntryView[]) {
    active = state.source;
    const handled = handleBrowserKey(event, {
      entries,
      selectedPath: state.selectedPath,
      platform: opts().platform,
      onselect: (entry, modifiers) => selectEntry(state, entry, modifiers),
      onselectall: () => selectAllEntries(state),
      onopen: (entry) => openEntry(state, entry),
      onup: () => up(state),
      onback: () => back(state),
      onforward: () => forward(state),
      ondelete: (entry) => {
        state.selectedPath = entry.path;
        void deleteSelected(state);
      },
      onrename: (entry) => {
        state.selectedPath = entry.path;
        renameSelected(state);
      },
      onnewfolder: () => newFolder(state),
      oninspect: (entry) => inspectEntry(state, entry),
      onquicklook: (entry) => inspectEntry(state, entry),
      onupload: () => void uploadSelected(),
      ondownload: () => void downloadSelected(),
      onfilter: () => requestFilterFocus()
    });
    if (handled) {
      event.preventDefault();
    }
  }

  /** Selects every visible entry in a pane (Cmd/Ctrl+A). */
  function selectAllEntries(state: PaneState) {
    const selection = selectAll(visibleEntries(state.entries, state), {
      selectedPaths: state.selectedPaths,
      anchorPath: state.selectionAnchor,
      activePath: state.selectedPath
    });
    state.selectedPaths = selection.selectedPaths;
    state.selectionAnchor = selection.anchorPath;
    state.selectedPath = selection.activePath;
    opts().onselectionchange?.(state.source, state.selectedPaths);
  }

  /** Flips hidden-file visibility in both panes, as the design table specifies. */
  function toggleHidden() {
    local.showHidden = !local.showHidden;
    remote.showHidden = !remote.showHidden;
  }

  let connectionApplied = false;
  /**
   * Restores the active tab's own browsing state. Runs before the connection and
   * path effects so a tab switch settles the panes without a second listing.
   */
  let appliedTabId: string | null = untrack(() => opts().tabId);

  $effect(() => {
    const options = opts();
    const tabId = options.tabId;
    untrack(() => {
      if (!tabId || tabId === appliedTabId) {
        return;
      }
      appliedTabId = tabId;
      remote.sortKey = options.defaultSortKey;
      remote.sortDirection = options.defaultSortDirection;
      remote.showHidden = options.defaultShowHidden;
      remote.filter = options.defaultFilter;
      applyTabState(options);
    });
  });

  function applyTabState(options: PaneEngineOptions) {
    const remoteMoved = !!options.connectionId && options.remotePath !== remote.path;
    if (options.remotePath) {
      remote.path = options.remotePath;
      const history = options.remoteHistory?.length
        ? [...options.remoteHistory]
        : [options.remotePath];
      remote.history = history;
      remote.historyIndex = Math.min(
        options.remoteHistoryIndex ?? history.length - 1,
        history.length - 1
      );
    }
    if (remoteMoved) {
      void load(remote, false);
    }
    restoreSelection(remote, options.remoteSelectedItems);
    const localMoved = options.localPath !== local.path;
    local.path = options.localPath;
    local.history = [options.localPath];
    local.historyIndex = 0;
    if (localMoved) {
      // A tab switch restores the pane rather than navigating it, so the shell
      // is told the new local path directly instead of via a mirror transition.
      opts().onlocalpathchange?.(options.localPath);
      void load(local, false);
    }
    restoreSelection(local, options.localSelectedItems);
  }

  function restoreSelection(state: PaneState, paths: string[]) {
    state.selectedPaths = [...paths];
    state.selectedPath = paths[0] ?? null;
    state.selectionAnchor = paths[0] ?? null;
  }

  let appliedConnectionId: string | null = null;
  $effect(() => {
    const { connectionId, remotePath } = opts();
    untrack(() => {
      if (connectionApplied && connectionId === appliedConnectionId) {
        return;
      }
      connectionApplied = true;
      appliedConnectionId = connectionId;
      if (connectionId) {
        remote.path = remotePath || ".";
        remote.history = [remote.path];
        remote.historyIndex = 0;
        void load(remote);
      } else {
        remote.entries = [];
        remote.listingId = null;
        remote.state = "pending";
      }
    });
  });

  $effect(() => {
    const { connectionId, remotePath: path } = opts();
    untrack(() => {
      if (path && connectionId && path !== remote.path) {
        const previous = remote.path;
        remote.path = path;
        remote.history = [path];
        remote.historyIndex = 0;
        void load(remote, false);
        const transition = relativeNavigation(previous, path);
        if (transition) {
          void mirrorTransition(remote, transition);
        }
      }
    });
  });

  $effect(() => {
    const { localPath: path, linked } = opts();
    untrack(() => {
      if (path && path !== local.path) {
        // While linked, the remote pane is the navigation origin. Let the
        // remote transition drive the local pane so a tab or favorite that
        // changes both paths produces exactly one mirror operation.
        if (linked) {
          return;
        }
        const previous = local.path;
        local.path = path;
        local.history = [path];
        local.historyIndex = 0;
        void load(local, false);
        const transition = relativeNavigation(previous, path);
        if (transition) {
          void mirrorTransition(local, transition);
        }
      }
    });
  });

  $effect(() => {
    untrack(() => {
      void load(local);
    });
  });

  // The shell stores these settings per tab and feeds them back as defaults, so
  // notifying on every render would echo straight back into this effect.
  let notifiedView: string | null = null;

  $effect(() => {
    const { connectionId, tabId } = opts();
    if (!connectionId) {
      return;
    }
    const view = {
      sortKey: remote.sortKey,
      sortDirection: remote.sortDirection,
      showHidden: remote.showHidden,
      filter: remote.filter
    };
    const signature = `${tabId}\u0000${view.sortKey}\u0000${view.sortDirection}\u0000${view.showHidden}\u0000${view.filter}`;
    if (signature === notifiedView) {
      return;
    }
    notifiedView = signature;
    untrack(() => opts().onviewchange?.(view));
  });

  $effect(() => {
    const signal = opts().refreshSignal;
    if (signal === 0) {
      return;
    }
    untrack(() => {
      if (active === "local") {
        void load(local);
      } else if (opts().connectionId) {
        void load(remote);
      }
    });
  });

  $effect(() => {
    const ratio = opts().splitRatio;
    untrack(() => {
      if (ratio !== splitRatio) {
        splitRatio = ratio;
      }
    });
  });

  $effect(() => {
    activePanel.set(active);
  });

  return {
    get local() {
      return local;
    },
    get remote() {
      return remote;
    },
    get active() {
      return active;
    },
    get activeState() {
      return activeState;
    },
    get localEntries() {
      return localEntries;
    },
    get remoteEntries() {
      return remoteEntries;
    },
    get conflict() {
      return conflict;
    },
    get prompt() {
      return prompt;
    },
    get confirmation() {
      return confirmation;
    },
    get notice() {
      return notice;
    },
    get splitRatio() {
      return splitRatio;
    },
    get filterFocusTick() {
      return filterFocusTick;
    },
    activate(source: BrowserSource) {
      active = source;
    },
    previewSplit(next: number) {
      splitRatio = next;
    },
    commitSplit(next: number) {
      splitRatio = next;
      opts().onsplitcommit?.(next);
    },
    load,
    navigate,
    up,
    back,
    forward,
    openEntry,
    newFolder,
    renameSelected,
    deleteSelected,
    inspectSelected,
    selectedEntries,
    uploadSelected,
    downloadSelected,
    dropOn,
    selectEntry,
    selectAllEntries,
    toggleHidden,
    changeSort,
    keydown,
    resolveConflict,
    cancelConflict,
    submitPrompt,
    cancelPrompt,
    resolveConfirmation
  };
}

export type PaneEngine = ReturnType<typeof createPaneEngine>;
