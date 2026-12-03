import { useCallback, useEffect, useRef, useState } from "react";
import {
  calculateRemainingSeconds,
  calculateProgress,
  calculateScrollDelta,
  clampPlaybackSpeed,
} from "../utils/readingMetrics";
import { usePresentationStore } from "../stores/presentationStore";
import { useSettingsStore } from "../stores/settingsStore";

const PROGRESS_UPDATE_INTERVAL_MS = 200;

export function usePlayback() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isPlaying = usePresentationStore((state) => state.isPlaying);
  const setIsPlaying = usePresentationStore((state) => state.setIsPlaying);
  const speed = useSettingsStore((state) => state.settings.speed);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const [progress, setProgress] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const speedRef = useRef(speed);
  const lastProgressUpdateRef = useRef(0);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshProgress = useCallback(() => {
    const now = performance.now();
    const viewport = viewportRef.current;
    if (viewport) {
      setProgress(
        calculateProgress(viewport.scrollTop, viewport.scrollHeight, viewport.clientHeight),
      );
      setRemainingSeconds(
        calculateRemainingSeconds(
          viewport.scrollTop,
          viewport.scrollHeight,
          viewport.clientHeight,
          speedRef.current,
        ),
      );
    }
    lastProgressUpdateRef.current = now;
  }, []);

  const updateProgress = useCallback(
    (force = false) => {
      const elapsed = performance.now() - lastProgressUpdateRef.current;
      if (!force && elapsed < PROGRESS_UPDATE_INTERVAL_MS) {
        if (progressTimerRef.current === null) {
          progressTimerRef.current = setTimeout(() => {
            progressTimerRef.current = null;
            refreshProgress();
          }, PROGRESS_UPDATE_INTERVAL_MS - elapsed);
        }
        return;
      }

      if (progressTimerRef.current !== null) {
        clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
      refreshProgress();
    },
    [refreshProgress],
  );

  useEffect(() => {
    speedRef.current = speed;
    updateProgress(true);
  }, [speed, updateProgress]);

  const setSpeed = useCallback(
    (nextSpeed: number) => {
      const boundedSpeed = clampPlaybackSpeed(nextSpeed);
      speedRef.current = boundedSpeed;
      updateSettings((current) => ({ ...current, speed: boundedSpeed }));
      updateProgress(true);
    },
    [updateSettings, updateProgress],
  );

  const seekToProgress = useCallback(
    (nextProgress: number) => {
      const viewport = viewportRef.current;
      if (!viewport) {
        return;
      }

      const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      viewport.scrollTop = (Math.min(100, Math.max(0, nextProgress)) / 100) * maxScroll;
      updateProgress(true);
    },
    [updateProgress],
  );

  const jumpByViewport = useCallback(
    (direction: -1 | 1) => {
      const viewport = viewportRef.current;
      if (!viewport) {
        return;
      }

      const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      viewport.scrollTop = Math.min(
        maxScroll,
        Math.max(0, viewport.scrollTop + direction * viewport.clientHeight * 0.8),
      );
      updateProgress(true);
    },
    [updateProgress],
  );

  const restart = useCallback(() => {
    setIsPlaying(false);
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
    updateProgress(true);
  }, [setIsPlaying, updateProgress]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    let frameId = 0;
    let previousTimestamp: number | null = null;
    let scrollPosition: number | null = null;
    let lastWrittenScrollTop: number | null = null;

    const stopWhenHidden = () => {
      if (document.visibilityState === "hidden") {
        setIsPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", stopWhenHidden);

    const tick = (timestamp: number) => {
      const viewport = viewportRef.current;
      if (!viewport || viewport.clientHeight <= 0) {
        setIsPlaying(false);
        return;
      }

      const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      if (maxScroll === 0) {
        updateProgress(true);
        setIsPlaying(false);
        return;
      }

      if (scrollPosition === null || viewport.scrollTop !== lastWrittenScrollTop) {
        scrollPosition = viewport.scrollTop;
      }

      if (previousTimestamp !== null) {
        // Keep fractional movement even when the browser rounds scrollTop to physical pixels.
        scrollPosition = Math.min(
          maxScroll,
          scrollPosition +
            calculateScrollDelta(timestamp - previousTimestamp, speedRef.current),
        );
        viewport.scrollTop = scrollPosition;
        lastWrittenScrollTop = viewport.scrollTop;
        updateProgress();

        if (viewport.scrollTop >= maxScroll) {
          updateProgress(true);
          setIsPlaying(false);
          return;
        }
      }

      lastWrittenScrollTop = viewport.scrollTop;
      previousTimestamp = timestamp;
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, [isPlaying, setIsPlaying, updateProgress]);

  useEffect(
    () => () => {
      if (progressTimerRef.current !== null) {
        clearTimeout(progressTimerRef.current);
      }
    },
    [],
  );

  return {
    viewportRef,
    isPlaying,
    setIsPlaying,
    speed,
    setSpeed,
    progress,
    remainingSeconds,
    updateProgress,
    seekToProgress,
    jumpByViewport,
    restart,
  };
}
