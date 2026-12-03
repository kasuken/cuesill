export type ReadingPosition = {
  blockId: string;
  relativeOffset: number;
};

function hashText(text: string) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function assignReadingBlockIds(content: HTMLElement) {
  const occurrences = new Map<string, number>();

  for (const child of Array.from(content.children)) {
    if (!(child instanceof HTMLElement)) {
      continue;
    }

    const text = child.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const key = `${child.tagName.toLowerCase()}-${hashText(text)}`;
    const occurrence = occurrences.get(key) ?? 0;
    occurrences.set(key, occurrence + 1);
    child.dataset.readingBlock = `${key}-${occurrence}`;
  }
}

export function captureReadingPosition(
  viewport: HTMLElement,
  content: HTMLElement,
  guideRatio = 1 / 3,
): ReadingPosition | null {
  const guideY = viewport.getBoundingClientRect().top + viewport.clientHeight * guideRatio;
  const blocks = Array.from(content.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && !!child.dataset.readingBlock,
  );
  if (blocks.length === 0) {
    return null;
  }

  const block =
    blocks.find((candidate) => {
      const rect = candidate.getBoundingClientRect();
      return rect.top <= guideY && rect.bottom >= guideY;
    }) ??
    blocks.find((candidate) => candidate.getBoundingClientRect().top > guideY) ??
    blocks[blocks.length - 1];
  const rect = block.getBoundingClientRect();
  const relativeOffset =
    rect.height > 0 ? Math.min(1, Math.max(0, (guideY - rect.top) / rect.height)) : 0;

  return { blockId: block.dataset.readingBlock!, relativeOffset };
}

export function restoreReadingPosition(
  viewport: HTMLElement,
  content: HTMLElement,
  position: ReadingPosition,
  guideRatio = 1 / 3,
) {
  const block = Array.from(content.children).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.dataset.readingBlock === position.blockId,
  );
  if (!block) {
    return false;
  }

  const guideY = viewport.getBoundingClientRect().top + viewport.clientHeight * guideRatio;
  const rect = block.getBoundingClientRect();
  const offset = Math.min(1, Math.max(0, position.relativeOffset));
  viewport.scrollTop += rect.top + rect.height * offset - guideY;
  return true;
}
