/**
 * Sanitization utilities for parsed content.
 * Strips dangerous HTML (script tags, event handlers) and decodes HTML entities.
 */

/** Map of common HTML entities to their decoded characters. */
const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&lsquo;": "\u2018",
  "&rsquo;": "\u2019",
  "&ldquo;": "\u201C",
  "&rdquo;": "\u201D",
  "&bull;": "•",
  "&hellip;": "…",
  "&copy;": "©",
  "&reg;": "®",
  "&trade;": "™",
};

/** Decode common HTML entities in a string. */
export function decodeHtmlEntities(text: string): string {
  // Decode named entities
  let result = text.replace(
    /&(?:amp|lt|gt|quot|apos|nbsp|ndash|mdash|lsquo|rsquo|ldquo|rdquo|bull|hellip|copy|reg|trade|#39);/gi,
    (match) => HTML_ENTITIES[match.toLowerCase()] ?? match
  );

  // Decode numeric entities (decimal)
  result = result.replace(/&#(\d+);/g, (_match, code) => {
    const num = parseInt(code, 10);
    return num > 0 && num < 0x110000 ? String.fromCodePoint(num) : _match;
  });

  // Decode numeric entities (hex)
  result = result.replace(/&#x([0-9a-fA-F]+);/g, (_match, code) => {
    const num = parseInt(code, 16);
    return num > 0 && num < 0x110000 ? String.fromCodePoint(num) : _match;
  });

  return result;
}

/**
 * Strip all HTML tags that could cause XSS: <script>, <iframe>, <object>,
 * <embed>, <form>, <input>, <style>, <link>, <meta>, event handler attributes.
 * Returns sanitized text content.
 */
export function stripDangerousHtml(text: string): string {
  // Remove <script> and </script> tags and their content
  let result = text.replace(
    /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,
    ""
  );

  // Remove self-closing <script /> tags
  result = result.replace(/<script\b[^>]*\/?>/gi, "");

  // Remove <style> tags and their content
  result = result.replace(
    /<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,
    ""
  );

  // Remove other dangerous tags (but keep their text content)
  result = result.replace(
    /<\/?(iframe|object|embed|form|input|style|link|meta|base)\b[^>]*>/gi,
    ""
  );

  // Remove event handler attributes from any remaining HTML tags
  result = result.replace(
    /\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
    ""
  );

  // Remove javascript: URLs (including the entire href attribute with quotes)
  result = result.replace(
    /\s*href\s*=\s*(?:"[^"]*javascript:[^"]*"|'[^']*javascript:[^']*')/gi,
    ""
  );

  return result;
}

/**
 * Full sanitization pipeline: strip dangerous HTML, then decode entities.
 * Preserves unicode characters (emoji, non-Latin scripts) correctly.
 */
export function sanitize(text: string): string {
  return decodeHtmlEntities(stripDangerousHtml(text));
}

/**
 * Estimate reading duration in minutes based on word count.
 * Uses an average reading speed of ~200 words per minute.
 */
export function estimateDuration(text: string): number {
  const wordCount = text
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}
