import type { ShortcutEvent } from "@tauri-apps/plugin-global-shortcut";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/plugin-global-shortcut", () => ({
  register: vi.fn(),
  unregister: vi.fn(),
}));

import { register, unregister } from "@tauri-apps/plugin-global-shortcut";
import {
  createGlobalShortcutManager,
  DEFAULT_GLOBAL_SHORTCUTS,
} from "../src/services/globalShortcutService";

describe("global shortcut registration", () => {
  beforeEach(() => {
    vi.mocked(register).mockReset();
    vi.mocked(unregister).mockReset();
  });

  it("reports conflicts while keeping available shortcuts active", async () => {
    const handlers = new Map<string, (event: ShortcutEvent) => void>();
    vi.mocked(register).mockImplementation(async (shortcut, handler) => {
      if (shortcut === DEFAULT_GLOBAL_SHORTCUTS["increase-speed"]) {
        throw new Error("Shortcut is already registered.");
      }
      if (typeof shortcut === "string") {
        handlers.set(shortcut, handler);
      }
    });
    const actions: string[] = [];

    const manager = createGlobalShortcutManager((action) => actions.push(action));
    const unavailable = await manager.registerDefaults();
    handlers.get(DEFAULT_GLOBAL_SHORTCUTS["toggle-playback"])?.({
      shortcut: DEFAULT_GLOBAL_SHORTCUTS["toggle-playback"],
      id: 1,
      state: "Pressed",
    });
    handlers.get(DEFAULT_GLOBAL_SHORTCUTS["toggle-playback"])?.({
      shortcut: DEFAULT_GLOBAL_SHORTCUTS["toggle-playback"],
      id: 1,
      state: "Released",
    });

    expect(unavailable).toEqual([
      {
        action: "increase-speed",
        shortcut: DEFAULT_GLOBAL_SHORTCUTS["increase-speed"],
      },
    ]);
    expect(actions).toEqual(["toggle-playback"]);

    await manager.dispose();
    expect(unregister).toHaveBeenCalledWith([
      DEFAULT_GLOBAL_SHORTCUTS["toggle-playback"],
      DEFAULT_GLOBAL_SHORTCUTS["decrease-speed"],
      DEFAULT_GLOBAL_SHORTCUTS["toggle-window"],
    ]);
  });

  it("keeps the existing shortcut when reassignment conflicts", async () => {
    vi.mocked(register).mockImplementation(async (shortcut) => {
      if (shortcut === "CommandOrControl+Alt+P") {
        throw new Error("Shortcut is already registered.");
      }
    });
    const manager = createGlobalShortcutManager(() => {});
    await manager.registerDefaults();

    await expect(manager.reassign("toggle-playback", "CommandOrControl+Alt+P")).resolves.toBe(
      false,
    );
    await expect(
      manager.reassign("toggle-window", DEFAULT_GLOBAL_SHORTCUTS["toggle-playback"]),
    ).resolves.toBe(false);

    await manager.dispose();
    expect(unregister).toHaveBeenCalledWith(Object.values(DEFAULT_GLOBAL_SHORTCUTS));
  });
});
