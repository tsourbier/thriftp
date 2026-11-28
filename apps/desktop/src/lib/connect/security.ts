import type { Protocol } from "../ipc/types";

/**
 * What the chrome can say about a session's transport without inspecting
 * secrets. `plaintext` drives the plain-FTP warning; `verified` drives the
 * shield.
 */
export type SecurityState = {
  protocol: "ftp" | "ftps" | "sftp";
  plaintext: boolean;
  verified: boolean;
};

export function securityForProtocol(protocol: Protocol): SecurityState {
  if (protocol === "ftp") {
    return { protocol: "ftp", plaintext: true, verified: false };
  }
  return {
    protocol: protocol === "sftp" ? "sftp" : "ftps",
    plaintext: false,
    verified: true
  };
}

/** Label used wherever the state must be understandable without colour. */
export function securityLabel(state: SecurityState): string {
  if (state.plaintext) {
    return "Unencrypted";
  }
  return state.verified ? "Verified" : "Unverified";
}
