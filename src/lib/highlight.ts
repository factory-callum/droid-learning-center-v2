import { codeToHtml } from "shiki";

/**
 * Highlight a code string using Shiki and return the generated HTML.
 *
 * Uses the 'github-dark-default' theme to match the original MDX pipeline
 * (rehype-pretty-code) configuration in next.config.ts.
 *
 * The function is async because Shiki lazily loads grammars/themes on first use.
 */
export async function highlightCode(
  code: string,
  lang: string
): Promise<string> {
  try {
    const html = await codeToHtml(code, {
      lang,
      theme: "github-dark-default",
    });
    return html;
  } catch {
    // If the language is not supported or any error occurs,
    // return empty string to signal "no highlighted HTML available"
    return "";
  }
}
