import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-gray-600">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-gray-600/60" />}
            {isLast || !item.href ? (
              <span className="font-medium text-gray-900">{item.label}</span>
            ) : (
              <Link href={item.href} className="transition-colors hover:text-primary-500">
                {item.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
