import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import DialogHarness from "./dialog.harness.svelte";

afterEach(cleanup);

describe("Dialog", () => {
  it("renders its title and body as a modal dialog", () => {
    render(DialogHarness);
    const dialog = screen.getByRole("dialog", { name: "Delete file" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("This cannot be undone.");
  });

  it("focuses the first control and puts the danger action last", () => {
    render(DialogHarness);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
    const labels = screen.getAllByRole("button").map((button) => button.textContent);
    expect(labels).toEqual(["Cancel", "Delete"]);
  });

  it("cancels on Escape", async () => {
    const oncancel = vi.fn();
    render(DialogHarness, { props: { oncancel } });
    await fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(oncancel).toHaveBeenCalled();
  });

  it("ignores Escape while the dialog is blocking", async () => {
    const oncancel = vi.fn();
    render(DialogHarness, { props: { oncancel, dismissable: false } });
    await fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(oncancel).not.toHaveBeenCalled();
  });

  it("returns focus to the invoker when it closes", () => {
    const invoker = document.createElement("button");
    invoker.textContent = "Open";
    document.body.append(invoker);
    invoker.focus();

    const { unmount } = render(DialogHarness);
    expect(document.activeElement).not.toBe(invoker);

    unmount();
    expect(document.activeElement).toBe(invoker);
    invoker.remove();
  });
});
