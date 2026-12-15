import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Teleprompter } from "../src/components/teleprompter/Teleprompter";
import type { ScriptDocument } from "../src/services/documentService";
import { usePresentationStore } from "../src/stores/presentationStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { DEFAULT_SETTINGS } from "../src/types/settings";

const script: ScriptDocument = {
  name: "workshop.md",
  path: "C:\\scripts\\workshop.md",
  content: "# Workshop\n\nWelcome to the session.",
};

function renderTeleprompter(focusMode = false, onToggleFocusMode = vi.fn()) {
  return render(
    <Teleprompter
      document={script}
      focusMode={focusMode}
      onToggleFocusMode={onToggleFocusMode}
      onRegisterPositionCapture={vi.fn()}
    />,
  );
}

describe("Teleprompter", () => {
  beforeEach(() => {
    usePresentationStore.getState().setIsPlaying(false);
    useSettingsStore.getState().replaceSettings(DEFAULT_SETTINGS);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("exposes typography, reading-guide, and speed controls", () => {
    renderTeleprompter();

    expect(screen.getByRole("heading", { name: "Workshop" })).toBeVisible();
    expect(screen.getByRole("slider", { name: "Base font size" })).toHaveValue("32");

    fireEvent.click(screen.getByRole("button", { name: "Toggle auto-fit typography" }));
    expect(screen.getByRole("button", { name: "Toggle auto-fit typography" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "Toggle reading guide" }));
    expect(document.querySelector(".reading-guide")).toBeNull();

    fireEvent.change(screen.getByRole("slider", { name: "Playback speed" }), {
      target: { value: "2.5" },
    });
    expect(screen.getByRole("status", { name: "Current playback speed" })).toHaveTextContent(
      "2.50x",
    );
  });

  it("applies stored reader typography and colors immediately", () => {
    renderTeleprompter();
    act(() => {
      useSettingsStore.getState().updateSettings((current) => ({
        ...current,
        appearance: {
          ...current.appearance,
          fontWeight: 700,
          lineHeight: 1.8,
          textColor: "#112233",
          backgroundColor: "#223344",
          textAlignment: "center",
        },
      }));
    });

    const article = document.querySelector<HTMLElement>(".markdown-document");
    expect(article?.style.fontWeight).toBe("700");
    expect(article?.style.lineHeight).toBe("1.8");
    expect(article?.style.getPropertyValue("--reader-text-color")).toBe("#112233");
    expect(article?.style.getPropertyValue("--reader-font-weight")).toBe("700");
    expect(article?.style.getPropertyValue("--reader-text-alignment")).toBe("center");
    expect(screen.getByRole("region", { name: "Script reading area" })).toHaveStyle({
      backgroundColor: "#223344",
    });
  });

  it("supports manual jumps, progress seeking, and restart", () => {
    renderTeleprompter();
    const viewport = screen.getByRole("region", { name: "Script reading area" });
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 500 },
    });

    fireEvent.click(screen.getByRole("button", { name: "Jump forward" }));
    expect(viewport.scrollTop).toBe(80);

    fireEvent.click(screen.getByRole("button", { name: "Jump backward" }));
    expect(viewport.scrollTop).toBe(0);

    fireEvent.change(screen.getByRole("slider", { name: "Script progress" }), {
      target: { value: "50" },
    });
    expect(viewport.scrollTop).toBe(200);

    fireEvent.click(screen.getByRole("button", { name: "Restart script" }));
    expect(viewport.scrollTop).toBe(0);
  });

  it("navigates to headings after reflow and clears markers for a new script", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(500);
    const documentWithSections = {
      ...script,
      content: "# Workshop\n\nIntroduction.\n\n## Details\n\nMore information.",
    };
    const props = {
      document: documentWithSections,
      focusMode: false,
      onToggleFocusMode: vi.fn(),
      onRegisterPositionCapture: vi.fn(),
    };
    const { rerender } = render(<Teleprompter {...props} />);
    const viewport = screen.getByRole("region", { name: "Script reading area" });
    const introduction = screen.getByRole("heading", { name: "Workshop" });
    const details = screen.getByRole("heading", { name: "Details" });
    let detailsTop = 400;
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 150 },
      scrollHeight: { configurable: true, value: 1050 },
    });
    viewport.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
    introduction.getBoundingClientRect = () => ({ top: 200 }) as DOMRect;
    details.getBoundingClientRect = () => ({ top: detailsTop - viewport.scrollTop }) as DOMRect;

    act(() => {
      useSettingsStore.getState().updateSettings((current) => ({
        ...current,
        appearance: { ...current.appearance, baseFontSize: 33 },
      }));
    });
    expect(screen.getByRole("button", { name: "Jump to Details (section 2)" })).toHaveStyle({
      left: `${(250 / 900) * 100}%`,
    });

    detailsTop = 600;
    act(() => {
      useSettingsStore.getState().updateSettings((current) => ({
        ...current,
        appearance: { ...current.appearance, baseFontSize: 34 },
      }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Jump to Details (section 2)" }));
    expect(viewport.scrollTop).toBe(450);
    expect(screen.getByRole("slider", { name: "Script progress" })).toHaveValue("50");
    fireEvent.click(screen.getByRole("button", { name: "Jump to Details (section 2)" }));
    expect(viewport.scrollTop).toBe(450);

    rerender(
      <Teleprompter {...props} document={{ ...script, content: "No headings here." }} />,
    );
    expect(screen.queryByRole("navigation", { name: "Script sections" })).toBeNull();
  });

  it("refreshes progress after a manual scroll inside the update interval", async () => {
    vi.useFakeTimers();
    renderTeleprompter();
    const viewport = screen.getByRole("region", { name: "Script reading area" });
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 500 },
    });
    viewport.scrollTop = 200;
    fireEvent.scroll(viewport);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });

    expect(screen.getByRole("slider", { name: "Script progress" })).toHaveValue("50");
  });

  it.each([1, 0.25])("stops at the document end at %sx", async (speed) => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        callbacks.push(callback);
        return callbacks.length;
      }),
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderTeleprompter();
    const viewport = screen.getByRole("region", { name: "Script reading area" });
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 500 },
    });
    viewport.scrollTop = 399;

    fireEvent.change(screen.getByRole("slider", { name: "Playback speed" }), {
      target: { value: String(speed) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start scrolling" }));
    await act(async () => {
      callbacks.shift()?.(0);
      callbacks.shift()?.(100);
      callbacks.shift()?.(200);
    });

    expect(viewport.scrollTop).toBe(400);
    expect(screen.getByRole("button", { name: "Start scrolling" })).toBeVisible();
  });

  it.each([
    [0.25, 60, 8.75],
    [0.5, 60, 17.5],
    [0.75, 120, 26.25],
    [1, 120, 35],
  ])("accumulates fractional scroll at %sx and %s fps", async (speed, fps, expected) => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        callbacks.push(callback);
        return callbacks.length;
      }),
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderTeleprompter();
    const viewport = screen.getByRole("region", { name: "Script reading area" });
    let scrollTop = 0;
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 500 },
      scrollTop: {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => {
          scrollTop = Math.round(value);
        },
      },
    });

    fireEvent.change(screen.getByRole("slider", { name: "Playback speed" }), {
      target: { value: String(speed) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start scrolling" }));
    await act(async () => {
      for (let frame = 0; frame <= fps; frame += 1) {
        callbacks.shift()?.((frame * 1000) / fps);
      }
    });

    expect(Math.abs(viewport.scrollTop - expected)).toBeLessThanOrEqual(0.5);
    expect(screen.getByRole("button", { name: "Pause scrolling" })).toBeVisible();
  });

  it("continues from a manual seek during low-speed playback", async () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        callbacks.push(callback);
        return callbacks.length;
      }),
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderTeleprompter();
    const viewport = screen.getByRole("region", { name: "Script reading area" });
    let scrollTop = 0;
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 500 },
      scrollTop: {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => {
          scrollTop = Math.round(value);
        },
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start scrolling" }));
    await act(async () => {
      callbacks.shift()?.(0);
      callbacks.shift()?.(50);
    });

    fireEvent.change(screen.getByRole("slider", { name: "Playback speed" }), {
      target: { value: "0.25" },
    });
    fireEvent.change(screen.getByRole("slider", { name: "Script progress" }), {
      target: { value: "50" },
    });
    await act(async () => {
      for (let frame = 2; frame <= 21; frame += 1) {
        callbacks.shift()?.(frame * 50);
      }
    });

    expect(viewport.scrollTop).toBe(209);
  });

  it("supports local shortcuts without stealing keys from reading controls", () => {
    renderTeleprompter();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(screen.getByRole("status", { name: "Current playback speed" })).toHaveTextContent(
      "1.25x",
    );

    fireEvent.keyDown(screen.getByRole("slider", { name: "Playback speed" }), {
      key: "ArrowUp",
    });
    expect(screen.getByRole("status", { name: "Current playback speed" })).toHaveTextContent(
      "1.25x",
    );

    fireEvent.keyDown(window, { key: "+", ctrlKey: true });
    expect(screen.getByRole("slider", { name: "Base font size" })).toHaveValue("34");
  });

  it("provides an exit action while focus mode controls are revealed", () => {
    const onToggleFocusMode = vi.fn();
    const { container } = renderTeleprompter(true, onToggleFocusMode);

    expect(document.querySelector(".teleprompter")).toHaveClass("teleprompter--focus");
    fireEvent.pointerEnter(container.querySelector(".teleprompter")!);
    fireEvent.click(screen.getAllByRole("button", { name: "Exit focus mode" })[1]);
    expect(onToggleFocusMode).toHaveBeenCalledOnce();
  });

  it("hides focus controls outside the window and reveals them on pointer entry", () => {
    const onToggleFocusMode = vi.fn();
    const onRegisterPositionCapture = vi.fn();
    const { container, rerender } = render(
      <Teleprompter
        document={script}
        focusMode={false}
        onToggleFocusMode={onToggleFocusMode}
        onRegisterPositionCapture={onRegisterPositionCapture}
      />,
    );
    const teleprompter = container.querySelector(".teleprompter")!;
    fireEvent.pointerEnter(teleprompter);
    fireEvent.pointerLeave(teleprompter);
    rerender(
      <Teleprompter
        document={script}
        focusMode
        onToggleFocusMode={onToggleFocusMode}
        onRegisterPositionCapture={onRegisterPositionCapture}
      />,
    );

    const exit = container.querySelector(".focus-exit")!;
    const playback = container.querySelector(".playback-bar")!;
    const speed = container.querySelector(".speed-rail")!;
    expect(exit).toHaveClass("focus-exit--hidden");
    expect(playback).toHaveClass("playback-bar--hidden");
    expect(speed).toHaveClass("speed-rail--hidden");
    expect(exit).toHaveAttribute("inert");
    expect(playback).toHaveAttribute("inert");
    expect(speed).toHaveAttribute("inert");

    fireEvent.pointerEnter(teleprompter);
    expect(exit).not.toHaveClass("focus-exit--hidden");
    expect(playback).not.toHaveClass("playback-bar--hidden");
    expect(speed).not.toHaveClass("speed-rail--hidden");
    expect(exit).not.toHaveAttribute("inert");
    expect(playback).not.toHaveAttribute("inert");
    expect(speed).not.toHaveAttribute("inert");

    fireEvent.pointerLeave(teleprompter);
    expect(exit).toHaveClass("focus-exit", "focus-exit--hidden");
    expect(playback).toHaveClass("playback-bar", "playback-bar--hidden");
    expect(speed).toHaveClass("speed-rail", "speed-rail--hidden");
  });

  it("keeps focus controls revealed when focus mode is entered with the pointer inside", () => {
    const { container, rerender } = renderTeleprompter();
    fireEvent.pointerEnter(container.querySelector(".teleprompter")!);
    rerender(
      <Teleprompter
        document={script}
        focusMode
        onToggleFocusMode={vi.fn()}
        onRegisterPositionCapture={vi.fn()}
      />,
    );

    expect(container.querySelector(".focus-exit")).not.toHaveClass("focus-exit--hidden");
    expect(container.querySelector(".playback-bar")).not.toHaveClass("playback-bar--hidden");
    expect(container.querySelector(".speed-rail")).not.toHaveClass("speed-rail--hidden");
  });
});
