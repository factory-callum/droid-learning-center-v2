import type { MDXComponents } from "mdx/types";
import { CalloutBox } from "@/components/CalloutBox";
import { Quiz } from "@/components/Quiz";
import { ExpandableExample } from "@/components/ExpandableExample";
import { CodeBlock } from "@/components/CodeBlock";
import { VideoPlaceholder } from "@/components/VideoPlaceholder";
import type { ComponentPropsWithoutRef } from "react";

/** Shape of props on a code element rendered by rehype-pretty-code. */
interface CodeElementProps {
  "data-language"?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Extracts the language string from a `<code>` element rendered by
 * rehype-pretty-code. The plugin adds `data-language` to the `<code>` tag.
 */
function extractLanguage(
  children: React.ReactNode,
): string | undefined {
  if (
    children &&
    typeof children === "object" &&
    "props" in (children as { props?: unknown })
  ) {
    const child = children as { props: CodeElementProps };
    if (child.props["data-language"]) {
      return child.props["data-language"];
    }
    // Fallback: parse from className like "language-bash"
    const cls = child.props.className ?? "";
    const match = cls.match(/language-(\w+)/);
    if (match) {
      return match[1];
    }
  }
  return undefined;
}

/**
 * Generates a URL-safe slug from heading text content.
 * Used as a fallback when rehype-slug doesn't generate an id (e.g. JSX headings).
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

/**
 * Extracts plain text from React children (handles strings, numbers,
 * and nested elements).
 */
function getTextContent(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(getTextContent).join("");
  if (
    children &&
    typeof children === "object" &&
    "props" in (children as { props?: unknown })
  ) {
    const el = children as { props: { children?: React.ReactNode } };
    return getTextContent(el.props.children);
  }
  return "";
}

type HeadingProps = ComponentPropsWithoutRef<"h2">;

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    // Default HTML element wrappers for consistent styling
    // Also ensure heading IDs for anchor navigation (fallback if rehype-slug misses JSX headings)
    h1: ({ children, id, ...props }: ComponentPropsWithoutRef<"h1">) => (
      <h1
        className="prose-h1"
        id={id ?? slugify(getTextContent(children))}
        {...props}
      >
        {children}
      </h1>
    ),
    h2: ({ children, id, ...props }: HeadingProps) => (
      <h2
        className="prose-h2"
        id={id ?? slugify(getTextContent(children))}
        {...props}
      >
        {children}
      </h2>
    ),
    h3: ({ children, id, ...props }: HeadingProps) => (
      <h3
        className="prose-h3"
        id={id ?? slugify(getTextContent(children))}
        {...props}
      >
        {children}
      </h3>
    ),
    h4: ({ children, id, ...props }: HeadingProps) => (
      <h4
        id={id ?? slugify(getTextContent(children))}
        {...props}
      >
        {children}
      </h4>
    ),
    h5: ({ children, id, ...props }: HeadingProps) => (
      <h5
        id={id ?? slugify(getTextContent(children))}
        {...props}
      >
        {children}
      </h5>
    ),
    h6: ({ children, id, ...props }: HeadingProps) => (
      <h6
        id={id ?? slugify(getTextContent(children))}
        {...props}
      >
        {children}
      </h6>
    ),
    /**
     * Override `pre` to wrap code blocks with the CodeBlock component.
     * rehype-pretty-code renders `<pre><code data-language="...">`, so we
     * extract the language from the child `<code>` element and pass it to
     * CodeBlock for the language label and copy button.
     */
    pre: ({ children, ...props }: ComponentPropsWithoutRef<"pre">) => {
      const language = extractLanguage(children);
      return (
        <CodeBlock language={language}>
          <pre {...props}>{children}</pre>
        </CodeBlock>
      );
    },
    // Interactive components
    CalloutBox,
    Quiz,
    ExpandableExample,
    CodeBlock,
    VideoPlaceholder,
    ...components,
  };
}
