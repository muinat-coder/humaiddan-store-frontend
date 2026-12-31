import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "ul",
  "ol",
  "li",
  "h3",
  "h4",
];

/**
 * Strict allowlist HTML sanitizer powered by DOMPurify (works on both SSR and client).
 * Removes dangerous elements, strips ALL HTML attributes, and allows only basic formatting tags.
 */
export function sanitizeRichTextHtml(input = "") {
  const raw = String(input || "");
  if (!raw) return "";

  const normalized = raw.replace(/<\s*(\/?)\s*div\b[^>]*>/gi, "<$1p>");
  const clean = DOMPurify.sanitize(normalized, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: [],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "svg",
      "math",
      "noscript",
      "textarea",
      "title",
      "form",
      "input",
      "button",
    ],
  });

  return String(clean || "")
    .replace(/<b>/gi, "<strong>")
    .replace(/<\/b>/gi, "</strong>")
    .replace(/<i>/gi, "<em>")
    .replace(/<\/i>/gi, "</em>")
    .replace(/<p>\s*<\/p>/gi, "")
    .trim();
}

export function isRichHtml(input = "") {
  return /<\/?(p|br|strong|b|em|i|u|ul|ol|li|h3|h4|div)\b/i.test(String(input || ""));
}

export function stripHtmlToText(input = "") {
  return String(input || "")
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/(p|li|h3|h4|div)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function escapePlainTextToHtml(text = "") {
  const escaped = String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .split(/\r?\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${block.replace(/\r?\n/g, "<br>")}</p>`)
    .join("");
}

function escapeHtml(text = "") {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatInlineMarkdown(escapedLine) {
  let out = escapedLine;
  // Links: [label](url) -> keep readable label text (links are stripped by sanitizer)
  out = out.replace(/\[([^\]\n]+)\]\((?:https?:\/\/|mailto:)[^)\s]+\)/gi, "$1");
  // Inline code: `text` -> plain text
  out = out.replace(/`([^`\n]+)`/g, "$1");
  // Strikethrough: ~~text~~ -> plain text
  out = out.replace(/~~([^~\n]+)~~/g, "$1");
  // Bold + italic: ***text*** or ___text___
  out = out.replace(/\*\*\*([^*\n]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  out = out.replace(/___([^_\n]+)___/g, "<strong><em>$1</em></strong>");
  // Bold: **text** or __text__
  out = out.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[\s(>])__([^_\n]+)__(?=[\s.,!?;:)<]|$)/g, "$1<strong>$2</strong>");
  // Italic: *text* or _text_ (avoiding snake_case words like kids_wear)
  out = out.replace(/(^|[^*])\*([^\s*][^*\n]*?)\*(?=[^*]|$)/g, "$1<em>$2</em>");
  out = out.replace(/(^|[\s(>])_([^\s_][^_\n]*?)_(?=[\s.,!?;:)<]|$)/g, "$1<em>$2</em>");
  return out;
}

export function looksLikeMarkdown(input = "") {
  const text = String(input || "");
  if (!text.trim()) return false;
  return (
    /(^|\n)\s{0,3}#{1,6}\s+\S/.test(text) ||
    /(^|\n)\s*[-*+•]\s+\S/.test(text) ||
    /(^|\n)\s*\d+[.)]\s+\S/.test(text) ||
    /(^|\n)\s*>\s+\S/.test(text) ||
    /(^|\n)\s*([-*_])\1{2,}\s*($|\n)/.test(text) ||
    /\*\*[^*\n]+\*\*/.test(text) ||
    /(^|[\s(>])__[^_\n]+__(?=[\s.,!?;:)<]|$)/.test(text) ||
    /(^|[^*])\*[^\s*][^*\n]*?\*(?=[^*]|$)/.test(text) ||
    /(^|[\s(>])_[^\s_][^_\n]*?_(?=[\s.,!?;:)<]|$)/.test(text) ||
    /\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)/i.test(text) ||
    /`[^`\n]+`/.test(text) ||
    /~~[^~\n]+~~/.test(text)
  );
}

/**
 * Converts pasted Markdown text into safe allowlisted HTML matching
 * sanitizeRichTextHtml() tags: p, br, strong, em, u, ul, ol, li, h3, h4.
 */
export function markdownToRichHtml(input = "") {
  const normalized = String(input || "").replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const blocks = [];
  let listType = null;
  let listItems = [];
  let paraLines = [];

  function flushList() {
    if (!listType || listItems.length === 0) return;
    blocks.push(`<${listType}>${listItems.map((item) => `<li>${item}</li>`).join("")}</${listType}>`);
    listType = null;
    listItems = [];
  }

  function flushPara() {
    if (paraLines.length === 0) return;
    blocks.push(`<p>${paraLines.join("<br>")}</p>`);
    paraLines = [];
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      flushPara();
      continue;
    }

    // Horizontal rule (---, ***, ___)
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      flushList();
      flushPara();
      continue;
    }

    // Heading (# .. ######)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      flushList();
      flushPara();
      const level = headingMatch[1].length;
      const tag = level >= 4 ? "h4" : "h3";
      blocks.push(`<${tag}>${formatInlineMarkdown(escapeHtml(headingMatch[2]))}</${tag}>`);
      continue;
    }

    // Unordered list (-, *, +, •)
    const ulMatch = rawLine.match(/^\s*[-*+•]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      if (listType && listType !== "ul") flushList();
      listType = "ul";
      listItems.push(formatInlineMarkdown(escapeHtml(ulMatch[1].trim())));
      continue;
    }

    // Ordered list (1. or 1))
    const olMatch = rawLine.match(/^\s*\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushPara();
      if (listType && listType !== "ol") flushList();
      listType = "ol";
      listItems.push(formatInlineMarkdown(escapeHtml(olMatch[1].trim())));
      continue;
    }

    // Blockquote (> ...)
    const quoteMatch = rawLine.match(/^\s*>\s?(.*)$/);
    if (quoteMatch) {
      flushList();
      flushPara();
      const text = quoteMatch[1].trim();
      if (text) {
        blocks.push(`<p><em>${formatInlineMarkdown(escapeHtml(text))}</em></p>`);
      }
      continue;
    }

    // Regular paragraph line
    flushList();
    paraLines.push(formatInlineMarkdown(escapeHtml(trimmed)));
  }

  flushList();
  flushPara();

  return sanitizeRichTextHtml(blocks.join(""));
}
