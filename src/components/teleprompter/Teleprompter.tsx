import { Eye, EyeOff, FastForward, Pause, Play, RotateCcw, Rewind, Type } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { ScriptDocument } from "../../services/documentService";
import {
  calculateEffectiveFontSize,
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
import { isEditableTarget } from "../../utils/keyboard";
import { usePlayback } from "../../hooks/usePlayback";
import { MarkdownDocument } from "./MarkdownDocument";
import { SectionMarkers } from "./SectionMarkers";
import { useSettingsStore } from "../../stores/settingsStore";
import type { AppearanceSettings } from "../../types/settings";
import {
  getSectionScrollTop,
  measureSectionMarkers,
  type SectionMarker,
} from "../../utils/sectionMarkers";

type TeleprompterProps = {
  document: ScriptDocument;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onRegisterPositionCapture: (capture: () => void) => void;
};

type ViewportSize = {
  width: number;
  height: number;
};

export function Teleprompter({
  document,
  focusMode,
  onToggleFocusMode,
  onRegisterPositionCapture,
}: TeleprompterProps) {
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
  const [focusControlsVisible, setFocusControlsVisible] = useState(false);
  const [sectionMarkers, setSectionMarkers] = useState<SectionMarker[]>([]);
  const appearance = useSettingsStore((state) => state.settings.appearance);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const {
    autoFit,
    baseFontSize,
    horizontalPadding,
    readingGuide: showReadingGuide,
  } = appearance;

  const effectiveFontSize = calculateEffectiveFontSize(
    Math.max(0, viewportSize.width - horizontalPadding * 2),
    baseFontSize,
    autoFit,
  );
  const focusControlsHidden = focusMode && !focusControlsVisible;
  const capturePendingPosition = useCallback(() => {
    const scrollViewport = viewportRef.current;
    const content = contentRef.current;
    if (scrollViewport && content) {
      pendingPositionRef.current = captureReadingPosition(scrollViewport, content);
    }
  }, [viewportRef]);

  const updateSectionMarkers = useCallback(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (viewport && content) {
      setSectionMarkers(measureSectionMarkers(viewport, content));
    }
  }, [viewportRef]);

  const navigateToSection = useCallback(
    (marker: SectionMarker) => {
      const viewport = viewportRef.current;
      const content = contentRef.current;
      if (viewport && content) {
        viewport.scrollTop = getSectionScrollTop(viewport, marker.heading);
        lastPositionRef.current = captureReadingPosition(viewport, content);
        updateProgress(true);
      }
    },
    [updateProgress, viewportRef],
  );

  useEffect(() => {
    onRegisterPositionCapture(capturePendingPosition);
    return () => onRegisterPositionCapture(() => undefined);
  }, [capturePendingPosition, onRegisterPositionCapture]);

  const changeAppearance = useCallback(
    (update: Partial<AppearanceSettings>) => {
      capturePendingPosition();
      updateSettings((current) => ({
        ...current,
        appearance: { ...current.appearance, ...update },
      }));
    },
    [capturePendingPosition, updateSettings],
  );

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }

      const commandKey = event.ctrlKey || event.metaKey;
      if (commandKey && (event.key === "+" || (event.code === "Equal" && event.shiftKey))) {
        event.preventDefault();
        changeAppearance({
          baseFontSize: Math.min(MAX_FONT_SIZE, baseFontSize + 2),
        });
        return;
      }
      if (commandKey && (event.key === "-" || event.key === "_")) {
        event.preventDefault();
        changeAppearance({
          baseFontSize: Math.max(MIN_FONT_SIZE, baseFontSize - 2),
        });
        return;
      }
      if (commandKey || event.altKey) {
        return;
      }

      switch (event.key) {
        case " ":
          if (
            event.target instanceof HTMLElement &&
            event.target.closest("button, a, summary, [role='button']")
          ) {
            return;
          }
          event.preventDefault();
          setIsPlaying((playing) => !playing);
          break;
        case "ArrowUp":
          event.preventDefault();
          setSpeed(speed + 0.25);
          break;
        case "ArrowDown":
          event.preventDefault();
          setSpeed(speed - 0.25);
          break;
        case "ArrowLeft":
          event.preventDefault();
          jumpByViewport(-1);
          break;
        case "ArrowRight":
          event.preventDefault();
          jumpByViewport(1);
          break;
        case "Home":
          event.preventDefault();
          restart();
          break;
        case "Escape":
          setIsPlaying(false);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [baseFontSize, changeAppearance, jumpByViewport, restart, setIsPlaying, setSpeed, speed]);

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
    updateSectionMarkers();
  }, [
    appearance,
    document,
    effectiveFontSize,
    updateProgress,
    updateSectionMarkers,
    viewportRef,
    viewportSize.height,
    viewportSize.width,
  ]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(updateSectionMarkers);
    observer.observe(content);
    return () => observer.disconnect();
  }, [updateSectionMarkers]);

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

  return (
    <div
      className={focusMode ? "teleprompter teleprompter--focus" : "teleprompter"}
      onPointerEnter={() => setFocusControlsVisible(true)}
      onPointerLeave={() => setFocusControlsVisible(false)}
    >
      <div className="reading-toolbar">
        <button
          className="reading-option"
          type="button"
          aria-pressed={autoFit}
          aria-label="Toggle auto-fit typography"
          onClick={() => changeAppearance({ autoFit: !autoFit })}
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
              changeAppearance({ baseFontSize: Number(event.currentTarget.value) })
            }
          />
          <output>{baseFontSize}px</output>
        </label>
        <button
          className="reading-option"
          type="button"
          aria-pressed={showReadingGuide}
          aria-label="Toggle reading guide"
          onClick={() => changeAppearance({ readingGuide: !showReadingGuide })}
        >
          <Eye aria-hidden="true" size={15} />
          <span>Reading guide</span>
        </button>
        <button
          className="reading-option"
          type="button"
          aria-pressed={focusMode}
          aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
          onClick={onToggleFocusMode}
        >
          {focusMode ? (
            <EyeOff aria-hidden="true" size={15} />
          ) : (
            <Eye aria-hidden="true" size={15} />
          )}
          <span>{focusMode ? "Exit focus" : "Focus mode"}</span>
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
          style={{ backgroundColor: appearance.backgroundColor }}
        >
          <article
            className="markdown-document"
            ref={contentRef}
            style={
              {
                fontSize: `${effectiveFontSize}px`,
                fontFamily:
                  appearance.fontFamily === "serif"
                    ? "ui-serif, Georgia, Cambria, 'Times New Roman', serif"
                    : appearance.fontFamily === "mono"
                      ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                      : "var(--font-sans)",
                fontWeight: appearance.fontWeight,
                letterSpacing: `${appearance.letterSpacing}em`,
                lineHeight: appearance.lineHeight,
                paddingInline: `${horizontalPadding}px`,
                paddingTop: `${viewportSize.height / 3}px`,
                paddingBottom: `${(viewportSize.height * 2) / 3}px`,
                "--reader-text-color": appearance.textColor,
                "--reader-heading-color": appearance.headingColor,
                "--reader-accent-color": appearance.accentColor,
                "--reader-text-alignment": appearance.textAlignment,
                "--reader-font-weight": String(appearance.fontWeight),
                "--reader-line-height": String(appearance.lineHeight),
                "--reader-letter-spacing": `${appearance.letterSpacing}em`,
              } as CSSProperties & Record<`--reader-${string}`, string>
            }
          >
            <MarkdownDocument markdown={document.content} />
          </article>
        </div>
        {showReadingGuide && (
          <div
            className={
              focusControlsHidden
                ? "reading-guide reading-guide--controls-hidden"
                : "reading-guide"
            }
            aria-hidden="true"
            style={{ "--reader-accent-color": appearance.accentColor } as CSSProperties}
          />
        )}

        <aside
          className={focusControlsHidden ? "speed-rail speed-rail--hidden" : "speed-rail"}
          aria-label="Playback speed controls"
          aria-hidden={focusControlsHidden}
          inert={focusControlsHidden}
        >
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
        {focusMode && (
          <button
            className={focusControlsVisible ? "focus-exit" : "focus-exit focus-exit--hidden"}
            type="button"
            aria-label="Exit focus mode"
            aria-hidden={!focusControlsVisible}
            inert={!focusControlsVisible}
            onClick={onToggleFocusMode}
          >
            Exit focus
          </button>
        )}
      </div>

      <footer
        className={focusControlsHidden ? "playback-bar playback-bar--hidden" : "playback-bar"}
        aria-label="Playback controls"
        aria-hidden={focusControlsHidden}
        inert={focusControlsHidden}
      >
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
          <SectionMarkers markers={sectionMarkers} onNavigate={navigateToSection} />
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
