import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsPanel } from "../src/components/settings/SettingsPanel";
import { useDocumentStore } from "../src/stores/documentStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { DEFAULT_SETTINGS } from "../src/types/settings";

describe("settings panel", () => {
  beforeEach(() => {
    useSettingsStore.getState().replaceSettings(DEFAULT_SETTINGS);
    useDocumentStore.getState().setRecentPaths(["C:\\scripts\\old.md"]);
  });

  it("applies appearance choices immediately and resets preferences and recent paths", () => {
    const capturePosition = vi.fn();
    render(
      <SettingsPanel
        onBeforeAppearanceChange={capturePosition}
        onReassignGlobalShortcut={vi.fn(async () => true)}
      />,
    );
    fireEvent.click(screen.getByText("Settings"));

    fireEvent.change(screen.getByRole("combobox", { name: "App theme" }), {
      target: { value: "light" },
    });
    expect(useSettingsStore.getState().settings.appearance.theme).toBe("light");
    expect(capturePosition).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    expect(useSettingsStore.getState().settings).toEqual(DEFAULT_SETTINGS);
    expect(useDocumentStore.getState().recentPaths).toEqual([]);
  });

  it("captures global shortcut reassignment in the keyboard settings category", async () => {
    const reassignShortcut = vi.fn(async () => true);
    render(
      <SettingsPanel
        onBeforeAppearanceChange={vi.fn()}
        onReassignGlobalShortcut={reassignShortcut}
      />,
    );
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Keyboard shortcuts"));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Play or pause global shortcut" }), {
      key: "P",
      ctrlKey: true,
      shiftKey: true,
    });

    expect(reassignShortcut).toHaveBeenCalledWith(
      "toggle-playback",
      "CommandOrControl+Shift+P",
    );
    expect(await screen.findByText("Shortcut set to CommandOrControl+Shift+P.")).toBeVisible();
  });
});
