"use client";

import { useEffect, useRef, useState } from "react";

export function PolicyToc({ items = [], ariaLabel = "On this page" }) {
  const [activeId, setActiveId] = useState(items[0]?.id || "");
  const navRef = useRef(null);

  useEffect(() => {
    if (!items.length) return;

    const getElements = () =>
      items
        .map((item) => document.getElementById(item.id))
        .filter(Boolean);

    const resolveActiveFromScroll = () => {
      const elements = getElements();
      if (!elements.length) return;

      // If scrolled near the bottom of the page, highlight the final section.
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (scrollBottom >= docHeight - 64) {
        setActiveId(elements[elements.length - 1].id);
        return;
      }

      // Highlight the last section whose heading has passed the sticky header offset.
      const offset = 156;
      let current = elements[0].id;
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= offset) {
          current = el.id;
        } else {
          break;
        }
      }
      setActiveId(current);
    };

    const observer = new IntersectionObserver(
      () => {
        resolveActiveFromScroll();
      },
      {
        rootMargin: "-120px 0px -55% 0px",
        threshold: [0, 0.25, 0.5, 1],
      }
    );

    const elements = getElements();
    elements.forEach((el) => observer.observe(el));

    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && items.some((item) => item.id === hash)) {
        setActiveId(hash);
      }
    };

    // Respect initial URL hash or compute from current scroll position.
    const initialHash = window.location.hash.replace(/^#/, "");
    if (initialHash && items.some((item) => item.id === initialHash)) {
      setActiveId(initialHash);
    } else {
      resolveActiveFromScroll();
    }

    window.addEventListener("scroll", resolveActiveFromScroll, { passive: true });
    window.addEventListener("resize", resolveActiveFromScroll, { passive: true });
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", resolveActiveFromScroll);
      window.removeEventListener("resize", resolveActiveFromScroll);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [items]);

  // Keep active TOC item visible inside the sticky rail without scrolling the page.
  useEffect(() => {
    const container = navRef.current;
    if (!container || !activeId) return;
    const activeLink = container.querySelector(`[data-toc-id="${activeId}"]`);
    if (!activeLink) return;

    const cRect = container.getBoundingClientRect();
    const lRect = activeLink.getBoundingClientRect();
    if (lRect.top < cRect.top + 8) {
      container.scrollTop -= cRect.top - lRect.top + 12;
    } else if (lRect.bottom > cRect.bottom - 8) {
      container.scrollTop += lRect.bottom - cRect.bottom + 12;
    }
  }, [activeId]);

  return (
    <aside className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:flex lg:flex-col">
      <p className="shrink-0 text-[10.5px] font-bold uppercase tracking-[0.16em] text-gray-400">
        On This Page
      </p>
      <nav
        ref={navRef}
        aria-label={ariaLabel}
        className="mt-3.5 overflow-y-auto pr-1"
      >
        <ol className="space-y-1">
          {items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  data-toc-id={item.id}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => setActiveId(item.id)}
                  className={`group relative flex items-baseline gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] leading-snug transition-colors ${
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-600 hover:bg-[#EEF1F7]/65 hover:text-[#0D1A3D]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1.5 left-0 top-1.5 w-[3px] rounded-full bg-[#C9A24B] transition-opacity ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <span
                    className={`shrink-0 font-mono text-[10.5px] font-semibold transition-colors ${
                      isActive ? "text-[#8A6A1F]" : "text-[#9A7A2E]/85 group-hover:text-[#8A6A1F]"
                    }`}
                  >
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}
