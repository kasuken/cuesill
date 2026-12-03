import { Eye, FastForward, Pause, Play, RotateCcw, Rewind, Type } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ScriptDocument } from "../../services/documentService";
import {
  calculateEffectiveFontSize,
  DEFAULT_FONT_SIZE,
  DEFAULT_PLAYBACK_SPEED,
  formatRemainingTime,
  MAX_FONT_SIZE,
  MAX_PLAYBACK_SPEED,
  MIN_FONT_SIZE,
  MIN_PLAYBACK_SPEED,
} from "../../utils/readingMetrics";
import {
  assignReadingBlockIds,
  captureReadingPosition,
  restoreReadingPosition,
  type ReadingPosition,
} from "../../utils/readingPosition";
import { usePlayback } from "../../hooks/usePlayback";
import { MarkdownDocument } from "./MarkdownDocument";

type TeleprompterProps = {
  document: ScriptDocument;
};

type ViewportSize = {
  width: number;
  height: number;
};

export function Teleprompter({ document }: TeleprompterProps) {
  const {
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
  } = usePlayback();
  const contentRef = useRef<HTMLElement>(null);
  const pendingPositionRef = useRef<ReadingPosition | null>(null);
  const lastPositionRef = useRef<ReadingPosition | null>(null);
  const lastAnchorCaptureRef = useRef(0);
  const [viewportSize, setViewportSize] = useState<ViewportSize>({ width: 0, height: 0 });
  const viewportSizeRef = useRef(viewportSize);
  const [baseFontSize, setBaseFontSize] = useState(DEFAULT_FONT_SIZE);
  const [autoFit, setAutoFit] = useState(true);
  const [showReadingGuide, setShowReadingGuide] = useState(true);

  const effectiveFontSize = calculateEffectiveFontSize(
    Math.max(0, viewportSize.width - 48),
    baseFontSize,
    autoFit,
  );
  const capturePendingPosition = useCallback(() => {
    const scrollViewport = viewportRef.current;
    const content = contentRef.current;
    if (scrollViewport && content) {
      pendingPositionRef.current = captureReadingPosition(scrollViewport, content);
    }
  }, [viewportRef]);

  const handleScroll = useCallback(() => {
    const now = performance.now();
    if (now - lastAnchorCaptureRef.current >= 120) {
      const scrollViewport = viewportRef.current;
      const content = contentRef.current;
      if (scrollViewport && content) {
        lastPositionRef.current = captureReadingPosition(scrollViewport, content);
      }
      lastAnchorCaptureRef.current = now;
    }
    updateProgress();
  }, [updateProgress, viewportRef]);

  useEffect(() => {
    const handleWindowResize = () => {
      capturePendingPosition();
    };
    window.addEventListener("resize", handleWindowResize);
    return () => window.removeEventListener("resize", handleWindowResize);
  }, [capturePendingPosition]);

  useLayoutEffect(() => {
    const scrollViewport = viewportRef.current;
    const content = contentRef.current;
    if (!scrollViewport || !content) {
      return;
    }

    assignReadingBlockIds(content);
    scrollViewport.scrollTop = 0;
    pendingPositionRef.current = null;
    lastPositionRef.current = null;
    setIsPlaying(false);
    updateProgress(true);
  }, [document, setIsPlaying, updateProgress, viewportRef]);

  useLayoutEffect(() => {
    const scrollViewport = viewportRef.current;
    const content = contentRef.current;
    if (!scrollViewport || !content) {
      return;
    }

    if (pendingPositionRef.current) {
      restoreReadingPosition(scrollViewport, content, pendingPositionRef.current);
      pendingPositionRef.current = null;
    }
    updateProgress(true);
    lastPositionRef.current = captureReadingPosition(scrollViewport, content);
  }, [
    autoFit,
    baseFontSize,
    effectiveFontSize,
    updateProgress,
    viewportRef,
    viewportSize.height,
    viewportSize.width,
  ]);

  useEffect(() => {
    const scrollViewport = viewportRef.current;
    if (!scrollViewport || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) {
        return;
      }

      const nextSize = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      };
      if (nextSize.height <= 0) {
        setIsPlaying(false);
      }
      const hadMeasuredSize =
        viewportSizeRef.current.width > 0 && viewportSizeRef.current.height > 0;
      if (
        hadMeasuredSize &&
        (viewportSizeRef.current.width !== nextSize.width ||
          viewportSizeRef.current.height !== nextSize.height)
      ) {
        if (!pendingPositionRef.current) {
          pendingPositionRef.current =
            lastPositionRef.current ??
            (contentRef.current
              ? captureReadingPosition(scrollViewport, contentRef.current)
              : null);
        }
      }
      viewportSizeRef.current = nextSize;
      setViewportSize(nextSize);
    });

    observer.observe(scrollViewport);
    return () => observer.disconnect();
  }, [setIsPlaying, viewportRef]);

  const changeTypography = (change: () => void) => {
    capturePendingPosition();
    change();
  };

  return (
    <div className="teleprompter">
      <div className="reading-toolbar">
        <button
          className="reading-option"
          type="button"
          aria-pressed={autoFit}
          aria-label="Toggle auto-fit typography"
          onClick={() => changeTypography(() => setAutoFit((enabled) => !enabled))}
        >
          <Type aria-hidden="true" size={15} />
          <span>{autoFit ? "Auto-fit on" : "Auto-fit off"}</span>
        </button>
        <label className="font-size-control">
          <span>Base font size</span>
          <input
            type="range"
            min={MIN_FONT_SIZE}
            max={MAX_FONT_SIZE}
            step={1}
            value={baseFontSize}
            aria-label="Base font size"
            onChange={(event) =>
              changeTypography(() => setBaseFontSize(Number(event.currentTarget.value)))
            }
          />
          <output>{baseFontSize}px</output>
        </label>
        <button
          className="reading-option"
          type="button"
          aria-pressed={showReadingGuide}
          aria-label="Toggle reading guide"
          onClick={() => setShowReadingGuide((visible) => !visible)}
        >
          <Eye aria-hidden="true" size={15} />
          <span>Reading guide</span>
        </button>
      </div>

      <div className="reading-stage">
        <div
          className="reading-scroll"
          ref={viewportRef}
          onScroll={handleScroll}
          aria-label="Script reading area"
          role="region"
          tabIndex={0}
        >
          <article
            className="markdown-document"
            ref={contentRef}
            style={{
              fontSize: `${effectiveFontSize}px`,
              lineHeight: 1.6,
              paddingTop: `${viewportSize.height / 3}px`,
              paddingBottom: `${(viewportSize.height * 2) / 3}px`,
            }}
          >
            <MarkdownDocument markdown={document.content} />
          </article>
        </div>
        {showReadingGuide && <div className="reading-guide" aria-hidden="true" />}

        <aside className="speed-rail" aria-label="Playback speed controls">
          <output className="speed-value" aria-label="Current playback speed">
            {speed.toFixed(2)}x
          </output>
          <input
            className="speed-slider"
            type="range"
            min={MIN_PLAYBACK_SPEED}
            max={MAX_PLAYBACK_SPEED}
            step={0.25}
            value={speed}
            aria-label="Playback speed"
            onChange={(event) => setSpeed(Number(event.currentTarget.value))}
          />
          <button
            className="speed-reset"
            type="button"
            onClick={() => setSpeed(DEFAULT_PLAYBACK_SPEED)}
          >
            Reset
          </button>
        </aside>
      </div>

      <footer className="playback-bar" aria-label="Playback controls">
        <div className="transport-controls">
          <button
            className="icon-control"
            type="button"
            aria-label="Restart script"
            title="Restart script"
            onClick={restart}
          >
            <RotateCcw aria-hidden="true" size={17} />
          </button>
          <button
            className="icon-control"
            type="button"
            aria-label="Jump backward"
            title="Jump backward"
            onClick={() => jumpByViewport(-1)}
          >
            <Rewind aria-hidden="true" size={17} />
          </button>
          <button
            className="play-control"
            type="button"
            aria-label={isPlaying ? "Pause scrolling" : "Start scrolling"}
            title={isPlaying ? "Pause scrolling" : "Start scrolling"}
            aria-pressed={isPlaying}
            onClick={() => setIsPlaying((playing) => !playing)}
          >
            {isPlaying ? (
              <Pause aria-hidden="true" size={18} />
            ) : (
              <Play aria-hidden="true" size={18} />
            )}
          </button>
          <button
            className="icon-control"
            type="button"
            aria-label="Jump forward"
            title="Jump forward"
            onClick={() => jumpByViewport(1)}
          >
            <FastForward aria-hidden="true" size={17} />
          </button>
        </div>

        <div className="progress-controls">
          <input
            className="progress-slider"
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={progress}
            aria-label="Script progress"
            onChange={(event) => seekToProgress(Number(event.currentTarget.value))}
          />
          <div className="progress-caption">
            <span>{Math.round(progress)}%</span>
            <span> {formatRemainingTime(remainingSeconds)} remaining</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
