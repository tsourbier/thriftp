import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import ConnectView from "./ConnectView.svelte";
import { historyEntry, serverFavorite } from "../../lib/test-utils/fixtures";
import type { DirectoryFavorite } from "../../lib/ipc/types";

afterEach(cleanup);

function directoryFavorite(
  overrides: Partial<DirectoryFavorite> = {}
): DirectoryFavorite {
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

async function typeQuery(text: string) {
  const input = screen.getByPlaceholderText("user@host:port");
  await fireEvent.input(input, { target: { value: text } });
  return input;
}

describe("ConnectView", () => {
  it("renders its sections in contract order", () => {
    render(ConnectView, {
      props: {
        favorites: [serverFavorite()],
        directoryFavorites: [directoryFavorite()],
        history: [historyEntry()],
        sessions: [
          {
            connectionId: "connection-1",
            label: "Production",
            protocol: "sftp",
            host: "prod.example:22"
          }
        ]
      }
    });

    const labels = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent?.trim());
    expect(labels).toEqual([
      "Open sessions",
      "Saved servers",
      "Directory favourites",
      "Recent connections"
    ]);
  });

  it("reattaches a live session instead of opening a new connection", async () => {
    const onsession = vi.fn();
    const onconnect = vi.fn();
    render(ConnectView, {
      props: {
        favorites: [serverFavorite()],
        sessions: [
          {
            connectionId: "connection-9",
            label: "Staging",
            protocol: "sftp",
            host: "staging.example:22"
          }
        ],
        onsession,
        onconnect
      }
    });

    const section = screen.getByRole("region", { name: "Open sessions" });
    await fireEvent.click(within(section).getByRole("button", { name: /^Staging/ }));

    expect(onsession).toHaveBeenCalledWith(
      expect.objectContaining({ connectionId: "connection-9" })
    );
    expect(onconnect).not.toHaveBeenCalled();
  });

  it("hides the open sessions section when no session is reattachable", () => {
    render(ConnectView, { props: { favorites: [serverFavorite()], sessions: [] } });
    expect(screen.queryByText("Open sessions")).toBeNull();
  });

  it("shows an empty state when nothing is saved", () => {
    render(ConnectView, { props: { favorites: [], history: [] } });
    expect(screen.getByText("No saved servers yet")).toBeTruthy();
  });

  it("shows a no-match state when the query excludes every server", async () => {
    render(ConnectView, { props: { favorites: [serverFavorite()] } });
    await typeQuery("nothing-matches");
    expect(screen.getByText("No matching servers")).toBeTruthy();
  });

  it("marks a plain FTP server as unencrypted", () => {
    const { container } = render(ConnectView, {
      props: {
        favorites: [serverFavorite({ id: "favorite-ftp", protocol: "ftp", port: 21 })]
      }
    });
    expect(container.querySelector(".connect-row--warn")).not.toBeNull();
    expect(screen.getByText("Not encrypted")).toBeTruthy();
  });

  it("activates a saved server row", async () => {
    const onconnect = vi.fn();
    render(ConnectView, { props: { favorites: [serverFavorite()], onconnect } });
    await fireEvent.click(screen.getByRole("button", { name: /^Production/ }));
    expect(onconnect).toHaveBeenCalledOnce();
    expect(onconnect.mock.calls[0][0].displayName).toBe("Production");
  });

  it("connects a uniquely resolved typed target", async () => {
    const onconnect = vi.fn();
    render(ConnectView, { props: { favorites: [serverFavorite()], onconnect } });
    await typeQuery("prod.example");
    await fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onconnect).toHaveBeenCalledOnce();
  });

  it("lists the candidates for an ambiguous target", async () => {
    const onconnect = vi.fn();
    render(ConnectView, {
      props: {
        favorites: [
          serverFavorite(),
          serverFavorite({
            id: "favorite-2",
            connectionProfileId: "profile-2",
            displayName: "Staging",
            username: "stage"
          })
        ],
        onconnect
      }
    });
    await typeQuery("prod.example");
    await fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onconnect).not.toHaveBeenCalled();
    const list = screen.getByRole("list", { name: "Matching servers" });
    await fireEvent.click(within(list).getByRole("button", { name: /Staging/ }));
    expect(onconnect).toHaveBeenCalledOnce();
    expect(onconnect.mock.calls[0][0].connectionProfileId).toBe("profile-2");
  });

  it("opens the editor for a target with no saved profile", async () => {
    const onnavigate = vi.fn();
    render(ConnectView, { props: { favorites: [serverFavorite()], onnavigate } });
    await typeQuery("other.example:2222");
    await fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onnavigate).toHaveBeenCalledWith({
      user: null,
      host: "other.example",
      port: 2222,
      protocol: null
    });
  });

  it("asks for input when the composer is empty", async () => {
    const onconnect = vi.fn();
    render(ConnectView, { props: { favorites: [serverFavorite()], onconnect } });
    await fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onconnect).not.toHaveBeenCalled();
    expect(screen.getByText(/Type a host/)).toBeTruthy();
  });

  it("refuses a target that carries a password", async () => {
    const onconnect = vi.fn();
    const onnavigate = vi.fn();
    render(ConnectView, {
      props: { favorites: [serverFavorite()], onconnect, onnavigate }
    });
    await typeQuery("deploy:hunter2@prod.example");
    await fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onconnect).not.toHaveBeenCalled();
    expect(onnavigate).not.toHaveBeenCalled();
    expect(screen.getByText(/Enter a host/)).toBeTruthy();
  });

  it("keeps the previous failure visible", () => {
    render(ConnectView, {
      props: { favorites: [serverFavorite()], lastError: "Authentication failed" }
    });
    expect(screen.getByText("Authentication failed")).toBeTruthy();
  });

  it("renders the restoring state inert", () => {
    render(ConnectView, {
      props: { favorites: [serverFavorite()], restoring: true }
    });
    expect(screen.getByRole("status").textContent).toContain("Restoring");
    expect(
      (screen.getByRole("button", { name: "New connection…" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Connect" }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it("creates a connection from the footer action", async () => {
    const oncreate = vi.fn();
    render(ConnectView, { props: { favorites: [], oncreate } });
    await fireEvent.click(screen.getByRole("button", { name: "New connection…" }));
    expect(oncreate).toHaveBeenCalledOnce();
  });
});
