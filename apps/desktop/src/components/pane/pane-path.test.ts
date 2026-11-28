import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import PanePath from "./PanePath.svelte";

afterEach(cleanup);

describe("PanePath", () => {
  it("offers the up and refresh controls and no history buttons", () => {
    render(PanePath, {
      props: {
        path: "/home/user",
        onnavigate: vi.fn(),
        onup: vi.fn(),
        onrefresh: vi.fn()
      }
    });

    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Forward" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Parent directory" }).hasAttribute("disabled")
    ).toBe(false);
    expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy();
  });

  it("disables going up at the filesystem root", () => {
    render(PanePath, { props: { path: "/", canGoUp: false, onup: vi.fn() } });
    expect(
      (screen.getByRole("button", { name: "Parent directory" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("forwards navigation from a breadcrumb segment", async () => {
    const onnavigate = vi.fn();
    render(PanePath, { props: { path: "/srv/www/site", onnavigate } });

    await fireEvent.click(screen.getByRole("button", { name: "/srv/www" }));
    expect(onnavigate).toHaveBeenCalledWith("/srv/www");
  });

  it("blocks refresh while a listing is in flight", () => {
    render(PanePath, { props: { path: "/home", loading: true, onrefresh: vi.fn() } });
    expect(
      (screen.getByRole("button", { name: "Refresh" }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
