import { create } from "zustand";
import type { ScriptDocument } from "../services/documentService";

type DocumentState = {
  document: ScriptDocument | null;
  recentPaths: string[];
  setDocument: (document: ScriptDocument | null) => void;
  setRecentPaths: (paths: string[]) => void;
  addRecentPath: (path: string) => void;
};

export const useDocumentStore = create<DocumentState>((set) => ({
  document: null,
  recentPaths: [],
  setDocument: (document) => set({ document }),
  setRecentPaths: (recentPaths) => set({ recentPaths: recentPaths.slice(0, 10) }),
  addRecentPath: (path) =>
    set((state) => ({
      recentPaths: [
        path,
        ...state.recentPaths.filter((recentPath) => recentPath !== path),
      ].slice(0, 10),
    })),
}));
