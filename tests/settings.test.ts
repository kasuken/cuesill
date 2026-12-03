import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, validateSettings } from "../src/types/settings";

describe("settings validation", () => {
  it("uses safe defaults when the settings record is missing or has an unsupported version", () => {
    expect(validateSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(validateSettings({ version: 99 })).toEqual(DEFAULT_SETTINGS);
  });

  it("clamps malformed values and keeps only valid recent paths", () => {
    const settings = validateSettings({
      version: 1,
      speed: 20,
      alwaysOnTop: "yes",
      appearance: {
        baseFontSize: -5,
        backgroundColor: "url(https://example.invalid)",
        autoFit: false,
      },
      recentPaths: ["script.md", "", "script.md", 42],
      globalShortcuts: { "toggle-playback": "Ctrl+?" },
    });

    expect(settings.speed).toBe(4);
    expect(settings.alwaysOnTop).toBe(true);
    expect(settings.appearance.baseFontSize).toBe(16);
    expect(settings.appearance.backgroundColor).toBe("#0F172A");
    expect(settings.appearance.autoFit).toBe(false);
    expect(settings.recentPaths).toEqual(["script.md"]);
    expect(settings.globalShortcuts["toggle-playback"]).toBe(
      DEFAULT_SETTINGS.globalShortcuts["toggle-playback"],
    );
  });

  it("caps speed, font size, and recent paths at their supported limits", () => {
    const settings = validateSettings({
      ...DEFAULT_SETTINGS,
      speed: 0.1,
      appearance: { ...DEFAULT_SETTINGS.appearance, baseFontSize: 120 },
      recentPaths: Array.from({ length: 12 }, (_, index) => `script-${index}.md`),
    });

    expect(settings.speed).toBe(0.25);
    expect(settings.appearance.baseFontSize).toBe(96);
    expect(settings.recentPaths).toHaveLength(10);
  });

  it("replaces duplicate global shortcuts with a unique safe default", () => {
    const settings = validateSettings({
      ...DEFAULT_SETTINGS,
      globalShortcuts: {
        ...DEFAULT_SETTINGS.globalShortcuts,
        "toggle-playback": DEFAULT_SETTINGS.globalShortcuts["increase-speed"],
      },
    });

    expect(new Set(Object.values(settings.globalShortcuts)).size).toBe(4);
  });
});
