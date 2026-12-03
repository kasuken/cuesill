import {
  DEFAULT_PLAYBACK_SPEED,
  MAX_FONT_SIZE,
  MAX_PLAYBACK_SPEED,
  MIN_FONT_SIZE,
  MIN_PLAYBACK_SPEED,
} from "../utils/readingMetrics";

export const SETTINGS_VERSION = 1 as const;

export const DEFAULT_GLOBAL_SHORTCUTS = {
  "toggle-playback": "CommandOrControl+Shift+Space",
  "increase-speed": "CommandOrControl+Shift+ArrowUp",
  "decrease-speed": "CommandOrControl+Shift+ArrowDown",
  "toggle-window": "CommandOrControl+Shift+H",
} as const;

export type GlobalShortcutAction = keyof typeof DEFAULT_GLOBAL_SHORTCUTS;
export type GlobalShortcutMap = Record<GlobalShortcutAction, string>;
export type Theme = "dark" | "light";
export type ReaderFont = "sans" | "serif" | "mono";
export type TextAlignment = "left" | "center";

export type AppearanceSettings = {
  theme: Theme;
  fontFamily: ReaderFont;
  baseFontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  lineHeight: 1.2 | 1.4 | 1.6 | 1.8;
  letterSpacing: -0.02 | 0 | 0.02;
  textAlignment: TextAlignment;
  textColor: string;
  backgroundColor: string;
  headingColor: string;
  accentColor: string;
  horizontalPadding: number;
  autoFit: boolean;
  readingGuide: boolean;
};

export type CueSillSettings = {
  version: typeof SETTINGS_VERSION;
  appearance: AppearanceSettings;
  speed: number;
  alwaysOnTop: boolean;
  focusMode: boolean;
  globalShortcuts: GlobalShortcutMap;
  recentPaths: string[];
};

export const DEFAULT_SETTINGS: CueSillSettings = {
  version: SETTINGS_VERSION,
  appearance: {
    theme: "dark",
    fontFamily: "sans",
    baseFontSize: 32,
    fontWeight: 500,
    lineHeight: 1.6,
    letterSpacing: 0,
    textAlignment: "left",
    textColor: "#F8FAFC",
    backgroundColor: "#0F172A",
    headingColor: "#A5B4FC",
    accentColor: "#2DD4BF",
    horizontalPadding: 24,
    autoFit: true,
    readingGuide: true,
  },
  speed: DEFAULT_PLAYBACK_SPEED,
  alwaysOnTop: true,
  focusMode: false,
  globalShortcuts: { ...DEFAULT_GLOBAL_SHORTCUTS },
  recentPaths: [],
};

const shortcutActions = Object.keys(DEFAULT_GLOBAL_SHORTCUTS) as GlobalShortcutAction[];
const shortcutPattern =
  /^(?:(?:CommandOrControl|Control|Alt|Shift|Super)\+)*(?:[A-Z0-9]|Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string | number>(value: unknown, values: readonly T[]): value is T {
  return values.some((candidate) => candidate === value);
}

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function validateAppearance(value: unknown): AppearanceSettings {
  const appearance = isRecord(value) ? value : {};
  const validateColor = (value: unknown, fallback: string) =>
    typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;

  const fontSize = Math.round(
    clampNumber(
      appearance.baseFontSize,
      DEFAULT_SETTINGS.appearance.baseFontSize,
      MIN_FONT_SIZE,
      MAX_FONT_SIZE,
    ),
  );
  const horizontalPadding = clampNumber(
    appearance.horizontalPadding,
    DEFAULT_SETTINGS.appearance.horizontalPadding,
    16,
    64,
  );
  const lineHeights = [1.2, 1.4, 1.6, 1.8] as const;
  const fontWeights = [400, 500, 600, 700] as const;
  const letterSpacings = [-0.02, 0, 0.02] as const;

  return {
    theme: isOneOf(appearance.theme, ["dark", "light"])
      ? appearance.theme
      : DEFAULT_SETTINGS.appearance.theme,
    fontFamily: isOneOf(appearance.fontFamily, ["sans", "serif", "mono"])
      ? appearance.fontFamily
      : DEFAULT_SETTINGS.appearance.fontFamily,
    baseFontSize: fontSize,
    fontWeight: isOneOf(appearance.fontWeight, fontWeights)
      ? appearance.fontWeight
      : DEFAULT_SETTINGS.appearance.fontWeight,
    lineHeight: isOneOf(appearance.lineHeight, lineHeights)
      ? appearance.lineHeight
      : DEFAULT_SETTINGS.appearance.lineHeight,
    letterSpacing: isOneOf(appearance.letterSpacing, letterSpacings)
      ? appearance.letterSpacing
      : DEFAULT_SETTINGS.appearance.letterSpacing,
    textAlignment: isOneOf(appearance.textAlignment, ["left", "center"])
      ? appearance.textAlignment
      : DEFAULT_SETTINGS.appearance.textAlignment,
    textColor: validateColor(appearance.textColor, DEFAULT_SETTINGS.appearance.textColor),
    backgroundColor: validateColor(
      appearance.backgroundColor,
      DEFAULT_SETTINGS.appearance.backgroundColor,
    ),
    headingColor: validateColor(
      appearance.headingColor,
      DEFAULT_SETTINGS.appearance.headingColor,
    ),
    accentColor: validateColor(appearance.accentColor, DEFAULT_SETTINGS.appearance.accentColor),
    horizontalPadding: Math.round(horizontalPadding / 4) * 4,
    autoFit:
      typeof appearance.autoFit === "boolean"
        ? appearance.autoFit
        : DEFAULT_SETTINGS.appearance.autoFit,
    readingGuide:
      typeof appearance.readingGuide === "boolean"
        ? appearance.readingGuide
        : DEFAULT_SETTINGS.appearance.readingGuide,
  };
}

function validateShortcuts(value: unknown): GlobalShortcutMap {
  const shortcuts = isRecord(value) ? value : {};
  const used = new Set<string>();
  const validated: GlobalShortcutMap = { ...DEFAULT_GLOBAL_SHORTCUTS };

  for (const action of shortcutActions) {
    const candidate = shortcuts[action];
    const defaultShortcut = DEFAULT_GLOBAL_SHORTCUTS[action];
    const requestedShortcut =
      typeof candidate === "string" &&
      candidate.length <= 100 &&
      shortcutPattern.test(candidate) &&
      !used.has(candidate)
        ? candidate
        : defaultShortcut;
    const shortcut = used.has(requestedShortcut)
      ? (shortcutActions
          .map((fallbackAction) => DEFAULT_GLOBAL_SHORTCUTS[fallbackAction])
          .find((fallbackShortcut) => !used.has(fallbackShortcut)) ?? defaultShortcut)
      : requestedShortcut;
    validated[action] = shortcut;
    used.add(shortcut);
  }

  return validated;
}

export function validateSettings(value: unknown): CueSillSettings {
  if (!isRecord(value) || value.version !== SETTINGS_VERSION) {
    return {
      ...DEFAULT_SETTINGS,
      appearance: { ...DEFAULT_SETTINGS.appearance },
      globalShortcuts: { ...DEFAULT_GLOBAL_SHORTCUTS },
      recentPaths: [],
    };
  }

  const recentPaths = Array.isArray(value.recentPaths)
    ? [
        ...new Set(
          value.recentPaths.filter(
            (path): path is string => typeof path === "string" && path.trim().length > 0,
          ),
        ),
      ].slice(0, 10)
    : [];
  const speed = clampNumber(
    value.speed,
    DEFAULT_PLAYBACK_SPEED,
    MIN_PLAYBACK_SPEED,
    MAX_PLAYBACK_SPEED,
  );

  return {
    version: SETTINGS_VERSION,
    appearance: validateAppearance(value.appearance),
    speed: Math.round(speed * 4) / 4,
    alwaysOnTop:
      typeof value.alwaysOnTop === "boolean" ? value.alwaysOnTop : DEFAULT_SETTINGS.alwaysOnTop,
    focusMode:
      typeof value.focusMode === "boolean" ? value.focusMode : DEFAULT_SETTINGS.focusMode,
    globalShortcuts: validateShortcuts(value.globalShortcuts),
    recentPaths,
  };
}
