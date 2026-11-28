import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import QuitConfirm from "./QuitConfirm.svelte";

afterEach(cleanup);

describe("QuitConfirm", () => {
  it("offers wait, cancel and stay, and never quits silently", async () => {
    const onwait = vi.fn();
    const onquit = vi.fn();
    const oncancel = vi.fn();
    render(QuitConfirm, { props: { onwait, onquit, oncancel } });

    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Wait for completion" }));
    expect(onwait).toHaveBeenCalledOnce();

    await fireEvent.click(
      screen.getByRole("button", { name: "Cancel transfers and quit" })
    );
    expect(onquit).toHaveBeenCalledOnce();

    await fireEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(oncancel).toHaveBeenCalledOnce();
  });

  it("closes on Escape without quitting", async () => {
    const onquit = vi.fn();
    const oncancel = vi.fn();
    render(QuitConfirm, { props: { onwait: vi.fn(), onquit, oncancel } });
    await fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(oncancel).toHaveBeenCalledOnce();
    expect(onquit).not.toHaveBeenCalled();
  });
});
