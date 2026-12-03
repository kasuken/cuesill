import { useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useDocumentStore } from "../../stores/documentStore";
import { useSettingsStore } from "../../stores/settingsStore";
import {
  DEFAULT_SETTINGS,
  type AppearanceSettings,
  type GlobalShortcutAction,
} from "../../types/settings";
import {
  MAX_FONT_SIZE,
  MAX_PLAYBACK_SPEED,
  MIN_FONT_SIZE,
  MIN_PLAYBACK_SPEED,
} from "../../utils/readingMetrics";
import { toGlobalShortcut } from "../../utils/keyboard";

type SettingsPanelProps = {
  onBeforeAppearanceChange: () => void;
  onReassignGlobalShortcut: (
    action: GlobalShortcutAction,
    shortcut: string,
  ) => Promise<boolean>;
};

const shortcutLabels: Array<[GlobalShortcutAction, string]> = [
  ["toggle-playback", "Play or pause"],
  ["increase-speed", "Increase speed"],
  ["decrease-speed", "Decrease speed"],
  ["toggle-window", "Show or hide CueSill"],
];

function numberOption<T extends number>(value: string, options: readonly T[], fallback: T): T {
  const selected = Number(value);
  return options.find((option) => option === selected) ?? fallback;
}

export function SettingsPanel({
  onBeforeAppearanceChange,
  onReassignGlobalShortcut,
}: SettingsPanelProps) {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const setRecentPaths = useDocumentStore((state) => state.setRecentPaths);
  const [shortcutMessage, setShortcutMessage] = useState<string | null>(null);

  const updateAppearance = (update: Partial<AppearanceSettings>) => {
    onBeforeAppearanceChange();
    updateSettings((current) => ({
      ...current,
      appearance: { ...current.appearance, ...update },
    }));
  };

  const captureShortcut = async (
    action: GlobalShortcutAction,
    event: ReactKeyboardEvent<HTMLInputElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const shortcut = toGlobalShortcut(event.nativeEvent);
    if (!shortcut) {
      setShortcutMessage("Use Ctrl/Cmd or Alt with a letter, number, arrow, or Space.");
      return;
    }

    const reassigned = await onReassignGlobalShortcut(action, shortcut);
    setShortcutMessage(
      reassigned
        ? `Shortcut set to ${shortcut}.`
        : `${shortcut} is unavailable. Try another combination; local controls still work.`,
    );
  };

  const resetSettings = () => {
    updateSettings(() => ({
      ...DEFAULT_SETTINGS,
      appearance: { ...DEFAULT_SETTINGS.appearance },
      globalShortcuts: { ...DEFAULT_SETTINGS.globalShortcuts },
      recentPaths: [],
    }));
    setRecentPaths([]);
    setShortcutMessage(null);
  };

  return (
    <details className="settings-menu">
      <summary className="button-secondary" aria-label="Settings">
        Settings
      </summary>
      <div className="settings-panel" role="region" aria-label="CueSill settings">
        <details className="settings-category" open>
          <summary>Appearance</summary>
          <div className="settings-fields">
            <label>
              <span>App theme</span>
              <select
                value={settings.appearance.theme}
                onChange={(event) =>
                  updateAppearance({
                    theme: event.currentTarget.value === "light" ? "light" : "dark",
                  })
                }
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </label>
            <label>
              <span>Font family</span>
              <select
                value={settings.appearance.fontFamily}
                onChange={(event) => {
                  const fontFamily = event.currentTarget.value;
                  if (
                    fontFamily === "sans" ||
                    fontFamily === "serif" ||
                    fontFamily === "mono"
                  ) {
                    updateAppearance({ fontFamily });
                  }
                }}
              >
                <option value="sans">System sans-serif</option>
                <option value="serif">System serif</option>
                <option value="mono">System monospace</option>
              </select>
            </label>
            <label>
              <span>Base font size</span>
              <input
                type="range"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                value={settings.appearance.baseFontSize}
                onChange={(event) =>
                  updateAppearance({ baseFontSize: Number(event.currentTarget.value) })
                }
              />
              <output>{settings.appearance.baseFontSize}px</output>
            </label>
            <label>
              <span>Font weight</span>
              <select
                value={settings.appearance.fontWeight}
                onChange={(event) =>
                  updateAppearance({
                    fontWeight: numberOption(
                      event.currentTarget.value,
                      [400, 500, 600, 700] as const,
                      settings.appearance.fontWeight,
                    ),
                  })
                }
              >
                <option value={400}>Regular</option>
                <option value={500}>Medium</option>
                <option value={600}>Semibold</option>
                <option value={700}>Bold</option>
              </select>
            </label>
            <label>
              <span>Line height</span>
              <select
                value={settings.appearance.lineHeight}
                onChange={(event) =>
                  updateAppearance({
                    lineHeight: numberOption(
                      event.currentTarget.value,
                      [1.2, 1.4, 1.6, 1.8] as const,
                      settings.appearance.lineHeight,
                    ),
                  })
                }
              >
                {[1.2, 1.4, 1.6, 1.8].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Letter spacing</span>
              <select
                value={settings.appearance.letterSpacing}
                onChange={(event) =>
                  updateAppearance({
                    letterSpacing: numberOption(
                      event.currentTarget.value,
                      [-0.02, 0, 0.02] as const,
                      settings.appearance.letterSpacing,
                    ),
                  })
                }
              >
                <option value={-0.02}>Tight</option>
                <option value={0}>Normal</option>
                <option value={0.02}>Wide</option>
              </select>
            </label>
            <label>
              <span>Text alignment</span>
              <select
                value={settings.appearance.textAlignment}
                onChange={(event) =>
                  updateAppearance({
                    textAlignment: event.currentTarget.value === "center" ? "center" : "left",
                  })
                }
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
              </select>
            </label>
            {(
              [
                ["textColor", "Text color"],
                ["backgroundColor", "Background color"],
                ["headingColor", "Heading color"],
                ["accentColor", "Accent color"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                <span>{label}</span>
                <input
                  type="color"
                  value={settings.appearance[key]}
                  onChange={(event) => updateAppearance({ [key]: event.currentTarget.value })}
                />
              </label>
            ))}
            <label>
              <span>Horizontal padding</span>
              <input
                type="range"
                min={16}
                max={64}
                step={4}
                value={settings.appearance.horizontalPadding}
                onChange={(event) =>
                  updateAppearance({ horizontalPadding: Number(event.currentTarget.value) })
                }
              />
              <output>{settings.appearance.horizontalPadding}px</output>
            </label>
            <label className="settings-checkbox">
              <span>Auto-fit typography</span>
              <input
                type="checkbox"
                checked={settings.appearance.autoFit}
                onChange={(event) => updateAppearance({ autoFit: event.currentTarget.checked })}
              />
            </label>
            <label className="settings-checkbox">
              <span>Reading guide</span>
              <input
                type="checkbox"
                checked={settings.appearance.readingGuide}
                onChange={(event) =>
                  updateAppearance({ readingGuide: event.currentTarget.checked })
                }
              />
            </label>
          </div>
        </details>

        <details className="settings-category">
          <summary>Playback</summary>
          <div className="settings-fields">
            <label>
              <span>Preferred speed</span>
              <input
                type="range"
                min={MIN_PLAYBACK_SPEED}
                max={MAX_PLAYBACK_SPEED}
                step={0.25}
                value={settings.speed}
                onChange={(event) =>
                  updateSettings((current) => ({
                    ...current,
                    speed: Number(event.currentTarget.value),
                  }))
                }
              />
              <output>{settings.speed.toFixed(2)}x</output>
            </label>
            <p className="settings-note">Playback always starts paused.</p>
          </div>
        </details>

        <details className="settings-category">
          <summary>Window</summary>
          <div className="settings-fields">
            <label className="settings-checkbox">
              <span>Always on top</span>
              <input
                type="checkbox"
                checked={settings.alwaysOnTop}
                onChange={(event) =>
                  updateSettings((current) => ({
                    ...current,
                    alwaysOnTop: event.currentTarget.checked,
                  }))
                }
              />
            </label>
            <label className="settings-checkbox">
              <span>Focus mode</span>
              <input
                type="checkbox"
                checked={settings.focusMode}
                onChange={(event) =>
                  updateSettings((current) => ({
                    ...current,
                    focusMode: event.currentTarget.checked,
                  }))
                }
              />
            </label>
            <p className="settings-note">CueSill remembers the window size and position.</p>
          </div>
        </details>

        <details className="settings-category">
          <summary>Keyboard shortcuts</summary>
          <div className="settings-fields">
            {shortcutLabels.map(([action, label]) => (
              <label key={action}>
                <span>{label}</span>
                <input
                  type="text"
                  readOnly
                  value={settings.globalShortcuts[action]}
                  aria-label={`${label} global shortcut`}
                  title="Focus and press a shortcut"
                  onKeyDown={(event) => void captureShortcut(action, event)}
                />
              </label>
            ))}
            <p className="settings-note" role="status">
              {shortcutMessage ??
                "Focus a shortcut and press a key with Ctrl/Cmd or Alt to change it."}
            </p>
          </div>
        </details>

        <button className="settings-reset" type="button" onClick={resetSettings}>
          Reset to defaults
        </button>
      </div>
    </details>
  );
}
