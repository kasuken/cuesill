import { LazyStore } from "@tauri-apps/plugin-store";
import { DEFAULT_SETTINGS, validateSettings, type CueSillSettings } from "../types/settings";

const SETTINGS_KEY = "preferences";
const storage = new LazyStore("settings.json", { autoSave: false });
let pendingWrite: Promise<void> = Promise.resolve();

export async function loadSettings(): Promise<CueSillSettings> {
  const stored = await storage.get<unknown>(SETTINGS_KEY);
  const settings = validateSettings(stored ?? DEFAULT_SETTINGS);
  await storage.set(SETTINGS_KEY, settings);
  await storage.save();
  return settings;
}

export function saveSettings(settings: CueSillSettings): Promise<void> {
  const validated = validateSettings(settings);
  const write = pendingWrite
    .catch(() => undefined)
    .then(async () => {
      await storage.set(SETTINGS_KEY, validated);
      await storage.save();
    });
  pendingWrite = write;
  return write;
}
