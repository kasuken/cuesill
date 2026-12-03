import { open } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";

export type ScriptDocument = {
  name: string;
  path: string;
  content: string;
};

type DocumentLoadFailure = "unsupported" | "empty" | "unreadable" | "multiple";

export class DocumentLoadError extends Error {
  constructor(readonly reason: DocumentLoadFailure) {
    super(reason);
    this.name = "DocumentLoadError";
  }
}

const supportedExtensions = new Set(["md", "markdown", "txt"]);

export async function openDocument(): Promise<ScriptDocument | null> {
  const selectedPath = await open({
    multiple: false,
    filters: [
      {
        name: "Scripts",
        extensions: [...supportedExtensions],
      },
    ],
  });

  if (typeof selectedPath !== "string") {
    return null;
  }

  return openDocumentFromPath(selectedPath);
}

export async function openDocumentFromPath(path: string): Promise<ScriptDocument> {
  const extension = path.split(/[\\/]/).pop()?.split(".").pop()?.toLowerCase();
  if (!extension || !supportedExtensions.has(extension)) {
    throw new DocumentLoadError("unsupported");
  }

  let content: string;
  try {
    content = await readTextFile(path);
  } catch {
    throw new DocumentLoadError("unreadable");
  }

  if (!content.trim()) {
    throw new DocumentLoadError("empty");
  }

  const name = path.split(/[\\/]/).pop() || "Untitled script";
  return { name, path, content };
}

export async function openDroppedDocuments(paths: string[]): Promise<ScriptDocument> {
  if (paths.length !== 1) {
    throw new DocumentLoadError("multiple");
  }

  return openDocumentFromPath(paths[0]);
}
