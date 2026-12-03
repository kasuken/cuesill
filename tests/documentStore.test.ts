import { beforeEach, describe, expect, it } from "vitest";
import { useDocumentStore } from "../src/stores/documentStore";

describe("recent document paths", () => {
  beforeEach(() => {
    useDocumentStore.getState().setRecentPaths([]);
  });

  it("moves a reopened path to the front and keeps at most ten", () => {
    const store = useDocumentStore.getState();
    for (let index = 0; index < 11; index += 1) {
      store.addRecentPath(`script-${index}.md`);
    }

    useDocumentStore.getState().addRecentPath("script-5.md");
    const recentPaths = useDocumentStore.getState().recentPaths;

    expect(recentPaths).toHaveLength(10);
    expect(recentPaths[0]).toBe("script-5.md");
    expect(recentPaths.filter((path) => path === "script-5.md")).toHaveLength(1);
  });
});
