"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function StickyHeader({ children, className }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 16 : y > 56));
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      data-scrolled={scrolled ? "true" : "false"}
      className={cn(
        "group sticky top-0 z-40 border-b bg-white transition-[background-color,border-color,box-shadow] duration-200 ease-out",
        scrolled
          ? "border-gray-300/90 bg-white/95 shadow-sm shadow-primary-950/5 backdrop-blur-md"
          : "border-gray-300 bg-white",
        className,
      )}
    >
      {children}
    </header>
  );
}
