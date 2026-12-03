import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Teleprompter } from "../src/components/teleprompter/Teleprompter";
import type { ScriptDocument } from "../src/services/documentService";

const script: ScriptDocument = {
  name: "workshop.md",
  path: "C:\\scripts\\workshop.md",
  content: "# Workshop\n\nWelcome to the session.",
};

describe("Teleprompter", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("exposes typography, reading-guide, and speed controls", () => {
    render(<Teleprompter document={script} />);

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
    render(<Teleprompter document={script} />);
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
    render(<Teleprompter document={script} />);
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

    render(<Teleprompter document={script} />);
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
});
