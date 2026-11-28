import { describe, expect, it } from "vitest";
import {
  projectRightPaneState,
  remoteContentReadOnly,
  type RightPaneState,
  type RightPaneStateInput
} from "../../lib/workspace/pane-state";
import type { ConnectionView, DesktopError } from "../../lib/ipc/types";

function connection(overrides: Partial<ConnectionView> = {}): ConnectionView {
  return {
    connectionId: "connection-1",
    profileId: "profile-1",
    protocol: "sftp",
    state: "connected",
    startedAt: "2026-01-01T00:00:00Z",
    ...overrides
  };
}

function error(code: string): DesktopError {
  return { code, message: `${code} happened` };
}

function project(input: RightPaneStateInput): RightPaneState {
  return projectRightPaneState(input);
}

/** The seven states of contracts/pane-state-machine.md, all reachable. */
describe("pane state machine — states", () => {
  it("reaches all seven states from an input", () => {
    const kinds = [
      project({ connection: null, restoring: true }),
      project({ connection: null }),
      project({ connection: connection({ state: "connecting" }) }),
      project({
        connection: connection({ state: "connecting" }),
        pendingPrompt: "host_key"
      }),
      project({ connection: connection() }),
      project({
        connection: connection({ state: "error", error: error("host_lost") })
      }),
      project({ connection: connection({ state: "disconnecting" }) })
    ].map((state) => state.kind);

    expect(kinds).toEqual([
      "restoring",
      "disconnected",
      "connecting",
      "verifying",
      "connected",
      "offline",
      "disconnecting"
    ]);
  });
});

describe("pane state machine — allowed transitions", () => {
  it("settles restoring in disconnected, never connecting", () => {
    const restoring = project({ connection: null, restoring: true });
    expect(restoring.kind).toBe("restoring");

    const settled = project({ connection: null, restoring: false });
    expect(settled.kind).toBe("disconnected");
  });

  it("goes disconnected → connecting → verifying → connected", () => {
    expect(project({ connection: null }).kind).toBe("disconnected");

    const connecting = connection({ state: "connecting" });
    expect(project({ connection: connecting }).kind).toBe("connecting");

    expect(project({ connection: connecting, pendingPrompt: "credential" }).kind).toBe(
      "verifying"
    );

    // Approving the prompt clears it while the session is still connecting.
    expect(project({ connection: connecting, pendingPrompt: null }).kind).toBe(
      "connecting"
    );
    expect(project({ connection: connection() }).kind).toBe("connected");
  });

  it("goes connected → offline for a transport loss", () => {
    expect(
      project({
        connection: connection({ state: "error", error: error("host_lost") }),
        lastListingId: "/srv/www"
      })
    ).toMatchObject({ kind: "offline", lastListingId: "/srv/www" });
  });

  it("goes connected → disconnecting → disconnected", () => {
    expect(project({ connection: connection({ state: "disconnecting" }) }).kind).toBe(
      "disconnecting"
    );
    expect(project({ connection: null }).kind).toBe("disconnected");
  });

  it("returns to connecting from offline on reconnect", () => {
    const offline = project({
      connection: connection({ state: "error", error: error("host_lost") })
    });
    expect(offline.kind).toBe("offline");

    // Reconnect is a fresh session, so the pane passes through connecting.
    const reconnecting = project({
      connection: connection({ state: "connecting" })
    });
    expect(reconnecting.kind).toBe("connecting");
    expect(project({ connection: connection() }).kind).toBe("connected");
  });
});

describe("pane state machine — prohibited transitions", () => {
  it("never leaves restoring for connecting at launch", () => {
    const state = project({
      connection: connection({ state: "connecting" }),
      restoring: true
    });
    expect(state.kind).toBe("restoring");
  });

  it.each(["network", "timeout", "host_unavailable", "permission_denied", "auth_failed"])(
    "never enters offline for the %s error code",
    (code) => {
      const state = project({
        connection: connection({ state: "error", error: error(code) })
      });
      expect(state.kind).not.toBe("offline");
    }
  );

  it("never reports offline from the error message alone", () => {
    const state = project({
      connection: connection({
        state: "error",
        error: { code: "network", message: "The host was lost" }
      })
    });
    expect(state.kind).toBe("disconnected");
  });

  it("never jumps from connected straight to disconnected while disconnecting", () => {
    const state = project({ connection: connection({ state: "disconnecting" }) });
    expect(state.kind).toBe("disconnecting");
    expect(remoteContentReadOnly(state)).toBe(true);
  });

  it("never leaves disconnecting for connected or offline", () => {
    const state = project({
      connection: connection({ state: "disconnecting", error: error("host_lost") })
    });
    expect(state.kind).toBe("disconnecting");
  });

  it("never reaches connected from offline without a fresh connecting cycle", () => {
    const offline = {
      connection: connection({ state: "error", error: error("host_lost") })
    };
    const sequence = [
      project(offline),
      project({ connection: connection({ state: "connecting" }) }),
      project({ connection: connection() })
    ].map((state) => state.kind);

    expect(sequence).toEqual(["offline", "connecting", "connected"]);
  });
});

describe("pane state machine — invariants", () => {
  it("never exposes a connection on disconnected", () => {
    const state = project({ connection: null });
    expect(state.kind).toBe("disconnected");
    expect(state).not.toHaveProperty("connectionId");
  });

  it("keeps the last selected target and error across a failed attempt", () => {
    const state = project({
      connection: connection({
        state: "error",
        error: { code: "auth_failed", message: "Authentication failed" }
      }),
      selectedTargetId: "profile-1"
    });

    expect(state.kind).toBe("disconnected");
    if (state.kind !== "disconnected") {
      throw new Error("unreachable");
    }
    expect(state.selectedTargetId).toBe("profile-1");
    expect(state.lastError?.message).toBe("Authentication failed");
  });

  it("always renders exactly one body during a tab switch", () => {
    const tabs = [
      connection(),
      connection({ connectionId: "connection-2", profileId: "profile-2" }),
      connection({ state: "connecting", profileId: "profile-3" }),
      connection({ state: "error", error: error("host_lost") }),
      connection({ state: "disconnecting" }),
      null
    ];

    for (const tab of tabs) {
      const state = project({ connection: tab });
      expect(typeof state.kind).toBe("string");
      expect(state.kind).not.toBe("");
    }
  });

  it("keeps the last listing read-only while offline", () => {
    const state = project({
      connection: connection({ state: "error", error: error("host_lost") }),
      lastListingId: "/srv/www"
    });
    expect(remoteContentReadOnly(state)).toBe(true);
    expect(state.kind === "offline" && state.lastListingId).toBe("/srv/www");
  });
});
