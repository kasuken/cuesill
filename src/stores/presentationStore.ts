import { create } from "zustand";
import { clampPlaybackSpeed, DEFAULT_PLAYBACK_SPEED } from "../utils/readingMetrics";

type PresentationState = {
  isPlaying: boolean;
  speed: number;
  setIsPlaying: (isPlaying: boolean | ((current: boolean) => boolean)) => void;
  togglePlayback: () => void;
  setSpeed: (speed: number) => void;
};

export const usePresentationStore = create<PresentationState>((set) => ({
  isPlaying: false,
  speed: DEFAULT_PLAYBACK_SPEED,
  setIsPlaying: (next) =>
    set((state) => ({
      isPlaying: typeof next === "function" ? next(state.isPlaying) : next,
    })),
  togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setSpeed: (speed) => set({ speed: clampPlaybackSpeed(speed) }),
}));
