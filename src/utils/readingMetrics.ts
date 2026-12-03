export const BASE_SCROLL_VELOCITY = 35;
export const DEFAULT_PLAYBACK_SPEED = 1;
export const MIN_PLAYBACK_SPEED = 0.25;
export const MAX_PLAYBACK_SPEED = 4;
export const DEFAULT_FONT_SIZE = 32;
export const MIN_FONT_SIZE = 16;
export const MAX_FONT_SIZE = 96;
export const MAX_FRAME_DELTA_MS = 100;

export function clampPlaybackSpeed(speed: number) {
  return Math.min(MAX_PLAYBACK_SPEED, Math.max(MIN_PLAYBACK_SPEED, speed));
}

export function calculateScrollDelta(deltaMs: number, speed: number) {
  const boundedDelta = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, deltaMs));
  return (BASE_SCROLL_VELOCITY * clampPlaybackSpeed(speed) * boundedDelta) / 1000;
}

export function calculateProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
) {
  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  if (maxScroll === 0) {
    return 100;
  }

  return Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
}

export function calculateRemainingSeconds(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  speed: number,
) {
  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  const remainingDistance = Math.max(0, maxScroll - scrollTop);
  return remainingDistance / (BASE_SCROLL_VELOCITY * clampPlaybackSpeed(speed));
}

export function calculateEffectiveFontSize(
  readingWidth: number,
  baseFontSize: number,
  autoFit: boolean,
) {
  const boundedBaseSize = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, baseFontSize));
  if (!autoFit) {
    return boundedBaseSize;
  }

  return Math.min(
    MAX_FONT_SIZE,
    Math.max(MIN_FONT_SIZE, (boundedBaseSize * Math.max(0, readingWidth)) / 600),
  );
}

export function formatRemainingTime(seconds: number) {
  const minutes = Math.ceil(Math.max(0, seconds) / 60);
  return `${minutes} min`;
}
