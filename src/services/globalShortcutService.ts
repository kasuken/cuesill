import { register, unregister } from "@tauri-apps/plugin-global-shortcut";
import {
  DEFAULT_GLOBAL_SHORTCUTS,
  type GlobalShortcutAction,
  type GlobalShortcutMap,
} from "../types/settings";

export { DEFAULT_GLOBAL_SHORTCUTS };
export type { GlobalShortcutAction, GlobalShortcutMap };
export type GlobalShortcutFailure = {
  action: GlobalShortcutAction;
  shortcut: string;
};

export function createGlobalShortcutManager(onAction: (action: GlobalShortcutAction) => void) {
  const registered = new Map<GlobalShortcutAction, string>();

  const registerAction = async (action: GlobalShortcutAction, shortcut: string) => {
    await register(shortcut, (event) => {
      if (event.state === "Pressed") {
        onAction(action);
      }
    });
  };

  return {
    async registerDefaults(shortcuts: GlobalShortcutMap = { ...DEFAULT_GLOBAL_SHORTCUTS }) {
      const unavailable: GlobalShortcutFailure[] = [];

      for (const action of Object.keys(shortcuts) as GlobalShortcutAction[]) {
        const shortcut = shortcuts[action];
        try {
          await registerAction(action, shortcut);
          registered.set(action, shortcut);
        } catch {
          unavailable.push({ action, shortcut });
        }
      }

      return unavailable;
    },

    async reassign(action: GlobalShortcutAction, shortcut: string) {
      const previous = registered.get(action);
      if (previous === shortcut) {
        return true;
      }
      if (
        [...registered].some(
          ([otherAction, value]) => otherAction !== action && value === shortcut,
        )
      ) {
        return false;
      }

      try {
        await registerAction(action, shortcut);
      } catch {
        return false;
      }

      if (previous) {
        try {
          await unregister(previous);
        } catch (error) {
          try {
            await unregister(shortcut);
          } catch (cleanupError) {
            console.error("CueSill couldn't roll back the new global shortcut.", cleanupError);
          }
          throw error;
        }
      }

      registered.set(action, shortcut);
      return true;
    },

    async dispose() {
      const shortcuts = [...registered.values()];
      if (shortcuts.length > 0) {
        await unregister(shortcuts);
        registered.clear();
      }
    },
  };
}
