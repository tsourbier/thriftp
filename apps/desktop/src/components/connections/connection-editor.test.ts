import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import ConnectionEditor from "./ConnectionEditor.svelte";
import type { ConnectionProfile } from "../../lib/ipc/types";

afterEach(cleanup);

function profile(overrides: Partial<ConnectionProfile> = {}): ConnectionProfile {
  return {
    id: "profile-1",
    displayName: "Production",
    groupLabel: "Ops",
    protocol: "sftp",
    host: "prod.example",
    port: 22,
    username: "deploy",
    authMethod: "password",
    timeoutSeconds: 30,
    sshKeyRef: null,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    ...overrides
  };
}

describe("ConnectionEditor", () => {
  it("opens prefilled from the composer's unknown target and creates nothing", () => {
    const onsave = vi.fn();
    const oncancel = vi.fn();
    render(ConnectionEditor, {
      props: {
        profile: null,
        prefill: { host: "other.example", port: 2222, user: "ana", protocol: null },
        onsave,
        oncancel
      }
    });

    expect(screen.getByRole("heading", { name: "New connection" })).toBeTruthy();
    expect((screen.getByLabelText("Host") as HTMLInputElement).value).toBe(
      "other.example"
    );
    expect((screen.getByLabelText("Port") as HTMLInputElement).value).toBe("2222");
    expect((screen.getByLabelText("Username") as HTMLInputElement).value).toBe("ana");
    expect(onsave).not.toHaveBeenCalled();
    expect(oncancel).not.toHaveBeenCalled();
  });

  it("serves creating and editing from one modal", () => {
    const { unmount } = render(ConnectionEditor, {
      props: { profile: null, onsave: vi.fn(), oncancel: vi.fn() }
    });
    expect(screen.getByRole("heading", { name: "New connection" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create" })).toBeTruthy();
    unmount();

    render(ConnectionEditor, {
      props: { profile: profile(), onsave: vi.fn(), oncancel: vi.fn() }
    });
    expect(screen.getByRole("heading", { name: "Edit connection" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  });

  it("cannot be submitted before a host and user are present", () => {
    const onsave = vi.fn();
    render(ConnectionEditor, {
      props: {
        profile: null,
        prefill: { host: "other.example", port: 2222, user: null, protocol: null },
        onsave,
        oncancel: vi.fn()
      }
    });

    const create = screen.getByRole("button", { name: "Create" }) as HTMLButtonElement;
    expect(create.disabled).toBe(true);
    expect(onsave).not.toHaveBeenCalled();
  });

  it("saves nothing when the composer's target is cancelled", async () => {
    const onsave = vi.fn();
    const oncancel = vi.fn();
    render(ConnectionEditor, {
      props: {
        profile: null,
        prefill: { host: "other.example", port: 2222, user: "ana", protocol: null },
        onsave,
        oncancel
      }
    });

    await fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(oncancel).toHaveBeenCalledOnce();
    expect(onsave).not.toHaveBeenCalled();
  });
});
