import sanitizeHtml from "sanitize-html";

/** Allow only what the rich-text editor can produce. Applied on the server before anything is stored. */
export function sanitizeRichText(html: string | null | undefined): string | null {
  if (!html) return null;
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "em", "u", "s", "code", "pre", "blockquote", "ul", "ol", "li", "a", "hr"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }) },
  }).trim();
  const hasText = sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} }).trim().length > 0;
  return hasText ? clean : null;
}
