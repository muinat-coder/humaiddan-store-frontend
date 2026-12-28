"use client";

import { useEffect, useRef } from "react";
import {
  Bold,
  Heading3,
  Italic,
  List,
  ListOrdered,
  RemoveFormatting,
  Underline,
} from "lucide-react";
import {
  escapePlainTextToHtml,
  isRichHtml,
  looksLikeMarkdown,
  markdownToRichHtml,
  sanitizeRichTextHtml,
  stripHtmlToText,
} from "@/lib/rich-text";

const TOOLBAR_ACTIONS = [
  { cmd: "bold", label: "Bold", icon: Bold },
  { cmd: "italic", label: "Italic", icon: Italic },
  { cmd: "underline", label: "Underline", icon: Underline },
  { cmd: "formatBlock", value: "h3", label: "Subheading", icon: Heading3 },
  { cmd: "insertUnorderedList", label: "Bullet list", icon: List },
  { cmd: "insertOrderedList", label: "Numbered list", icon: ListOrdered },
  { cmd: "removeFormat", label: "Clear formatting", icon: RemoveFormatting },
];

export function RichTextEditor({
  id,
  value = "",
  onChange,
  placeholder = "Describe fabric quality, mix of styles, fit, and what comes in each bundle...",
  readOnly = false,
  error = false,
  ariaLabel = "Description",
}) {
  const editorRef = useRef(null);
  const lastEmittedRef = useRef(null);

  // Sync external value (e.g. duplicate product / initial load) without breaking cursor
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value === lastEmittedRef.current) return;
    const html = value
      ? isRichHtml(value)
        ? sanitizeRichTextHtml(value)
        : escapePlainTextToHtml(value)
      : "";
    el.innerHTML = html;
    lastEmittedRef.current = value;
  }, [value]);

  function emitChange() {
    if (readOnly) return;
    const el = editorRef.current;
    if (!el) return;
    const cleaned = sanitizeRichTextHtml(el.innerHTML);
    const hasText = stripHtmlToText(cleaned).length > 0;
    const nextVal = hasText ? cleaned : "";
    lastEmittedRef.current = nextVal;
    onChange?.(nextVal);
  }

  function applyCommand(cmd, cmdValue) {
    if (readOnly) return;
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      if (cmd === "formatBlock") {
        const current = document.queryCommandValue("formatBlock");
        const nextTag = String(current || "").toLowerCase() === "h3" ? "p" : cmdValue;
        document.execCommand("formatBlock", false, nextTag);
      } else {
        document.execCommand(cmd, false, cmdValue);
      }
    } catch {
      // Fallback gracefully if a browser blocks execCommand
    }
    emitChange();
  }

  function handlePaste(e) {
    if (readOnly) return;
    e.preventDefault();
    const el = editorRef.current;
    const plain = e.clipboardData?.getData("text/plain") || "";
    if (!plain || !el) return;

    if (looksLikeMarkdown(plain)) {
      const html = markdownToRichHtml(plain);
      if (html) {
        const currentlyEmpty = stripHtmlToText(el.innerHTML).length === 0;
        if (currentlyEmpty) {
          el.innerHTML = html;
          // Move caret to end of inserted content
          try {
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            const sel = window.getSelection();
            sel?.removeAllRanges();
            sel?.addRange(range);
          } catch {
            // Ignore selection errors
          }
        } else {
          try {
            document.execCommand("insertHTML", false, html);
          } catch {
            const sel = window.getSelection();
            if (sel?.rangeCount) {
              const range = sel.getRangeAt(0);
              range.deleteContents();
              const frag = range.createContextualFragment(html);
              range.insertNode(frag);
              range.collapse(false);
            }
          }
        }
        emitChange();
        return;
      }
    }

    try {
      document.execCommand("insertText", false, plain);
    } catch {
      const sel = window.getSelection();
      if (sel?.rangeCount) {
        sel.deleteFromDocument();
        sel.getRangeAt(0).insertNode(document.createTextNode(plain));
      }
    }
    emitChange();
  }

  const isEmpty = stripHtmlToText(value).length === 0;

  return (
    <div
      className={`mt-1.5 overflow-hidden rounded-xl border transition-shadow ${
        readOnly
          ? "cursor-not-allowed border-[#E5E3DC] bg-[#F4F3EF]"
          : error
            ? "border-error-500 bg-white focus-within:border-error-500 focus-within:ring-2 focus-within:ring-error-500/15"
            : "border-[#DCE3EE] bg-white focus-within:border-[#0D1A3D] focus-within:ring-2 focus-within:ring-[#0D1A3D]/10"
      }`}
    >
      {/* Compact Touch-Friendly Toolbar */}
      <div
        role="toolbar"
        aria-label="Description formatting"
        aria-disabled={readOnly ? "true" : undefined}
        className={`flex flex-wrap items-center gap-1 border-b px-2 py-1.5 ${
          readOnly
            ? "border-[#E5E3DC] bg-[#ECEAE3]/70 opacity-70"
            : "border-[#EEF2F7] bg-[#F6F8FB]"
        }`}
      >
        {TOOLBAR_ACTIONS.map(({ cmd, value: cmdValue, label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            disabled={readOnly}
            title={label}
            aria-label={label}
            onMouseDown={(e) => {
              // Keep editor text selection intact when tapping toolbar buttons
              e.preventDefault();
              applyCommand(cmd, cmdValue);
            }}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-[#475569] transition-colors hover:bg-white hover:text-[#0D1A3D] hover:shadow-2xs active:scale-[0.94] disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#475569] disabled:hover:shadow-none sm:size-8"
          >
            <Icon className="size-4 sm:size-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        ))}
        <span className="ml-auto hidden pr-1.5 text-[10.5px] font-medium text-[#94A3B8] sm:inline">
          {readOnly ? "Saved" : "Rich text"}
        </span>
      </div>

      {/* Editable Content Surface */}
      <div className="relative">
        {isEmpty && !readOnly && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 right-3.5 top-3 select-none text-sm leading-relaxed text-[#94A3B8]"
          >
            {placeholder}
          </p>
        )}
        <div
          ref={editorRef}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-readonly={readOnly ? "true" : undefined}
          aria-label={ariaLabel}
          contentEditable={!readOnly}
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          onPaste={handlePaste}
          className={`min-h-[132px] max-h-[320px] overflow-y-auto px-3.5 py-3 text-base leading-relaxed focus:outline-none sm:text-sm [&_h3]:mt-2 [&_h3]:mb-1 [&_h3]:font-display [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:text-[#0D1A3D] [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 ${
            readOnly ? "cursor-not-allowed text-[#475569]" : "text-[#0D1A3D]"
          }`}
        />
      </div>
    </div>
  );
}
