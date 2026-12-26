import { cn } from "@/lib/utils";

const TONE_STYLES = {
  light: {
    text: "text-[#8E6514]",
    accent: "bg-[#C9A24B]",
  },
  dark: {
    text: "text-[#EAD08B]",
    accent: "bg-[#C9A24B]",
  },
  crimson: {
    text: "text-secondary-500",
    accent: "bg-secondary-500",
  },
};

/**
 * Refined editorial eyebrow label: quiet luxury typography with a crisp
 * rotated micro-diamond accent (no dash line, no badge pill).
 */
export function Eyebrow({
  children,
  tone = "light",
  align = "left",
  className,
}) {
  const styles = TONE_STYLES[tone] || TONE_STYLES.light;

  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.22em] leading-none",
        align === "center" && "justify-center",
        styles.text,
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-[5px] shrink-0 rotate-45", styles.accent)}
      />
      <span>{children}</span>
    </p>
  );
}
