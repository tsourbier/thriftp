import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaneMenu from "./PaneMenu.svelte";
import { localPlaces } from "../../lib/browser/places";
import type { DirectoryFavorite } from "../../lib/ipc/types";

afterEach(cleanup);

const places = localPlaces("/Users/ana");

function favorite(overrides: Partial<DirectoryFavorite> = {}): DirectoryFavorite {
  return {
    id: "directory-1",
    connectionProfileId: "profile-1",
    path: "/var/www",
    label: "Web root",
    sortOrder: 0,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    ...overrides
  };
}

async function open(label = "More local actions") {
  await fireEvent.click(screen.getByRole("button", { name: label }));
  return screen.getByRole("menu");
}

describe("PaneMenu", () => {
  it("lists the local Places and reports the current one", async () => {
    render(PaneMenu, {
      props: { source: "local", places, currentPath: "/Users/ana/Downloads" }
    });

    const menu = await open();
    const items = Array.from(menu.querySelectorAll('[role^="menuitem"]')).map((item) =>
      item.textContent?.trim()
    );
    expect(items.slice(0, 4)).toEqual(["Home", "Desktop", "Downloads", "Documents"]);
    expect(
      screen.getByRole("menuitem", { name: "Downloads" }).getAttribute("aria-current")
    ).toBe("true");
    expect(
      screen.getByRole("menuitem", { name: "Home" }).getAttribute("aria-current")
    ).toBeNull();
  });

  it("navigates to a chosen place", async () => {
    const onplace = vi.fn();
    render(PaneMenu, { props: { source: "local", places, onplace } });

    await open();
    await fireEvent.click(screen.getByRole("menuitem", { name: "Documents" }));

    expect(onplace).toHaveBeenCalledWith(
      expect.objectContaining({ id: "documents", path: "/Users/ana/Documents" })
    );
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("disables the directory favourites entry and explains why without a session", async () => {
    render(PaneMenu, {
      props: {
        source: "local",
        places,
        favoritesAvailable: false,
        favoritesReason: "Connect to a server to open its directory favorites."
      }
    });

    const menu = await open();
    const entry = screen.getByRole("menuitem", { name: "Directory favorites" });
    expect((entry as HTMLButtonElement).disabled).toBe(true);
    expect(menu.textContent).toContain(
      "Connect to a server to open its directory favorites."
    );
  });

  it("opens a directory favourite of the active connection", async () => {
    const onfavorite = vi.fn();
    render(PaneMenu, {
      props: {
        source: "remote",
        favoritesAvailable: true,
        directoryFavorites: [favorite()],
        onfavorite
      }
    });

    await open("More remote actions");
    await fireEvent.click(screen.getByRole("menuitem", { name: /Web root/ }));

    expect(onfavorite).toHaveBeenCalledWith(
      expect.objectContaining({ path: "/var/www" })
    );
  });

  it("explains an empty favourite list instead of showing nothing", async () => {
    render(PaneMenu, {
      props: { source: "remote", favoritesAvailable: true, directoryFavorites: [] }
    });

    await open("More remote actions");
    expect(
      screen.getByText("No directory favorites on this connection yet.")
    ).toBeTruthy();
  });
});
