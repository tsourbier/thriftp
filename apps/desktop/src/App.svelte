<script lang="ts">
  import { onMount, tick } from "svelte";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import ConnectionEditor from "./components/connections/ConnectionEditor.svelte";
  import CredentialPrompt from "./components/connections/CredentialPrompt.svelte";
  import HostKeyPrompt from "./components/connections/HostKeyPrompt.svelte";
  import SecurityPrompt from "./components/connections/SecurityPrompt.svelte";
  import PaneWorkspace from "./components/pane/PaneWorkspace.svelte";
  import { createPaneEngine } from "./lib/browser/pane-engine.svelte";
  import InternalPreview from "./components/previews/InternalPreview.svelte";
  import TransferDock from "./components/dock/TransferDock.svelte";
  import AutomationPanel from "./components/automation/AutomationPanel.svelte";
  import RecoveryPanel from "./components/transfers/RecoveryPanel.svelte";
  import TabBar from "./components/tabs/TabBar.svelte";
  import SaveDirectoryFavoriteDialog from "./components/favorites/SaveDirectoryFavoriteDialog.svelte";
  import EditFavoriteDialog from "./components/server-favorites/EditFavoriteDialog.svelte";
  import SaveFavoriteDialog from "./components/server-favorites/SaveFavoriteDialog.svelte";
  import CredentialPromptDialog from "./components/server-favorites/CredentialPromptDialog.svelte";
  import CredentialUnavailableBanner from "./components/server-favorites/CredentialUnavailableBanner.svelte";
  import CredentialImpactDialog from "./components/server-favorites/CredentialImpactDialog.svelte";
  import DeleteCredentialDialog from "./components/server-favorites/DeleteCredentialDialog.svelte";
  import ConnectView from "./components/connect/ConnectView.svelte";
  import AppShell from "./components/chrome/AppShell.svelte";
  import Titlebar from "./components/chrome/Titlebar.svelte";
  import StatusBar from "./components/chrome/StatusBar.svelte";
  import CommandPalette from "./components/workspace/CommandPalette.svelte";
  import {
    applyActiveConnections,
    connectFavorite as connectServerFavoriteStore,
    loadServerFavorites,
    removeCredential as removeServerCredential,
    reusableCredentials as loadReusableCredentials,
    serverFavorites,
    setPinned as setServerFavoritePinned
  } from "./lib/server-favorites/stores";
  import { prefillFavorite } from "./lib/server-favorites/api";
  import { setActiveConnections } from "./lib/ipc/stores";
  import Inspector from "./components/inspector/Inspector.svelte";
  import { confirmAction } from "./lib/dialogs/confirm";
  import { newTab, restoreTabs } from "./lib/tabs/restore";
  import { closeTab as closeTabInSet, reattachable } from "./lib/tabs/tab-set";
  import { localPlaces, type Place } from "./lib/browser/places";
  import { prepareAndQuit } from "./lib/lifecycle/quit";
  import { subscribeTransferEvents } from "./lib/transfers/events";
  import { connectionStatistics } from "./lib/transfers/stats";
  import {
    approveClient,
    automationStatus,
    denyClient,
    disableAutomation,
    disconnectClient,
    enableAutomation,
    loadAutomation,
    revokeClient
  } from "./lib/automation/stores";
  import { focusTrap } from "./lib/accessibility/focus";
  import { matchKeymap } from "./lib/keyboard/keymap";
  import { detectPlatform } from "./lib/platform/glyphs";
  import { applyTheme } from "./lib/theme/apply";
  import { IpcError, ipc } from "./lib/ipc/client";
  import {
    connectionHistory,
    clearHistory as clearConnectionHistoryStore,
    refreshHistory
  } from "./lib/workspace/history";
  import { normalizeLayout } from "./lib/workspace/layout";
  import { formatSpeed } from "./lib/transfers/stats";
  import { buildEntries, type CommandPaletteEntry } from "./lib/commands/registry";
  import type {
    BrowsingSession,
    BrowserSource,
    ConnectionHistoryEntry,
    ConnectionProfile,
    ConnectionView,
    DesktopError,
    DirectoryFavorite,
    CredentialImpact,
    CredentialPolicy,
    FileEntryView,
    Preferences,
    Priority,
    QueueView,
    ReusableCredential,
    ServerFavoriteInput,
    Protocol,
    ServerFavoriteView,
    TransferView,
    WorkspaceLayout
  } from "./lib/ipc/types";
  import type { ParsedTarget } from "./lib/connect/composer";
  import { securityForProtocol } from "./lib/connect/security";
  import { projectRightPaneState } from "./lib/workspace/pane-state";

  let profiles = $state<ConnectionProfile[]>([]);
  let active = $state<ConnectionView[]>([]);
  let editor = $state<{
    profile: ConnectionProfile | null;
    prefill?: ParsedTarget;
  } | null>(null);
  let credentialRequest = $state<{
    profile: ConnectionProfile;
    code: string;
  } | null>(null);
  let securityProfile = $state<ConnectionProfile | null>(null);
  let securityFavorite = $state<ServerFavoriteView | null>(null);
  let linkPanes = $state(false);
  let linkSessionId = $state<string | null>(null);
  let hostKeyRequest = $state<{
    profile: ConnectionProfile;
    favorite: ServerFavoriteView | null;
    fingerprint: string;
    changed: boolean;
  } | null>(null);
  let notice = $state<DesktopError | null>(null);
  let transferNotice = $state<string | null>(null);
  let selectedConnectionId = $state<string | null>(null);
  let preview = $state<{
    source: BrowserSource;
    path: string;
    name: string;
  } | null>(null);
  let transfers = $state<TransferView[]>([]);
  let queue = $state<QueueView | null>(null);
  let tabs = $state<BrowsingSession[]>([]);
  let closedTabs = $state<BrowsingSession[]>([]);
  let activeTabId = $state<string | null>(null);
  let favorites = $state<DirectoryFavorite[]>([]);
  let homeDirectory = $state("");
  let connectQuery = $state("");
  let favoritePath = $state<string | null>(null);
  let inspector = $state<{ source: BrowserSource; path: string } | null>(null);
  let quitPrompt = $state(false);
  let waitToQuit = $state(false);
  let serverFavoriteEditor = $state<ServerFavoriteView | null>(null);
  let serverFavoriteDraft = $state<{
    initial?: Partial<ServerFavoriteView>;
  } | null>(null);
  let serverFavoriteReusable = $state<ReusableCredential[]>([]);
  let serverCredentialRequest = $state<{
    favorite: ServerFavoriteView;
    code: string;
  } | null>(null);
  let serverCredentialBanner = $state<{
    code: string;
    favorite?: ServerFavoriteView;
  } | null>(null);
  let deleteCredentialRequest = $state<{
    credentialRefId: string;
    favoriteName: string;
  } | null>(null);
  let credentialImpactRequest = $state<{
    kind: "update" | "remove";
    favorite: ServerFavoriteView;
    impact: CredentialImpact;
    profile?: ServerFavoriteInput;
    policy?: CredentialPolicy;
    secret?: string;
    credentialRefId?: string;
  } | null>(null);
  let preferences = $state<Preferences | null>(null);
  let preferencesOpen = $state(false);
  let workspaceLayout = $state<WorkspaceLayout>({
    splitRatio: 0.5,
    sidebarVisible: false,
    sidebarSections: {
      servers: true,
      directoryFavorites: true,
      automation: true
    },
    hubTab: "favorites"
  });
  let dockOpen = $state(false);
  let paletteOpen = $state(false);
  let automationOpen = $state(false);
  let layoutSaveTimer: ReturnType<typeof setTimeout> | null = null;
  let refreshTick = $state(0);

  /** The shortcut platform for the whole shell, shared with the pane engine. */
  const platform = detectPlatform();

  /** True while an overlay owns focus, which gates the command palette. */
  const overlayOpen = $derived.by(
    () =>
      Boolean(editor) ||
      Boolean(credentialRequest) ||
      Boolean(securityProfile) ||
      Boolean(securityFavorite) ||
      Boolean(inspector) ||
      Boolean(serverFavoriteEditor) ||
      Boolean(serverFavoriteDraft) ||
      Boolean(credentialImpactRequest) ||
      Boolean(deleteCredentialRequest) ||
      Boolean(serverCredentialRequest) ||
      Boolean(preview) ||
      Boolean(quitPrompt) ||
      preferencesOpen ||
      automationOpen
  );

  onMount(() => {
    void resolveHome();
    void refresh();
    void refreshTransfers();
    void loadServerFavorites();
    void loadAutomation();
    void ipc
      .workspaceGet()
      .then((layout) => {
        workspaceLayout = normalizeLayout(layout);
      })
      .catch((error) => {
        notice = detailsOf(error);
      });
    void refreshHistory().catch((error) => {
      notice = detailsOf(error);
    });
    void loadPreferences().then((loaded) => {
      if (!loaded) {
        return;
      }
      // Restoration never reconnects (FR-059): no session is known to be open
      // yet, so every restored tab comes back detached and needs a retry.
      void restoreTabs(loaded.restoreTabs).then((restored) => {
        tabs = restored;
        activeTabId = restored[0]?.id ?? null;
        const first = restored[0];
        if (first?.connectionProfileId) {
          const connection = active.find(
            (candidate) => candidate.profileId === first.connectionProfileId
          );
          selectedConnectionId = connection?.connectionId ?? null;
        }
      });
    });
    let dispose: (() => void) | undefined;
    void subscribeTransferEvents({
      onProgress: (event) => {
        transfers = transfers.map((transfer) =>
          transfer.id === event.transferId
            ? {
                ...transfer,
                transferredBytes: event.transferredBytes,
                totalBytes: event.totalBytes,
                speedBytesPerSecond: event.speedBytesPerSecond,
                estimatedRemainingSeconds: event.estimatedRemainingSeconds
              }
            : transfer
        );
      },
      onState: (event) => {
        transfers = transfers.map((transfer) =>
          transfer.id === event.transferId
            ? {
                ...transfer,
                state: event.state,
                error: event.error?.message ?? transfer.error,
                transferredBytes: event.transferredBytes ?? transfer.transferredBytes,
                totalBytes: event.totalBytes ?? transfer.totalBytes,
                startedAt: event.startedAt ?? transfer.startedAt,
                completedAt: event.completedAt ?? transfer.completedAt
              }
            : transfer
        );
        if (event.state === "completed") {
          transferNotice = "Transfer completed.";
        } else if (event.state === "failed") {
          transferNotice = event.error?.message ?? "Transfer failed.";
        }
      },
      onQueue: (value) => (queue = value)
    }).then((stop) => {
      dispose = stop;
    });
    let unlistenClose: (() => void) | undefined;
    void getCurrentWindow()
      .onCloseRequested((event) => {
        const busy = transfers.some((transfer) =>
          ["pending", "active", "paused"].includes(transfer.state)
        );
        if (busy) {
          event.preventDefault();
          quitPrompt = true;
        }
      })
      .then((unlisten) => {
        unlistenClose = unlisten;
      })
      .catch(() => {
        // The window API is unavailable outside a Tauri runtime.
      });
    return () => {
      dispose?.();
      unlistenClose?.();
    };
  });

  $effect(() => {
    if (!waitToQuit) {
      return;
    }
    const busy = transfers.some((transfer) =>
      ["pending", "active", "paused"].includes(transfer.state)
    );
    if (!busy) {
      waitToQuit = false;
      void prepareAndQuit();
    }
  });

  async function quitAfterCancelling() {
    quitPrompt = false;
    try {
      await ipc.queueCancelAll(true);
    } finally {
      await prepareAndQuit();
    }
  }

  function waitForTransfers() {
    quitPrompt = false;
    waitToQuit = true;
  }

  const selectedConnection = $derived(
    active.find((connection) => connection.connectionId === selectedConnectionId) ?? null
  );

  $effect(() => {
    const session = selectedConnection?.connectionId ?? null;
    if (session !== linkSessionId) {
      linkSessionId = session;
      linkPanes = false;
    }
  });

  const connectionStats = $derived(connectionStatistics(active, transfers, profiles));

  const paletteEntries = $derived(
    buildEntries({
      servers: $serverFavorites,
      directoryFavorites: favorites,
      tabs,
      recent: $connectionHistory,
      connectedProfileIds: active.map((connection) => connection.profileId),
      canRefresh: Boolean(selectedConnection),
      reopenableSessions: reattachableSessions.map((session) => ({
        connectionId: session.connectionId,
        label: session.label,
        protocol: session.protocol,
        host: session.host
      })),
      closedTabs
    })
  );

  $effect(() => {
    setActiveConnections(active);
    applyActiveConnections($serverFavorites, active);
  });

  const activeTab = $derived(
    tabs.find((tab) => tab.id === activeTabId) ?? tabs[0] ?? null
  );

  $effect(() => {
    const profileId = selectedConnection?.profileId ?? activeTab?.connectionProfileId;
    if (!profileId) {
      favorites = [];
      return;
    }
    void loadFavorites(profileId);
  });

  /**
   * The local More menu lists real folders, so home is resolved rather than
   * guessed. `browser_resolve_path` expands nothing, but `resolve_local` falls
   * back to the home directory for a path that is not readable — "~" never is.
   */
  async function resolveHome() {
    try {
      const resolved = await ipc.resolvePath("local", "~");
      homeDirectory = resolved.fallback === "none" ? "" : resolved.path;
    } catch {
      homeDirectory = "";
    }
  }

  const panePlaces = $derived(localPlaces(homeDirectory));

  const reattachableSessions = $derived(
    reattachable(active, tabs).map((connection) => {
      const profile = profiles.find((candidate) => candidate.id === connection.profileId);
      const favorite = $serverFavorites.find(
        (candidate) => candidate.connectionProfileId === connection.profileId
      );
      const known = profile ?? favorite ?? null;
      return {
        connectionId: connection.connectionId,
        label: known?.displayName ?? connection.profileId,
        protocol: connection.protocol,
        host: known ? `${known.host}:${known.port}` : ""
      };
    })
  );

  const reachableDirectoryFavorites = $derived(
    favorites.filter((favorite) => {
      const profile = $serverFavorites.find(
        (candidate) => candidate.connectionProfileId === favorite.connectionProfileId
      );
      const root = profile?.localPath;
      if (!root) {
        return false;
      }
      const panePath = activeTab?.localPath ?? ".";
      return (
        panePath === root || panePath.startsWith(root.endsWith("/") ? root : `${root}/`)
      );
    })
  );

  function reattachSession(connectionId: string) {
    const connection = active.find(
      (candidate) => candidate.connectionId === connectionId
    );
    if (!connection) {
      return;
    }
    selectedConnectionId = connection.connectionId;
    ensureTab(connection);
  }

  function connectProfileById(profileId: string) {
    const favorite = $serverFavorites.find(
      (candidate) => candidate.connectionProfileId === profileId
    );
    if (favorite) {
      void connectServerFavorite(favorite);
      return;
    }
    const profile = profiles.find((candidate) => candidate.id === profileId);
    if (profile) {
      void requestConnect(profile);
    }
  }

  function scheduleLayoutSave() {
    if (layoutSaveTimer) {
      clearTimeout(layoutSaveTimer);
    }
    layoutSaveTimer = setTimeout(() => {
      layoutSaveTimer = null;
      void ipc.workspaceSet(workspaceLayout).catch((error) => {
        notice = detailsOf(error);
      });
    }, 250);
  }

  function updateLayout(patch: Partial<WorkspaceLayout>) {
    workspaceLayout = normalizeLayout({ ...workspaceLayout, ...patch });
    scheduleLayoutSave();
  }

  function commitSplit(ratio: number) {
    updateLayout({ splitRatio: ratio });
  }

  function toggleHiddenForActiveTab() {
    if (!activeTab) {
      return;
    }
    tabs = tabs.map((tab) =>
      tab.id === activeTab.id
        ? {
            ...tab,
            viewSettings: {
              ...tab.viewSettings,
              showHidden: !tab.viewSettings.showHidden
            }
          }
        : tab
    );
    void saveTabs();
  }

  async function runPaletteEntry(entry: CommandPaletteEntry) {
    paletteOpen = false;
    switch (entry.action.type) {
      case "connect-server": {
        const favorite = $serverFavorites.find(
          (candidate) => candidate.id === entry.action.favoriteId
        );
        if (favorite) {
          await connectServerFavorite(favorite);
        }
        break;
      }
      case "navigate-favorite":
        openFavorite(entry.action.favorite);
        break;
      case "activate-tab": {
        const tab = tabs.find((candidate) => candidate.id === entry.action.tabId);
        if (tab) {
          selectTab(tab);
        }
        break;
      }
      case "new-connection":
        editor = { profile: null };
        break;
      case "new-favorite":
        await openServerFavoriteDraft();
        break;
      case "preferences":
        preferencesOpen = true;
        break;
      case "refresh-pane":
        refreshTick += 1;
        break;
      case "toggle-hidden":
        toggleHiddenForActiveTab();
        break;
      case "toggle-dock":
        dockOpen = !dockOpen;
        break;
      case "focus-pane":
        panes.activate(entry.action.pane);
        break;
      case "new-tab": {
        const tab = newTab(selectedConnection?.profileId ?? null, ".", tabDefaults());
        tabs = [...tabs, tab];
        activeTabId = tab.id;
        void saveTabs();
        break;
      }
      case "reopen-tab":
        reopenTab(entry.action.session);
        break;
      case "resume-session":
        reattachSession(entry.action.connectionId);
        break;
    }
  }

  async function connectHistoryEntry(entry: ConnectionHistoryEntry) {
    if (entry.favoriteId) {
      const favorite = $serverFavorites.find(
        (candidate) => candidate.id === entry.favoriteId
      );
      if (favorite) {
        await connectServerFavorite(favorite);
        return;
      }
    }
    const profile = profiles.find(
      (candidate) => candidate.id === entry.connectionProfileId
    );
    if (profile) {
      await requestConnect(profile);
    } else {
      notice = {
        code: "not_found",
        message: "That saved server no longer exists."
      };
    }
  }

  async function clearConnectionHistory() {
    if (!(await confirmAction("Clear all connection history?", "Clear history"))) {
      return;
    }
    try {
      await clearConnectionHistoryStore(true);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    const intent = matchKeymap(event, "app", platform);
    if (!intent) {
      if (event.key === "Escape" && paletteOpen) {
        paletteOpen = false;
      }
      return;
    }
    switch (intent) {
      case "palette":
        if (overlayOpen) {
          return;
        }
        event.preventDefault();
        paletteOpen = true;
        return;
      case "toggle-dock":
        event.preventDefault();
        dockOpen = !dockOpen;
        return;
      case "link-panes":
        if (!selectedConnection) {
          return;
        }
        event.preventDefault();
        linkPanes = !linkPanes;
        return;
      case "toggle-hidden":
        event.preventDefault();
        panes.toggleHidden();
        toggleHiddenForActiveTab();
        return;
      case "refresh-panes":
        event.preventDefault();
        refreshTick += 1;
        return;
      default:
        return;
    }
  }

  async function refresh() {
    try {
      profiles = await ipc.listProfiles();
      notice = null;
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function loadPreferences(): Promise<Preferences | null> {
    try {
      preferences = await ipc.preferencesGet();
      applyTheme(preferences.theme);
      return preferences;
    } catch (error) {
      notice = detailsOf(error);
      return null;
    }
  }

  async function savePreferences(next: Preferences) {
    try {
      preferences = await ipc.preferencesSet(next);
      applyTheme(preferences.theme);
      preferencesOpen = false;
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function saveProfile(profile: ConnectionProfile, secret?: string) {
    try {
      const exists = profiles.some((candidate) => candidate.id === profile.id);
      if (exists) {
        await ipc.updateProfile(profile, secret);
      } else {
        await ipc.createProfile(profile, secret);
      }
      editor = null;
      notice = null;
      await Promise.all([refresh(), loadServerFavorites()]);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function requestConnect(profile: ConnectionProfile, confirmed = false) {
    if (profile.protocol === "ftp" && !confirmed) {
      securityProfile = profile;
      return;
    }
    await connectNow(profile);
  }

  async function connectNow(profile: ConnectionProfile, secret?: string) {
    try {
      const connection = await ipc.connect(profile.id, secret);
      active = [
        ...active.filter(
          (candidate) => candidate.connectionId !== connection.connectionId
        ),
        connection
      ];
      selectedConnectionId = connection.connectionId;
      ensureTab(connection);
      notice = null;
      void refreshHistory();
    } catch (error) {
      handleConnectionError(error, profile);
    }
  }

  function handleConnectionError(error: unknown, profile: ConnectionProfile) {
    const details = detailsOf(error);
    if (requestHostKeyTrust(details, profile, null)) {
      return;
    }
    if (
      details.code === "credential_missing" ||
      details.code === "credential_store_unavailable" ||
      details.code === "credential_rejected"
    ) {
      credentialRequest = { profile, code: details.code };
      return;
    }
    notice = details;
  }

  function requestHostKeyTrust(
    details: DesktopError,
    profile: ConnectionProfile,
    favorite: ServerFavoriteView | null
  ): boolean {
    if (
      (details.code === "host_key_unknown" || details.code === "host_key_changed") &&
      details.fingerprint
    ) {
      notice = null;
      hostKeyRequest = {
        profile,
        favorite,
        fingerprint: details.fingerprint,
        changed: details.code === "host_key_changed"
      };
      return true;
    }
    return false;
  }

  async function trustHostKey() {
    const request = hostKeyRequest;
    hostKeyRequest = null;
    if (!request) {
      return;
    }
    try {
      await ipc.trustHostKey(request.profile.id, request.fingerprint);
      if (request.favorite) {
        await connectServerFavorite(request.favorite);
      } else {
        await connectNow(request.profile);
      }
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function disconnect(connection: ConnectionView) {
    try {
      await ipc.disconnect(connection.connectionId);
      active = active.filter(
        (candidate) => candidate.connectionId !== connection.connectionId
      );
      if (selectedConnectionId === connection.connectionId) {
        selectedConnectionId = active[0]?.connectionId ?? null;
      }
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function chooseAnotherServer(connectionId: string) {
    const connection = active.find(
      (candidate) => candidate.connectionId === connectionId
    );
    if (connection) {
      await disconnect(connection);
    }
    selectedConnectionId = null;
  }

  async function confirmPlainFtp() {
    const profile = securityProfile;
    const favorite = securityFavorite;
    securityProfile = null;
    securityFavorite = null;
    if (favorite) {
      await connectServerFavorite(favorite, true);
    } else if (profile) {
      await requestConnect(profile, true);
    }
  }

  async function submitCredential(secret: string) {
    const request = credentialRequest;
    credentialRequest = null;
    if (request) {
      await connectNow(request.profile, secret);
    }
  }

  function detailsOf(error: unknown): DesktopError {
    if (error instanceof IpcError) {
      return error.details;
    }
    return {
      code: "internal",
      message: error instanceof Error ? error.message : String(error)
    };
  }

  function credentialMessage() {
    if (!credentialRequest) {
      return undefined;
    }
    if (credentialRequest.profile.authMethod === "sshPrivateKey") {
      return credentialRequest.code === "credential_rejected"
        ? "That SSH key passphrase was not accepted. Try again."
        : "This SSH key is protected by a passphrase. Enter it to connect.";
    }
    return credentialRequest.code === "credential_rejected"
      ? "The server rejected that credential. Try again."
      : undefined;
  }

  function openPreview(entry: FileEntryView, source: BrowserSource) {
    preview = { source, path: entry.path, name: entry.name };
  }

  async function refreshTransfers() {
    try {
      transfers = await ipc.transfersList();
      queue = await ipc.queueGet();
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function pauseTransfer(transfer: TransferView) {
    try {
      const updated = await ipc.transfersPause(transfer.id);
      replaceTransfer(updated);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function resumeTransfer(transfer: TransferView) {
    try {
      const updated = await ipc.transfersResume(transfer.id);
      replaceTransfer(updated);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function restartTransfer(transfer: TransferView) {
    try {
      replaceTransfer(await ipc.transfersRestart(transfer.id));
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function discardPartial(transfer: TransferView) {
    try {
      replaceTransfer(await ipc.transfersDiscardPartial(transfer.id));
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function cancelTransfer(transfer: TransferView) {
    try {
      const updated = await ipc.transfersCancel(transfer.id);
      replaceTransfer(updated);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  function replaceTransfer(updated: TransferView) {
    transfers = transfers.map((transfer) =>
      transfer.id === updated.id ? updated : transfer
    );
  }

  async function pauseQueue() {
    queue = await ipc.queuePause();
  }

  async function resumeQueue() {
    queue = await ipc.queueResume();
  }

  async function setConcurrency(limit: number) {
    queue = await ipc.queueSetConcurrency(limit);
  }

  async function setBandwidth(bytesPerSecond: number | null) {
    queue = await ipc.queueSetBandwidth(bytesPerSecond);
  }

  async function reorderTransfers(ids: string[]) {
    queue = await ipc.queueReorder(ids);
  }

  async function setPriority(transferId: string, priority: Priority) {
    queue = await ipc.queueSetPriority(transferId, priority);
  }

  async function cancelAll(confirmed: boolean) {
    if (!confirmed) {
      return;
    }
    queue = await ipc.queueCancelAll(true);
    await refreshTransfers();
  }

  async function confirmCancelAll() {
    if (
      await confirmAction("Cancel every transfer in the queue?", "Cancel all transfers")
    ) {
      await cancelAll(true);
    }
  }

  async function clearHistory() {
    try {
      await ipc.transfersClearHistory();
      await refreshTransfers();
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function dismissTransfer(transfer: TransferView) {
    await dismissTransferById(transfer.id);
  }

  async function dismissTransferById(transferId: string) {
    try {
      queue = await ipc.transfersDismiss(transferId);
      transfers = transfers.filter((candidate) => candidate.id !== transferId);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function loadFavorites(profileId: string) {
    try {
      favorites = await ipc.favoritesList(profileId);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function saveFavorite(label: string, path: string) {
    const profileId = selectedConnection?.profileId;
    if (!profileId) {
      return;
    }
    try {
      await ipc.favoritesCreate(profileId, path, label);
      favoritePath = null;
      await loadFavorites(profileId);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function openPlace(place: Place) {
    try {
      const resolved = await ipc.resolvePath("local", place.path);
      updateActiveTabLocalPath(resolved.path);
      if (resolved.notice) {
        notice = resolved.notice;
      }
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  function openFavorite(favorite: DirectoryFavorite) {
    const connection = active.find(
      (candidate) => candidate.profileId === favorite.connectionProfileId
    );
    if (connection) {
      selectedConnectionId = connection.connectionId;
    }
    updateActiveTabPath(favorite.path);
  }

  async function saveTabs() {
    try {
      await ipc.tabsSave(tabs);
    } catch {
      // Tab persistence is best-effort; browsing must never be blocked by it.
    }
  }

  function tabDefaults() {
    return {
      sortKey: preferences?.sortKey ?? "name",
      sortDirection: preferences?.sortDirection ?? "asc"
    } as const;
  }

  function ensureTab(connection: ConnectionView) {
    const existing = tabs.find((tab) => tab.connectionProfileId === connection.profileId);
    if (existing) {
      activeTabId = existing.id;
      return;
    }
    // A tab with no session yet takes on the new one instead of leaving an
    // orphan behind (FR-012).
    const freeTab =
      tabs.find((tab) => tab.id === activeTabId && tab.connectionProfileId === null) ??
      tabs.find((tab) => tab.connectionProfileId === null);
    if (freeTab) {
      tabs = tabs.map((tab) =>
        tab.id === freeTab.id
          ? { ...tab, connectionProfileId: connection.profileId, restored: false }
          : tab
      );
      activeTabId = freeTab.id;
      void saveTabs();
      return;
    }
    const tab = newTab(connection.profileId, ".", tabDefaults());
    tabs = [...tabs, tab];
    activeTabId = tab.id;
    void saveTabs();
  }

  function selectTab(tab: BrowsingSession) {
    activeTabId = tab.id;
    const connection = active.find(
      (candidate) => candidate.profileId === tab.connectionProfileId
    );
    selectedConnectionId = connection?.connectionId ?? null;
  }

  function closeTab(tab: BrowsingSession) {
    const result = closeTabInSet({ tabs, activeTabId }, tab.id, tabDefaults());
    if (!result.closed) {
      return;
    }
    closedTabs = [...closedTabs, result.closed];
    tabs = result.tabs;
    activeTabId = result.activeTabId;
    const next = result.tabs.find((candidate) => candidate.id === result.activeTabId);
    const connection = active.find(
      (candidate) => candidate.profileId === next?.connectionProfileId
    );
    selectedConnectionId = connection?.connectionId ?? null;
    void saveTabs();
  }

  function reopenTab(target?: BrowsingSession) {
    const tab = target ?? closedTabs[closedTabs.length - 1];
    if (!tab) {
      return;
    }
    closedTabs = closedTabs.filter((candidate) => candidate.id !== tab.id);
    tabs = [...tabs, tab];
    activeTabId = tab.id;
    void saveTabs();
  }

  async function retryTab(tab: BrowsingSession) {
    if (!tab.connectionProfileId) {
      return;
    }
    const profile = profiles.find(
      (candidate) => candidate.id === tab.connectionProfileId
    );
    if (profile) {
      await requestConnect(profile);
    }
  }

  function addTab() {
    const tab = newTab(selectedConnection?.profileId ?? null, ".", tabDefaults());
    tabs = [...tabs, tab];
    activeTabId = tab.id;
    void saveTabs();
  }

  function updateActiveTabPath(path: string) {
    if (!activeTab) {
      return;
    }
    const history = activeTab.history.slice(0, activeTab.historyIndex + 1);
    if (history[history.length - 1] !== path) {
      history.push(path);
    }
    tabs = tabs.map((tab) =>
      tab.id === activeTab.id
        ? {
            ...tab,
            currentPath: path,
            history,
            historyIndex: history.length - 1,
            restored: false
          }
        : tab
    );
    void saveTabs();
  }

  function updateActiveTabSelection(source: BrowserSource, paths: string[]) {
    if (!activeTab) {
      return;
    }
    tabs = tabs.map((tab) =>
      tab.id === activeTab.id
        ? source === "local"
          ? { ...tab, localSelectedItems: paths }
          : { ...tab, selectedItems: paths }
        : tab
    );
    void saveTabs();
  }

  function updateActiveTabLocalPath(path: string) {
    if (!activeTab) {
      return;
    }
    tabs = tabs.map((tab) =>
      tab.id === activeTab.id ? { ...tab, localPath: path } : tab
    );
    void saveTabs();
  }

  function updateActiveTabView(settings: {
    sortKey: "name" | "size" | "date" | "type";
    sortDirection: "asc" | "desc";
    showHidden: boolean;
    filter: string;
  }) {
    if (!activeTab) {
      return;
    }
    tabs = tabs.map((tab) =>
      tab.id === activeTab.id
        ? {
            ...tab,
            viewSettings: {
              sortKey: settings.sortKey,
              sortDirection: settings.sortDirection,
              showHidden: settings.showHidden,
              filter: settings.filter
            }
          }
        : tab
    );
    void saveTabs();
  }

  function tabLabel(tab: BrowsingSession) {
    const profile = profiles.find(
      (candidate) => candidate.id === tab.connectionProfileId
    );
    return profile?.displayName ?? tab.currentPath;
  }

  const PROTOCOL_LABEL: Record<Protocol, string> = {
    sftp: "SFTP",
    ftpsExplicit: "FTPS",
    ftpsImplicit: "FTPS",
    ftp: "FTP"
  };

  function tabIdentity(tab: BrowsingSession): string | null {
    const profile = profiles.find(
      (candidate) => candidate.id === tab.connectionProfileId
    );
    return profile ? PROTOCOL_LABEL[profile.protocol] : null;
  }

  /** The overlay the pane is waiting on, if any; feeds `verifying`. */
  const pendingPanePrompt = $derived(
    credentialRequest
      ? ("credential" as const)
      : hostKeyRequest
        ? ("host_key" as const)
        : securityFavorite || securityProfile
          ? ("plain_ftp" as const)
          : null
  );

  /** The right pane's presentation state, projected from the IPC layer. */
  const rightPaneState = $derived(
    projectRightPaneState({
      connection: selectedConnection,
      displayName: selectedConnectionLabel(),
      pendingPrompt: pendingPanePrompt,
      lastListingId: activeTab?.currentPath ?? null
    })
  );

  /** `disconnecting` and `restoring` never show remote content (FR-016). */
  const paneHidesRemote = $derived(
    rightPaneState.kind === "disconnecting" || rightPaneState.kind === "restoring"
  );

  const offlinePane = $derived.by(() => {
    const state = rightPaneState;
    if (state.kind !== "offline") {
      return null;
    }
    return {
      reason: state.reason.message,
      onreconnect: () => connectProfileById(state.profileId),
      onchoose: () => void chooseAnotherServer(state.connectionId)
    };
  });

  /**
   * Browsing state for both panes. The engine owns the behaviour, `PaneView`
   * owns a pane's markup, and this component stays an orchestrator (CT-2).
   */
  const panes = createPaneEngine(() => ({
    connectionId: paneHidesRemote ? null : (selectedConnection?.connectionId ?? null),
    profileId: selectedConnection?.profileId ?? null,
    remotePath: activeTab?.currentPath ?? null,
    remoteHistory: activeTab?.history,
    remoteHistoryIndex: activeTab?.historyIndex,
    localPath: activeTab?.localPath ?? ".",
    tabId: activeTab?.id ?? null,
    linked: linkPanes,
    localSelectedItems: activeTab?.localSelectedItems ?? [],
    remoteSelectedItems: activeTab?.selectedItems ?? [],
    defaultShowHidden:
      activeTab?.viewSettings.showHidden ?? preferences?.showHiddenFiles ?? false,
    defaultSortKey: activeTab?.viewSettings.sortKey ?? preferences?.sortKey ?? "name",
    defaultSortDirection:
      activeTab?.viewSettings.sortDirection ?? preferences?.sortDirection ?? "asc",
    defaultFilter: activeTab?.viewSettings.filter ?? "",
    refreshSignal: refreshTick,
    splitRatio: workspaceLayout.splitRatio,
    platform,
    onpreview: openPreview,
    oninspect: (entry, source) => (inspector = { source, path: entry.path }),
    ontransferstarted: refreshTransfers,
    onviewchange: updateActiveTabView,
    onremotepathchange: updateActiveTabPath,
    onlocalpathchange: updateActiveTabLocalPath,
    onselectionchange: updateActiveTabSelection,
    onsplitcommit: commitSplit
  }));

  const statusConnectionState = $derived(
    !selectedConnection
      ? ("disconnected" as const)
      : selectedConnection.state === "connected"
        ? ("connected" as const)
        : selectedConnection.state === "error"
          ? ("error" as const)
          : ("connecting" as const)
  );

  const selectedSecurity = $derived(
    selectedConnection ? securityForProtocol(selectedConnection.protocol) : null
  );

  const statusSecurityLabel = $derived(
    selectedConnection
      ? `${PROTOCOL_LABEL[selectedConnection.protocol]} · ${
          selectedSecurity?.plaintext ? "not encrypted" : "verified"
        }`
      : undefined
  );

  const activeTransfers = $derived(
    transfers.filter((transfer) => transfer.state === "active").length
  );
  const pendingTransfers = $derived(
    transfers.filter((transfer) => transfer.state === "pending").length
  );
  const totalSpeed = $derived(
    transfers.reduce(
      (total, transfer) =>
        total + (transfer.state === "active" ? (transfer.speedBytesPerSecond ?? 0) : 0),
      0
    )
  );

  const statusSummary = $derived(
    activeTransfers === 0
      ? undefined
      : `${activeTransfers} active${pendingTransfers > 0 ? `, ${pendingTransfers} queued` : ""}`
  );

  const statusThroughput = $derived(totalSpeed > 0 ? formatSpeed(totalSpeed) : undefined);

  const statusMessage = $derived(notice?.message ?? transferNotice ?? undefined);

  function selectedConnectionLabel() {
    const profile = profiles.find(
      (candidate) => candidate.id === selectedConnection?.profileId
    );
    return profile?.displayName ?? "";
  }

  function serverFavoriteInput(favorite: ServerFavoriteView): ServerFavoriteInput {
    return {
      displayName: favorite.displayName,
      groupLabel: favorite.groupLabel,
      protocol: favorite.protocol,
      host: favorite.host,
      port: favorite.port,
      username: favorite.username,
      authMethod: favorite.authMethod,
      timeoutSeconds: favorite.timeoutSeconds,
      sshKeyRef: favorite.sshKeyRef,
      pinned: favorite.pinned,
      localPath: favorite.localPath,
      remotePath: favorite.remotePath
    };
  }

  function favoriteSecretKind(favorite: ServerFavoriteView): "password" | "passphrase" {
    return favorite.authMethod === "sshPrivateKey" ? "passphrase" : "password";
  }

  function handleCredentialWarning(view: ServerFavoriteView) {
    if (view.credentialWarning) {
      serverCredentialBanner = {
        code: view.credentialWarning.code,
        favorite: view
      };
    } else {
      serverCredentialBanner = null;
    }
  }

  async function loadReusableForDialog() {
    try {
      serverFavoriteReusable = await loadReusableCredentials();
    } catch {
      serverFavoriteReusable = [];
    }
  }

  async function openServerFavoriteDraft(initial?: Partial<ServerFavoriteView>) {
    await loadReusableForDialog();
    serverFavoriteDraft = { initial };
  }

  async function openServerFavoriteEditor(favorite: ServerFavoriteView) {
    await loadReusableForDialog();
    serverFavoriteEditor = favorite;
  }

  async function saveActiveAsFavorite() {
    if (!selectedConnection) {
      return;
    }
    try {
      const prefilled = await prefillFavorite(
        selectedConnection.connectionId,
        activeTab?.localPath ?? null,
        activeTab?.currentPath ?? null
      );
      if (prefilled.favoriteId) {
        const existing = $serverFavorites.find(
          (favorite) => favorite.id === prefilled.favoriteId
        );
        if (existing) {
          await openServerFavoriteEditor(existing);
          return;
        }
      }
      await openServerFavoriteDraft(prefilled.initial);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  function credentialError(error: unknown): boolean {
    const code = detailsOf(error).code;
    return [
      "credential_missing",
      "credential_rejected",
      "credential_store_unavailable"
    ].includes(code);
  }

  async function createServerFavorite(
    profile: ServerFavoriteInput,
    policy: CredentialPolicy,
    secret?: string,
    credentialRefId?: string
  ) {
    try {
      const view = await ipc.serverFavoritesCreate(
        profile,
        policy,
        credentialRefId,
        secret
      );
      serverFavoriteDraft = null;
      handleCredentialWarning(view);
      await Promise.all([loadServerFavorites(), refresh()]);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function applyServerFavoriteUpdate(
    favorite: ServerFavoriteView,
    profile: ServerFavoriteInput,
    policy: CredentialPolicy,
    secret?: string,
    credentialRefId?: string
  ) {
    const view = await ipc.serverFavoritesUpdate(
      favorite.id,
      profile,
      policy,
      credentialRefId,
      secret
    );
    serverFavoriteEditor = null;
    handleCredentialWarning(view);
    await Promise.all([loadServerFavorites(), refresh()]);
  }

  async function saveServerFavoriteEdit(
    profile: ServerFavoriteInput,
    policy: CredentialPolicy,
    secret?: string,
    credentialRefId?: string
  ) {
    if (!serverFavoriteEditor) return;
    const favorite = serverFavoriteEditor;
    try {
      if (favorite.hasSavedCredential) {
        const impact = await ipc.credentialsImpact(favorite.id).catch(() => null);
        if (impact?.isShared) {
          credentialImpactRequest = {
            kind: "update",
            favorite,
            impact,
            profile,
            policy,
            secret,
            credentialRefId
          };
          return;
        }
      }
      await applyServerFavoriteUpdate(favorite, profile, policy, secret, credentialRefId);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function requestRemoveFavoriteCredential(favorite: ServerFavoriteView) {
    try {
      const impact = await ipc.credentialsImpact(favorite.id);
      credentialImpactRequest = { kind: "remove", favorite, impact };
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function confirmCredentialImpact() {
    const request = credentialImpactRequest;
    credentialImpactRequest = null;
    if (!request) {
      return;
    }
    try {
      if (request.kind === "update" && request.profile && request.policy) {
        await applyServerFavoriteUpdate(
          request.favorite,
          request.profile,
          request.policy,
          request.secret,
          request.credentialRefId
        );
      } else {
        await removeServerCredential(request.favorite.id, true);
        serverFavoriteEditor = null;
      }
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function connectServerFavorite(favorite: ServerFavoriteView, confirmed = false) {
    if (favorite.protocol === "ftp" && !confirmed) {
      securityFavorite = favorite;
      return;
    }
    try {
      const connection = await connectServerFavoriteStore(
        favorite.id,
        undefined,
        favoriteSecretKind(favorite)
      );
      active = [
        ...active.filter(
          (candidate) => candidate.connectionId !== connection.connectionId
        ),
        connection
      ];
      selectedConnectionId = connection.connectionId;
      ensureTab(connection);
      await tick();
      await restoreFavoritePaths(favorite, connection);
      await loadServerFavorites();
      void refreshHistory();
    } catch (error) {
      const details = detailsOf(error);
      const profile = profiles.find(
        (candidate) => candidate.id === favorite.connectionProfileId
      );
      if (profile && requestHostKeyTrust(details, profile, favorite)) {
        return;
      }
      if (credentialError(error)) {
        if (details.code === "credential_store_unavailable") {
          serverCredentialBanner = { code: details.code, favorite };
        }
        serverCredentialRequest = { favorite, code: details.code };
      } else {
        notice = details;
      }
    }
  }

  async function restoreFavoritePaths(
    favorite: ServerFavoriteView,
    connection: ConnectionView
  ) {
    const notices: string[] = [];
    if (favorite.localPath) {
      try {
        const resolved = await ipc.resolvePath("local", favorite.localPath);
        updateActiveTabLocalPath(resolved.path);
        if (resolved.notice) {
          notices.push(resolved.notice.message);
        }
      } catch {
        notices.push("The saved local folder could not be opened.");
      }
    }
    if (favorite.remotePath) {
      try {
        const resolved = await ipc.resolvePath(
          "remote",
          favorite.remotePath,
          connection.connectionId
        );
        updateActiveTabPath(resolved.path);
        if (resolved.notice) {
          notices.push(resolved.notice.message);
        }
      } catch {
        notices.push("The saved remote folder could not be opened.");
      }
    }
    if (notices.length > 0) {
      transferNotice = notices[0];
    }
  }

  async function submitServerCredential(secret: string, save: boolean) {
    const request = serverCredentialRequest;
    serverCredentialRequest = null;
    if (!request) {
      return;
    }
    try {
      if (save) {
        const view = await ipc.serverFavoritesUpdate(
          request.favorite.id,
          serverFavoriteInput(request.favorite),
          "save",
          undefined,
          secret
        );
        handleCredentialWarning(view);
        await loadServerFavorites();
      }
      const connection = await connectServerFavoriteStore(
        request.favorite.id,
        secret,
        favoriteSecretKind(request.favorite)
      );
      active = [
        ...active.filter(
          (candidate) => candidate.connectionId !== connection.connectionId
        ),
        connection
      ];
      selectedConnectionId = connection.connectionId;
      ensureTab(connection);
      await tick();
      await restoreFavoritePaths(request.favorite, connection);
      await loadServerFavorites();
      void refreshHistory();
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function pinServerFavorite(favorite: ServerFavoriteView, pinned: boolean) {
    try {
      await setServerFavoritePinned(favorite.id, pinned);
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function deleteServerFavorite(favorite: ServerFavoriteView) {
    try {
      const result = await ipc.serverFavoritesDelete(favorite.id);
      await Promise.all([loadServerFavorites(), refresh()]);
      if (result.orphanedCredentialRefId) {
        deleteCredentialRequest = {
          credentialRefId: result.orphanedCredentialRefId,
          favoriteName: favorite.displayName
        };
      }
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function resolveOrphanedCredential(deleteIt: boolean) {
    const request = deleteCredentialRequest;
    deleteCredentialRequest = null;
    if (!request) {
      return;
    }
    try {
      if (deleteIt) {
        await ipc.credentialsDelete(request.credentialRefId, true);
      }
      await loadServerFavorites();
    } catch (error) {
      notice = detailsOf(error);
    }
  }

  async function testServerFavorite(
    profile: Parameters<typeof ipc.serverFavoritesTestConnection>[0],
    secret?: string
  ) {
    try {
      return await ipc.serverFavoritesTestConnection(profile, secret);
    } catch (error) {
      return { ok: false, error: detailsOf(error) };
    }
  }
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

{#snippet titlebarSlot()}
  <Titlebar
    title="Thriftp"
    state={statusConnectionState}
    statusLabel={selectedConnectionLabel() || "Not connected"}
  >
    {#snippet actions()}
      <button type="button" onclick={() => (preferencesOpen = true)}>Preferences</button>
      <button type="button" onclick={() => void openServerFavoriteDraft()}>
        New favorite
      </button>
      <button type="button" onclick={() => (editor = { profile: null })}>
        New connection
      </button>
    {/snippet}
  </Titlebar>
{/snippet}

{#snippet tabsSlot()}
  <TabBar
    {tabs}
    activeId={activeTab?.id ?? null}
    labelFor={tabLabel}
    identityFor={tabIdentity}
    onselect={selectTab}
    onclose={closeTab}
    onadd={addTab}
    connectedProfileIds={active.map((connection) => connection.profileId)}
    onretry={retryTab}
    onreopen={reopenTab}
    canReopen={closedTabs.length > 0}
  />
  <RecoveryPanel
    {transfers}
    onresume={resumeTransfer}
    onrestart={restartTransfer}
    oncancel={cancelTransfer}
    ondiscard={discardPartial}
  />
{/snippet}

{#snippet toolbarSlot()}
  {#if active.length > 0}
    <div class="connection-picker">
      <label>
        Remote session
        <select bind:value={selectedConnectionId} aria-label="Active connection">
          {#each active as connection (connection.connectionId)}
            {@const profile = profiles.find(
              (candidate) => candidate.id === connection.profileId
            )}
            <option value={connection.connectionId}>
              {profile?.displayName ?? connection.profileId} · {connection.state}
            </option>
          {/each}
        </select>
      </label>
      <button type="button" onclick={() => void saveActiveAsFavorite()}>
        Save as favorite
      </button>
    </div>
  {/if}
{/snippet}

{#snippet bannerSlot()}
  {#if serverCredentialBanner}
    <CredentialUnavailableBanner
      code={serverCredentialBanner.code}
      onretry={() => void loadServerFavorites()}
      onrepair={() => {
        if (serverCredentialBanner?.favorite) {
          void openServerFavoriteEditor(serverCredentialBanner.favorite);
        }
        serverCredentialBanner = null;
      }}
    />
  {/if}
  {#if notice}
    <div class="error" role="alert">
      <span>{notice.message}</span>
      <button type="button" onclick={() => (notice = null)}>Dismiss</button>
    </div>
  {/if}
  {#if transferNotice}
    <div class="transfer-notice" role="status">
      <span>{transferNotice}</span>
      <button type="button" onclick={() => (transferNotice = null)}>Dismiss</button>
    </div>
  {/if}
{/snippet}

{#snippet panesSlot()}
  {#snippet remoteFallback()}
    <ConnectView
      favorites={$serverFavorites}
      directoryFavorites={reachableDirectoryFavorites}
      history={$connectionHistory}
      sessions={reattachableSessions}
      query={connectQuery}
      selectedTargetId={selectedConnection?.profileId ?? undefined}
      onconnect={connectServerFavorite}
      onsession={(session) => reattachSession(session.connectionId)}
      onrecent={connectHistoryEntry}
      ondirectoryfavorite={(favorite) => connectProfileById(favorite.connectionProfileId)}
      onedit={(favorite) => void openServerFavoriteEditor(favorite)}
      ondelete={deleteServerFavorite}
      onpin={pinServerFavorite}
      oncreate={() => (editor = { profile: null })}
      onclearhistory={clearConnectionHistory}
      onnavigate={(target) => (editor = { profile: null, prefill: target })}
    />
  {/snippet}
  <PaneWorkspace
    engine={panes}
    connectionId={paneHidesRemote ? null : (selectedConnection?.connectionId ?? null)}
    connectionLabel={selectedConnectionLabel()}
    protocol={selectedConnection?.protocol ?? null}
    transportWarning={selectedConnection?.transportWarning?.message ?? null}
    offline={offlinePane}
    linked={linkPanes}
    onlink={() => (linkPanes = !linkPanes)}
    ondisconnect={() => {
      if (selectedConnection) {
        void disconnect(selectedConnection);
      }
    }}
    fallback={remoteFallback}
    {dockOpen}
    dockCount={activeTransfers + pendingTransfers}
    ondock={() => (dockOpen = !dockOpen)}
    places={panePlaces}
    directoryFavorites={favorites}
    favoritesAvailable={Boolean(selectedConnection)}
    favoritesReason="Connect to a server to open its directory favorites."
    onplace={(place) => void openPlace(place)}
    onfavorite={openFavorite}
  />
{/snippet}

{#snippet dockSlot()}
  <TransferDock
    {transfers}
    {queue}
    stats={connectionStats}
    onpausequeue={pauseQueue}
    onresumequeue={resumeQueue}
    onclearhistory={clearHistory}
    oncancelall={confirmCancelAll}
    onsetconcurrency={setConcurrency}
    onsetbandwidth={setBandwidth}
    onreorder={reorderTransfers}
    onpriority={(transfer, priority) => setPriority(transfer.id, priority)}
    onpause={pauseTransfer}
    onresume={resumeTransfer}
    oncancel={cancelTransfer}
    onrestart={restartTransfer}
    ondiscard={discardPartial}
    ondismiss={dismissTransfer}
    oncollapse={() => (dockOpen = false)}
  />
{/snippet}

{#snippet statusbarSlot()}
  <StatusBar
    connectionState={statusConnectionState}
    securityPlaintext={selectedSecurity?.plaintext ?? false}
    connectionLabel={selectedConnectionLabel()}
    securityLabel={statusSecurityLabel}
    message={statusMessage}
    summary={statusSummary}
    throughput={statusThroughput}
  />
{/snippet}

<AppShell
  titlebar={titlebarSlot}
  tabs={tabsSlot}
  toolbar={toolbarSlot}
  banner={bannerSlot}
  panes={panesSlot}
  dock={dockSlot}
  statusbar={statusbarSlot}
  {dockOpen}
/>

{#if automationOpen}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    use:focusTrap
    aria-label="MCP automation controls"
    onmousedown={(event) => {
      if (event.target === event.currentTarget) {
        automationOpen = false;
      }
    }}
  >
    <div class="automation-panel">
      <div class="automation-head">
        <h2>MCP automation</h2>
        <button type="button" onclick={() => (automationOpen = false)}>Close</button>
      </div>
      <AutomationPanel
        status={$automationStatus}
        onenable={(mode) => void enableAutomation(mode)}
        ondisable={() => void disableAutomation()}
        onapprove={(input) => void approveClient(input)}
        ondeny={(requestId) => void denyClient(requestId)}
        onrevoke={(fingerprint) => void revokeClient(fingerprint)}
        ondisconnect={(fingerprint) => void disconnectClient(fingerprint)}
      />
    </div>
  </div>
{/if}

{#if paletteOpen}
  <CommandPalette
    entries={paletteEntries}
    recent={$connectionHistory}
    onrun={(entry) => void runPaletteEntry(entry)}
    onclose={() => (paletteOpen = false)}
  />
{/if}

{#if editor}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Connection editor"
  >
    <ConnectionEditor
      profile={editor.profile}
      prefill={editor.prefill ?? null}
      onsave={saveProfile}
      oncancel={() => (editor = null)}
    />
  </div>
{/if}

{#if credentialRequest}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Credentials required"
  >
    <CredentialPrompt
      profileName={credentialRequest.profile.displayName}
      message={credentialMessage()}
      secretKind={credentialRequest.profile.authMethod === "sshPrivateKey"
        ? "passphrase"
        : "password"}
      onsubmit={submitCredential}
      oncancel={() => (credentialRequest = null)}
    />
  </div>
{/if}

{#if inspector}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="File information"
  >
    <Inspector
      source={inspector.source}
      connectionId={selectedConnection?.connectionId ?? null}
      path={inspector.path}
      onclose={() => (inspector = null)}
    />
  </div>
{/if}

{#if serverFavoriteEditor}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Edit server favorite"
  >
    <EditFavoriteDialog
      favorite={serverFavoriteEditor}
      reusable={serverFavoriteReusable}
      onsave={saveServerFavoriteEdit}
      ontest={testServerFavorite}
      onremovecredential={() => {
        if (serverFavoriteEditor) {
          void requestRemoveFavoriteCredential(serverFavoriteEditor);
        }
      }}
      oncancel={() => (serverFavoriteEditor = null)}
    />
  </div>
{/if}

{#if serverFavoriteDraft}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Save server favorite"
  >
    <SaveFavoriteDialog
      initial={serverFavoriteDraft.initial}
      reusable={serverFavoriteReusable}
      onsave={createServerFavorite}
      oncancel={() => (serverFavoriteDraft = null)}
    />
  </div>
{/if}

{#if credentialImpactRequest}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Credential impact"
  >
    <CredentialImpactDialog
      impact={credentialImpactRequest.impact}
      action={credentialImpactRequest.kind === "remove" ? "remove" : "update"}
      onconfirm={() => void confirmCredentialImpact()}
      oncancel={() => (credentialImpactRequest = null)}
    />
  </div>
{/if}

{#if deleteCredentialRequest}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Credential deletion"
  >
    <DeleteCredentialDialog
      onkeep={() => void resolveOrphanedCredential(false)}
      ondelete={() => void resolveOrphanedCredential(true)}
      oncancel={() => (deleteCredentialRequest = null)}
    />
  </div>
{/if}

{#if serverCredentialRequest}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Server favorite credential required"
  >
    <CredentialPromptDialog
      code={serverCredentialRequest.code}
      favoriteName={serverCredentialRequest.favorite.displayName}
      secretKind={favoriteSecretKind(serverCredentialRequest.favorite)}
      onsubmit={submitServerCredential}
      oncancel={() => (serverCredentialRequest = null)}
    />
  </div>
{/if}

{#if favoritePath}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Save directory favorite"
  >
    <SaveDirectoryFavoriteDialog
      path={favoritePath}
      onsave={saveFavorite}
      oncancel={() => (favoritePath = null)}
    />
  </div>
{/if}

{#if preview}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="File preview"
  >
    <InternalPreview
      source={preview.source}
      connectionId={selectedConnection?.connectionId ?? null}
      path={preview.path}
      name={preview.name}
      onclose={() => (preview = null)}
    />
  </div>
{/if}

{#if quitPrompt}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Transfers in progress"
  >
    <div class="quit-dialog">
      <h2>Transfers are still running</h2>
      <p>
        Wait for active transfers to finish, or cancel them before quitting. Thriftp does
        not quit silently while transfers remain.
      </p>
      <div class="actions">
        <button type="button" onclick={waitForTransfers}>Wait for completion</button>
        <button type="button" class="danger" onclick={quitAfterCancelling}>
          Cancel transfers and quit
        </button>
        <button type="button" onclick={() => (quitPrompt = false)}>Stay</button>
      </div>
    </div>
  </div>
{/if}

{#if preferencesOpen && preferences}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Preferences"
  >
    <form
      class="preferences"
      onsubmit={(event) => {
        event.preventDefault();
        void savePreferences(preferences);
      }}
    >
      <h2>Preferences</h2>
      <label>
        Theme
        <select bind:value={preferences.theme}>
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label class="inline">
        <input type="checkbox" bind:checked={preferences.restoreTabs} />
        Restore open tabs on launch
      </label>
      <label class="inline">
        <input type="checkbox" bind:checked={preferences.showHiddenFiles} />
        Show hidden files by default
      </label>
      <label>
        Default concurrency
        <input
          type="number"
          min="1"
          max="16"
          bind:value={preferences.defaultConcurrency}
        />
      </label>
      <label>
        Preview mode
        <select bind:value={preferences.previewMode}>
          <option value="auto">Automatic</option>
          <option value="native">Native when available</option>
          <option value="internal">Internal</option>
        </select>
      </label>
      <div class="actions">
        <button type="button" onclick={() => (preferencesOpen = false)}>Cancel</button>
        <button type="submit">Save</button>
      </div>
    </form>
  </div>
{/if}

{#if securityProfile || securityFavorite}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Unencrypted FTP warning"
  >
    <SecurityPrompt
      title="Unencrypted FTP connection"
      message="Plain FTP does not encrypt your credentials or file data. Continue only if you trust this network and server."
      confirmLabel="Connect anyway"
      onconfirm={confirmPlainFtp}
      oncancel={() => {
        securityProfile = null;
        securityFavorite = null;
      }}
    />
  </div>
{/if}

{#if hostKeyRequest}
  <div
    class="modal"
    role="dialog"
    aria-modal="true"
    use:focusTrap
    aria-label="Verify SSH host key"
  >
    <HostKeyPrompt
      profileName={hostKeyRequest.profile.displayName}
      host={hostKeyRequest.profile.host}
      port={hostKeyRequest.profile.port}
      fingerprint={hostKeyRequest.fingerprint}
      changed={hostKeyRequest.changed}
      ontrust={() => void trustHostKey()}
      oncancel={() => (hostKeyRequest = null)}
    />
  </div>
{/if}

<style>
  .preferences {
    display: grid;
    gap: 0.65rem;
    min-width: 22rem;
  }
  .preferences h2 {
    margin: 0;
    font-size: 1rem;
  }
  .preferences label {
    display: grid;
    gap: 0.25rem;
    font-size: 0.85rem;
  }
  .preferences label.inline {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .preferences .actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }
  .automation-panel {
    display: grid;
    gap: 0.5rem;
    min-width: 24rem;
    max-width: min(48rem, 90vw);
    max-height: 85vh;
    overflow: auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 0.75rem;
  }
  .automation-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .automation-head h2 {
    margin: 0;
    font-size: 1rem;
  }
  .connection-picker {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--border);
    font-size: 0.8rem;
  }
  .connection-picker label {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }
  .transfer-notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.45rem 1rem;
    background: var(--success-bg);
    color: var(--success-text);
    font-size: 0.85rem;
  }
  .error {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin: 0;
    padding: 0.5rem 1rem;
    background: var(--surface-muted);
    color: var(--danger-text);
  }
  .modal {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .modal > :global(*) {
    background: Canvas;
    border-radius: 0.5rem;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.2);
    padding: 1rem;
  }
  .quit-dialog {
    display: grid;
    gap: 0.75rem;
    max-width: 34rem;
  }
  .quit-dialog h2 {
    margin: 0;
    font-size: 1rem;
  }
  .quit-dialog p {
    margin: 0;
    font-size: 0.85rem;
  }
  .quit-dialog .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem;
  }
  .quit-dialog .danger {
    color: var(--danger-text);
  }
</style>
