import { open } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DocumentLoadError,
  openDocument,
  openDocumentFromPath,
  openDroppedDocuments,
} from "../src/services/documentService";

vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/plugin-fs", () => ({ readTextFile: vi.fn() }));

describe("openDocument", () => {
  beforeEach(() => {
    vi.mocked(open).mockReset();
    vi.mocked(readTextFile).mockReset();
  });

  it("returns null when the picker is cancelled", async () => {
    vi.mocked(open).mockResolvedValue(null);

    await expect(openDocument()).resolves.toBeNull();
    expect(readTextFile).not.toHaveBeenCalled();
  });

  it("reads a supported local document", async () => {
    vi.mocked(open).mockResolvedValue("C:\\scripts\\talk.MARKDOWN");
    vi.mocked(readTextFile).mockResolvedValue("# Talk");

    await expect(openDocument()).resolves.toEqual({
      name: "talk.MARKDOWN",
      path: "C:\\scripts\\talk.MARKDOWN",
      content: "# Talk",
    });
  });

  it("rejects empty documents and unsupported file types", async () => {
    vi.mocked(open).mockResolvedValue("C:\\scripts\\empty.txt");
    vi.mocked(readTextFile).mockResolvedValue(" \n ");
    await expect(openDocument()).rejects.toMatchObject<Partial<DocumentLoadError>>({
      reason: "empty",
    });

    vi.mocked(open).mockResolvedValue("C:\\scripts\\notes.pdf");
    await expect(openDocument()).rejects.toMatchObject<Partial<DocumentLoadError>>({
      reason: "unsupported",
    });
    expect(readTextFile).toHaveBeenCalledTimes(1);
  });

  it("surfaces file access failures as a readable error", async () => {
    vi.mocked(open).mockResolvedValue("C:\\scripts\\talk.md");
    vi.mocked(readTextFile).mockRejectedValue(new Error("access denied"));

    await expect(openDocument()).rejects.toMatchObject({ reason: "unreadable" });
  });

  it("loads a dropped file and rejects multiple files", async () => {
    vi.mocked(readTextFile).mockResolvedValue("# Dropped");

    await expect(openDroppedDocuments(["C:\\scripts\\dropped.md"])).resolves.toMatchObject({
      name: "dropped.md",
    });
    await expect(openDroppedDocuments(["one.md", "two.md"])).rejects.toMatchObject({
      reason: "multiple",
    });
    await expect(openDocumentFromPath("C:\\scripts\\unsupported.rtf")).rejects.toMatchObject({
      reason: "unsupported",
    });
  });
});
