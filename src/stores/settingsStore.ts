import { create } from "zustand";
import { DEFAULT_SETTINGS, validateSettings, type CueSillSettings } from "../types/settings";

type SettingsState = {
  settings: CueSillSettings;
  isLoaded: boolean;
  updateSettings: (update: (settings: CueSillSettings) => CueSillSettings) => void;
  replaceSettings: (settings: CueSillSettings) => void;
  markLoaded: () => void;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  updateSettings: (update) =>
    set((state) => ({ settings: validateSettings(update(state.settings)) })),
  replaceSettings: (settings) => set({ settings: validateSettings(settings), isLoaded: true }),
  markLoaded: () => set({ isLoaded: true }),
}));
