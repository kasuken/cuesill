import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Teleprompter } from "../src/components/teleprompter/Teleprompter";
import type { ScriptDocument } from "../src/services/documentService";
import {
  DEFAULT_GLOBAL_SHORTCUTS,
  type GlobalShortcutAction,
} from "../src/services/globalShortcutService";
import { usePresentationStore } from "../src/stores/presentationStore";

const script: ScriptDocument = {
  name: "workshop.md",
  path: "C:\\scripts\\workshop.md",
  content: "# Workshop\n\nWelcome to the session.",
};

function renderTeleprompter(
  focusMode = false,
  onToggleFocusMode = vi.fn(),
  onReassignGlobalShortcut: (
    action: GlobalShortcutAction,
    shortcut: string,
  ) => Promise<boolean> = vi.fn(async () => true),
) {
  return render(
    <Teleprompter
      document={script}
      focusMode={focusMode}
      onToggleFocusMode={onToggleFocusMode}
      globalShortcuts={{ ...DEFAULT_GLOBAL_SHORTCUTS }}
      onReassignGlobalShortcut={onReassignGlobalShortcut}
    />,
  );
}

describe("Teleprompter", () => {
  beforeEach(() => {
    usePresentationStore.getState().setIsPlaying(false);
    usePresentationStore.getState().setSpeed(1);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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

  it("advances at elapsed-time velocity and stops at the document end", async () => {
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

    fireEvent.click(screen.getByRole("button", { name: "Start scrolling" }));
    await act(async () => {
      callbacks.shift()?.(0);
      callbacks.shift()?.(100);
    });

    expect(viewport.scrollTop).toBe(400);
    expect(screen.getByRole("button", { name: "Start scrolling" })).toBeVisible();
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

  it("allows reassignment of global shortcuts from the shortcut controls", async () => {
    const onReassignGlobalShortcut = vi.fn(async () => true);
    renderTeleprompter(false, vi.fn(), onReassignGlobalShortcut);

    fireEvent.click(screen.getByText("Global shortcuts"));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Play or pause global shortcut" }), {
      key: "P",
      ctrlKey: true,
      shiftKey: true,
    });

    expect(onReassignGlobalShortcut).toHaveBeenCalledWith(
      "toggle-playback",
      "CommandOrControl+Shift+P",
    );
    expect(await screen.findByText("Shortcut set to CommandOrControl+Shift+P.")).toBeVisible();
  });

  it("provides an exit action while focus mode controls are revealed", () => {
    const onToggleFocusMode = vi.fn();
    renderTeleprompter(true, onToggleFocusMode);

    fireEvent.click(screen.getAllByRole("button", { name: "Exit focus mode" })[1]);
    expect(onToggleFocusMode).toHaveBeenCalledOnce();
  });
});
