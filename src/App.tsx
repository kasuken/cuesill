import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, FolderOpen, LockKeyhole, Pin, PinOff, RotateCw } from "lucide-react";
import { Teleprompter } from "./components/teleprompter/Teleprompter";
import {
  DocumentLoadError,
  openDocument,
  openDocumentFromPath,
  openDroppedDocuments,
} from "./services/documentService";
import {
  createGlobalShortcutManager,
  DEFAULT_GLOBAL_SHORTCUTS,
  type GlobalShortcutAction,
  type GlobalShortcutMap,
} from "./services/globalShortcutService";
import { useDocumentStore } from "./stores/documentStore";
import { usePresentationStore } from "./stores/presentationStore";
import { isEditableTarget } from "./utils/keyboard";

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
  const [focusMode, setFocusMode] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [globalShortcutMessage, setGlobalShortcutMessage] = useState<string | null>(null);
  const [globalShortcuts, setGlobalShortcuts] = useState<GlobalShortcutMap>({
    ...DEFAULT_GLOBAL_SHORTCUTS,
  });
  const globalShortcutManagerRef = useRef<ReturnType<
    typeof createGlobalShortcutManager
  > | null>(null);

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
  const handleToggleAlwaysOnTop = useCallback(async () => {
    const nextValue = !alwaysOnTop;
    if (isTauri()) {
      try {
        await getCurrentWindow().setAlwaysOnTop(nextValue);
      } catch {
        setErrorMessage("CueSill couldn't change the always-on-top setting.");
        return;
      }
    }
    setAlwaysOnTop(nextValue);
  }, [alwaysOnTop]);

  const toggleWindowVisibility = useCallback(async () => {
    const currentWindow = getCurrentWindow();
    try {
      if (await currentWindow.isVisible()) {
        await currentWindow.hide();
      } else {
        await currentWindow.show();
        await currentWindow.setFocus();
      }
    } catch {
      setGlobalShortcutMessage(
        "CueSill couldn't show or hide its window. Local controls still work.",
      );
    }
  }, []);

  const handleGlobalShortcut = useCallback(
    (action: GlobalShortcutAction) => {
      const presentation = usePresentationStore.getState();
      switch (action) {
        case "toggle-playback":
          presentation.togglePlayback();
          break;
        case "increase-speed":
          presentation.setSpeed(presentation.speed + 0.25);
          break;
        case "decrease-speed":
          presentation.setSpeed(presentation.speed - 0.25);
          break;
        case "toggle-window":
          void toggleWindowVisibility();
          break;
      }
    },
    [toggleWindowVisibility],
  );
  const handleReassignGlobalShortcut = useCallback(
    async (action: GlobalShortcutAction, shortcut: string) => {
      const manager = globalShortcutManagerRef.current;
      if (!manager) {
        return false;
      }

      try {
        const reassigned = await manager.reassign(action, shortcut);
        if (reassigned) {
          setGlobalShortcuts((current) => ({ ...current, [action]: shortcut }));
        }
        return reassigned;
      } catch (error) {
        console.error("CueSill couldn't update a global shortcut.", error);
        setGlobalShortcutMessage(
          "CueSill couldn't update that shortcut. Existing shortcuts remain active.",
        );
        return false;
      }
    },
    [],
  );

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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }

      const commandKey = event.ctrlKey || event.metaKey;
      if (commandKey && event.key.toLowerCase() === "o") {
        event.preventDefault();
        handleOpenDocument();
      } else if (commandKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        void handleToggleAlwaysOnTop();
      } else if (commandKey && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setFocusMode((enabled) => !enabled);
      } else if (event.key === "Escape" && focusMode) {
        event.preventDefault();
        setFocusMode(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [focusMode, handleOpenDocument, handleToggleAlwaysOnTop]);

  useEffect(() => {
    if (!isTauri()) {
      return;
    }

    let cancelled = false;
    let registered = false;
    const manager = createGlobalShortcutManager(handleGlobalShortcut);
    globalShortcutManagerRef.current = manager;

    void manager
      .registerDefaults()
      .then((unavailable) => {
        registered = true;
        if (cancelled) {
          void manager.dispose().catch((error: unknown) => {
            console.error("CueSill couldn't unregister global shortcuts.", error);
          });
          return;
        }

        if (unavailable.length > 0) {
          const names = unavailable.map(({ shortcut }) => shortcut).join(", ");
          setGlobalShortcutMessage(
            `System-wide shortcuts unavailable: ${names}. Local controls still work.`,
          );
        }
      })
      .catch((error: unknown) => {
        console.error("CueSill couldn't register global shortcuts.", error);
        if (!cancelled) {
          setGlobalShortcutMessage(
            "System-wide shortcuts couldn't be enabled. Local controls still work.",
          );
        }
      });

    return () => {
      cancelled = true;
      if (globalShortcutManagerRef.current === manager) {
        globalShortcutManagerRef.current = null;
      }
      if (registered) {
        void manager.dispose().catch((error: unknown) => {
          console.error("CueSill couldn't unregister global shortcuts.", error);
        });
      }
    };
  }, [handleGlobalShortcut]);

  return (
    <div
      className={`app-shell bg-canvas text-text flex min-h-screen flex-col ${focusMode ? "app-shell--focus" : ""}`}
    >
      <header
        className={`app-header flex h-[72px] shrink-0 items-center justify-between border-b border-white/8 px-6 ${focusMode ? "app-header--focus" : ""}`}
      >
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
        <button
          className="button-secondary always-on-top"
          type="button"
          aria-label={alwaysOnTop ? "Disable always on top" : "Enable always on top"}
          aria-pressed={alwaysOnTop}
          title={alwaysOnTop ? "Always on top" : "Not always on top"}
          onClick={() => void handleToggleAlwaysOnTop()}
        >
          {alwaysOnTop ? (
            <Pin aria-hidden="true" size={16} />
          ) : (
            <PinOff aria-hidden="true" size={16} />
          )}
        </button>
      </header>

      <main
        className={`app-main flex min-h-0 flex-1 px-5 py-5 sm:px-7 sm:py-7 ${focusMode ? "app-main--focus" : ""}`}
      >
        <section
          aria-label="Script reading area"
          aria-busy={isOpening}
          className={`app-reading-panel bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/8 ${focusMode ? "app-reading-panel--focus" : ""}`}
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
          {globalShortcutMessage && (
            <p className="px-7 pt-3 text-sm text-amber-200" role="alert">
              {globalShortcutMessage}
            </p>
          )}
          {document ? (
            <Teleprompter
              document={document}
              focusMode={focusMode}
              globalShortcuts={globalShortcuts}
              onReassignGlobalShortcut={handleReassignGlobalShortcut}
              onToggleFocusMode={() => setFocusMode((enabled) => !enabled)}
            />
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

      <footer
        className={`app-footer text-muted flex h-11 shrink-0 items-center justify-center gap-2 px-4 text-xs ${focusMode ? "app-footer--focus" : ""}`}
      >
        <LockKeyhole aria-hidden="true" size={13} />
        <span>Your scripts stay on this device.</span>
      </footer>
    </div>
  );
}

export default App;
