import { describe, it, expect } from "vitest";
import {
  decodeHtmlEntities,
  stripDangerousHtml,
  sanitize,
  estimateDuration,
} from "../sanitize";

describe("sanitize utilities", () => {
  describe("decodeHtmlEntities", () => {
    it("decodes common named entities", () => {
      expect(decodeHtmlEntities("&amp;")).toBe("&");
      expect(decodeHtmlEntities("&lt;")).toBe("<");
      expect(decodeHtmlEntities("&gt;")).toBe(">");
      expect(decodeHtmlEntities("&quot;")).toBe('"');
      expect(decodeHtmlEntities("&#39;")).toBe("'");
      expect(decodeHtmlEntities("&nbsp;")).toBe(" ");
    });

    it("decodes typographic entities", () => {
      expect(decodeHtmlEntities("&ndash;")).toBe("–");
      expect(decodeHtmlEntities("&mdash;")).toBe("—");
      expect(decodeHtmlEntities("&lsquo;")).toBe("\u2018");
      expect(decodeHtmlEntities("&rsquo;")).toBe("\u2019");
      expect(decodeHtmlEntities("&ldquo;")).toBe("\u201C");
      expect(decodeHtmlEntities("&rdquo;")).toBe("\u201D");
    });

    it("decodes decimal numeric entities", () => {
      expect(decodeHtmlEntities("&#65;")).toBe("A");
      expect(decodeHtmlEntities("&#8364;")).toBe("€");
    });

    it("decodes hex numeric entities", () => {
      expect(decodeHtmlEntities("&#x41;")).toBe("A");
      expect(decodeHtmlEntities("&#x20AC;")).toBe("€");
    });

    it("preserves text without entities", () => {
      expect(decodeHtmlEntities("Hello World")).toBe("Hello World");
    });

    it("handles mixed content", () => {
      expect(decodeHtmlEntities("Use &amp; and &lt;tag&gt;")).toBe(
        "Use & and <tag>"
      );
    });
  });

  describe("stripDangerousHtml", () => {
    it("strips script tags and content", () => {
      expect(
        stripDangerousHtml('Hello <script>alert("xss")</script> world')
      ).toBe("Hello  world");
    });

    it("strips self-closing script tags", () => {
      expect(stripDangerousHtml('text <script src="evil.js"/> more')).toBe(
        "text  more"
      );
    });

    it("strips iframe tags", () => {
      expect(
        stripDangerousHtml('text <iframe src="evil.html"></iframe> more')
      ).toBe("text  more");
    });

    it("strips style tags", () => {
      expect(
        stripDangerousHtml("text <style>body{display:none}</style> more")
      ).toBe("text  more");
    });

    it("strips event handler attributes", () => {
      expect(
        stripDangerousHtml('<div onclick="alert(1)">click me</div>')
      ).toBe("<div>click me</div>");
    });

    it("strips javascript: URLs", () => {
      const result = stripDangerousHtml('<a href="javascript:alert(1)">click</a>');
      expect(result).not.toContain("javascript:");
      expect(result).toContain("click");
    });

    it("preserves safe HTML tags", () => {
      expect(stripDangerousHtml("<p>Hello <strong>world</strong></p>")).toBe(
        "<p>Hello <strong>world</strong></p>"
      );
    });

    it("handles case-insensitive tags", () => {
      expect(
        stripDangerousHtml('<SCRIPT>alert("xss")</SCRIPT>')
      ).toBe("");
    });

    it("preserves text without HTML", () => {
      expect(stripDangerousHtml("Just plain text")).toBe("Just plain text");
    });
  });

  describe("sanitize (combined)", () => {
    it("strips dangerous HTML and decodes entities", () => {
      const input = 'Hello &amp; <script>alert("xss")</script> &lt;world&gt;';
      const result = sanitize(input);
      expect(result).not.toContain("<script>");
      expect(result).toContain("&");
      expect(result).toContain("<world>");
    });

    it("preserves unicode characters", () => {
      expect(sanitize("Café ☕ naïve über")).toBe("Café ☕ naïve über");
    });

    it("preserves emoji", () => {
      expect(sanitize("🚀 Launch 🎉")).toBe("🚀 Launch 🎉");
    });
  });

  describe("estimateDuration", () => {
    it("returns 1 minute for very short text", () => {
      expect(estimateDuration("Hello world")).toBe(1);
    });

    it("returns 1 minute for ~200 words", () => {
      const words = Array(200).fill("word").join(" ");
      expect(estimateDuration(words)).toBe(1);
    });

    it("returns 2 minutes for ~400 words", () => {
      const words = Array(400).fill("word").join(" ");
      expect(estimateDuration(words)).toBe(2);
    });

    it("returns 3 minutes for ~500 words", () => {
      const words = Array(500).fill("word").join(" ");
      expect(estimateDuration(words)).toBe(3);
    });

    it("returns 1 for empty string", () => {
      expect(estimateDuration("")).toBe(1);
    });
  });
});
