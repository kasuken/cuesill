import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { DocumentLoadError, openDocument } from "../src/services/documentService";
import { useDocumentStore } from "../src/stores/documentStore";
import { usePresentationStore } from "../src/stores/presentationStore";
import { useSettingsStore } from "../src/stores/settingsStore";
import { DEFAULT_SETTINGS } from "../src/types/settings";

vi.mock("../src/services/documentService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/documentService")>();
  return { ...actual, openDocument: vi.fn() };
});

describe("CueSill window", () => {
  beforeEach(() => {
    vi.mocked(openDocument).mockReset();
    useDocumentStore.getState().setDocument(null);
    useDocumentStore.getState().setRecentPaths([]);
    usePresentationStore.getState().setIsPlaying(false);
    useSettingsStore.getState().replaceSettings(DEFAULT_SETTINGS);
  });

  it("opens a selected script and renders its Markdown", async () => {
    vi.mocked(openDocument).mockResolvedValue({
      name: "workshop.md",
      path: "C:\\scripts\\workshop.md",
      content: "# Welcome to the workshop",
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Open a script" }));

    expect(
      await screen.findByRole("heading", { name: "Welcome to the workshop" }),
    ).toBeVisible();
    expect(screen.getByRole("banner")).toHaveTextContent("workshop.md");
  });

  it("explains when a selected script cannot be read", async () => {
    vi.mocked(openDocument).mockRejectedValue(new DocumentLoadError("unreadable"));

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Open a script" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "CueSill couldn't read that file.",
    );
  });

  it("adds successfully opened scripts to the recent list", async () => {
    vi.mocked(openDocument).mockResolvedValue({
      name: "workshop.md",
      path: "C:\\scripts\\workshop.md",
      content: "# Workshop",
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Open a script" }));
    await screen.findByRole("heading", { name: "Workshop" });

    expect(useDocumentStore.getState().recentPaths).toEqual(["C:\\scripts\\workshop.md"]);
  });

  it("opens a script with Ctrl+O", async () => {
    vi.mocked(openDocument).mockResolvedValue({
      name: "workshop.md",
      path: "C:\\scripts\\workshop.md",
      content: "# Workshop",
    });

    render(<App />);
    fireEvent.keyDown(window, { key: "o", ctrlKey: true });

    expect(await screen.findByRole("heading", { name: "Workshop" })).toBeVisible();
  });

  it("toggles always-on-top and focus mode with their local shortcuts", () => {
    const { container } = render(<App />);

    fireEvent.keyDown(window, { key: "t", ctrlKey: true });
    expect(screen.getByRole("button", { name: "Enable always on top" })).toBeVisible();

    fireEvent.keyDown(window, { key: "f", ctrlKey: true });
    expect(container.firstElementChild).toHaveClass("app-shell--focus");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(container.firstElementChild).not.toHaveClass("app-shell--focus");
  });
});
