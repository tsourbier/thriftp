import { describe, expect, it } from "vitest";
import { localPlaces } from "./places";

describe("localPlaces", () => {
  it("builds the standard locations under a POSIX home", () => {
    const places = localPlaces("/Users/ana");

    expect(places.map((place) => place.label)).toEqual([
      "Home",
      "Desktop",
      "Downloads",
      "Documents"
    ]);
    expect(places[0].path).toBe("/Users/ana");
    expect(places[2].path).toBe("/Users/ana/Downloads");
  });

  it("uses the platform separator", () => {
    const places = localPlaces("C:\\Users\\ana");

    expect(places[1].path).toBe("C:\\Users\\ana\\Desktop");
  });

  it("does not double a trailing separator", () => {
    expect(localPlaces("/Users/ana/")[3].path).toBe("/Users/ana/Documents");
  });

  it("offers nothing when the home directory is unknown", () => {
    expect(localPlaces("")).toEqual([]);
  });
});
