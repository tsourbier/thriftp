import type { Protocol, ServerFavoriteView } from "../ipc/types";

/** What the user typed, split into the parts a saved profile can match. */
export type ParsedTarget = {
  user: string | null;
  host: string;
  port: number | null;
  protocol: Protocol | null;
};

export type ComposerMatch =
  | { kind: "none" }
  | { kind: "unique"; profileId: string }
  | { kind: "ambiguous"; profileIds: string[] }
  | { kind: "unknown"; parsed: ParsedTarget }
  | { kind: "invalid"; reason: string };

const PROTOCOLS: Record<string, Protocol> = {
  ftp: "ftp",
  ftps: "ftpsExplicit",
  sftp: "sftp"
};

const MAX_PORT = 65535;

/**
 * Parse a free-text target. Anything that carries a secret is refused: the
 * composer never accepts credentials, and a password must never reach an
 * argument, a log, or an error message.
 */
export function parseTarget(text: string): ParsedTarget | null {
  const trimmed = text.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return null;
  }

  let rest = trimmed;
  let protocol: Protocol | null = null;

  const schemeMatch = /^([a-z][a-z0-9+.-]*):\/\//i.exec(rest);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    const mapped = PROTOCOLS[scheme];
    if (!mapped) {
      return null;
    }
    protocol = mapped;
    rest = rest.slice(schemeMatch[0].length);
  }

  let user: string | null = null;
  const at = rest.lastIndexOf("@");
  if (at >= 0) {
    const userPart = rest.slice(0, at);
    // `user:password@host` is a credential in the URL. Refuse it outright.
    if (!userPart || userPart.includes(":")) {
      return null;
    }
    user = userPart;
    rest = rest.slice(at + 1);
  }

  let port: number | null = null;
  const colon = rest.lastIndexOf(":");
  if (colon >= 0) {
    const portPart = rest.slice(colon + 1);
    if (!/^\d+$/.test(portPart)) {
      return null;
    }
    port = Number(portPart);
    if (port < 1 || port > MAX_PORT) {
      return null;
    }
    rest = rest.slice(0, colon);
  }

  if (!rest || /[/\\]/.test(rest)) {
    return null;
  }

  return { user, host: rest, port, protocol };
}

function sameHost(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/**
 * Resolve typed text against the saved profiles only. It never creates a
 * profile and never connects to a target with no saved profile (FR-021).
 */
export function resolveTarget(
  text: string,
  profiles: readonly ServerFavoriteView[]
): ComposerMatch {
  const trimmed = text.trim();
  if (!trimmed) {
    return { kind: "none" };
  }

  const byName = profiles.filter(
    (profile) => profile.displayName.toLowerCase() === trimmed.toLowerCase()
  );
  if (byName.length === 1) {
    return { kind: "unique", profileId: byName[0].connectionProfileId };
  }

  const parsed = parseTarget(trimmed);
  if (!parsed) {
    return {
      kind: "invalid",
      reason: "Enter a host, host:port, user@host or protocol://host."
    };
  }

  const candidates = profiles.filter((profile) => {
    if (!sameHost(profile.host, parsed.host)) {
      return false;
    }
    if (parsed.port !== null && profile.port !== parsed.port) {
      return false;
    }
    if (parsed.protocol !== null && profile.protocol !== parsed.protocol) {
      return false;
    }
    if (parsed.user !== null && profile.username !== parsed.user) {
      return false;
    }
    return true;
  });

  if (candidates.length === 0) {
    return { kind: "unknown", parsed };
  }
  if (candidates.length === 1) {
    return { kind: "unique", profileId: candidates[0].connectionProfileId };
  }
  return {
    kind: "ambiguous",
    profileIds: candidates.map((profile) => profile.connectionProfileId)
  };
}
