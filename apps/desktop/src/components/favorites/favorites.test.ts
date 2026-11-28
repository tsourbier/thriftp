import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import SaveDirectoryFavoriteDialog from "./SaveDirectoryFavoriteDialog.svelte";

afterEach(cleanup);

describe("SaveDirectoryFavoriteDialog", () => {
  it("submits the label and path", async () => {
    const onsave = vi.fn();
    render(SaveDirectoryFavoriteDialog, {
      props: {
        path: "/home/user/docs",
        onsave,
        oncancel: vi.fn()
      }
    });
    const label = screen.getByLabelText("Label") as HTMLInputElement;
    expect(label.value).toBe("docs");

    await fireEvent.input(label, { target: { value: "Documents" } });
    await fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onsave).toHaveBeenCalledWith("Documents", "/home/user/docs");
  });
});
