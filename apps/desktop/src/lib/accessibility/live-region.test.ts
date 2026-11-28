import { afterEach, describe, expect, it } from "vitest";
import { mount } from "svelte";
import LiveRegion from "../../components/common/LiveRegion.svelte";
import { announce } from "./announcer.svelte";

function render(): HTMLElement {
  const target = document.createElement("div");
  document.body.append(target);
  mount(LiveRegion, { target });
  return target.querySelector<HTMLElement>("[role='status']")!;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("live region", () => {
  it("is polite, atomic and outside the pane focus order", () => {
    const region = render();
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.getAttribute("aria-atomic")).toBe("true");
    expect(region.getAttribute("tabindex")).toBeNull();
  });

  it("announces without moving focus", async () => {
    const row = document.createElement("button");
    row.type = "button";
    document.body.append(row);
    row.focus();

    const region = render();
    announce("Copied /srv/readme.txt to the clipboard");
    await Promise.resolve();

    expect(region.textContent?.trim()).toBe("Copied /srv/readme.txt to the clipboard");
    expect(document.activeElement).toBe(row);
  });

  it("re-announces the same message instead of swallowing it", async () => {
    const region = render();
    announce("Upload finished");
    await Promise.resolve();
    const first = region.firstElementChild;

    announce("Upload finished");
    await Promise.resolve();

    expect(region.textContent?.trim()).toBe("Upload finished");
    expect(region.firstElementChild).not.toBe(first);
  });
});
