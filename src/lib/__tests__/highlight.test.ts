import { describe, it, expect } from "vitest";
import { highlightCode } from "@/lib/highlight";

describe("highlightCode", () => {
  it("returns HTML with Shiki spans for valid code and language", async () => {
    const html = await highlightCode("const x = 42;", "typescript");
    // Should contain a <pre> with Shiki class
    expect(html).toContain("<pre");
    expect(html).toContain("shiki");
    // Should contain styled span elements (syntax tokens)
    expect(html).toContain("<span");
    expect(html).toContain("style=");
    // Should contain the original code text
    expect(html).toContain("const");
    expect(html).toContain("42");
  });

  it("uses the github-dark-default theme", async () => {
    const html = await highlightCode("echo hello", "bash");
    expect(html).toContain("github-dark-default");
  });

  it("returns empty string for unsupported language", async () => {
    const html = await highlightCode("some code", "not-a-real-language-xyz");
    expect(html).toBe("");
  });

  it("handles multi-line code", async () => {
    const code = `function greet(name: string) {
  return \`Hello, \${name}!\`;
}`;
    const html = await highlightCode(code, "typescript");
    expect(html).toContain("<pre");
    expect(html).toContain("function");
    expect(html).toContain("greet");
  });
});
