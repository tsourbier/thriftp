import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import ConnectView from "../connect/ConnectView.svelte";
import SecurityPrompt from "./SecurityPrompt.svelte";

afterEach(cleanup);

const plainFtpMessage =
  "Plain FTP does not encrypt your credentials or file data. Continue only if you trust this network and server.";

describe("SecurityPrompt", () => {
  it("warns that unencrypted FTP sends credentials in the clear", () => {
    render(SecurityPrompt, {
      props: {
        title: "Unencrypted FTP connection",
        message: plainFtpMessage,
        confirmLabel: "Connect anyway",
        onconfirm: vi.fn(),
        oncancel: vi.fn()
      }
    });

    const dialog = screen.getByRole("alertdialog", {
      name: "Unencrypted FTP connection"
    });
    expect(dialog.textContent).toContain(
      "does not encrypt your credentials or file data"
    );
    expect(screen.getByRole("button", { name: "Connect anyway" })).toBeTruthy();
  });

  it("proceeds only from the explicit confirm control", async () => {
    const onconfirm = vi.fn();
    const oncancel = vi.fn();
    render(SecurityPrompt, {
      props: {
        title: "Unencrypted FTP connection",
        message: plainFtpMessage,
        confirmLabel: "Connect anyway",
        onconfirm,
        oncancel
      }
    });

    await fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(oncancel).toHaveBeenCalledOnce();
    expect(onconfirm).not.toHaveBeenCalled();

    await fireEvent.click(screen.getByRole("button", { name: "Connect anyway" }));
    expect(onconfirm).toHaveBeenCalledOnce();
  });

  it("treats the plain-FTP warning as a decision, not a bypass of TLS", () => {
    render(SecurityPrompt, {
      props: {
        title: "Unencrypted FTP connection",
        message: plainFtpMessage,
        confirmLabel: "Connect anyway",
        onconfirm: vi.fn(),
        oncancel: vi.fn()
      }
    });

    const labels = screen
      .getAllByRole("button")
      .map((button) => button.textContent?.trim());
    expect(labels).toEqual(["Cancel", "Connect anyway"]);
  });
});

describe("certificate failures", () => {
  it("stays a blocking error carrying the certificate_invalid code, with no override control", () => {
    render(ConnectView, {
      props: {
        favorites: [],
        lastError:
          "certificate_invalid: the server certificate could not be verified. Check the certificate or the system trust store."
      }
    });

    const failure = screen.getByText(/certificate_invalid/);
    expect(failure.textContent).toContain("could not be verified");

    const bypass = screen
      .getAllByRole("button")
      .filter((button) =>
        /trust|ignore|override|accept|anyway/i.test(button.textContent ?? "")
      );
    expect(bypass).toEqual([]);
  });
});
