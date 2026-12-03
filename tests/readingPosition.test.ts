import { describe, expect, it, vi } from "vitest";
import {
  assignReadingBlockIds,
  captureReadingPosition,
  restoreReadingPosition,
} from "../src/utils/readingPosition";

function setRect(element: HTMLElement, top: number, height: number) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: top,
    top,
    left: 0,
    right: 500,
    bottom: top + height,
    width: 500,
    height,
    toJSON: () => ({}),
  });
}

describe("reading position preservation", () => {
  it("assigns repeatable identifiers to rendered blocks", () => {
    const content = document.createElement("article");
    content.innerHTML = "<p>Opening line</p><p>Opening line</p>";

    assignReadingBlockIds(content);
    const firstIds = Array.from(
      content.children,
      (child) => (child as HTMLElement).dataset.readingBlock,
    );
    assignReadingBlockIds(content);

    expect(
      Array.from(content.children, (child) => (child as HTMLElement).dataset.readingBlock),
    ).toEqual(firstIds);
    expect(new Set(firstIds).size).toBe(2);
  });

  it("restores the same relative point in a stable block after reflow", () => {
    const viewport = document.createElement("div");
    const content = document.createElement("article");
    Object.defineProperty(viewport, "clientHeight", { value: 300 });
    setRect(viewport, 0, 300);
    content.innerHTML = "<p>Opening line</p>";
    assignReadingBlockIds(content);
    const block = content.firstElementChild as HTMLElement;
    setRect(block, 50, 100);

    const position = captureReadingPosition(viewport, content);
    expect(position?.relativeOffset).toBeCloseTo(0.5);

    setRect(block, 40, 200);
    if (!position) {
      throw new Error("Expected a reading position to be captured.");
    }
    expect(restoreReadingPosition(viewport, content, position)).toBe(true);
    expect(viewport.scrollTop).toBe(40);
  });
});
