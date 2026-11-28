import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import PopoverHarness from "./popover.harness.svelte";

afterEach(cleanup);

describe("Popover", () => {
  it("opens from its trigger and closes after a selection", async () => {
    const onpick = vi.fn();
    render(PopoverHarness, { props: { onpick } });

    expect(screen.queryByRole("menu", { name: "Harness menu" })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("menu", { name: "Harness menu" })).toBeTruthy();

    await fireEvent.click(screen.getByRole("menuitem", { name: "First" }));
    expect(onpick).toHaveBeenCalledWith("first");
    expect(screen.queryByRole("menu", { name: "Harness menu" })).toBeNull();
  });

  it("closes on Escape and on a pointer press elsewhere", async () => {
    render(PopoverHarness, {});

    await fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();

    await fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await fireEvent.pointerDown(screen.getByText("Outside"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("keeps the panel open for presses inside it", async () => {
    render(PopoverHarness, {});

    await fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await fireEvent.pointerDown(screen.getByRole("menuitem", { name: "Second" }));

    expect(screen.getByRole("menu")).toBeTruthy();
  });
});
