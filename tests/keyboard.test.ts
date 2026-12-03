import { describe, expect, it } from "vitest";
import { toGlobalShortcut } from "../src/utils/keyboard";

describe("keyboard shortcuts", () => {
  it("builds portable combinations from modifier and key events", () => {
    expect(
      toGlobalShortcut(
        new KeyboardEvent("keydown", {
          key: "P",
          ctrlKey: true,
          shiftKey: true,
        }),
      ),
    ).toBe("CommandOrControl+Shift+P");

    expect(
      toGlobalShortcut(
        new KeyboardEvent("keydown", {
          key: "ArrowUp",
          metaKey: true,
          altKey: true,
        }),
      ),
    ).toBe("CommandOrControl+Alt+ArrowUp");
  });

  it("rejects bare keys and modifier-only events", () => {
    expect(toGlobalShortcut(new KeyboardEvent("keydown", { key: "P" }))).toBeNull();
    expect(
      toGlobalShortcut(
        new KeyboardEvent("keydown", {
          key: "Shift",
          ctrlKey: true,
        }),
      ),
    ).toBeNull();
  });
});
