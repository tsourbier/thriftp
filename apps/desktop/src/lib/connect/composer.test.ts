import { describe, expect, it } from "vitest";
import { parseTarget, resolveTarget } from "./composer";
import { serverFavorite } from "../test-utils/fixtures";

const production = serverFavorite();

describe("parseTarget", () => {
  it("parses a bare host", () => {
    expect(parseTarget("prod.example")).toEqual({
      user: null,
      host: "prod.example",
      port: null,
      protocol: null
    });
  });

  it("parses host:port", () => {
    expect(parseTarget("prod.example:2222")).toMatchObject({
      host: "prod.example",
      port: 2222
    });
  });

  it("parses user@host", () => {
    expect(parseTarget("deploy@prod.example")).toMatchObject({
      user: "deploy",
      host: "prod.example"
    });
  });

  it("parses protocol://host", () => {
    expect(parseTarget("sftp://prod.example")).toMatchObject({
      host: "prod.example",
      protocol: "sftp"
    });
    expect(parseTarget("ftp://prod.example")).toMatchObject({ protocol: "ftp" });
    expect(parseTarget("ftps://prod.example")).toMatchObject({
      protocol: "ftpsExplicit"
    });
  });

  it("parses the full form", () => {
    expect(parseTarget("sftp://deploy@prod.example:22")).toEqual({
      user: "deploy",
      host: "prod.example",
      port: 22,
      protocol: "sftp"
    });
  });

  it("rejects inline credentials", () => {
    expect(parseTarget("deploy:hunter2@prod.example")).toBeNull();
  });

  it("rejects whitespace, bad ports and unknown schemes", () => {
    expect(parseTarget("prod example")).toBeNull();
    expect(parseTarget("prod.example:notaport")).toBeNull();
    expect(parseTarget("prod.example:0")).toBeNull();
    expect(parseTarget("prod.example:70000")).toBeNull();
    expect(parseTarget("http://prod.example")).toBeNull();
  });
});

describe("resolveTarget", () => {
  it("returns none for empty input", () => {
    expect(resolveTarget("   ", [production])).toEqual({ kind: "none" });
  });

  it("prefers an exact display-name match", () => {
    expect(resolveTarget("Production", [production])).toEqual({
      kind: "unique",
      profileId: "profile-1"
    });
  });

  it("matches host, host:port, user@host and protocol://host", () => {
    for (const text of [
      "prod.example",
      "prod.example:22",
      "deploy@prod.example",
      "sftp://prod.example"
    ]) {
      expect(resolveTarget(text, [production])).toEqual({
        kind: "unique",
        profileId: "profile-1"
      });
    }
  });

  it("returns unknown for a host with no saved profile", () => {
    expect(resolveTarget("unknown.example", [production])).toEqual({
      kind: "unknown",
      parsed: { user: null, host: "unknown.example", port: null, protocol: null }
    });
  });

  it("returns ambiguous when several profiles share the host", () => {
    const other = serverFavorite({
      id: "favorite-2",
      connectionProfileId: "profile-2",
      displayName: "Staging",
      username: "staging"
    });
    const match = resolveTarget("prod.example", [production, other]);
    expect(match).toEqual({ kind: "ambiguous", profileIds: ["profile-1", "profile-2"] });
  });

  it("narrows an ambiguous host by user", () => {
    const other = serverFavorite({
      id: "favorite-2",
      connectionProfileId: "profile-2",
      displayName: "Staging",
      username: "staging"
    });
    expect(resolveTarget("staging@prod.example", [production, other])).toEqual({
      kind: "unique",
      profileId: "profile-2"
    });
  });

  it("narrows by port and protocol", () => {
    const other = serverFavorite({
      id: "favorite-2",
      connectionProfileId: "profile-2",
      displayName: "Staging",
      protocol: "ftp",
      port: 21
    });
    expect(resolveTarget("ftp://prod.example", [production, other])).toEqual({
      kind: "unique",
      profileId: "profile-2"
    });
    expect(resolveTarget("prod.example:22", [production, other])).toEqual({
      kind: "unique",
      profileId: "profile-1"
    });
  });

  it("rejects secret-looking input instead of connecting", () => {
    const match = resolveTarget("deploy:hunter2@prod.example", [production]);
    expect(match.kind).toBe("invalid");
  });
});
