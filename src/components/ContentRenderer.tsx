"use client";

import { Quiz } from "@/components/Quiz";
import { CalloutBox } from "@/components/CalloutBox";
import type { CalloutVariant } from "@/components/CalloutBox";
import { CodeBlock } from "@/components/CodeBlock";
import { ExpandableExample } from "@/components/ExpandableExample";
import { VideoPlaceholder } from "@/components/VideoPlaceholder";
import type { ContentBlock } from "@/types";

interface ContentRendererProps {
  /** Array of structured content blocks from the database. */
  content: ContentBlock[];
}

/**
 * Renders inline markdown formatting (bold, code, italic) to HTML.
 * Only handles trusted content from the database — no user input.
 */
function renderInlineMarkdown(text: string): string {
  return text
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(?<!\*)(\*)(?!\*)([^*]+)\*(?!\*)/g, "<em>$2</em>");
}

/**
 * ContentRenderer — renders structured JSON content blocks from the database
 * using existing React components (Quiz, CalloutBox, CodeBlock, etc.).
 *
 * Replaces the previous MDX dynamic import approach. Each content block has
 * a `type` field that determines which component renders it.
 */
export function ContentRenderer({ content }: ContentRendererProps) {
  return (
    <>
      {content.map((block, index) => (
        <ContentBlockRenderer key={index} block={block} />
      ))}
    </>
  );
}

function ContentBlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "video":
      return <VideoPlaceholder />;

    case "paragraph":
      return (
        <p
          dangerouslySetInnerHTML={{
            __html: renderInlineMarkdown(block.text ?? ""),
          }}
        />
      );

    case "heading": {
      const level = block.level ?? 2;
      const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      return <Tag>{block.text}</Tag>;
    }

    case "code":
      return (
        <CodeBlock language={block.language}>
          <pre>
            <code>{block.code}</code>
          </pre>
        </CodeBlock>
      );

    case "quiz":
      return (
        <Quiz
          question={block.question ?? ""}
          options={block.options ?? []}
          correctIndex={block.correctIndex ?? 0}
          explanation={block.explanation ?? ""}
        />
      );

    case "callout":
      return (
        <CalloutBox type={(block.calloutType ?? "info") as CalloutVariant}>
          <p
            dangerouslySetInnerHTML={{
              __html: renderInlineMarkdown(block.text ?? ""),
            }}
          />
        </CalloutBox>
      );

    case "list": {
      const items = block.items ?? [];
      if (block.ordered) {
        return (
          <ol>
            {items.map((item, i) => (
              <li
                key={i}
                dangerouslySetInnerHTML={{
                  __html: renderInlineMarkdown(item),
                }}
              />
            ))}
          </ol>
        );
      }
      return (
        <ul>
          {items.map((item, i) => (
            <li
              key={i}
              dangerouslySetInnerHTML={{
                __html: renderInlineMarkdown(item),
              }}
            />
          ))}
        </ul>
      );
    }

    case "table":
      return (
        <table>
          <thead>
            <tr>
              {(block.headers ?? []).map((header, i) => (
                <th
                  key={i}
                  dangerouslySetInnerHTML={{
                    __html: renderInlineMarkdown(header),
                  }}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {(block.rows ?? []).map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    dangerouslySetInnerHTML={{
                      __html: renderInlineMarkdown(cell),
                    }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );

    case "expandable":
      return (
        <ExpandableExample title={block.title ?? ""}>
          {block.children ? (
            <ContentRenderer content={block.children} />
          ) : (
            <p
              dangerouslySetInnerHTML={{
                __html: renderInlineMarkdown(block.text ?? ""),
              }}
            />
          )}
        </ExpandableExample>
      );

    default:
      return null;
  }
}
