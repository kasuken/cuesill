import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useCallback, useEffect, useState } from "react";
import { FileText, FolderOpen, LockKeyhole, RotateCw } from "lucide-react";
import { MarkdownDocument } from "./components/teleprompter/MarkdownDocument";
import {
  DocumentLoadError,
  openDocument,
  openDocumentFromPath,
  openDroppedDocuments,
} from "./services/documentService";
import { useDocumentStore } from "./stores/documentStore";

function getErrorMessage(error: unknown) {
  if (error instanceof DocumentLoadError) {
    switch (error.reason) {
      case "unsupported":
        return "Choose a Markdown or plain-text file.";
      case "empty":
        return "That file is empty. Choose a script with content.";
      case "unreadable":
        return "CueSill couldn't read that file. Check that it still exists and try again.";
      case "multiple":
        return "Drop one script at a time.";
    }
  }

  return "CueSill couldn't open that file. Try choosing it again.";
}

function App() {
  const document = useDocumentStore((state) => state.document);
  const setDocument = useDocumentStore((state) => state.setDocument);
  const recentPaths = useDocumentStore((state) => state.recentPaths);
  const addRecentPath = useDocumentStore((state) => state.addRecentPath);
  const [isOpening, setIsOpening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const loadDocument = useCallback(
    async (load: () => Promise<Awaited<ReturnType<typeof openDocumentFromPath>> | null>) => {
      setErrorMessage(null);
      setIsOpening(true);

      try {
        const selectedDocument = await load();
        if (selectedDocument) {
          setDocument(selectedDocument);
          addRecentPath(selectedDocument.path);
        }
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
      } finally {
        setIsOpening(false);
      }
    },
    [addRecentPath, setDocument],
  );

  const handleOpenDocument = useCallback(() => loadDocument(openDocument), [loadDocument]);

  useEffect(() => {
    if (!isTauri()) {
      return;
    }

    let unlisten: (() => void) | undefined;
    let cancelled = false;

    void getCurrentWebview()
      .onDragDropEvent(({ payload }) => {
        if (payload.type === "enter" || payload.type === "over") {
          setIsDragActive(true);
        } else if (payload.type === "leave") {
          setIsDragActive(false);
        } else {
          setIsDragActive(false);
          void loadDocument(() => openDroppedDocuments(payload.paths));
        }
      })
      .then((stopListening) => {
        if (cancelled) {
          stopListening();
        } else {
          unlisten = stopListening;
        }
      })
      .catch(() => {
        setErrorMessage("CueSill couldn't enable file drop. Use Open a script instead.");
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [loadDocument]);

  return (
    <div className="bg-canvas text-text flex min-h-screen flex-col">
      <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-white/8 px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/branding/cuesill-logo.png"
            className="size-10 shrink-0 rounded-lg object-cover"
            alt=""
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[15px] leading-5 font-semibold tracking-[-0.02em]">CueSill</p>
            <p className="text-muted truncate text-xs leading-4">
              {document?.name ?? "Markdown teleprompter"}
            </p>
          </div>
        </div>

        {document && (
          <div className="flex items-center gap-2">
            {recentPaths.length > 0 && (
              <details className="recent-menu">
                <summary>Recent</summary>
                <div className="recent-menu-list">
                  {recentPaths.map((path) => (
                    <button
                      key={path}
                      type="button"
                      onClick={() => loadDocument(() => openDocumentFromPath(path))}
                      disabled={isOpening}
                    >
                      {path.split(/[\\/]/).pop()}
                    </button>
                  ))}
                </div>
              </details>
            )}
            <button
              className="button-secondary"
              type="button"
              onClick={() => loadDocument(() => openDocumentFromPath(document.path))}
              disabled={isOpening}
              aria-label="Reload current script"
              title="Reload current script"
            >
              <RotateCw aria-hidden="true" size={16} />
            </button>
            <button
              className="button-secondary"
              type="button"
              onClick={handleOpenDocument}
              disabled={isOpening}
            >
              <FolderOpen aria-hidden="true" size={16} />
              <span>{isOpening ? "Opening…" : "Open another"}</span>
            </button>
          </div>
        )}
      </header>

      <main className="flex min-h-0 flex-1 px-5 py-5 sm:px-7 sm:py-7">
        <section
          aria-label="Script reading area"
          aria-busy={isOpening}
          className="bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/8"
        >
          {isDragActive && (
            <div className="drop-indicator" aria-hidden="true">
              Drop one script to open it
            </div>
          )}
          {errorMessage && (
            <p className="px-7 pt-6 text-sm text-red-300" role="alert">
              {errorMessage}
            </p>
          )}
          {document ? (
            <article className="markdown-document min-h-0 flex-1 overflow-y-auto px-7 py-9 sm:px-12 sm:py-12">
              <MarkdownDocument markdown={document.content} />
            </article>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
              <div className="bg-raised text-accent mb-6 grid size-14 place-items-center rounded-2xl border border-white/10">
                <FileText aria-hidden="true" size={25} strokeWidth={1.7} />
              </div>
              <h1 className="max-w-md text-2xl leading-tight font-medium tracking-[-0.035em] sm:text-[30px]">
                A clear line of sight starts here.
              </h1>
              <p className="text-muted mt-3 max-w-sm text-sm leading-6">
                Open a Markdown or text script to see it laid out for reading.
              </p>
              <button
                className="button-primary mt-7"
                type="button"
                onClick={handleOpenDocument}
                disabled={isOpening}
              >
                <FolderOpen aria-hidden="true" size={17} />
                <span>{isOpening ? "Opening…" : "Open a script"}</span>
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="text-muted flex h-11 shrink-0 items-center justify-center gap-2 px-4 text-xs">
        <LockKeyhole aria-hidden="true" size={13} />
        <span>Your scripts stay on this device.</span>
      </footer>
    </div>
  );
}

export default App;
