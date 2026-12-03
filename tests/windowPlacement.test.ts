import { describe, expect, it } from "vitest";
import {
  recoverWindowPosition,
  type MonitorRect,
  type WindowRect,
} from "../src/utils/windowPlacement";

const monitor: MonitorRect = { x: 0, y: 0, width: 1920, height: 1080, primary: true };

describe("window placement recovery", () => {
  it("leaves a reachable window in place", () => {
    const windowRect: WindowRect = { x: 100, y: 100, width: 600, height: 500 };

    expect(recoverWindowPosition(windowRect, [monitor])).toBeNull();
  });

  it("moves an off-screen window onto the primary monitor with a reachable area", () => {
    const windowRect: WindowRect = { x: 2500, y: 1500, width: 600, height: 500 };

    expect(recoverWindowPosition(windowRect, [monitor])).toEqual({ x: 1800, y: 1000 });
  });

  it("does nothing when no connected monitor is available", () => {
    expect(recoverWindowPosition({ x: 3000, y: 3000, width: 600, height: 500 }, [])).toBeNull();
  });
});
