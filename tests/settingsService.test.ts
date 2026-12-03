import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../src/types/settings";

const storageMock = vi.hoisted(() => {
  const data = new Map<string, unknown>();
  return {
    data,
    get: vi.fn(async (key: string) => data.get(key)),
    set: vi.fn(async (key: string, value: unknown) => {
      data.set(key, value);
    }),
    save: vi.fn(async () => undefined),
  };
});

vi.mock("@tauri-apps/plugin-store", () => ({
  LazyStore: class {
    get = storageMock.get;
    set = storageMock.set;
    save = storageMock.save;
  },
}));

describe("settings persistence", () => {
  beforeEach(() => {
    storageMock.data.clear();
    storageMock.get.mockClear();
    storageMock.set.mockClear();
    storageMock.save.mockClear();
  });

  it("initializes missing settings with versioned defaults", async () => {
    const { loadSettings } = await import("../src/services/settingsService");

    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
    expect(storageMock.set).toHaveBeenCalledWith(
      "preferences",
      expect.objectContaining({ version: 1 }),
    );
    expect(storageMock.save).toHaveBeenCalledOnce();
  });

  it("validates saved settings before writing them", async () => {
    const { saveSettings } = await import("../src/services/settingsService");

    await saveSettings({
      ...DEFAULT_SETTINGS,
      speed: 10,
    });

    expect(storageMock.data.get("preferences")).toMatchObject({ speed: 4 });
    expect(storageMock.save).toHaveBeenCalledOnce();
  });
});
