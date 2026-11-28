import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import DockRow from "./DockRow.svelte";
import { transferView } from "../../lib/test-utils/fixtures";

afterEach(cleanup);

describe("DockRow", () => {
  it("shows the name, destination, progress, rate, and ETA", () => {
    render(DockRow, {
      props: {
        transfer: transferView({
          destinationPath: "/srv/www/report.txt",
          speedBytesPerSecond: 2048,
          estimatedRemainingSeconds: 90
        })
      }
    });

    expect(screen.getByText("report.txt")).toBeTruthy();
    expect(screen.getByText("/srv/www/report.txt")).toBeTruthy();
    expect(screen.getByText("50%")).toBeTruthy();
    expect(screen.getByText("2.0 KB/s")).toBeTruthy();
    expect(screen.getByText("1m 30s")).toBeTruthy();
  });

  it("runs the action the state offers", async () => {
    const onpause = vi.fn();
    const oncancel = vi.fn();
    render(DockRow, { props: { transfer: transferView(), onpause, oncancel } });

    await fireEvent.click(screen.getByLabelText("Pause report.txt"));
    await fireEvent.click(screen.getByLabelText("Cancel report.txt"));

    expect(onpause).toHaveBeenCalledTimes(1);
    expect(oncancel).toHaveBeenCalledTimes(1);
  });

  it("offers restart and discard only when partial data exists", async () => {
    const onrestart = vi.fn();
    const ondiscard = vi.fn();
    render(DockRow, {
      props: {
        transfer: transferView({
          state: "interrupted",
          error: "Connection lost",
          partialDataId: "partial-1"
        }),
        onrestart,
        ondiscard
      }
    });

    await fireEvent.click(screen.getByLabelText("Restart report.txt"));
    await fireEvent.click(screen.getByLabelText("Discard partial data report.txt"));

    expect(onrestart).toHaveBeenCalledTimes(1);
    expect(ondiscard).toHaveBeenCalledTimes(1);
  });

  it("lets a queued transfer change priority", async () => {
    const onpriority = vi.fn();
    render(DockRow, { props: { transfer: transferView(), onpriority } });

    await fireEvent.click(screen.getByLabelText("Priority for report.txt"));
    await fireEvent.click(screen.getByRole("menuitemradio", { name: "High" }));

    expect(onpriority).toHaveBeenCalledWith(
      expect.objectContaining({ id: "transfer-1" }),
      "high"
    );
  });
});
