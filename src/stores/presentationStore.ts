import { create } from "zustand";

type PresentationState = {
  isPlaying: boolean;
  setIsPlaying: (isPlaying: boolean | ((current: boolean) => boolean)) => void;
  togglePlayback: () => void;
};

export const usePresentationStore = create<PresentationState>((set) => ({
  isPlaying: false,
  setIsPlaying: (next) =>
    set((state) => ({
      isPlaying: typeof next === "function" ? next(state.isPlaying) : next,
    })),
  togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
}));
