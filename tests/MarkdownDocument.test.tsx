import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownDocument } from "../src/components/teleprompter/MarkdownDocument";

describe("MarkdownDocument", () => {
  it("renders GFM tables and task lists", () => {
    render(
      <MarkdownDocument
        markdown={
          "| Step | Status |\n| --- | --- |\n| Check audio | Done |\n\n- [x] Welcome guests"
        }
      />,
    );

    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("does not render raw HTML or remote images", () => {
    const { container } = render(
      <MarkdownDocument
        markdown={
          '<script>alert("unsafe")</script>\n\n![remote](https://example.com/image.png)'
        }
      />,
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });
});
