import type {
  ConnectionView,
  DesktopError,
  Protocol,
  TransportWarning
} from "../ipc/types";
import type { SecurityState } from "../connect/security";
import { securityForProtocol } from "../connect/security";

/** Which overlay a `verifying` pane is waiting on. */
export type PendingPrompt = "credential" | "host_key" | "certificate" | "plain_ftp";

/**
 * The right pane's presentation state. This is a projection, not a stored
 * value: it is recomputed from the IPC layer's `ConnectionView` plus the
 * pending overlay, so it can never drift from what the core reported.
 */
export type RightPaneState =
  | { kind: "disconnected"; lastError?: DesktopError; selectedTargetId?: string }
  | {
      kind: "connecting";
      profileId: string;
      displayName: string;
      protocol: Protocol;
      startedAt: string;
    }
  | { kind: "verifying"; profileId: string; prompt: PendingPrompt }
  | {
      kind: "connected";
      connectionId: string;
      profileId: string;
      protocol: Protocol;
      transportWarning?: TransportWarning;
      security: SecurityState;
    }
  | {
      kind: "offline";
      connectionId: string;
      profileId: string;
      reason: DesktopError;
      lastListingId: string | null;
    }
  | { kind: "disconnecting"; connectionId: string }
  | { kind: "restoring" };

export type RightPaneStateInput = {
  /** The session currently bound to the active tab, if any. */
  connection: ConnectionView | null;
  /** Display name of the bound profile, for the `connecting` payload. */
  displayName?: string;
  /** True while launch-time tab restoration is still in flight. */
  restoring?: boolean;
  /** The overlay, if one is open for this pane. */
  pendingPrompt?: PendingPrompt | null;
  /** The listing the pane is currently showing, kept for the offline body. */
  lastListingId?: string | null;
  /** Remembered target for the connect view's empty state. */
  selectedTargetId?: string;
};

/**
 * Only a transport loss makes the session unusable. Every other error code
 * (`network`, `timeout`, `host_unavailable`, `permission_denied`, `auth_failed`)
 * leaves the pane connected and surfaces an ordinary message.
 */
export function isTransportLoss(error: DesktopError | undefined): boolean {
  return error?.code === "host_lost";
}

export function projectRightPaneState(input: RightPaneStateInput): RightPaneState {
  const { connection, pendingPrompt } = input;

  // Restoration is presentation-only and terminal: it never opens a session,
  // and it settles in `disconnected` or `offline`, never `connecting`.
  if (input.restoring) {
    return { kind: "restoring" };
  }

  if (!connection) {
    return {
      kind: "disconnected",
      lastError: undefined,
      selectedTargetId: input.selectedTargetId
    };
  }

  if (connection.state === "disconnecting") {
    return { kind: "disconnecting", connectionId: connection.connectionId };
  }

  // A pending confirmation belongs to the session being established; it wins
  // over `connected` because the session is not usable until it is answered.
  if (pendingPrompt) {
    return {
      kind: "verifying",
      profileId: connection.profileId,
      prompt: pendingPrompt
    };
  }

  switch (connection.state) {
    case "connecting":
      return {
        kind: "connecting",
        profileId: connection.profileId,
        displayName: input.displayName ?? connection.profileId,
        protocol: connection.protocol,
        startedAt: connection.startedAt
      };
    case "connected":
      return {
        kind: "connected",
        connectionId: connection.connectionId,
        profileId: connection.profileId,
        protocol: connection.protocol,
        transportWarning: connection.transportWarning,
        security: securityForProtocol(connection.protocol)
      };
    case "error":
      if (isTransportLoss(connection.error)) {
        return {
          kind: "offline",
          connectionId: connection.connectionId,
          profileId: connection.profileId,
          reason: connection.error!,
          lastListingId: input.lastListingId ?? null
        };
      }
      return {
        kind: "disconnected",
        lastError: connection.error,
        selectedTargetId: input.selectedTargetId
      };
    default:
      return {
        kind: "disconnected",
        selectedTargetId: input.selectedTargetId
      };
  }
}

/** True when the pane must not accept input on the remote listing. */
export function remoteContentReadOnly(state: RightPaneState): boolean {
  return state.kind === "offline" || state.kind === "disconnecting";
}
