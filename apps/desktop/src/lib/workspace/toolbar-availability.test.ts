import { describe, expect, it } from "vitest";
import {
  toolbarAvailability,
  toolbarFilterPlaceholder,
  toolbarLabel,
  type ToolbarInputs
} from "./toolbar-availability";

function inputs(overrides: Partial<ToolbarInputs> = {}): ToolbarInputs {
  return {
    active: "local",
    connected: true,
    localSelection: 0,
    remoteSelection: 0,
    activeWritable: true,
    activeBusy: false,
    linked: false,
    showHidden: false,
    dockOpen: false,
    ...overrides
  };
}

describe("toolbarAvailability", () => {
  it("enables nothing that needs a session while disconnected", () => {
    const state = toolbarAvailability(inputs({ connected: false, localSelection: 2 }));

    expect(state.actions.upload.enabled).toBe(false);
    expect(state.actions.newFolder.enabled).toBe(false);
    expect(state.actions.delete.enabled).toBe(false);
    expect(state.actions.link.enabled).toBe(false);
    expect(state.actions.link.pressed).toBe(false);
    expect(state.actions.hidden.enabled).toBe(true);
  });

  it("enables upload and download from their own pane's selection", () => {
    const state = toolbarAvailability(inputs({ localSelection: 3, remoteSelection: 1 }));

    expect(state.actions.upload.enabled).toBe(true);
    expect(state.actions.download.enabled).toBe(true);
  });

  it("keeps upload disabled when only the remote pane has a selection", () => {
    const state = toolbarAvailability(inputs({ remoteSelection: 4 }));

    expect(state.actions.upload.enabled).toBe(false);
    expect(state.actions.download.enabled).toBe(true);
  });

  it("gates the mutating actions on the focused pane's writability and busy state", () => {
    expect(toolbarAvailability(inputs()).actions.newFolder.enabled).toBe(true);
    expect(
      toolbarAvailability(inputs({ activeWritable: false })).actions.rename.enabled
    ).toBe(false);
    expect(toolbarAvailability(inputs({ activeBusy: true })).actions.delete.enabled).toBe(
      false
    );
  });

  it("reports the toggle states rather than enabled-only flags", () => {
    const state = toolbarAvailability(
      inputs({ linked: true, showHidden: true, dockOpen: true })
    );

    expect(state.actions.link.pressed).toBe(true);
    expect(state.actions.hidden.pressed).toBe(true);
    expect(state.actions.dock.pressed).toBe(true);
  });

  it("keeps the dock toggle available with no session and no pane", () => {
    const state = toolbarAvailability(inputs({ connected: false }));

    expect(state.actions.dock.enabled).toBe(true);
    expect(state.actions.dock.pressed).toBe(false);
  });

  it("reports which pane it is bound to", () => {
    expect(toolbarAvailability(inputs({ active: "remote" })).active).toBe("remote");
  });
});

describe("toolbarLabel", () => {
  it("says how many entries a transfer will move", () => {
    expect(toolbarLabel("upload")).toBe("Upload selected");
    expect(toolbarLabel("upload", 1)).toBe("Upload selected");
    expect(toolbarLabel("download", 4)).toBe("Download selected (4)");
  });

  it("names the remaining actions without a count", () => {
    expect(toolbarLabel("newFolder", 3)).toBe("New folder");
    expect(toolbarLabel("link")).toBe("Link panes");
    expect(toolbarLabel("hidden")).toBe("Show hidden files");
    expect(toolbarLabel("dock")).toBe("Transfer queue");
  });
});

describe("toolbarFilterPlaceholder", () => {
  it("names the pane the filter applies to", () => {
    expect(toolbarFilterPlaceholder("local")).toBe("Filter local files");
    expect(toolbarFilterPlaceholder("remote")).toBe("Filter remote files");
  });
});
