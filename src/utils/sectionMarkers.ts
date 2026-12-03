export type SectionMarker = {
  heading: HTMLElement;
  title: string;
  scrollTop: number;
  progress: number;
};

export function getSectionScrollTop(viewport: HTMLElement, heading: HTMLElement) {
  const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
  const guideY = viewport.getBoundingClientRect().top + viewport.clientHeight / 3;
  return Math.min(
    maxScroll,
    Math.max(0, viewport.scrollTop + heading.getBoundingClientRect().top - guideY),
  );
}

export function measureSectionMarkers(
  viewport: HTMLElement,
  content: HTMLElement,
): SectionMarker[] {
  const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);

  return Array.from(content.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6"))
    .map((heading) => {
      const scrollTop = getSectionScrollTop(viewport, heading);
      return {
        heading,
        title: heading.textContent?.replace(/\s+/g, " ").trim() ?? "",
        scrollTop,
        progress: maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0,
      };
    })
    .filter((marker) => marker.title.length > 0);
}
