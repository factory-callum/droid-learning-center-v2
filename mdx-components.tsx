import type { MDXComponents } from "mdx/types";
import { CalloutBox } from "@/components/CalloutBox";
import { Quiz } from "@/components/Quiz";
import { ExpandableExample } from "@/components/ExpandableExample";
import { CodeBlock } from "@/components/CodeBlock";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    // Default HTML element wrappers for consistent styling
    h1: ({ children, ...props }) => (
      <h1 className="prose-h1" {...props}>
        {children}
      </h1>
    ),
    h2: ({ children, ...props }) => (
      <h2 className="prose-h2" {...props}>
        {children}
      </h2>
    ),
    h3: ({ children, ...props }) => (
      <h3 className="prose-h3" {...props}>
        {children}
      </h3>
    ),
    // Interactive components
    CalloutBox,
    Quiz,
    ExpandableExample,
    CodeBlock,
    ...components,
  };
}
