import { beforeEach, describe, expect, it } from "vitest";
import { usePresentationStore } from "../src/stores/presentationStore";

describe("presentation state", () => {
  beforeEach(() => {
    usePresentationStore.getState().setIsPlaying(false);
    usePresentationStore.getState().setSpeed(1);
  });

  it("toggles playback and clamps speed changes to the supported range", () => {
    usePresentationStore.getState().togglePlayback();
    expect(usePresentationStore.getState().isPlaying).toBe(true);

    usePresentationStore.getState().setSpeed(4.5);
    expect(usePresentationStore.getState().speed).toBe(4);

    usePresentationStore.getState().setSpeed(0.1);
    expect(usePresentationStore.getState().speed).toBe(0.25);
  });
});
