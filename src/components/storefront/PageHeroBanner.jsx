import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function PageHeroBanner({
  eyebrow,
  title,
  description,
  heroImage = "/images/hero-campaign.jpg",
  breadcrumbs = [],
  rightSlot = null,
}) {
  // Split final word for crisp italic accent styling.
  const words = String(title || "").trim().split(/\s+/);
  const lastWord = words.length > 1 ? words.pop() : "";
  const leadingWords = words.join(" ");

  return (
    <section className="relative overflow-hidden bg-primary-950 text-white">
      {heroImage && (
        <Image
          src={heroImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_28%] opacity-45"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-primary-950/96 via-primary-950/88 via-58% to-primary-950/55"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #e3b956 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="site-container relative z-10 py-8 sm:py-12 lg:py-16">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-3.5 sm:mb-5">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/60">
              {breadcrumbs.map((item, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <li key={item.label} className="inline-flex items-center gap-1.5">
                    {idx > 0 && (
                      <ChevronRight
                        aria-hidden="true"
                        className="size-3.5 text-white/35"
                      />
                    )}
                    {item.href && !isLast ? (
                      <Link
                        href={item.href}
                        className="transition-colors hover:text-accent-300"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <span className="font-medium text-white">{item.label}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        <div className="fade-up-soft flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            {eyebrow && (
              <p className="mb-3 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-accent-300">
                <span aria-hidden="true" className="h-px w-6 bg-accent-400" />
                <span>{eyebrow}</span>
              </p>
            )}
            <h1 className="display-heading text-[clamp(1.75rem,7vw,3.5rem)] leading-[1.15] text-white sm:leading-[1.12]">
              {leadingWords}
              {lastWord && (
                <>
                  {" "}
                  <span className="display-italic text-secondary-300">
                    {lastWord}
                  </span>
                </>
              )}
            </h1>
            {description && (
              <p className="mt-3.5 max-w-xl text-sm leading-[1.75] text-white/78 sm:text-base">
                {description}
              </p>
            )}
          </div>

          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>
      </div>
    </section>
  );
}
