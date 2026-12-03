import { beforeEach, describe, expect, it } from "vitest";
import { usePresentationStore } from "../src/stores/presentationStore";

describe("presentation state", () => {
  beforeEach(() => {
    usePresentationStore.getState().setIsPlaying(false);
  });

  it("toggles playback", () => {
    usePresentationStore.getState().togglePlayback();
    expect(usePresentationStore.getState().isPlaying).toBe(true);
  });
});
