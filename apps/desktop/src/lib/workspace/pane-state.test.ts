import { describe, expect, it } from "vitest";
import {
  projectRightPaneState,
  remoteContentReadOnly,
  type RightPaneState
} from "./pane-state";
import type { ConnectionView, DesktopError } from "../ipc/types";

function connection(overrides: Partial<ConnectionView> = {}): ConnectionView {
  return {
    connectionId: "conn-1",
    profileId: "profile-1",
    protocol: "sftp",
    state: "connected",
    startedAt: "2026-11-05T00:00:00Z",
    ...overrides
  };
}

const hostLost: DesktopError = {
  code: "host_lost",
  message: "The connection was closed."
};

describe("projectRightPaneState", () => {
  it("projects disconnected when no session is bound", () => {
    const state = projectRightPaneState({
      connection: null,
      selectedTargetId: "profile-1"
    });
    expect(state).toEqual({
      kind: "disconnected",
      lastError: undefined,
      selectedTargetId: "profile-1"
    });
  });

  it("projects restoring while launch restoration is in flight, even with a connecting session", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "connecting" }),
      restoring: true
    });
    expect(state.kind).toBe("restoring");
  });

  it("projects connecting with the profile's display name", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "connecting" }),
      displayName: "Production"
    });
    expect(state).toEqual({
      kind: "connecting",
      profileId: "profile-1",
      displayName: "Production",
      protocol: "sftp",
      startedAt: "2026-11-05T00:00:00Z"
    });
  });

  it("projects verifying when an overlay is pending during connecting", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "connecting" }),
      pendingPrompt: "credential"
    });
    expect(state).toEqual({
      kind: "verifying",
      profileId: "profile-1",
      prompt: "credential"
    });
  });

  it("gives verifying precedence over connected", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "connected" }),
      pendingPrompt: "plain_ftp"
    });
    expect(state.kind).toBe("verifying");
  });

  it("does not let verifying mask an explicit disconnect", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "disconnecting" }),
      pendingPrompt: "credential"
    });
    expect(state.kind).toBe("disconnecting");
  });

  it("projects connected with the transport warning and a security summary", () => {
    const state = projectRightPaneState({
      connection: connection({
        protocol: "ftp",
        transportWarning: { code: "plain_ftp", message: "Unencrypted session." }
      })
    });
    expect(state).toMatchObject({
      kind: "connected",
      connectionId: "conn-1",
      protocol: "ftp",
      transportWarning: { code: "plain_ftp" },
      security: { protocol: "ftp", plaintext: true, verified: false }
    });
  });

  it("projects offline only for the host_lost code", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "error", error: hostLost }),
      lastListingId: "listing-7"
    });
    expect(state).toEqual({
      kind: "offline",
      connectionId: "conn-1",
      profileId: "profile-1",
      reason: hostLost,
      lastListingId: "listing-7"
    });
  });

  it("never derives offline from message text", () => {
    const state = projectRightPaneState({
      connection: connection({
        state: "error",
        error: { code: "network", message: "The host was lost" }
      }),
      lastListingId: "listing-7"
    });
    expect(state.kind).toBe("disconnected");
  });

  it.each(["network", "timeout", "host_unavailable", "permission_denied", "auth_failed"])(
    "keeps the pane disconnected with the error for code %s",
    (code) => {
      const error = { code, message: "Something went wrong." };
      const state = projectRightPaneState({
        connection: connection({ state: "error", error })
      });
      expect(state).toEqual({
        kind: "disconnected",
        lastError: error,
        selectedTargetId: undefined
      });
    }
  );

  it("projects disconnecting before any other state", () => {
    const state = projectRightPaneState({
      connection: connection({ state: "disconnecting" })
    });
    expect(state).toEqual({ kind: "disconnecting", connectionId: "conn-1" });
  });

  it("marks remote content read-only while offline or disconnecting", () => {
    const states: RightPaneState[] = [
      {
        kind: "offline",
        connectionId: "conn-1",
        profileId: "profile-1",
        reason: hostLost,
        lastListingId: null
      },
      { kind: "disconnecting", connectionId: "conn-1" }
    ];
    for (const state of states) {
      expect(remoteContentReadOnly(state)).toBe(true);
    }
    expect(remoteContentReadOnly({ kind: "disconnected" })).toBe(false);
    expect(
      remoteContentReadOnly({
        kind: "connected",
        connectionId: "conn-1",
        profileId: "profile-1",
        protocol: "sftp",
        security: { protocol: "sftp", plaintext: false, verified: true }
      })
    ).toBe(false);
  });
});
