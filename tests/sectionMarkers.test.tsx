import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SectionMarkers } from "../src/components/teleprompter/SectionMarkers";
import { measureSectionMarkers, type SectionMarker } from "../src/utils/sectionMarkers";

function rectangle(top: number): DOMRect {
  return { top } as DOMRect;
}

describe("section markers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("measures headings against the reading guide and clamps the ends", () => {
    const viewport = document.createElement("div");
    const content = document.createElement("article");
    content.innerHTML =
      "<h1>Introduction</h1><p>Text</p><h2>Details <em>here</em></h2><h3>End</h3>";
    Object.defineProperties(viewport, {
      clientHeight: { value: 150 },
      scrollHeight: { value: 1050 },
      scrollTop: { value: 100 },
    });
    viewport.getBoundingClientRect = () => rectangle(100);
    const headings = content.querySelectorAll("h1, h2, h3");
    headings[0].getBoundingClientRect = () => rectangle(0);
    headings[1].getBoundingClientRect = () => rectangle(450);
    headings[2].getBoundingClientRect = () => rectangle(2000);

    const markers = measureSectionMarkers(viewport, content);
    expect(markers.map(({ title, scrollTop }) => [title, scrollTop])).toEqual([
      ["Introduction", 0],
      ["Details here", 400],
      ["End", 900],
    ]);
    expect(markers[1].progress).toBeCloseTo((400 / 900) * 100);
  });

  it("groups nearby headings without making any section unreachable", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    const makeMarker = (title: string, progress: number): SectionMarker => ({
      heading: document.createElement("h2"),
      title,
      scrollTop: progress * 10,
      progress,
    });
    const markers = [makeMarker("Intro", 0), makeMarker("Intro", 2), makeMarker("End", 75)];
    const navigate = vi.fn();
    render(<SectionMarkers markers={markers} onNavigate={navigate} />);

    const group = screen.getByLabelText("2 nearby sections");
    fireEvent.click(group);
    fireEvent.keyDown(group, { key: "Escape" });
    expect(group.parentElement).not.toHaveAttribute("open");
    expect(group).toHaveFocus();
    fireEvent.click(group);
    fireEvent.click(screen.getByRole("button", { name: "Jump to Intro (section 2)" }));
    expect(navigate).toHaveBeenCalledWith(markers[1]);
    expect(screen.getByLabelText("2 nearby sections").parentElement).not.toHaveAttribute(
      "open",
    );
    expect(screen.getByLabelText("2 nearby sections")).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Jump to End (section 3)" }));
    expect(navigate).toHaveBeenLastCalledWith(markers[2]);
  });

  it("renders no navigation when the document has no headings", () => {
    const { container } = render(<SectionMarkers markers={[]} onNavigate={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
