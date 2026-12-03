import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownDocumentProps = {
  markdown: string;
};

export function MarkdownDocument({ markdown }: MarkdownDocumentProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ children }) => (
          <span className="text-accent underline decoration-dotted underline-offset-4">
            {children}
          </span>
        ),
        img: () => null,
      }}
    >
      {markdown}
    </ReactMarkdown>
  );
}
