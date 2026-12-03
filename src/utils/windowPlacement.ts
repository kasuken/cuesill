export type WindowRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type MonitorRect = WindowRect & {
  primary?: boolean;
};

const MIN_VISIBLE_WIDTH = 120;
const MIN_VISIBLE_HEIGHT = 80;

function hasReachableArea(windowRect: WindowRect, monitor: MonitorRect) {
  const visibleWidth =
    Math.min(windowRect.x + windowRect.width, monitor.x + monitor.width) -
    Math.max(windowRect.x, monitor.x);
  const visibleHeight =
    Math.min(windowRect.y + windowRect.height, monitor.y + monitor.height) -
    Math.max(windowRect.y, monitor.y);

  return (
    visibleWidth >= Math.min(MIN_VISIBLE_WIDTH, windowRect.width, monitor.width) &&
    visibleHeight >= Math.min(MIN_VISIBLE_HEIGHT, windowRect.height, monitor.height)
  );
}

export function recoverWindowPosition(
  windowRect: WindowRect,
  monitors: MonitorRect[],
): { x: number; y: number } | null {
  if (
    monitors.length === 0 ||
    monitors.some((monitor) => hasReachableArea(windowRect, monitor))
  ) {
    return null;
  }

  const monitor = monitors.find((candidate) => candidate.primary) ?? monitors[0];
  if (!monitor) {
    return null;
  }

  const visibleWidth = Math.min(MIN_VISIBLE_WIDTH, windowRect.width, monitor.width);
  const visibleHeight = Math.min(MIN_VISIBLE_HEIGHT, windowRect.height, monitor.height);
  const minX = monitor.x - windowRect.width + visibleWidth;
  const maxX = monitor.x + monitor.width - visibleWidth;
  const minY = monitor.y - windowRect.height + visibleHeight;
  const maxY = monitor.y + monitor.height - visibleHeight;

  return {
    x: Math.min(maxX, Math.max(minX, windowRect.x)),
    y: Math.min(maxY, Math.max(minY, windowRect.y)),
  };
}
