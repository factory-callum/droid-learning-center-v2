"use client";

import React from "react";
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
 * Renders inline markdown formatting (bold, code, italic) as React elements.
 * Returns an array of ReactNode that React will safely render — no
 * dangerouslySetInnerHTML needed.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  // Pattern matches inline code (`...`), bold (**...**), or italic (*...*)
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*|(?<!\*)\*(?!\*)([^*]+)\*(?!\*)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let keyIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    // Push any text before this match
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined) {
      // Inline code — explicit monospace styling ensures rendering even outside .prose
      nodes.push(
        <code
          key={keyIndex++}
          className="inline-code"
        >
          {match[1]}
        </code>
      );
    } else if (match[2] !== undefined) {
      // Bold
      nodes.push(<strong key={keyIndex++}>{match[2]}</strong>);
    } else if (match[3] !== undefined) {
      // Italic
      nodes.push(<em key={keyIndex++}>{match[3]}</em>);
    }

    lastIndex = match.index + match[0].length;
  }

  // Push any remaining text after the last match
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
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
      return <p>{renderInlineMarkdown(block.text ?? "")}</p>;

    case "heading": {
      const level = block.level ?? 2;
      const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      return <Tag>{block.text}</Tag>;
    }

    case "code":
      return (
        <CodeBlock language={block.language}>
          {block.highlightedHtml ? (
            <div dangerouslySetInnerHTML={{ __html: block.highlightedHtml }} />
          ) : (
            <pre>
              <code className={block.language ? `language-${block.language}` : undefined}>
                {block.code}
              </code>
            </pre>
          )}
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
          <p>{renderInlineMarkdown(block.text ?? "")}</p>
        </CalloutBox>
      );

    case "list": {
      const items = block.items ?? [];
      if (block.ordered) {
        return (
          <ol>
            {items.map((item, i) => (
              <li key={i}>{renderInlineMarkdown(item)}</li>
            ))}
          </ol>
        );
      }
      return (
        <ul>
          {items.map((item, i) => (
            <li key={i}>{renderInlineMarkdown(item)}</li>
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
                <th key={i}>{renderInlineMarkdown(header)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(block.rows ?? []).map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci}>{renderInlineMarkdown(cell)}</td>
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
            <p>{renderInlineMarkdown(block.text ?? "")}</p>
          )}
        </ExpandableExample>
      );

    default:
      return null;
  }
}
